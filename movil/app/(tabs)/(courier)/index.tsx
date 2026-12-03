import React, { useCallback, useMemo, useState } from 'react';
import { FlatList, Linking, RefreshControl, StyleSheet, View } from 'react-native';
import { AppHeader, EmptyState, ErrorState, InlineAlert, LoadingState, SummaryCard } from '@/components/common';
import { COLORS } from '@/constants/colors';
import { LIST_BOTTOM_PADDING, SPACING } from '@/constants/theme';
import { DeliveryRouteCard } from '@/features/deliveries/components/delivery-route-card';
import { useDeliveryActions } from '@/features/deliveries/hooks/use-delivery-actions';
import { useDeliveriesByStatus } from '@/features/deliveries/hooks/use-deliveries';
import type { DeliveryStatus } from '@/types/delivery.types';
import { pluralize } from '@/utils/search';

const ACCENT = COLORS.courier;
/** Deliveries already on the road are listed first. */
const ACTIVE_STATUSES: readonly DeliveryStatus[] = ['ON_THE_WAY', 'PENDING'];
const MAPS_SEARCH_URL = 'https://maps.google.com/?q=';

export default function CourierDeliveriesScreen() {
  const { data: deliveries, loading, error, refreshing, refetch, refresh } = useDeliveriesByStatus(ACTIVE_STATUSES);
  const { requestAction, pending, error: actionError, clearError } = useDeliveryActions(refetch);
  const [mapError, setMapError] = useState<string | null>(null);

  const onTheWayCount = useMemo(() => deliveries.filter((delivery) => delivery.status === 'ON_THE_WAY').length, [deliveries]);

  const openMap = useCallback(
    (address: string) => {
      setMapError(null);
      Linking.openURL(`${MAPS_SEARCH_URL}${encodeURIComponent(address)}`).catch(() => {
        setMapError('No se pudo abrir la aplicación de mapas.');
      });
    },
    [],
  );

  return (
    <View style={styles.root}>
      <AppHeader title="Mis entregas" subtitle={pluralize(deliveries.length, 'entrega activa', 'entregas activas')} />
      <View style={styles.summary}>
        <SummaryCard icon="list-outline" color={COLORS.textMuted} label="Total" value={String(deliveries.length)} />
        <SummaryCard icon="bicycle-outline" color={COLORS.info} label="En camino" value={String(onTheWayCount)} />
        <SummaryCard icon="time-outline" color={COLORS.warning} label="Pendientes" value={String(deliveries.length - onTheWayCount)} />
      </View>
      <InlineAlert message={actionError} onDismiss={clearError} />
      <InlineAlert message={mapError} onDismiss={() => setMapError(null)} />
      {loading ? <LoadingState message="Cargando entregas..." color={ACCENT} /> : null}
      {!loading && error ? <ErrorState message={error} onRetry={refetch} /> : null}
      {!loading && !error ? (
        <FlatList
          data={deliveries}
          keyExtractor={(delivery) => String(delivery.id)}
          renderItem={({ item }) => <DeliveryRouteCard delivery={item} onAction={requestAction} onOpenMap={openMap} disabled={pending} />}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[ACCENT]} />}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <EmptyState icon="bicycle-outline" title="Sin entregas asignadas" subtitle="No tienes entregas pendientes ni en camino." />
          }
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  summary: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm, padding: SPACING.md },
  list: { padding: SPACING.md, gap: SPACING.md, paddingBottom: LIST_BOTTOM_PADDING },
});
