import { Link } from 'react-router-dom';
import FormField from '../../../shared/components/FormField';
import { getCategoryLabel } from '../../../shared/constants/productCategories';
import { ROUTES } from '../../../shared/constants/routes';
import { onValidOption } from '../../../shared/utils/formEvents';
import { formatCurrency } from '../../../shared/utils/format';
import { formatLocation } from '../../locations/hooks/useGeographicLocations';
import { getProductPrice } from '../../products/utils/productPresentation';
import { isPaymentMethod } from '../../sales/constants/saleOptions';
import { useCheckout } from '../hooks/useCheckout';
import { CHECKOUT_PAYMENT_METHODS, FULFILLMENT_OPTIONS } from '../utils/checkout';
import formStyles from '../../../shared/styles/Form.module.css';
import styles from './CheckoutPage.module.css';

/**
 * Cart and checkout screen. It only renders the state of useCheckout: the district catalog, whether the
 * address and district fields apply and the order flow all live in the hook.
 */
export default function CheckoutPage() {
  const {
    items, user, isCustomer, totals, updateQuantity, removeItem, placeOrder, isSubmitting, errorMessage, cartChanges,
    options, optionErrors, updateOption, locations, locationsError, showAddress, showDistrict,
  } = useCheckout();

  if (items.length === 0) {
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>Tu carrito</h1>
        <div className={styles.emptyState}>
          <h2>Tu carrito está vacío</h2>
          <p>Aún no has añadido ningún producto agroquímico a tu pedido.</p>
          <Link to={ROUTES.catalog} className={styles.btnContinue}>Explorar catálogo</Link>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Tu carrito</h1>

      <div className={styles.content}>
        <ul className={styles.cartItems} aria-label="Productos en el carrito">
          {items.map(({ product, quantity }) => {
            const price = getProductPrice(product) ?? 0;
            return (
              <li key={product.id} className={styles.cartItem}>
                <div className={styles.itemImage}>
                  {product.imageUrl
                    ? <img src={product.imageUrl} alt={product.name} className={styles.itemImg} />
                    : <span aria-hidden="true">📦</span>}
                </div>
                <div className={styles.itemDetails}>
                  <div className={styles.itemCategory}>
                    {product.categories.map(getCategoryLabel).join(', ')} • {product.brand}
                  </div>
                  <div className={styles.itemName}>{product.name}</div>
                  <div className={styles.itemPrice}>{formatCurrency(price)}</div>
                </div>
                <div className={styles.quantityControls} role="group" aria-label={`Cantidad de ${product.name}`}>
                  <button type="button" className={styles.btnQty} onClick={() => updateQuantity(product.id, quantity - 1)}
                    aria-label={`Quitar una unidad de ${product.name}`} disabled={isSubmitting}>-</button>
                  <span aria-live="polite">{quantity}</span>
                  <button type="button" className={styles.btnQty} onClick={() => updateQuantity(product.id, quantity + 1)}
                    aria-label={`Agregar una unidad de ${product.name}`} disabled={isSubmitting}>+</button>
                </div>
                <div className={styles.itemSubtotal}>{formatCurrency(price * quantity)}</div>
                <button type="button" className={styles.btnRemove} onClick={() => removeItem(product.id)}
                  aria-label={`Eliminar ${product.name} del carrito`} disabled={isSubmitting}>
                  <span aria-hidden="true">✕</span>
                </button>
              </li>
            );
          })}
        </ul>

        <aside className={styles.summary} aria-label="Resumen de orden">
          <h2 className={styles.summaryTitle}>Resumen de orden</h2>
          <div className={styles.summaryRow}><span>Subtotal</span><span>{formatCurrency(totals.subtotal)}</span></div>
          <div className={styles.summaryRow}><span>IGV (18%)</span><span>{formatCurrency(totals.igv)}</span></div>
          <hr className={styles.summaryDivider} />
          <div className={styles.summaryTotal}>
            <span className={styles.summaryTotalLabel}>Total</span>
            <span className={styles.summaryTotalValue}>{formatCurrency(totals.total)}</span>
          </div>

          {isCustomer && (
            <>
              <fieldset className={styles.optionsGroup}>
                <legend className={styles.summaryTitle}>Entrega</legend>
                {FULFILLMENT_OPTIONS.map((option) => (
                  <label key={option.value} className={formStyles.checkboxLabel}>
                    <input type="radio" name="fulfillment" value={option.value} checked={options.fulfillment === option.value}
                      onChange={() => updateOption('fulfillment', option.value)} disabled={isSubmitting} />
                    {option.label} <span className={formStyles.hint}>({option.hint})</span>
                  </label>
                ))}
                {showAddress && (
                  <>
                    <FormField label="Dirección de entrega" error={optionErrors.address}>
                      {(control) => (
                        <input {...control} className={formStyles.input} maxLength={400} value={options.address}
                          onChange={(event) => updateOption('address', event.target.value)} disabled={isSubmitting} />
                      )}
                    </FormField>
                    <FormField label="Referencia (opcional)">
                      {(control) => (
                        <input {...control} className={formStyles.input} maxLength={150} value={options.reference}
                          placeholder="Ej.: frente al mercado" onChange={(event) => updateOption('reference', event.target.value)}
                          disabled={isSubmitting} />
                      )}
                    </FormField>
                  </>
                )}
                {showDistrict && (
                  <FormField label="Distrito" error={optionErrors.ubigeoId ?? locationsError ?? undefined}>
                    {(control) => (
                      <select {...control} className={formStyles.input} value={options.ubigeoId ?? ''} disabled={isSubmitting}
                        onChange={(event) => updateOption('ubigeoId', Number(event.target.value) || null)}>
                        <option value="">Selecciona tu distrito</option>
                        {locations.map((location) => (
                          <option key={location.ubigeoId} value={location.ubigeoId}>{formatLocation(location)}</option>
                        ))}
                      </select>
                    )}
                  </FormField>
                )}
              </fieldset>
              <FormField label="Método de pago" hint="Coordinaremos el pago contigo; el pedido queda pendiente hasta recibirlo.">
                {(control) => (
                  <select {...control} className={formStyles.input} value={options.paymentMethod} disabled={isSubmitting}
                    onChange={onValidOption(isPaymentMethod, (method) => updateOption('paymentMethod', method))}>
                    {CHECKOUT_PAYMENT_METHODS.map((method) => <option key={method.value} value={method.value}>{method.label}</option>)}
                  </select>
                )}
              </FormField>
            </>
          )}

          {!user && <div className={styles.authWarning}>Debes iniciar sesión como cliente para completar la compra.</div>}
          {user && !isCustomer && (
            <div className={styles.authWarning}>Solo las cuentas de cliente pueden realizar compras en la tienda.</div>
          )}
          {errorMessage && <div className={styles.authWarning} role="alert">No se pudo procesar la compra: {errorMessage}</div>}
          {cartChanges.length > 0 && (
            <div className={styles.authWarning} role="alert">
              <p>Tu carrito se actualizó con el catálogo vigente. Revísalo y confirma de nuevo:</p>
              <ul>
                {cartChanges.map((change) => <li key={change}>{change}</li>)}
              </ul>
            </div>
          )}

          <button type="button" className={styles.btnCheckout} onClick={() => void placeOrder()}
            disabled={isSubmitting || (Boolean(user) && !isCustomer)}>
            {isSubmitting
              ? 'Procesando orden...'
              : !user ? 'Inicia sesión para pagar' : isCustomer ? 'Confirmar pedido' : 'Disponible solo para clientes'}
          </button>
        </aside>
      </div>
    </div>
  );
}
