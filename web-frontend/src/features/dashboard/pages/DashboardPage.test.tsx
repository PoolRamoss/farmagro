import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderWithRouter } from '../../../test/renderWithRouter';
import { useAuthStore } from '../../auth/store/authStore';
import type { AuthUser } from '../../auth/types/auth.types';
import { personService } from '../../persons/services/personService';
import type { Person } from '../../persons/types/person.types';
import { saleService } from '../../sales/services/saleService';
import type { Sale } from '../../sales/types/sale.types';
import DashboardPage from './DashboardPage';

vi.mock('../../persons/services/personService', () => ({ personService: { getAll: vi.fn() } }));
vi.mock('../../sales/services/saleService', () => ({ saleService: { getByStatus: vi.fn() } }));

const PERSONS = [
  { id: 'PER001', role: 'ADMIN', status: true },
  { id: 'PER006', role: 'CLIENT', status: true },
  { id: 'PER007', role: 'CLIENT', status: true },
] as Person[];
const PENDING_WEB_ORDER = { idSale: 1, salesChannel: 'Web', status: 'PENDING' } as Sale;

function renderDashboardAs(role: AuthUser['role']) {
  useAuthStore.setState({
    user: { id: 'PER001', firstNames: 'Rosa', lastNames: 'Quispe', email: 'rosa@farmagro.pe', role, status: true },
  });
  return renderWithRouter([{ path: '*', element: <DashboardPage /> }], '/admin');
}

const counterValue = (label: string) => screen.getByText(label).previousElementSibling;

afterEach(() => {
  useAuthStore.setState({ user: null });
  vi.clearAllMocks();
});

describe('DashboardPage', () => {
  it('marks the counters as loading and then shows the statistics', async () => {
    vi.mocked(personService.getAll).mockResolvedValue(PERSONS);
    vi.mocked(saleService.getByStatus).mockResolvedValue([PENDING_WEB_ORDER]);
    renderDashboardAs('ADMIN');

    const grid = screen.getByText('Clientes').closest('[aria-busy]');
    expect(grid).toHaveAttribute('aria-busy', 'true');
    expect(counterValue('Clientes')).toHaveTextContent('...');

    expect(await screen.findByText('2')).toBeInTheDocument();
    expect(grid).toHaveAttribute('aria-busy', 'false');
    expect(counterValue('Total personas')).toHaveTextContent('3');
    expect(counterValue('Pedidos web por atender')).toHaveTextContent('1');
  });

  it('explains a failed load and retries it', async () => {
    vi.mocked(personService.getAll).mockRejectedValueOnce(new Error('Servidor no disponible')).mockResolvedValue(PERSONS);
    vi.mocked(saleService.getByStatus).mockResolvedValue([]);
    const { user } = renderDashboardAs('VEND');

    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudieron cargar las estadísticas: Servidor no disponible');
    expect(counterValue('Clientes')).toHaveTextContent('—');

    await user.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(await screen.findByText('2')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryByText('Total personas')).not.toBeInTheDocument();
  });

  it('shows an empty state instead of a blank area to roles without counters', () => {
    renderDashboardAs('ALMAC');

    expect(screen.getByRole('status')).toHaveTextContent('Tu rol no tiene indicadores en el panel.');
    expect(screen.getByRole('link', { name: /Ver inventario/ })).toBeInTheDocument();
    expect(personService.getAll).not.toHaveBeenCalled();
  });
});
