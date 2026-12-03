import { useMemo, useState } from 'react';
import type { Person } from '../../persons/types/person.types';
import type { Product } from '../../products/types/product.types';
import { getProductPrice } from '../../products/utils/productPresentation';
import { PAYMENT_METHOD, SALES_CHANNEL } from '../constants/saleOptions';
import type { PaymentMethod, SaleDraftLine, SaleRequest, SalesChannel } from '../types/sale.types';
import { calculateSaleTotals, resolveVoucherType } from '../utils/saleCalculations';
import {
  buildSaleLine,
  toSaleRequest,
  validateSaleDraft,
  type LineInput,
  type LineInputErrors,
  type SaleDraftErrors,
} from '../utils/saleDraft';

const INITIAL_LINE_INPUT: LineInput = { quantity: '1', discount: '0' };

/**
 * State and rules of a counter sale: customer, channel, payment, item picker
 * and lines. Rendering lives in the dialog components; this hook owns logic.
 */
export function useSaleDraft(customers: Person[], products: Product[], sellerId: string) {
  const [customerId, setCustomerId] = useState<string | null>(null);
  const [channel, setChannel] = useState<SalesChannel>(SALES_CHANNEL.store);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(PAYMENT_METHOD.cash);
  const [notes, setNotes] = useState('');
  const [paidNow, setPaidNow] = useState(true);
  const [lines, setLines] = useState<SaleDraftLine[]>([]);
  const [productId, setProductId] = useState<string | null>(null);
  const [lineInput, setLineInput] = useState<LineInput>(INITIAL_LINE_INPUT);
  const [lineErrors, setLineErrors] = useState<LineInputErrors>({});
  const [draftErrors, setDraftErrors] = useState<SaleDraftErrors>({});

  const selectedCustomer = customers.find((customer) => customer.id === customerId) ?? customers[0];
  const selectedProduct = products.find((product) => product.id === productId) ?? products[0];
  const selectedUnitPrice = selectedProduct ? getProductPrice(selectedProduct) : null;
  const voucherType = resolveVoucherType(selectedCustomer?.documentType);
  const totals = useMemo(() => calculateSaleTotals(lines), [lines]);

  const updateLineInput = (field: keyof LineInput, value: string) => {
    setLineInput((previous) => ({ ...previous, [field]: value }));
    setLineErrors((previous) => ({ ...previous, [field]: undefined }));
  };

  const selectProduct = (id: string) => {
    setProductId(id);
    setLineErrors({});
  };

  const addLine = () => {
    const result = buildSaleLine(selectedProduct, lineInput);
    if (!result.ok) {
      setLineErrors(result.errors);
      return;
    }
    setLines((previous) => [...previous, result.line]);
    setLineInput(INITIAL_LINE_INPUT);
    setLineErrors({});
    setDraftErrors((previous) => ({ ...previous, lines: undefined }));
  };

  const removeLine = (lineId: string) => {
    setLines((previous) => previous.filter((line) => line.lineId !== lineId));
  };

  /** Validates the whole draft and returns the payload, or null when invalid. */
  const buildRequest = (): SaleRequest | null => {
    const draft = { customer: selectedCustomer, channel, paymentMethod, notes, lines, sellerId, paidNow };
    const errors = validateSaleDraft(draft);
    setDraftErrors(errors);
    if (!draft.customer || Object.keys(errors).length > 0) return null;
    return toSaleRequest({ ...draft, customer: draft.customer });
  };

  return {
    selectedCustomer,
    selectCustomer: setCustomerId,
    channel,
    setChannel,
    paymentMethod,
    setPaymentMethod,
    notes,
    setNotes,
    paidNow,
    setPaidNow,
    voucherType,
    selectedProduct,
    selectedUnitPrice,
    selectProduct,
    lineInput,
    updateLineInput,
    lineErrors,
    lines,
    addLine,
    removeLine,
    totals,
    draftErrors,
    buildRequest,
  };
}
