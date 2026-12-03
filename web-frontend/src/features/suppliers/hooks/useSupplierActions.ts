import { useMutationFeedback } from '../../../shared/hooks/useMutationFeedback';
import type { NoticeTone } from '../../../shared/hooks/useNotice';
import { confirmChange } from '../../../shared/utils/confirmation';
import { supplierService } from '../services/supplierService';
import type { Supplier, SupplierRequest } from '../types/supplier.types';

interface SupplierActionsOptions {
  notify: (message: string, tone?: NoticeTone) => void;
  onChanged: () => void;
  confirm?: (message: string) => boolean;
}

/** Supplier write operations, each one reporting its outcome on the page. */
export function useSupplierActions({ notify, onChanged, confirm = (message) => window.confirm(message) }: SupplierActionsOptions) {
  const runMutation = useMutationFeedback(notify, onChanged);

  const save = (supplier: Supplier | null, request: SupplierRequest) =>
    runMutation(
      () => (supplier ? supplierService.update(supplier.id, request) : supplierService.create(request)).then(() => undefined),
      { success: supplier ? 'Proveedor actualizado correctamente.' : 'Proveedor creado correctamente.', failure: 'No se pudo guardar el proveedor.' },
      { rethrow: true },
    );

  const toggleStatus = async (supplier: Supplier) => {
    const action = supplier.status ? 'Desactivar' : 'Restaurar';
    if (!confirmChange(confirm, notify, `¿${action} a ${supplier.businessName}?`, `el proveedor ${supplier.businessName}`)) return;
    await runMutation(
      () => (supplier.status ? supplierService.deactivate(supplier.id) : supplierService.restore(supplier.id)),
      { success: supplier.status ? 'Proveedor desactivado.' : 'Proveedor restaurado.', failure: `No se pudo ${action.toLowerCase()} el proveedor.` },
    );
  };

  return { save, toggleStatus };
}
