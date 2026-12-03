import { renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useAuthStore } from '../../auth/store/authStore';
import type { AuthUser } from '../../auth/types/auth.types';
import { personService } from '../../persons/services/personService';
import type { Person } from '../../persons/types/person.types';
import { saleService } from '../../sales/services/saleService';
import { useDashboardData } from './useDashboardData';

vi.mock('../../persons/services/personService', () => ({ personService: { getAll: vi.fn() } }));
vi.mock('../../sales/services/saleService', () => ({ saleService: { getByStatus: vi.fn() } }));

const PERSONS = [{ id: 'PER006', role: 'CLIENT', status: true }] as Person[];

function renderAs(role: AuthUser['role']) {
  useAuthStore.setState({ user: { id: 'PER001', firstNames: 'Rosa', lastNames: 'Quispe', email: 'rosa@farmagro.pe', role, status: true } });
  return renderHook(() => useDashboardData());
}

const valueOf = (cards: ReturnType<typeof useDashboardData>['statCards'], label: string) =>
  cards.find((card) => card.label === label)?.value;

afterEach(() => {
  useAuthStore.setState({ user: null });
  vi.clearAllMocks();
});

describe('useDashboardData', () => {
  it('prepares each counter value for the page: loading mark first, then the number', async () => {
    vi.mocked(personService.getAll).mockResolvedValue(PERSONS);
    vi.mocked(saleService.getByStatus).mockResolvedValue([]);
    const { result } = renderAs('VEND');

    expect(result.current.statsLoading).toBe(true);
    expect(valueOf(result.current.statCards, 'Clientes')).toBe('...');

    await waitFor(() => expect(result.current.statsLoading).toBe(false));
    expect(valueOf(result.current.statCards, 'Clientes')).toBe(1);
    expect(valueOf(result.current.statCards, 'Pedidos web por atender')).toBe(0);
    expect(result.current.statsError).toBeNull();
  });

  it('exposes the load error and a dash as counter value when the counters fail', async () => {
    vi.mocked(personService.getAll).mockRejectedValue(new Error('Servidor no disponible'));
    vi.mocked(saleService.getByStatus).mockResolvedValue([]);
    const { result } = renderAs('ADMIN');

    await waitFor(() => expect(result.current.statsError).toBe('Servidor no disponible'));
    expect(valueOf(result.current.statCards, 'Total personas')).toBe('—');
  });
});
