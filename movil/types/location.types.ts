/** One row of the backend UBIGEO catalog; `id` is the value stored as `ubigeoId`. */
export interface GeographicLocation {
  id: number;
  department: string;
  province: string;
  district: string;
}
