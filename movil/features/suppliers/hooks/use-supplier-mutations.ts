import { useRecordMutations, type RecordMutations } from '@/hooks/use-record-mutations';
import { SupplierService } from '@/services/supplier.service';
import type { Supplier, SupplierRequest } from '@/types/supplier.types';

const describeSupplier = (supplier: Supplier): string => `al proveedor "${supplier.businessName}"`;

/** Create, update, deactivate and restore suppliers; `onChanged` reloads the screen data. */
export function useSupplierMutations(onChanged: () => void): RecordMutations<Supplier, SupplierRequest> {
  return useRecordMutations<Supplier, SupplierRequest>(SupplierService, describeSupplier, onChanged);
}
