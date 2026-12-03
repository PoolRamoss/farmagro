import { useCallback } from 'react';
import { useFetch, type FetchState } from '@/hooks/use-fetch';
import { LocationService } from '@/services/location.service';
import type { GeographicLocation } from '@/types/location.types';

const NO_LOCATIONS: GeographicLocation[] = [];

/** UBIGEO catalog of the backend: the only ids a person, supplier or delivery can be saved with. */
export function useLocations(): FetchState<GeographicLocation[]> {
  const fetcher = useCallback((signal: AbortSignal) => LocationService.list(signal), []);
  return useFetch(fetcher, NO_LOCATIONS);
}
