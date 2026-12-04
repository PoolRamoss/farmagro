import { getErrorMessage } from '../../../shared/api/apiError';
import { useMutationFeedback } from '../../../shared/hooks/useMutationFeedback';
import type { NoticeTone } from '../../../shared/hooks/useNotice';
import { confirmChange } from '../../../shared/utils/confirmation';
import { productService } from '../services/productService';
import type { Product, ProductRequest } from '../types/product.types';
import type { ProductImageChange } from '../utils/productImage';

interface ProductActionsOptions {
  notify: (message: string, tone?: NoticeTone) => void;
  onChanged: () => void;
  confirm?: (message: string) => boolean;
}

/** Product write operations, each one reporting its outcome on the page. */
export function useProductActions({ notify, onChanged, confirm = (message) => window.confirm(message) }: ProductActionsOptions) {
  const runMutation = useMutationFeedback(notify, onChanged);

  /**
   * Saves the product and then applies the picture change. A picture that fails after the product was saved
   * does not reject: the dialog closes (saving again would duplicate the product) and the notice says what happened.
   */
  const save = async (product: Product | null, request: ProductRequest, image: ProductImageChange | null) => {
    const outcome = { imageProblem: null as string | null };
    const base = product ? 'Producto actualizado correctamente.' : 'Producto creado correctamente.';
    await runMutation(
      async () => {
        const saved = await (product ? productService.update(product.id, request) : productService.create(request));
        if (!image) return;
        try {
          if (image.kind === 'upload') await productService.uploadImage(saved.id, image.file);
          else await productService.removeImage(saved.id);
        } catch (error) {
          outcome.imageProblem = getErrorMessage(error);
        }
      },
      { success: () => (outcome.imageProblem ? 'Producto guardado.' : base), failure: 'No se pudo guardar el producto.' },
      { rethrow: true },
    );
    if (outcome.imageProblem) {
      notify(`El producto se guardó, pero la imagen no: ${outcome.imageProblem} Edítalo para intentarlo de nuevo.`, 'error');
    }
  };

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
