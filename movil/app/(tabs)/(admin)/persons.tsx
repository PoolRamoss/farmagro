import React, { useCallback, useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import {
  AppHeader,
  AppButton,
  ChipGroup,
  EmptyState,
  ErrorState,
  InlineAlert,
  LoadingState,
  SearchBar,
  type ChipOption,
} from '@/components/common';
import { COLORS, ROLE_COLORS } from '@/constants/colors';
import { ROLE_LABELS } from '@/constants/labels';
import { personDetailRoute } from '@/constants/routes';
import { LIST_BOTTOM_PADDING, SPACING } from '@/constants/theme';
import { PersonCard } from '@/features/persons/components/person-card';
import { PersonForm } from '@/features/persons/components/person-form';
import { usePersons } from '@/features/persons/hooks/use-persons';
import { usePersonMutations } from '@/features/persons/hooks/use-person-mutations';
import { MasterReportActions } from '@/features/reports/components/master-report-actions';
import { getFullName } from '@/services/mappers/person.mapper';
import { ROLES, type Person, type PersonRequest, type Role, type StatusFilter } from '@/types/person.types';
import { matchesQuery, pluralize } from '@/utils/search';

type RoleFilter = Role | 'all';

const STATUS_OPTIONS: ChipOption<StatusFilter>[] = [
  { value: 'active', label: 'Activos' },
  { value: 'inactive', label: 'Inactivos' },
  { value: 'all', label: 'Todos' },
];

const ROLE_OPTIONS: ChipOption<RoleFilter>[] = [
  { value: 'all', label: 'Todos los roles' },
  ...ROLES.map((role) => ({ value: role, label: ROLE_LABELS[role], color: ROLE_COLORS[role] })),
];

/** `undefined` = form closed, `null` = creating, a person = editing that person. */
type FormTarget = Person | null | undefined;

export default function AdminPersonsScreen() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('active');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
  const [formTarget, setFormTarget] = useState<FormTarget>(undefined);

  const { data: persons, loading, error, refreshing, refetch, refresh } = usePersons(
    statusFilter,
    roleFilter === 'all' ? undefined : roleFilter,
  );
  const { save, statusToggle } = usePersonMutations(refetch);

  const visiblePersons = useMemo(
    () => persons.filter((person) => matchesQuery(search, [getFullName(person), person.documentNumber, person.email])),
    [persons, search],
  );

  const handleSubmit = useCallback((payload: PersonRequest) => save(payload, formTarget?.id), [formTarget, save]);

  const openDetail = useCallback((person: Person) => router.push(personDetailRoute(person.id)), []);

  return (
    <View style={styles.root}>
      <AppHeader
        title="Personas"
        subtitle={pluralize(visiblePersons.length, 'resultado', 'resultados')}
      />
      <AppButton
        label="Agregar persona"
        icon="person-add-outline"
        onPress={() => setFormTarget(null)}
        style={styles.addButton}
      />
      <SearchBar value={search} onChangeText={setSearch} placeholder="Buscar por nombre, documento o correo" />
      <View style={styles.filters}>
        <ChipGroup label="Filtrar por estado" options={STATUS_OPTIONS} value={statusFilter} onChange={setStatusFilter} />
        <ChipGroup label="Filtrar por rol" options={ROLE_OPTIONS} value={roleFilter} onChange={setRoleFilter} scrollable />
      </View>
      <MasterReportActions resource="persons" status={statusFilter} />
      <InlineAlert message={statusToggle.error} onDismiss={statusToggle.clearError} />

      {loading ? <LoadingState message="Cargando personas..." /> : null}
      {!loading && error ? <ErrorState message={error} onRetry={refetch} /> : null}
      {!loading && !error ? (
        <FlatList
          data={visiblePersons}
          keyExtractor={(person) => person.id}
          renderItem={({ item }) => (
            <PersonCard
              person={item}
              onPress={openDetail}
              onEdit={setFormTarget}
              onToggleStatus={statusToggle.pending ? undefined : statusToggle.requestToggle}
            />
          )}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[COLORS.primary]} />}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <EmptyState icon="people-outline" title="Sin personas" subtitle="No hay resultados para los filtros aplicados." />
          }
        />
      ) : null}

      {formTarget !== undefined ? (
        <PersonForm
          key={formTarget?.id ?? 'new'}
          visible
          person={formTarget}
          onClose={() => setFormTarget(undefined)}
          onSubmit={handleSubmit}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  addButton: { marginHorizontal: SPACING.md, marginTop: SPACING.sm },
  filters: { paddingHorizontal: SPACING.md, gap: SPACING.xs },
  list: { padding: SPACING.md, gap: SPACING.sm, paddingBottom: LIST_BOTTOM_PADDING },
});
