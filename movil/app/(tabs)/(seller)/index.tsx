import React, { useEffect, useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  AppButton,
  AppHeader,
  AppInput,
  ChipGroup,
  InlineAlert,
  type ChipOption,
} from '@/components/common';
import { COLORS } from '@/constants/colors';
import { PAYMENT_METHOD_LABELS, SALES_CHANNEL_LABELS, VOUCHER_TYPE_LABELS } from '@/constants/labels';
import { FONT_SIZE, FONT_WEIGHT, LIST_BOTTOM_PADDING, SPACING } from '@/constants/theme';
import { CartList } from '@/features/sales/components/cart-list';
import { CustomerPicker } from '@/features/sales/components/customer-picker';
import { FormSection } from '@/features/sales/components/form-section';
import { ProductPicker } from '@/features/sales/components/product-picker';
import { useCreateSale } from '@/features/sales/hooks/use-create-sale';
import {
  addToCart,
  calculateDraftTotals,
  changeQuantity,
  removeLine,
  resolveVoucherType,
  validateSaleDraft,
  type CartLine,
  type SaleDraftErrors,
} from '@/features/sales/utils/sale-draft';
import { loadSaleDraft, saveSaleDraft } from '@/features/sales/utils/sale-draft-storage';
import { useAuthStore } from '@/store/auth.store';
import type { Person } from '@/types/person.types';
import { PAYMENT_METHODS, SALES_CHANNELS, type PaymentMethod, type Sale, type SalesChannel } from '@/types/sale.types';
import { nowAsBusinessDateTime } from '@/utils/date';
import { formatCurrency } from '@/utils/format';

const ACCENT = COLORS.seller;

const PAYMENT_OPTIONS: ChipOption<PaymentMethod>[] = PAYMENT_METHODS.map((method) => ({
  value: method,
  label: PAYMENT_METHOD_LABELS[method],
  color: ACCENT,
}));

const CHANNEL_OPTIONS: ChipOption<SalesChannel>[] = SALES_CHANNELS.map((channel) => ({
  value: channel,
  label: SALES_CHANNEL_LABELS[channel],
  color: ACCENT,
}));

