import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ROUTES } from '../../../shared/constants/routes';
import { renderWithRouter } from '../../../test/renderWithRouter';
import { locationService } from '../../locations/services/locationService';
import { useAuthStore } from '../store/authStore';
import RegisterPage from './RegisterPage';

vi.mock('../../locations/services/locationService', () => ({ locationService: { getAll: vi.fn() } }));

const INITIAL_AUTH_STATE = useAuthStore.getState();

function renderRegister() {
  vi.mocked(locationService.getAll).mockResolvedValue([
    { ubigeoId: 150501, department: 'LIMA', province: 'CAÑETE', district: 'SAN VICENTE DE CAÑETE' },
  ]);
  const register = vi.fn();
  useAuthStore.setState({ user: null, register });
  return { register, ...renderWithRouter([{ path: ROUTES.register, element: <RegisterPage /> }], ROUTES.register) };
}

describe('RegisterPage validates the fields before sending', () => {
  afterEach(() => useAuthStore.setState(INITIAL_AUTH_STATE, true));

  it('rejects a phone with letters next to the field, keeps the typed values and sends nothing', async () => {
    const { user, register } = renderRegister();

    await user.type(screen.getByLabelText('Teléfono'), '98765abcd');
    await user.type(screen.getByLabelText('Correo Electrónico'), 'ana@mail.com');
    await user.click(screen.getByRole('button', { name: 'Completar Registro' }));

    const phone = screen.getByLabelText('Teléfono');
    expect(phone).toHaveAttribute('aria-invalid', 'true');
    expect(phone).toHaveAccessibleDescription('El teléfono debe tener 9 dígitos.');
    expect(phone).toHaveValue('98765abcd');
    expect(screen.getByLabelText('Correo Electrónico')).toHaveValue('ana@mail.com');
    expect(register).not.toHaveBeenCalled();
  });

  it('accepts an empty phone, because the phone is optional, and still blocks the other invalid fields', async () => {
    const { user, register } = renderRegister();

    await user.click(screen.getByRole('button', { name: 'Completar Registro' }));

    expect(screen.getByLabelText('Teléfono')).toHaveAttribute('aria-invalid', 'false');
    expect(screen.getByLabelText('Correo Electrónico')).toHaveAttribute('aria-invalid', 'true');
    expect(register).not.toHaveBeenCalled();
  });
});
