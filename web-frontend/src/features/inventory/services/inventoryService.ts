import { productService } from '../../products/services/productService';
import { purchaseService } from '../../purchases/services/purchaseService';
import { saleService } from '../../sales/services/saleService';
import type { InventoryMovement } from '../types/inventory.types';
import { buildInventoryMovements } from '../utils/buildMovements';

export const inventoryService = {
  /** Loads purchases, sales and products and consolidates them into stock movements. */
  getMovements: async (signal?: AbortSignal): Promise<InventoryMovement[]> => {
    const [purchases, sales, products] = await Promise.all([
      purchaseService.getAll(signal),
      saleService.getAll(signal),
      productService.getAll(signal),
    ]);
    return buildInventoryMovements(purchases, sales, products);
  },
};
