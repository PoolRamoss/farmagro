import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { COLORS } from '@/constants/colors';
import { FONT_SIZE, FONT_WEIGHT, RADIUS, SPACING } from '@/constants/theme';

export interface ChipOption<T extends string> {
  value: T;
  label: string;
  /** Background used when the chip is selected; defaults to the primary color. */
  color?: string;
}

interface ChipGroupProps<T extends string> {
  /** Accessible name of the whole group, e.g. "Filtrar por estado". */
  label: string;
  options: readonly ChipOption<T>[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
  /** Scrolls horizontally instead of wrapping (for filter bars). */
  scrollable?: boolean;
}

/** Single-choice chips announced as a radio group with the selected option. */
export function ChipGroup<T extends string>({
  label,
  options,
  value,
  onChange,
  disabled = false,
  scrollable = false,
}: ChipGroupProps<T>) {
  const chips = options.map((option) => {
    const selected = option.value === value;
    const selectedColor = option.color ?? COLORS.primary;
    return (
      <TouchableOpacity
        key={option.value}
        style={[styles.chip, selected && { backgroundColor: selectedColor, borderColor: selectedColor }]}
        onPress={() => onChange(option.value)}
        disabled={disabled}
        accessibilityRole="radio"
        accessibilityLabel={option.label}
        accessibilityState={{ selected, checked: selected, disabled }}
      >
        <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{option.label}</Text>
      </TouchableOpacity>
    );
  });

  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label}>
      {scrollable ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
          {chips}
        </ScrollView>
      ) : (
        <View style={[styles.row, styles.wrap]}>{chips}</View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: SPACING.sm, paddingVertical: SPACING.xs },
  wrap: { flexWrap: 'wrap' },
  chip: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: SPACING.md - 2,
    borderRadius: RADIUS.full,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
  },
  chipText: { fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.semibold, color: COLORS.textSecondary },
  chipTextSelected: { color: COLORS.white },
});
