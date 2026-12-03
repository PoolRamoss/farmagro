import { httpClient } from './http-client';
import type { GeographicLocation } from '@/types/location.types';
import { parseList, readNumber, readString, type UnknownRecord } from '@/utils/response-guards';

const RESOURCE = 'ubigeos';

function toLocation(record: UnknownRecord): GeographicLocation | null {
  const id = readNumber(record, 'ubigeoId', Number.NaN);
  const district = readString(record, 'district');
  if (!Number.isInteger(id) || id <= 0 || district === '') return null;
  return { id, department: readString(record, 'department'), province: readString(record, 'province'), district };
}

export const LocationService = {
  async list(signal?: AbortSignal): Promise<GeographicLocation[]> {
    const { data } = await httpClient.get<unknown>('/ubigeo', { signal });
    return parseList(data, RESOURCE, toLocation);
  },
};