export default function NewSaleScreen() {
  const sellerId = useAuthStore((state) => state.userId);
  // On web an F5 remounts the screen; the draft kept for this tab brings the cart back (null on native).
  const [restored] = useState(() => loadSaleDraft(sellerId));
  const [showRestored, setShowRestored] = useState(restored !== null);
  const [lines, setLines] = useState<CartLine[]>(restored?.lines ?? []);
  const [customer, setCustomer] = useState<Person | null>(restored?.customer ?? null);
  const [saleDate, setSaleDate] = useState(() => restored?.saleDate || nowAsBusinessDateTime().slice(0, 10));
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(restored?.paymentMethod ?? 'Cash');
  const [salesChannel, setSalesChannel] = useState<SalesChannel>(restored?.salesChannel ?? 'Store');
  const [discount, setDiscount] = useState(restored?.discount ?? '');
  const [notes, setNotes] = useState(restored?.notes ?? '');
  const [errors, setErrors] = useState<SaleDraftErrors>({});
  const [lastSale, setLastSale] = useState<Sale | null>(null);
  const { createSale, pending, error, clearError } = useCreateSale();

  const totals = useMemo(() => calculateDraftTotals({ lines, discount }), [lines, discount]);

  useEffect(() => {
    saveSaleDraft(sellerId, { lines, customer, saleDate, paymentMethod, salesChannel, discount, notes });
  }, [sellerId, lines, customer, saleDate, paymentMethod, salesChannel, discount, notes]);

  const resetDraft = () => {
    setLines([]);
    setCustomer(null);
    setSaleDate(nowAsBusinessDateTime().slice(0, 10));
    setDiscount('');
    setNotes('');
    setErrors({});
    setShowRestored(false);
  };

  const handleConfirm = async () => {
    const draft = { lines, customer, saleDate, sellerId, paymentMethod, salesChannel, discount, notes };
    const draftErrors = validateSaleDraft(draft);
    setErrors(draftErrors);
    if (Object.values(draftErrors).some(Boolean) || !customer) return;
    const sale = await createSale({ ...draft, customer });
    if (!sale) return;
    setLastSale(sale);
    resetDraft();
  };

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <AppHeader title="Nueva venta" />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {lastSale ? (
          <View style={styles.success} accessibilityRole="alert" accessibilityLiveRegion="polite">
            <Text style={styles.successTitle}>Venta {lastSale.invoiceNumber} registrada</Text>
            <Text style={styles.successText}>Total: {formatCurrency(lastSale.total)}. Queda pendiente de pago.</Text>
            <AppButton label="Entendido" variant="outline" onPress={() => setLastSale(null)} />
          </View>
        ) : null}

        {showRestored ? (
          <View style={styles.restored} accessibilityRole="alert" accessibilityLiveRegion="polite">
            <Text style={styles.restoredText}>
              Recuperamos la venta que tenías en curso. El stock se vuelve a validar al confirmar.
            </Text>
            <View style={styles.restoredActions}>
              <AppButton label="Continuar" variant="outline" onPress={() => setShowRestored(false)} style={styles.restoredButton} />
              <AppButton label="Descartar" variant="danger" onPress={resetDraft} disabled={pending} style={styles.restoredButton} />
            </View>
          </View>
        ) : null}

        <FormSection title="1. Producto" icon="leaf-outline" color={ACCENT} error={errors.lines}>
          <ProductPicker
            accentColor={ACCENT}
            onPick={(product, presentation) => {
              if (pending) return;
              setLines((current) => addToCart(current, product, presentation));
              setErrors((current) => ({ ...current, lines: undefined }));
            }}
          />
          {lines.length > 0 ? (
            <CartList
              lines={lines}
              onChangeQuantity={(key, delta) => setLines((current) => changeQuantity(current, key, delta))}
              onRemove={(key) => setLines((current) => removeLine(current, key))}
              disabled={pending}
            />
          ) : null}
        </FormSection>

        <FormSection title="2. Cliente" icon="person-outline" color={ACCENT} error={errors.customer}>
          <CustomerPicker
            accentColor={ACCENT}
            selected={customer}
            onChange={(selected) => {
              if (pending) return;
              setCustomer(selected);
              setErrors((current) => ({ ...current, customer: undefined }));
            }}
          />
        </FormSection>

        <FormSection title="3. Datos y pago" icon="card-outline" color={ACCENT}>
          <AppInput
            label="Fecha de la venta (yyyy-MM-dd)"
            value={saleDate}
            onChangeText={(value) => {
              setSaleDate(value);
              setErrors((current) => ({ ...current, saleDate: undefined }));
            }}
            error={errors.saleDate}
            placeholder="yyyy-MM-dd"
            maxLength={10}
            editable={!pending}
          />
          <Text style={styles.fieldLabel}>Método de pago</Text>
          <ChipGroup label="Método de pago" options={PAYMENT_OPTIONS} value={paymentMethod} onChange={setPaymentMethod} disabled={pending} />
          <Text style={styles.fieldLabel}>Canal de venta</Text>
          <ChipGroup label="Canal de venta" options={CHANNEL_OPTIONS} value={salesChannel} onChange={setSalesChannel} disabled={pending} />
          <AppInput
            label="Descuento (S/)"
            value={discount}
            onChangeText={(value) => {
              setDiscount(value);
              setErrors((current) => ({ ...current, discount: undefined }));
            }}
            error={errors.discount}
            keyboardType="decimal-pad"
            placeholder="0.00"
            editable={!pending}
          />
          <AppInput
            label="Notas (opcional)"
            value={notes}
            onChangeText={setNotes}
            placeholder="Observaciones"
            autoCapitalize="sentences"
            multiline
            editable={!pending}
          />
        </FormSection>

        {lines.length > 0 ? (
          <FormSection title="Resumen" icon="calculator-outline" color={ACCENT}>
            <TotalRow label="Subtotal" value={formatCurrency(totals.subtotal)} />
            <TotalRow label="Descuento" value={`- ${formatCurrency(totals.discount)}`} />
            <TotalRow label="IGV (18%)" value={formatCurrency(totals.igv)} />
            <TotalRow label="Total" value={formatCurrency(totals.total)} emphasized />
            {customer ? <TotalRow label="Comprobante" value={VOUCHER_TYPE_LABELS[resolveVoucherType(customer.documentType)]} /> : null}
          </FormSection>
        ) : null}

        <View style={styles.confirm}>
          <InlineAlert message={errors.seller ?? error} onDismiss={clearError} />
          <AppButton label="Confirmar venta" icon="checkmark-circle-outline" onPress={handleConfirm} loading={pending} style={styles.confirmButton} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function TotalRow({ label, value, emphasized = false }: { label: string; value: string; emphasized?: boolean }) {
  return (
    <View style={styles.totalRow} accessible accessibilityLabel={`${label}: ${value}`}>
      <Text style={[styles.totalLabel, emphasized && styles.totalEmphasized]}>{label}</Text>
      <Text style={[styles.totalValue, emphasized && styles.totalEmphasized]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  content: { paddingBottom: LIST_BOTTOM_PADDING },
  fieldLabel: { fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.semibold, color: COLORS.textSecondary },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between' },
  totalLabel: { fontSize: FONT_SIZE.md, color: COLORS.textSecondary },
  totalValue: { fontSize: FONT_SIZE.md, color: COLORS.textPrimary, fontWeight: FONT_WEIGHT.semibold },
  totalEmphasized: { fontSize: FONT_SIZE.lg, fontWeight: FONT_WEIGHT.extrabold, color: COLORS.seller },
  confirm: { padding: SPACING.md },
  confirmButton: { marginTop: SPACING.sm },
  success: {
    margin: SPACING.md,
    padding: SPACING.md,
    gap: SPACING.sm,
    borderRadius: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.success,
    backgroundColor: COLORS.successSoft,
  },
  restored: {
    margin: SPACING.md,
    padding: SPACING.md,
    gap: SPACING.sm,
    borderRadius: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.info,
    backgroundColor: COLORS.surface,
  },
  restoredText: { fontSize: FONT_SIZE.md, color: COLORS.textPrimary },
  restoredActions: { flexDirection: 'row', gap: SPACING.sm },
  restoredButton: { flex: 1 },
  successTitle: { fontSize: FONT_SIZE.lg, fontWeight: FONT_WEIGHT.bold, color: COLORS.textPrimary },
  successText: { fontSize: FONT_SIZE.md, color: COLORS.textSecondary },
});
