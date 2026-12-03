import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ErrorState, IconButton, LoadingState, SearchBar } from '@/components/common';
import { COLORS } from '@/constants/colors';
import { SEARCH_DEBOUNCE_MS, SEARCH_MIN_LENGTH } from '@/constants/config';
import { FONT_SIZE, FONT_WEIGHT, SPACING } from '@/constants/theme';
import { usePersons } from '@/features/persons/hooks/use-persons';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { getFullName } from '@/services/mappers/person.mapper';
import type { Person } from '@/types/person.types';
import { matchesQuery } from '@/utils/search';

const MAX_RESULTS = 6;

interface CustomerPickerProps {
  accentColor: string;
  selected: Person | null;
  onChange: (customer: Person | null) => void;
}

/** Picks an active customer by name or document number. */
export function CustomerPicker({ accentColor, selected, onChange }: CustomerPickerProps) {
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebouncedValue(query, SEARCH_DEBOUNCE_MS);
  const { data: customers, loading, error, refetch } = usePersons('active', 'CLIENT');

  const results = useMemo(
    () =>
      debouncedQuery.trim().length < SEARCH_MIN_LENGTH
        ? []
        : customers
            .filter((customer) => matchesQuery(debouncedQuery, [getFullName(customer), customer.documentNumber]))
            .slice(0, MAX_RESULTS),
    [customers, debouncedQuery],
  );

  if (selected) {
    return (
      <View style={styles.selected}>
        <Ionicons name="person-circle" size={32} color={accentColor} />
        <View style={styles.info}>
          <Text style={styles.name}>{getFullName(selected)}</Text>
          <Text style={styles.subtitle}>
            {selected.documentType} · {selected.documentNumber}
          </Text>
        </View>
        <IconButton icon="close-circle" accessibilityLabel="Quitar cliente seleccionado" onPress={() => onChange(null)} color={COLORS.textMuted} />
      </View>
    );
  }

  if (loading) return <LoadingState message="Cargando clientes..." color={accentColor} />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;

  return (
    <View>
      <SearchBar value={query} onChangeText={setQuery} placeholder="Buscar cliente por nombre o documento" />
      {debouncedQuery.trim().length >= SEARCH_MIN_LENGTH && results.length === 0 ? (
        <Text style={styles.hint}>No hay clientes que coincidan.</Text>
      ) : null}
      {results.map((customer) => (
        <TouchableOpacity
          key={customer.id}
          style={styles.resultRow}
          onPress={() => {
            onChange(customer);
            setQuery('');
          }}
          accessibilityRole="button"
          accessibilityLabel={`Seleccionar a ${getFullName(customer)}`}
        >
          <Ionicons name="person-outline" size={16} color={accentColor} />
          <View style={styles.info}>
            <Text style={styles.name}>{getFullName(customer)}</Text>
            <Text style={styles.subtitle}>
              {customer.documentType} · {customer.documentNumber}
            </Text>
          </View>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  selected: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  info: { flex: 1 },
  name: { fontSize: FONT_SIZE.md, fontWeight: FONT_WEIGHT.semibold, color: COLORS.textPrimary },
  subtitle: { fontSize: FONT_SIZE.xs + 1, color: COLORS.textMuted },
  hint: { fontSize: FONT_SIZE.sm, color: COLORS.textMuted, paddingHorizontal: SPACING.md, paddingVertical: SPACING.xs },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    minHeight: 48,
    paddingHorizontal: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
});
