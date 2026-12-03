import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ROUTER_FUTURE_FLAGS } from '../../../app/routerConfig';
import { ROUTES } from '../../../shared/constants/routes';
import { useAuthStore } from '../../auth/store/authStore';
import { productService } from '../../products/services/productService';
import type { Product } from '../../products/types/product.types';
import { saleService } from '../../sales/services/saleService';
import type { Sale } from '../../sales/types/sale.types';
import { webSellerService } from '../services/webSellerService';
import { useCartStore } from '../store/cartStore';
import { useCheckout } from './useCheckout';

vi.mock('../../products/services/productService', () => ({ productService: { getActive: vi.fn() } }));
vi.mock('../../sales/services/saleService', () => ({ saleService: { create: vi.fn() } }));
vi.mock('../services/webSellerService', () => ({ webSellerService: { findSellerId: vi.fn() } }));
vi.mock('../../locations/services/locationService', () => ({
  locationService: { getAll: vi.fn(async () => [{ ubigeoId: 3, department: 'LIMA', province: 'CAÑETE', district: 'IMPERIAL' }]) },
}));

const PRODUCT: Product = {
  id: 'PRD001',
  name: 'Glyphosate 480',
  brand: 'Bayer',
  description: 'Broad-spectrum systemic herbicide',
  categories: ['Herbicides'],
  status: true,
  presentations: [{
    _id: 'PST001', label: 'Jug 1L', sale_price: 38, current_stock: 10,
    batches: [{ _id: 'LOT001', status: true, batch_stock: 10, expiration_date: '2099-01-01' }],
  }],
};

function renderCheckout() {
  useAuthStore.setState({
    user: {
      id: 'PER006', firstNames: 'Ana', lastNames: 'Diaz', email: 'ana@mail.com', role: 'CLIENT', status: true,
      documentType: 'DNI', customer: { address: 'Av. Perfil 1', ubigeoId: 3 },
    },
  });
  useCartStore.setState({ items: [{ product: PRODUCT, quantity: 2 }] });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={[ROUTES.checkout]} future={ROUTER_FUTURE_FLAGS}>{children}</MemoryRouter>
  );
  return renderHook(() => ({ checkout: useCheckout(), location: useLocation() }), { wrapper });
}

afterEach(() => {
  useAuthStore.setState({ user: null });
  useCartStore.setState({ items: [] });
  vi.clearAllMocks();
});

describe('useCheckout', () => {
  it('registers the order for the seller returned by the backend and opens the account page', async () => {
    vi.mocked(productService.getActive).mockResolvedValue([PRODUCT]);
    vi.mocked(webSellerService.findSellerId).mockResolvedValue('PER003');
    vi.mocked(saleService.create).mockResolvedValue({ invoiceNumber: 'B001-0042' } as Sale);
    const { result } = renderCheckout();

    await act(() => result.current.checkout.placeOrder());

    expect(saleService.create).toHaveBeenCalledWith(expect.objectContaining({
      mongoIdUser: 'PER003', mongoIdCustomer: 'PER006', salesChannel: 'Web', status: 'PENDING', total: 89.68,
    }));
    expect(useCartStore.getState().items).toEqual([]);
    expect(result.current.location.pathname).toBe(ROUTES.account);
    expect(result.current.location.state).toEqual({ placedOrder: 'B001-0042' });
  });

  it('keeps the cart and explains the problem when no seller can take the order', async () => {
    vi.mocked(productService.getActive).mockResolvedValue([PRODUCT]);
    vi.mocked(webSellerService.findSellerId).mockRejectedValue(new Error('No hay un vendedor activo.'));
    const { result } = renderCheckout();

    await act(() => result.current.checkout.placeOrder());

    expect(saleService.create).not.toHaveBeenCalled();
    expect(result.current.checkout.errorMessage).toBe('No hay un vendedor activo.');
    expect(useCartStore.getState().items).toHaveLength(1);
    expect(result.current.location.pathname).toBe(ROUTES.checkout);
  });

  it('gives the page the district catalog and which delivery fields apply, so the page only renders', async () => {
    const { result } = renderCheckout();

    await waitFor(() => expect(result.current.checkout.locations).toHaveLength(1));
    expect(result.current.checkout.locationsError).toBeNull();
    expect(result.current.checkout.showAddress).toBe(true);
    expect(result.current.checkout.showDistrict).toBe(true);

    act(() => result.current.checkout.updateOption('fulfillment', 'Pickup'));
    expect(result.current.checkout.showAddress).toBe(false);
    expect(result.current.checkout.showDistrict).toBe(false);
  });

  it('shows the catalog changes without asking for a seller or sending the order', async () => {
    vi.mocked(productService.getActive).mockResolvedValue([]);
    const { result } = renderCheckout();

    await act(() => result.current.checkout.placeOrder());

    expect(result.current.checkout.cartChanges).toEqual(['"Glyphosate 480" ya no está disponible y se quitó del carrito.']);
    expect(webSellerService.findSellerId).not.toHaveBeenCalled();
    expect(saleService.create).not.toHaveBeenCalled();
  });
});
