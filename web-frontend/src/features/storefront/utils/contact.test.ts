import { describe, expect, it } from 'vitest';
import { buildMailtoLink, CONTACT_EMAIL, EMPTY_CONTACT, validateContact, type ContactValues } from './contact';

const VALID: ContactValues = {
  fullName: 'Juan Pérez',
  phone: '988 123 456',
  email: '',
  topic: 'technical-advice',
  message: 'Necesito asesoría para mi cultivo de algodón.',
};

describe('validateContact', () => {
  it('accepts a complete request with an optional email left empty', () => {
    expect(validateContact(VALID)).toEqual({});
  });

  it('reports each missing or malformed field', () => {
    const errors = validateContact({ ...EMPTY_CONTACT, email: 'no-es-correo', message: 'corto' });

    expect(Object.keys(errors).sort()).toEqual(['email', 'fullName', 'message', 'phone']);
    expect(errors.phone).toBe('Ingresa un celular de 9 dígitos.');
  });
});

describe('buildMailtoLink', () => {
  it('addresses the store mailbox with the topic label and the contact data', () => {
    const link = buildMailtoLink({ ...VALID, email: 'juan@correo.pe' });
    const url = new URL(link);

    expect(url.protocol).toBe('mailto:');
    expect(url.pathname).toBe(CONTACT_EMAIL);
    expect(url.searchParams.get('subject')).toBe('Consulta: Asesoría técnica agronómica');
    expect(url.searchParams.get('body')).toBe(
      'Nombre: Juan Pérez\nTeléfono: 988 123 456\nCorreo: juan@correo.pe\n\nNecesito asesoría para mi cultivo de algodón.',
    );
  });

  it('leaves the email line out when the visitor did not give one', () => {
    const body = new URL(buildMailtoLink(VALID)).searchParams.get('body') ?? '';

    expect(body).not.toContain('Correo:');
  });
});
