import { act, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ROUTES } from '../../../shared/constants/routes';
import { renderWithRouter } from '../../../test/renderWithRouter';
import { useAuthStore } from '../../auth/store/authStore';
import type { AuthUser } from '../../auth/types/auth.types';
import { saleService } from '../../sales/services/saleService';
import AccountPage from './AccountPage';

vi.mock('../../sales/services/saleService', () => ({ saleService: { getByCustomer: vi.fn() } }));
vi.mock('../../deliveries/services/deliveryService', () => ({ deliveryService: { getBySale: vi.fn() } }));

const CUSTOMER: AuthUser = {
  id: 'PER006', firstNames: 'Ana', lastNames: 'Diaz', email: 'ana@mail.com', role: 'CLIENT', status: true,
  documentType: 'DNI', customer: { address: 'Av. Perfil 1', ubigeoId: 3 },
};

describe('AccountPage calls its hooks in a stable order', () => {
  afterEach(() => useAuthStore.setState({ user: null }));

  it('renders nothing without a session, the account after sign-in and nothing again after logout, with no hook-order error', async () => {
    vi.mocked(saleService.getByCustomer).mockResolvedValue([]);
    const consoleError = vi.spyOn(console, 'error');
    useAuthStore.setState({ user: null });
    const { container } = renderWithRouter([{ path: ROUTES.account, element: <AccountPage /> }], ROUTES.account);
    expect(container).toBeEmptyDOMElement();

    act(() => useAuthStore.setState({ user: CUSTOMER }));
    expect(await screen.findByRole('heading', { name: 'Mi cuenta' })).toBeInTheDocument();
    expect(await screen.findByText('Aún no tienes pedidos registrados en tu cuenta.')).toBeInTheDocument();
    expect(saleService.getByCustomer).toHaveBeenCalledWith('PER006', expect.any(AbortSignal));

    act(() => useAuthStore.setState({ user: null }));
    expect(container).toBeEmptyDOMElement();
    expect(consoleError).not.toHaveBeenCalled();
  });
});
