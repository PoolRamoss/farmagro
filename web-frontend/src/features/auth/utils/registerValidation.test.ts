import { describe, expect, it } from 'vitest';
import { EMPTY_REGISTER_FORM, resolveDistrictId, toRegisterRequest, validateRegisterForm } from './registerValidation';

describe('register form', () => {
  it('returns one actionable message per invalid field', () => {
    const errors = validateRegisterForm({
      ...EMPTY_REGISTER_FORM,
      documentNumber: '123',
      email: 'correo-invalido',
      phone: '12',
      password: '123',
      confirmPassword: '456',
    });

    expect(errors).toEqual({
      documentNumber: 'El DNI debe tener exactamente 8 dígitos.',
      firstNames: 'Ingresa tus nombres.',
      lastNames: 'Ingresa tus apellidos.',
      phone: 'El teléfono debe tener 9 dígitos.',
      email: 'Ingresa un correo válido, por ejemplo tu@correo.com.',
      address: 'Indica la dirección o referencia de tu parcela o fundo.',
      ubigeoId: 'Selecciona el distrito de entrega.',
      password: 'La contraseña debe tener al menos 6 caracteres.',
      confirmPassword: 'Las contraseñas no coinciden.',
    });
  });

  it.each(['98765abcd', '987-654-32', '987 654 321', '98765432', '9876543210', '+51987654'])(
    'rejects the phone "%s" before sending: only exactly 9 digits are accepted',
    (phone) => {
      expect(validateRegisterForm({ ...EMPTY_REGISTER_FORM, phone }).phone).toBe('El teléfono debe tener 9 dígitos.');
    },
  );

  it('accepts a 9-digit phone or no phone at all, because the phone is optional', () => {
    expect(validateRegisterForm({ ...EMPTY_REGISTER_FORM, phone: '987654321' }).phone).toBeUndefined();
    expect(validateRegisterForm({ ...EMPTY_REGISTER_FORM, phone: '' }).phone).toBeUndefined();
  });

  it('keeps the chosen district while it belongs to the province, otherwise takes the first one', () => {
    const districts = [{ ubigeoId: 150501 }, { ubigeoId: 150502 }];
    expect(resolveDistrictId(150502, districts)).toBe(150502);
    expect(resolveDistrictId(140101, districts)).toBe(150501);
    expect(resolveDistrictId(null, districts)).toBe(150501);
    expect(resolveDistrictId(150502, [])).toBeNull();
  });

  it('stores companies with their business name and a placeholder last name', () => {
    const values = {
      ...EMPTY_REGISTER_FORM,
      documentType: 'RUC' as const,
      documentNumber: '20601234567',
      businessName: ' Agroindustrias del Valle SAC ',
      email: 'compras@agrovalle.pe',
      password: 'secret1',
      confirmPassword: 'secret1',
      address: 'Fundo Santa Rosa',
      ubigeoId: 150409,
    };

    expect(validateRegisterForm(values)).toEqual({});
    expect(toRegisterRequest(values)).toMatchObject({
      documentType: 'RUC',
      firstNames: 'Agroindustrias del Valle SAC',
      lastNames: '-',
      ubigeoId: 150409,
      phone: undefined,
    });
  });
});
