import type { ApiResource } from '../../../shared/api/apiResources';
import { httpClient } from '../../../shared/api/httpClient';
import { pathSegment } from '../../../shared/api/path';
import { isRecord, parseList, readNumber, readString } from '../../../shared/api/responseGuards';
import type { GeographicLocation } from '../types/location.types';

function isGeographicLocation(value: unknown): value is GeographicLocation {
  return isRecord(value) && Number.isFinite(readNumber(value, 'ubigeoId', Number.NaN))
    && readString(value, 'district') !== '';
}

const RESOURCE: ApiResource = 'locations';

/**
 * Functional API client for locations (ubigeo) (`/ubigeo`). Every method, path, query parameter and body field used here is
 * declared in docs/api/functional-api.openapi.json; src/test/functionalApiContract.test.ts checks each call.
 */
export const locationService = {
  getAll: (signal?: AbortSignal) =>
    httpClient.get<unknown>('/ubigeo', { signal })
      .then((response) => parseList(response.data, RESOURCE, isGeographicLocation)),

  getByDepartment: (department: string, signal?: AbortSignal) =>
    httpClient.get<unknown>(`/ubigeo/department/${pathSegment(department, 'departamento')}`, { signal })
      .then((response) => parseList(response.data, RESOURCE, isGeographicLocation)),

  getByDepartmentAndProvince: (department: string, province: string, signal?: AbortSignal) =>
    httpClient
      .get<unknown>(
        `/ubigeo/department/${pathSegment(department, 'departamento')}/province/${pathSegment(province, 'provincia')}`,
        { signal },
      )
      .then((response) => parseList(response.data, RESOURCE, isGeographicLocation)),
};
