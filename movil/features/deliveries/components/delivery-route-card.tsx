import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppButton, StatusBadge } from '@/components/common';
import { COLORS, DELIVERY_STATUS_COLORS, withAlpha } from '@/constants/colors';
import { DELIVERY_STATUS_LABELS, DELIVERY_TYPE_LABELS } from '@/constants/labels';
import { FONT_SIZE, FONT_WEIGHT, RADIUS, SHADOW, SPACING } from '@/constants/theme';
import type { Delivery, DeliveryStatus } from '@/types/delivery.types';
import type { DeliveryAction } from '../hooks/use-delivery-actions';
import { formatDateTime } from '@/utils/format';

const TIMELINE: readonly DeliveryStatus[] = ['PENDING', 'ON_THE_WAY', 'DELIVERED'];

interface DeliveryRouteCardProps {
  delivery: Delivery;
  onAction: (delivery: Delivery, action: DeliveryAction) => void;
  onOpenMap: (address: string) => void;
  disabled: boolean;
}

/** Field card for couriers: big address, status timeline and the next action. */
export function DeliveryRouteCard({ delivery, onAction, onOpenMap, disabled }: DeliveryRouteCardProps) {
  const statusColor = DELIVERY_STATUS_COLORS[delivery.status];
  const currentStep = TIMELINE.indexOf(delivery.status);

  return (
    <View style={[styles.card, delivery.status === 'ON_THE_WAY' && { borderColor: statusColor, borderWidth: 2 }]}>
      <View style={styles.header}>
        <View style={[styles.icon, { backgroundColor: withAlpha(statusColor, '18') }]}>
          <Ionicons name="bicycle-outline" size={22} color={statusColor} />
        </View>
        <View style={styles.headerInfo}>
          <Text style={styles.title}>Entrega #{delivery.id}</Text>
          <Text style={styles.subtitle}>
            {DELIVERY_TYPE_LABELS[delivery.deliveryType]} · Venta #{delivery.saleId}
          </Text>
        </View>
        <StatusBadge label={DELIVERY_STATUS_LABELS[delivery.status]} color={statusColor} size="sm" />
      </View>

      {delivery.deliveryAddress ? (
        <TouchableOpacity
          style={styles.address}
          onPress={() => onOpenMap(delivery.deliveryAddress ?? '')}
          accessibilityRole="link"
          accessibilityLabel={`Dirección: ${delivery.deliveryAddress}`}
          accessibilityHint="Abre la dirección en el mapa"
        >
          <Ionicons name="location" size={18} color={COLORS.courier} />
          <Text style={styles.addressText}>{delivery.deliveryAddress}</Text>
          <Ionicons name="map-outline" size={18} color={COLORS.courier} />
        </TouchableOpacity>
      ) : null}

      <View style={styles.meta}>
        {delivery.reference ? <Text style={styles.metaText}>Referencia: {delivery.reference}</Text> : null}
        <Text style={styles.metaText}>Programada: {formatDateTime(delivery.scheduledDate)}</Text>
        {delivery.notes ? <Text style={styles.metaText}>Notas: {delivery.notes}</Text> : null}
      </View>

      <View style={styles.timeline} accessibilityLabel={`Progreso: ${DELIVERY_STATUS_LABELS[delivery.status]}`}>
        {TIMELINE.map((step, index) => {
          const done = index <= currentStep;
          const color = DELIVERY_STATUS_COLORS[step];
          return (
            <View key={step} style={styles.timelineStep}>
              <View style={[styles.timelineDot, done && { backgroundColor: color, borderColor: color }]}>
                {done ? <Ionicons name="checkmark" size={10} color={COLORS.white} /> : null}
              </View>
              <Text style={[styles.timelineLabel, done && { color, fontWeight: FONT_WEIGHT.bold }]}>{DELIVERY_STATUS_LABELS[step]}</Text>
            </View>
          );
        })}
      </View>

      <View style={styles.actions}>
        {delivery.status === 'PENDING' ? (
          <AppButton label="Salir a ruta" icon="bicycle-outline" onPress={() => onAction(delivery, 'start')} disabled={disabled} style={styles.primaryAction} />
        ) : null}
        {delivery.status === 'ON_THE_WAY' ? (
          <AppButton
            label="Marcar entregado"
            icon="checkmark-circle-outline"
            onPress={() => onAction(delivery, 'complete')}
            disabled={disabled}
            style={styles.primaryAction}
          />
        ) : null}
        <AppButton label="Cancelar" variant="danger" onPress={() => onAction(delivery, 'cancel')} disabled={disabled} style={styles.secondaryAction} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.md,
    gap: SPACING.sm,
    ...SHADOW.sm,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  icon: { width: 44, height: 44, borderRadius: RADIUS.md, justifyContent: 'center', alignItems: 'center' },
  headerInfo: { flex: 1 },
  title: { fontSize: FONT_SIZE.lg, fontWeight: FONT_WEIGHT.bold, color: COLORS.textPrimary },
  subtitle: { fontSize: FONT_SIZE.sm, color: COLORS.textMuted },
  address: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    minHeight: 48,
    padding: SPACING.sm,
    borderRadius: RADIUS.md,
    backgroundColor: withAlpha(COLORS.courier, '10'),
  },
  addressText: { flex: 1, fontSize: FONT_SIZE.md, fontWeight: FONT_WEIGHT.semibold, color: COLORS.textPrimary },
  meta: { gap: 2 },
  metaText: { fontSize: FONT_SIZE.sm, color: COLORS.textSecondary },
  timeline: { flexDirection: 'row', justifyContent: 'space-between' },
  timelineStep: { alignItems: 'center', gap: SPACING.xs, flex: 1 },
  timelineDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  timelineLabel: { fontSize: FONT_SIZE.xs, color: COLORS.textMuted, textAlign: 'center' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  primaryAction: { flexGrow: 2, flexBasis: 160 },
  secondaryAction: { flexGrow: 1, flexBasis: 110 },
});
