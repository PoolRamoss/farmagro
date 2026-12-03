import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ChipGroup } from '@/components/common/chip-group';
import { FieldError } from '@/components/common/field-error';
import { InlineAlert } from '@/components/common/inline-alert';
import { COLORS } from '@/constants/colors';
import { FONT_SIZE, FONT_WEIGHT, SPACING } from '@/constants/theme';
import { useLocations } from '../hooks/use-locations';
import { departmentOf, departmentOptions, districtOptions } from '../utils/location-options';

interface LocationPickerProps {
  label: string;
  /** Selected UBIGEO id as text ('' when none), the format kept by the forms. */
  value: string;
  onChange: (ubigeoId: string) => void;
  error?: string;
  disabled?: boolean;
}

const LOAD_ERROR = 'No se pudo cargar el catálogo de ubigeos. Cierre el formulario y vuelva a intentarlo.';

/**
 * Department → district selection fed by the backend catalog, so only existing UBIGEO ids can be
 * chosen (a typed code such as an INEI number would be rejected by the backend). A validation error is a FieldError
 * (alert icon + text), so it does not depend on color.
 */
export function LocationPicker({ label, value, onChange, error, disabled = false }: LocationPickerProps) {
  const locations = useLocations();
  const [department, setDepartment] = useState<string | null>(null);
  const selectedDepartment = department ?? departmentOf(locations.data, value);

  if (locations.error) return <InlineAlert message={LOAD_ERROR} />;
  return (
    <View>
      <Text style={styles.label}>{label}</Text>
      <ChipGroup label={`${label}: departamento`} options={departmentOptions(locations.data)} value={selectedDepartment}
        onChange={setDepartment} disabled={disabled || locations.loading} scrollable />
      <ChipGroup label={`${label}: distrito`} options={districtOptions(locations.data, selectedDepartment)} value={value}
        onChange={onChange} disabled={disabled || locations.loading} />
      <FieldError message={error} />
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.semibold, color: COLORS.textSecondary, marginBottom: SPACING.xs },
});
