import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../../shared/api/apiError';
import { ROUTES } from '../../../shared/constants/routes';
import { renderWithRouter } from '../../../test/renderWithRouter';
import { authService } from '../services/authService';
import { useAuthStore } from '../store/authStore';
import type { AuthSession } from '../types/auth.types';
import LoginPage from './LoginPage';

vi.mock('../services/authService', () => ({
  authService: { login: vi.fn(), register: vi.fn() },
}));

const ADMIN_SESSION: AuthSession = {
  token: 'session-token',
  user: {
    id: 'PER001',
    firstNames: 'Ana',
    lastNames: 'Quispe',
    email: 'admin@farmagro.pe',
    role: 'ADMIN',
    status: true,
  },
};

function renderLogin(state?: unknown) {
  return renderWithRouter(
    [
      { path: ROUTES.login, element: <LoginPage /> },
      { path: ROUTES.dashboard, element: <h1>Panel administrativo</h1> },
      { path: ROUTES.home, element: <h1>Tienda</h1> },
      { path: ROUTES.sales, element: <h1>Ventas</h1> },
    ],
    { pathname: ROUTES.login, state },
  );
}

describe('LoginPage', () => {
  beforeEach(() => {
    useAuthStore.setState({ user: null, token: null, initialized: true, loading: false, endReason: null });
  });

  it('signs in a staff member and opens the admin dashboard', async () => {
    vi.mocked(authService.login).mockResolvedValue(ADMIN_SESSION);
    const { user } = renderLogin();

    await user.type(screen.getByLabelText('Correo electrónico'), '  admin@farmagro.pe ');
    await user.type(screen.getByLabelText('Contraseña'), 'secret123');
    await user.click(screen.getByRole('button', { name: 'Ingresar al sistema' }));

    expect(await screen.findByRole('heading', { name: 'Panel administrativo' })).toBeInTheDocument();
    expect(authService.login).toHaveBeenCalledWith('admin@farmagro.pe', 'secret123');
    expect(useAuthStore.getState().user?.id).toBe('PER001');
    expect(localStorage.getItem('farmagro_session')).toContain('PER001');
  });

  it('returns to the page that asked the user to sign in', async () => {
    vi.mocked(authService.login).mockResolvedValue(ADMIN_SESSION);
    const { user } = renderLogin({ from: ROUTES.sales });

    await user.type(screen.getByLabelText('Correo electrónico'), 'admin@farmagro.pe');
    await user.type(screen.getByLabelText('Contraseña'), 'secret123');
    await user.click(screen.getByRole('button', { name: 'Ingresar al sistema' }));

    expect(await screen.findByRole('heading', { name: 'Ventas' })).toBeInTheDocument();
  });

  it('ignores a router state without a valid redirect and opens the home of the role', async () => {
    vi.mocked(authService.login).mockResolvedValue(ADMIN_SESSION);
    const { user } = renderLogin({ from: 42 });

    await user.type(screen.getByLabelText('Correo electrónico'), 'admin@farmagro.pe');
    await user.type(screen.getByLabelText('Contraseña'), 'secret123');
    await user.click(screen.getByRole('button', { name: 'Ingresar al sistema' }));

    expect(await screen.findByRole('heading', { name: 'Panel administrativo' })).toBeInTheDocument();
  });

  it('shows the server error next to the fields and stays on the login screen when credentials are rejected', async () => {
    vi.mocked(authService.login).mockRejectedValue(new ApiError('unauthorized', 'Correo o contraseña incorrectos', 401));
    const { user } = renderLogin();

    const emailInput = screen.getByLabelText('Correo electrónico');
    await user.type(emailInput, 'admin@farmagro.pe');
    await user.type(screen.getByLabelText('Contraseña'), 'wrong-password');
    await user.click(screen.getByRole('button', { name: 'Ingresar al sistema' }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Correo o contraseña incorrectos');
    expect(emailInput).toHaveAttribute('aria-invalid', 'true');
    expect(emailInput).toHaveAccessibleDescription('Correo o contraseña incorrectos');
    expect(emailInput).toHaveValue('admin@farmagro.pe');
    expect(screen.queryByRole('heading', { name: 'Panel administrativo' })).not.toBeInTheDocument();
    expect(useAuthStore.getState().user).toBeNull();
  });

  it('explains that the session expired after a 401 on a protected request', () => {
    useAuthStore.setState({ endReason: 'expired' });
    renderLogin();

    expect(screen.getByRole('status')).toHaveTextContent('Tu sesión expiró');
  });
});
