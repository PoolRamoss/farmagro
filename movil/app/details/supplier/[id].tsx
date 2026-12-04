import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Redirect, useLocalSearchParams } from 'expo-router';
import {
  AppButton,
  AppHeader,
  ErrorState,
  InfoCard,
  InfoRow,
  InlineAlert,
  LoadingState,
  StatusBadge,
} from '@/components/common';
import { COLORS } from '@/constants/colors';
import { DETAIL_EDIT_ROLES, DETAIL_ID_PATTERNS, DETAIL_ROUTE_ROLES, ROLE_HOME_ROUTES } from '@/constants/routes';
import { ACTIVE_STATUS_LABELS, getCategoryLabel } from '@/constants/labels';
import { FONT_SIZE, FONT_WEIGHT, RADIUS, SPACING } from '@/constants/theme';
import { SupplierContactActions } from '@/features/suppliers/components/supplier-contact-actions';
import { SupplierForm } from '@/features/suppliers/components/supplier-form';
import { useSupplier } from '@/features/suppliers/hooks/use-supplier';
import { useSupplierMutations } from '@/features/suppliers/hooks/use-supplier-mutations';
import { useBackNavigation } from '@/hooks/use-back-navigation';
import { useAuthStore } from '@/store/auth.store';
import type { SupplierRequest } from '@/types/supplier.types';
import { getInitials } from '@/utils/format';
import { canAccess } from '@/utils/route-access';
import { readIdParam } from '@/utils/route-params';

export default function SupplierDetailScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const supplierId = readIdParam(params.id, DETAIL_ID_PATTERNS.supplier);
  const role = useAuthStore((state) => state.role);
  const goBack = useBackNavigation();
  const [editing, setEditing] = useState(false);
  const { data: supplier, loading, error, refetch } = useSupplier(supplierId ?? '');
  const { save, statusToggle } = useSupplierMutations(refetch);

  const handleUpdate = useCallback(
    async (payload: SupplierRequest) => {
      if (supplierId) await save(payload, supplierId);
    },
    [supplierId, save],
  );

  if (role && !canAccess(role, DETAIL_ROUTE_ROLES.supplier)) return <Redirect href={ROLE_HOME_ROUTES[role]} />;
  const canEdit = canAccess(role, DETAIL_EDIT_ROLES.supplier);

  return (
    <View style={styles.root}>
      <AppHeader
        title="Proveedor"
        onBackPress={goBack}
        actions={canEdit && supplier ? [{ icon: 'create-outline', accessibilityLabel: 'Editar proveedor', onPress: () => setEditing(true) }] : []}
      />
      {!supplierId ? <ErrorState message="El enlace del proveedor no es válido." onRetry={goBack} retryLabel="Volver" /> : null}
      {supplierId && loading ? <LoadingState message="Cargando proveedor..." /> : null}
      {supplierId && !loading && error ? <ErrorState message={error} onRetry={refetch} /> : null}
      {supplierId && !loading && !error && supplier ? (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.hero}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{getInitials(supplier.businessName)}</Text>
            </View>
            <Text style={styles.name} accessibilityRole="header">
              {supplier.businessName}
            </Text>
            <StatusBadge
              label={supplier.active ? ACTIVE_STATUS_LABELS.active : ACTIVE_STATUS_LABELS.inactive}
              color={supplier.active ? COLORS.success : COLORS.inactive}
            />
          </View>

          <InfoCard title="Datos del proveedor">
            <InfoRow icon="card-outline" label="Documento" value={`${supplier.documentType} · ${supplier.documentNumber}`} />
            <InfoRow icon="person-outline" label="Contacto" value={supplier.contactName} />
            <InfoRow icon="call-outline" label="Teléfono" value={supplier.phone} />
            <InfoRow icon="mail-outline" label="Correo" value={supplier.email} />
            <InfoRow icon="location-outline" label="Dirección" value={supplier.address} />
            <InfoRow icon="map-outline" label="Ubigeo" value={supplier.ubigeoId ? String(supplier.ubigeoId) : undefined} />
            <InfoRow icon="pricetags-outline" label="Categorías" value={supplier.productCategories.map(getCategoryLabel).join(', ')} />
          </InfoCard>

          <SupplierContactActions supplier={supplier} />

          {canEdit ? (
            <View style={styles.actions}>
              <InlineAlert message={statusToggle.error} onDismiss={statusToggle.clearError} />
              <AppButton label="Editar proveedor" icon="create-outline" onPress={() => setEditing(true)} />
              <AppButton
                label={supplier.active ? 'Desactivar' : 'Restaurar'}
                icon={supplier.active ? 'ban-outline' : 'refresh-outline'}
                variant={supplier.active ? 'danger' : 'outline'}
                onPress={() => statusToggle.requestToggle(supplier)}
                loading={statusToggle.pending}
              />
            </View>
          ) : null}
        </ScrollView>
      ) : null}

      {editing && supplier ? (
        <SupplierForm key={supplier.id} visible supplier={supplier} onClose={() => setEditing(false)} onSubmit={handleUpdate} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  content: { paddingBottom: SPACING.xxl },
  hero: { alignItems: 'center', gap: SPACING.sm, paddingVertical: SPACING.lg, paddingHorizontal: SPACING.md },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.primarySoft,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: { fontSize: FONT_SIZE.hero, fontWeight: FONT_WEIGHT.extrabold, color: COLORS.primary },
  name: { fontSize: FONT_SIZE.xl, fontWeight: FONT_WEIGHT.extrabold, color: COLORS.textPrimary, textAlign: 'center' },
  actions: { padding: SPACING.md, gap: SPACING.sm },
});
