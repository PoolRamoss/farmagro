import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import StatusBadge from '../../../shared/components/StatusBadge';
import { DOCUMENT_TYPE_LABELS } from '../../../shared/constants/documents';
import { ROUTES } from '../../../shared/constants/routes';
import { TRANSACTION_STATUS_CONFIG } from '../../../shared/constants/transactionStatus';
import { formatCurrency, formatDate, formatDateTime } from '../../../shared/utils/format';
import { DELIVERY_STATUS_CONFIG, DELIVERY_TYPE_CONFIG } from '../../deliveries/constants/deliveryOptions';
import { DELIVERY_STATUS, DELIVERY_TYPE } from '../../deliveries/types/delivery.types';
import { useAuthStore } from '../../auth/store/authStore';
import type { AuthUser } from '../../auth/types/auth.types';
import { getChannelLabel, getPaymentMethodLabel } from '../../sales/constants/saleOptions';
import { useCustomerOrders } from '../hooks/useCustomerOrders';
import { useProductNames } from '../hooks/useProductNames';
import { readCheckoutNavigationState } from '../utils/checkout';
import { canCustomerCancel, describeOrderItems } from '../utils/orders';
import styles from './AccountPage.module.css';

type AccountTab = 'orders' | 'profile';

/**
 * Hooks in a stable order: the page calls a single hook (the session) and only then may return early.
 * Every other hook lives in `CustomerAccount`, which always renders with a user, so its hooks run in the
 * same order on every render.
 */
export default function AccountPage() {
  const user = useAuthStore((state) => state.user);
  if (!user) return null;
  return <CustomerAccount user={user} />;
}

function CustomerAccount({ user }: { user: AuthUser }) {
  const location = useLocation();
  const { placedOrder } = readCheckoutNavigationState(location.state);
  const [activeTab, setActiveTab] = useState<AccountTab>('orders');
  const { orders, cancelOrder, isCancelling, cancelError, cancelNotice } = useCustomerOrders(user.id);
  const { productName, isLoading: productNamesLoading } = useProductNames();

  const renderOrders = () => {
    if (orders.status === 'loading') return <div className={styles.stateMessage} role="status">Cargando tus pedidos...</div>;
    if (orders.status === 'error') {
      return (
        <div className={styles.errorMessage} role="alert">
          No pudimos cargar tus pedidos: {orders.error}{' '}
          <button type="button" className={styles.secondaryButton} onClick={orders.reload}>Reintentar</button>
        </div>
      );
    }
    if (orders.data.length === 0) {
      return (
        <div className={styles.stateMessage}>
          <p>Aún no tienes pedidos registrados en tu cuenta.</p>
          <Link to={ROUTES.catalog} className={styles.primaryLink}>Explorar catálogo</Link>
        </div>
      );
    }
    return orders.data.map((entry) => {
      const { order, delivery } = entry;
      return (
      <article key={order.idSale} className={styles.orderCard}>
        <div className={styles.orderHeader}>
          <div>
            <h3 className={styles.orderId}>Comprobante {order.invoiceNumber}</h3>
            <div className={styles.orderDate}>{formatDate(order.saleDate)}</div>
          </div>
          <StatusBadge appearance={TRANSACTION_STATUS_CONFIG[order.status]} />
        </div>
        <div className={styles.orderMeta}>
          Canal: {getChannelLabel(order.salesChannel)} · Pago: {getPaymentMethodLabel(order.paymentMethod)}
          {order.details.length > 0 && !productNamesLoading && (
            <div>Productos: {describeOrderItems(order.details, productName)}</div>
          )}
        </div>
        {delivery && (
          <div className={styles.orderMeta}>
            {DELIVERY_TYPE_CONFIG[delivery.deliveryType].icon} {delivery.deliveryType === DELIVERY_TYPE.pickup ? 'Recojo en tienda' : 'Entrega a domicilio'}
            {' · '}<StatusBadge appearance={DELIVERY_STATUS_CONFIG[delivery.status]} />
            {delivery.status !== DELIVERY_STATUS.cancelled && delivery.scheduledDate && ` · Programada: ${formatDateTime(delivery.scheduledDate)}`}
            {delivery.deliveryAddress && <div>Dirección: {delivery.deliveryAddress}</div>}
          </div>
        )}
        <div className={styles.orderTotal}>Total: {formatCurrency(order.total)}</div>
        {canCustomerCancel(entry) && (
          <button type="button" className={styles.secondaryButton} disabled={isCancelling} onClick={() => void cancelOrder(entry)}>
            Cancelar pedido
          </button>
        )}
      </article>
      );
    });
  };

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.title}>Mi cuenta</h1>
        <p className={styles.subtitle}>Hola, {user.firstNames} — Revisa tus compras y datos personales.</p>
      </div>

      {placedOrder && (
        <div className={styles.successMessage} role="status">
          ¡Pedido {placedOrder} registrado con éxito! Puedes seguir su entrega aquí; te contactaremos para confirmar el pago.
        </div>
      )}

      <div className={styles.layout}>
        <nav className={styles.sidebar} aria-label="Secciones de mi cuenta">
          <button type="button" aria-pressed={activeTab === 'orders'}
            className={`${styles.menuItem} ${activeTab === 'orders' ? styles.menuItemActive : ''}`}
            onClick={() => setActiveTab('orders')}>
            Mis pedidos
          </button>
          <button type="button" aria-pressed={activeTab === 'profile'}
            className={`${styles.menuItem} ${activeTab === 'profile' ? styles.menuItemActive : ''}`}
            onClick={() => setActiveTab('profile')}>
            Datos personales
          </button>
        </nav>

        <section className={styles.content}>
          {activeTab === 'orders' ? (
            <>
              <h2 className={styles.sectionTitle}>Historial de compras</h2>
              {cancelError && <div className={styles.errorMessage} role="alert">No se pudo cancelar el pedido: {cancelError}</div>}
              {cancelNotice && <div className={styles.successMessage} role="status">{cancelNotice}</div>}
              {renderOrders()}
            </>
          ) : (
            <>
              <h2 className={styles.sectionTitle}>Datos personales</h2>
              <dl className={styles.profileList}>
                <dt>Nombres</dt><dd>{user.firstNames}</dd>
                <dt>Apellidos</dt><dd>{user.lastNames || '—'}</dd>
                <dt>Documento</dt>
                <dd>{user.documentType ? `${DOCUMENT_TYPE_LABELS[user.documentType]} ${user.documentNumber ?? ''}` : '—'}</dd>
                <dt>Correo electrónico</dt><dd>{user.email}</dd>
                <dt>Teléfono</dt><dd>{user.phone ?? '—'}</dd>
                <dt>Dirección de envío</dt><dd>{user.customer?.address ?? '—'}</dd>
              </dl>
              <p className={styles.profileHint}>Para actualizar tus datos comunícate con nuestro equipo de atención.</p>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
