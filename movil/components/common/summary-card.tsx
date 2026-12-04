import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '@/constants/colors';
import { FONT_SIZE, FONT_WEIGHT, RADIUS, SHADOW, SPACING } from '@/constants/theme';

interface SummaryCardProps {
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  label: string;
  value: string;
}

const LONG_VALUE_LENGTH = 9;

/**
 * Size of the figure for its length. `adjustsFontSizeToFit` only exists on the phone, so on the web a long amount such
 * as "S/ 18195.37" was cut with "…"; choosing the size from the text works the same on every platform.
 */
export function summaryValueFontSize(value: string): number {
  return value.length > LONG_VALUE_LENGTH ? FONT_SIZE.md : FONT_SIZE.xl;
}

/**
 * Compact metric tile that adapts to the screen width. Inside a `flexWrap: 'wrap'` row each tile starts at 96 dp
 * (`flexBasis`) and grows to fill the line (`flexGrow`): three per row on a 360 dp phone, more on a tablet or the web.
 * The value shrinks to fit its tile (`adjustsFontSizeToFit`) and the label wraps to a second line instead of overflowing.
 */
export function SummaryCard({ icon, color, label, value }: SummaryCardProps) {
  return (
    <View style={[styles.card, { borderLeftColor: color }]} accessible accessibilityLabel={`${label}: ${value}`}>
      <Ionicons name={icon} size={18} color={color} />
      <Text style={[styles.value, { fontSize: summaryValueFontSize(value) }]} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text style={styles.label} numberOfLines={2}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexGrow: 1,
    flexBasis: 96,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.md,
    padding: SPACING.sm,
    borderLeftWidth: 3,
    alignItems: 'center',
    gap: 2,
    ...SHADOW.sm,
  },
  value: { fontSize: FONT_SIZE.xl, fontWeight: FONT_WEIGHT.extrabold, color: COLORS.textPrimary },
  label: { fontSize: FONT_SIZE.xs, color: COLORS.textMuted, fontWeight: FONT_WEIGHT.semibold, textAlign: 'center' },
});
