import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '../../../shared/constants/routes';
import { useAsyncAction } from '../../../shared/hooks/useAsyncAction';
import { calculateTotals } from '../../../shared/utils/money';
import { useAuthStore } from '../../auth/store/authStore';
import { useGeographicLocations } from '../../locations/hooks/useGeographicLocations';
import { productService } from '../../products/services/productService';
import { saleService } from '../../sales/services/saleService';
import { webSellerService } from '../services/webSellerService';
import { getCartSubtotal, useCartStore } from '../store/cartStore';
import {
  buildWebSaleRequest,
  defaultCheckoutOptions,
  needsAddress,
  needsDistrict,
  reconcileCart,
  validateCheckoutOptions,
  type CheckoutNavigationState,
  type CheckoutOptionErrors,
  type CheckoutOptions,
} from '../utils/checkout';
import { USER_ROLE } from '../../../shared/constants/roles';

/**
 * State and flow of the checkout, so `CheckoutPage` only renders: cart totals, delivery and payment options
 * with the district catalog and whether the district field applies, and the order submission (validation,
 * single submit, redirect).
 */
export function useCheckout() {
  const { items, updateQuantity, removeItem, clearCart, replaceItems } = useCartStore();
  const user = useAuthStore((state) => state.user);
  const { locations, loadError: locationsError } = useGeographicLocations();
  const navigate = useNavigate();
  const submission = useAsyncAction();
  const [cartChanges, setCartChanges] = useState<string[]>([]);
  const [options, setOptions] = useState<CheckoutOptions>(() => defaultCheckoutOptions(user));
  const [optionErrors, setOptionErrors] = useState<CheckoutOptionErrors>({});

  const updateOption = <K extends keyof CheckoutOptions>(key: K, value: CheckoutOptions[K]) => {
    setOptions((previous) => ({ ...previous, [key]: value }));
    setOptionErrors((previous) => ({ ...previous, [key]: undefined }));
  };

  const placeOrder = async () => {
    setCartChanges([]);
    if (!user) {
      navigate(ROUTES.login, { state: { from: ROUTES.checkout } });
      return;
    }
    const errors = validateCheckoutOptions(options);
    setOptionErrors(errors);
    if (Object.keys(errors).length > 0) return;
    let invoiceNumber = '';
    let changes: string[] = [];
    const completed = await submission.run(async () => {
      // The cart stores a copy of each product: compare it with the live catalog first.
      const reconciliation = reconcileCart(items, await productService.getActive());
      changes = reconciliation.changes;
      if (changes.length > 0) {
        replaceItems(reconciliation.items);
        return;
      }
      // The seller comes from the backend at this point; the bundle holds no account id.
      const sellerId = await webSellerService.findSellerId();
      const result = buildWebSaleRequest(reconciliation.items, user, sellerId, options);
      if (!result.ok) {
        changes = [result.error];
        return;
      }
      invoiceNumber = (await saleService.create(result.request)).invoiceNumber;
    });
    if (changes.length > 0) {
      setCartChanges(changes);
      return;
    }
    if (completed) {
      clearCart();
      const state: CheckoutNavigationState = { placedOrder: invoiceNumber };
      navigate(ROUTES.account, { state });
    }
  };

  return {
    items,
    user,
    isCustomer: user?.role === USER_ROLE.customer,
    totals: calculateTotals(getCartSubtotal(items)),
    updateQuantity,
    removeItem,
    placeOrder,
    isSubmitting: submission.isPending,
    errorMessage: submission.error,
    cartChanges,
    options,
    optionErrors,
    updateOption,
    locations,
    locationsError,
    showAddress: needsAddress(options),
    showDistrict: needsDistrict(options),
  };
}
