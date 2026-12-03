import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../../shared/api/apiError';
import { locationService } from '../services/locationService';
import { LOCATIONS_EMPTY_ERROR, LOCATIONS_LOAD_ERROR, useGeographicLocations } from './useGeographicLocations';

vi.mock('../services/locationService', () => ({ locationService: { getAll: vi.fn() } }));

const getAll = vi.mocked(locationService.getAll);

describe('useGeographicLocations', () => {
  beforeEach(() => {
    getAll.mockReset();
  });

  it('returns the backend catalog without an error', async () => {
    getAll.mockResolvedValue([{ ubigeoId: 1, department: 'Lima', province: 'Lima', district: 'Ate' }]);
    const { result } = renderHook(() => useGeographicLocations());

    await waitFor(() => expect(result.current.locations).toHaveLength(1));
    expect(result.current.loadError).toBeNull();
  });

  it('reports a failed load instead of offering ids the backend does not have', async () => {
    getAll.mockRejectedValue(new ApiError('network', 'Sin conexión'));
    const { result } = renderHook(() => useGeographicLocations());

    await waitFor(() => expect(result.current.loadError).toBe(LOCATIONS_LOAD_ERROR));
    expect(result.current.locations).toEqual([]);
  });

  it('reports an empty catalog', async () => {
    getAll.mockResolvedValue([]);
    const { result } = renderHook(() => useGeographicLocations());

    await waitFor(() => expect(result.current.loadError).toBe(LOCATIONS_EMPTY_ERROR));
  });
});
