import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ANALYTICS_ROUTES, ROUTES } from '../shared/constants/routes';
import { USER_ROLE, STAFF_ROLES } from '../shared/constants/roles';
import AnalyticsPage from '../features/analytics/pages/AnalyticsPage';
import DeliveriesTab from '../features/analytics/pages/tabs/DeliveriesTab';
import OverviewTab from '../features/analytics/pages/tabs/OverviewTab';
import PersonsTab from '../features/analytics/pages/tabs/PersonsTab';
import ProductsTab from '../features/analytics/pages/tabs/ProductsTab';
import SalesPurchasesTab from '../features/analytics/pages/tabs/SalesPurchasesTab';
import SuppliersTab from '../features/analytics/pages/tabs/SuppliersTab';
import ProtectedRoute from '../features/auth/components/ProtectedRoute';
import LoginPage from '../features/auth/pages/LoginPage';
import RegisterPage from '../features/auth/pages/RegisterPage';
import { useAuthStore } from '../features/auth/store/authStore';
import DashboardPage from '../features/dashboard/pages/DashboardPage';
import DeliveriesPage from '../features/deliveries/pages/DeliveriesPage';
import InventoryPage from '../features/inventory/pages/InventoryPage';
import PersonsPage from '../features/persons/pages/PersonsPage';
import ProductsPage from '../features/products/pages/ProductsPage';
import PurchasesPage from '../features/purchases/pages/PurchasesPage';
import SalesPage from '../features/sales/pages/SalesPage';
import AccountPage from '../features/storefront/pages/AccountPage';
import CatalogPage from '../features/storefront/pages/CatalogPage';
import CheckoutPage from '../features/storefront/pages/CheckoutPage';
import HomePage from '../features/storefront/pages/HomePage';
import { bindCartToSession } from '../features/storefront/store/cartStore';
import SuppliersPage from '../features/suppliers/pages/SuppliersPage';
import AdminShell from './shells/AdminShell';
import StoreShell from './shells/StoreShell';
import { ROUTER_FUTURE_FLAGS } from './routerConfig';

function AppRoutes() {
  const loadSession = useAuthStore((state) => state.loadSession);

  // Restores the persisted session once and keeps the cart tied to it.
  useEffect(() => {
    loadSession();
    return bindCartToSession();
  }, [loadSession]);

  return (
    <Routes>
      <Route element={<StoreShell />}>
        <Route path={ROUTES.home} element={<HomePage />} />
        <Route path={ROUTES.catalog} element={<CatalogPage />} />
        <Route element={<ProtectedRoute allowedRoles={[USER_ROLE.customer]} />}>
          <Route path={ROUTES.checkout} element={<CheckoutPage />} />
          <Route path={ROUTES.account} element={<AccountPage />} />
        </Route>
      </Route>

      <Route path={ROUTES.login} element={<LoginPage />} />
      <Route path={ROUTES.register} element={<RegisterPage />} />

      <Route element={<ProtectedRoute allowedRoles={STAFF_ROLES} />}>
        <Route element={<AdminShell />}>
          <Route path={ROUTES.dashboard} element={<DashboardPage />} />
          <Route element={<ProtectedRoute allowedRoles={[USER_ROLE.admin]} />}>
            <Route path={ROUTES.persons} element={<PersonsPage />} />
            <Route path={ROUTES.analytics} element={<AnalyticsPage />}>
              <Route index element={<Navigate to={ANALYTICS_ROUTES.overview} replace />} />
              <Route path={ANALYTICS_ROUTES.overview} element={<OverviewTab />} />
              <Route path={ANALYTICS_ROUTES.persons} element={<PersonsTab />} />
              <Route path={ANALYTICS_ROUTES.suppliers} element={<SuppliersTab />} />
              <Route path={ANALYTICS_ROUTES.salesPurchases} element={<SalesPurchasesTab />} />
              <Route path={ANALYTICS_ROUTES.products} element={<ProductsTab />} />
              <Route path={ANALYTICS_ROUTES.deliveries} element={<DeliveriesTab />} />
            </Route>
          </Route>
          <Route element={<ProtectedRoute allowedRoles={[USER_ROLE.admin, USER_ROLE.seller]} />}>
            <Route path={ROUTES.products} element={<ProductsPage />} />
            <Route path={ROUTES.sales} element={<SalesPage />} />
          </Route>
          <Route element={<ProtectedRoute allowedRoles={[USER_ROLE.admin, USER_ROLE.warehouse]} />}>
            <Route path={ROUTES.suppliers} element={<SuppliersPage />} />
            <Route path={ROUTES.purchases} element={<PurchasesPage />} />
            <Route path={ROUTES.inventory} element={<InventoryPage />} />
          </Route>
          <Route element={<ProtectedRoute allowedRoles={[USER_ROLE.admin, USER_ROLE.courier]} />}>
            <Route path={ROUTES.deliveries} element={<DeliveriesPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to={ROUTES.home} replace />} />
    </Routes>
  );
}

export default function AppRouter() {
  return (
    <BrowserRouter future={ROUTER_FUTURE_FLAGS}>
      <AppRoutes />
    </BrowserRouter>
  );
}
