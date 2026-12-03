import { useEffect, useState } from 'react';
import { isCancelledError } from '../../../shared/api/apiError';
import { locationService } from '../services/locationService';
import type { GeographicLocation } from '../types/location.types';

/** Error messages of the location catalog: English names, Spanish text for the user (see README «Nombres del código en inglés»). */
export const LOCATIONS_LOAD_ERROR = 'No se pudo cargar el catálogo de ubigeos. Recargue la página para elegir el distrito.';
export const LOCATIONS_EMPTY_ERROR = 'El catálogo de ubigeos está vacío; pida al administrador que lo registre.';

/**
 * Loads the ubigeo catalog once. There is no local fallback list: only ids that exist in the
 * backend catalog can be saved, so a failed or empty load is reported to the form instead.
 */
export function useGeographicLocations() {
  const [locations, setLocations] = useState<GeographicLocation[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    locationService
      .getAll(controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setLocations(data);
        setLoadError(data.length > 0 ? null : LOCATIONS_EMPTY_ERROR);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted || isCancelledError(error)) return;
        setLocations([]);
        setLoadError(LOCATIONS_LOAD_ERROR);
      });
    return () => controller.abort();
  }, []);

  return { locations, loadError };
}

export function formatLocation(location: GeographicLocation): string {
  return `${location.district} - ${location.province} (${location.department})`;
}
