import { useNavigate } from 'react-router-dom';
import { ROUTES } from '../../shared/constants/routes';
import { useAuthStore } from '../../features/auth/store/authStore';
import { getCartItemCount, useCartStore } from '../../features/storefront/store/cartStore';
import StoreLayout from '../layouts/StoreLayout';
import { USER_ROLE } from '../../shared/constants/roles';

/** Composition root of the public store: connects session and cart to the layout. */
export default function StoreShell() {
  const { user, logout } = useAuthStore();
  const cartCount = useCartStore((state) => getCartItemCount(state.items));
  const navigate = useNavigate();

  /** Ends the session and leaves private screens; the cart is cleared by the session binding. */
  const handleLogout = () => {
    logout();
    navigate(ROUTES.home, { replace: true });
  };

  return (
    <StoreLayout
      session={user ? { isCustomer: user.role === USER_ROLE.customer } : null}
      cartCount={cartCount}
      onLogout={handleLogout}
    />
  );
}
