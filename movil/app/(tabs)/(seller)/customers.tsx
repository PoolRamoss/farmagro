import React, { useCallback, useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { AppHeader, EmptyState, ErrorState, LoadingState, SearchBar } from '@/components/common';
import { COLORS } from '@/constants/colors';
import { personDetailRoute } from '@/constants/routes';
import { LIST_BOTTOM_PADDING, SPACING } from '@/constants/theme';
import { PersonCard } from '@/features/persons/components/person-card';
import { usePersons } from '@/features/persons/hooks/use-persons';
import { getFullName } from '@/services/mappers/person.mapper';
import type { Person } from '@/types/person.types';
import { matchesQuery, pluralize } from '@/utils/search';

const ACCENT = COLORS.seller;

export default function SellerCustomersScreen() {
  const [search, setSearch] = useState('');
  const { data: customers, loading, error, refreshing, refetch, refresh } = usePersons('active', 'CLIENT');

  const visibleCustomers = useMemo(
    () =>
      customers.filter((customer) =>
        matchesQuery(search, [getFullName(customer), customer.documentNumber, customer.email, customer.phone]),
      ),
    [customers, search],
  );

  const openDetail = useCallback((customer: Person) => router.push(personDetailRoute(customer.id)), []);

  return (
    <View style={styles.root}>
      <AppHeader title="Clientes" subtitle={pluralize(visibleCustomers.length, 'cliente', 'clientes')} />
      <SearchBar value={search} onChangeText={setSearch} placeholder="Buscar por nombre, documento o teléfono" />
      {loading ? <LoadingState message="Cargando clientes..." color={ACCENT} /> : null}
      {!loading && error ? <ErrorState message={error} onRetry={refetch} /> : null}
      {!loading && !error ? (
        <FlatList
          data={visibleCustomers}
          keyExtractor={(customer) => customer.id}
          renderItem={({ item }) => <PersonCard person={item} onPress={openDetail} accentColor={ACCENT} />}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[ACCENT]} />}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={<EmptyState icon="people-outline" title="Sin clientes" subtitle="No se encontraron clientes activos." />}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  list: { padding: SPACING.md, gap: SPACING.sm, paddingBottom: LIST_BOTTOM_PADDING },
});
