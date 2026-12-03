import { useMemo, useState } from 'react';
import type { Product } from '../../products/types/product.types';
import { getReceivableBatches } from '../../products/utils/productPresentation';
import type { PurchaseDraftLine, PurchaseRequest } from '../types/purchase.types';
import {
  buildPurchaseLine,
  calculatePurchaseTotals,
  EMPTY_PURCHASE_HEADER,
  EMPTY_PURCHASE_LINE,
  resolveBatchChoice,
  toPurchaseRequest,
  validatePurchaseDraft,
  type PurchaseHeaderErrors,
  type PurchaseHeaderValues,
  type PurchaseLineErrors,
  type PurchaseLineInput,
} from '../utils/purchaseDraft';

/** State and validation of a purchase order being registered. */
export function usePurchaseDraft(products: Product[], userId: string) {
  const [header, setHeader] = useState<PurchaseHeaderValues>(EMPTY_PURCHASE_HEADER);
  const [errors, setErrors] = useState<PurchaseHeaderErrors>({});
  const [lines, setLines] = useState<PurchaseDraftLine[]>([]);
  const [productId, setProductId] = useState<string | null>(null);
  const [lineInput, setLineInput] = useState<PurchaseLineInput>(EMPTY_PURCHASE_LINE);
  const [lineErrors, setLineErrors] = useState<PurchaseLineErrors>({});

  const selectedProduct = products.find((product) => product.id === productId) ?? products[0];
  const totals = useMemo(() => calculatePurchaseTotals(lines), [lines]);
  const receivableBatches = useMemo(() => (selectedProduct ? getReceivableBatches(selectedProduct) : []), [selectedProduct]);
  const batchChoice = resolveBatchChoice(receivableBatches, lineInput.batchChoice);

  const updateHeader = (field: keyof PurchaseHeaderValues, value: string) => {
    setHeader((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => ({ ...previous, [field]: undefined }));
  };

  const updateLineInput = (field: keyof PurchaseLineInput, value: string) => {
    setLineInput((previous) => ({ ...previous, [field]: value }));
    setLineErrors((previous) => ({ ...previous, [field]: undefined }));
  };

  const selectProduct = (id: string) => {
    setProductId(id);
    // Batches belong to the product: forget the previous batch choice.
    setLineInput((previous) => ({ ...EMPTY_PURCHASE_LINE, quantity: previous.quantity, unitPrice: previous.unitPrice }));
    setLineErrors({});
  };

  const addLine = () => {
    const result = buildPurchaseLine(selectedProduct, lineInput);
    if (!result.ok) {
      setLineErrors(result.errors);
      return;
    }
    setLines((previous) => [...previous, result.line]);
    setLineInput(EMPTY_PURCHASE_LINE);
    setErrors((previous) => ({ ...previous, lines: undefined }));
  };

  const removeLine = (lineId: string) => setLines((previous) => previous.filter((line) => line.lineId !== lineId));

  /** Validates everything; returns the payload or null while keeping all entered values. */
  const buildRequest = (): PurchaseRequest | null => {
    const validationErrors = validatePurchaseDraft(header, lines);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return null;
    return toPurchaseRequest(header, lines, userId);
  };

  return {
    header,
    errors,
    updateHeader,
    selectedProduct,
    selectProduct,
    lineInput,
    lineErrors,
    receivableBatches,
    batchChoice,
    updateLineInput,
    lines,
    addLine,
    removeLine,
    totals,
    buildRequest,
  };
}
