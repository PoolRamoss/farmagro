import type { ApiResource } from '../../../shared/api/apiResources';
import { httpClient } from '../../../shared/api/httpClient';
import { pathSegment } from '../../../shared/api/path';
import {
  expectArray,
  expectOneOf,
  isRecord,
  readNumber,
  readOptionalNumber,
  readOptionalString,
  readString,
} from '../../../shared/api/responseGuards';
import { nowAsBusinessDateTime } from '../../../shared/utils/date';
import {
  DELIVERY_STATUS,
  isDeliveryStatus,
  isDeliveryType,
  type Delivery,
  type DeliveryRequest,
  type DeliveryStatus,
} from '../types/delivery.types';

const RESOURCE: ApiResource = 'deliveries';

/**
 * Validates a delivery. Rows without an object shape or id are skipped; an
 * unknown status or delivery type rejects the response as `invalid-response`.
 */
function toDelivery(value: unknown): Delivery | null {
  if (!isRecord(value)) return null;
  const idDelivery = readNumber(value, 'idDelivery', Number.NaN);
  if (!Number.isFinite(idDelivery)) return null;
  return {
    idDelivery,
    deliveryType: expectOneOf(value, 'deliveryType', isDeliveryType, RESOURCE),
    reference: readString(value, 'reference', '—'),
    deliveryAddress: readOptionalString(value, 'deliveryAddress'),
    ubigeoId: readOptionalNumber(value, 'ubigeoId'),
    scheduledDate: readOptionalString(value, 'scheduledDate'),
    actualDate: readOptionalString(value, 'actualDate'),
    status: expectOneOf(value, 'status', isDeliveryStatus, RESOURCE),
    notes: readOptionalString(value, 'notes'),
    saleId: readOptionalNumber(value, 'saleId'),
  };
}

function toDeliveryList(data: unknown): Delivery[] {
  return expectArray(data, RESOURCE).map(toDelivery).filter((delivery): delivery is Delivery => delivery !== null);
}

/**
 * Functional API client for deliveries (`/deliveries`). Every method, path, query parameter and body field used here is
 * declared in docs/api/functional-api.openapi.json; src/test/functionalApiContract.test.ts checks each call.
 */
export const deliveryService = {
  getAll: (signal?: AbortSignal) =>
    httpClient.get<unknown>('/deliveries', { signal }).then((r) => toDeliveryList(r.data)),

  /** Deliveries of one sale (at most one active; cancelled ones stay in the history). */
  getBySale: (saleId: number, signal?: AbortSignal) =>
    httpClient.get<unknown>(`/deliveries/sale/${pathSegment(saleId)}`, { signal }).then((r) => toDeliveryList(r.data)),

  getByStatus: (status: DeliveryStatus, signal?: AbortSignal) =>
    httpClient.get<unknown>(`/deliveries/status/${pathSegment(status, 'estado')}`, { signal })
      .then((r) => toDeliveryList(r.data)),

  /**
   * Moves a delivery forward; marking it delivered records the actual date. The id goes only in the path:
   * `idDelivery` is read-only in the contract and the backend takes the delivery from `/deliveries/{id}`.
   */
  advance: ({ idDelivery, ...fields }: Delivery, status: DeliveryStatus) =>
    httpClient
      .put(`/deliveries/${pathSegment(idDelivery)}`, {
        ...fields,
        status,
        actualDate: status === DELIVERY_STATUS.delivered ? nowAsBusinessDateTime() : fields.actualDate,
      })
      .then(() => undefined),

  create: (request: DeliveryRequest) => httpClient.post<unknown>('/deliveries', request).then(() => undefined),

  update: (id: number, request: DeliveryRequest) =>
    httpClient.put<unknown>(`/deliveries/${pathSegment(id)}`, request).then(() => undefined),

  cancel: (id: number) => httpClient.patch(`/deliveries/${pathSegment(id)}/cancel`).then(() => undefined),

  restore: (id: number) => httpClient.patch(`/deliveries/${pathSegment(id)}/restore`).then(() => undefined),
};
