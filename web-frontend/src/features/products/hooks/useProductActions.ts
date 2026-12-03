import { useMutationFeedback } from '../../../shared/hooks/useMutationFeedback';
import type { NoticeTone } from '../../../shared/hooks/useNotice';
import { confirmChange } from '../../../shared/utils/confirmation';
import { productService } from '../services/productService';
import type { Product, ProductRequest } from '../types/product.types';

interface ProductActionsOptions {
  notify: (message: string, tone?: NoticeTone) => void;
  onChanged: () => void;
  confirm?: (message: string) => boolean;
}

/** Product write operations, each one reporting its outcome on the page. */
export function useProductActions({ notify, onChanged, confirm = (message) => window.confirm(message) }: ProductActionsOptions) {
  const runMutation = useMutationFeedback(notify, onChanged);

  const save = (product: Product | null, request: ProductRequest) =>
    runMutation(
      () => (product ? productService.update(product.id, request) : productService.create(request)).then(() => undefined),
      { success: product ? 'Producto actualizado correctamente.' : 'Producto creado correctamente.', failure: 'No se pudo guardar el producto.' },
      { rethrow: true },
    );

  const toggleStatus = async (product: Product) => {
    const action = product.status ? 'Desactivar' : 'Restaurar';
    if (!confirmChange(confirm, notify, `¿${action} "${product.name}"?`, `el producto "${product.name}"`)) return;
    await runMutation(
      () => (product.status ? productService.deactivate(product.id) : productService.restore(product.id)),
      { success: product.status ? 'Producto desactivado.' : 'Producto restaurado.', failure: `No se pudo ${action.toLowerCase()} el producto.` },
    );
  };

  return { save, toggleStatus };
}
