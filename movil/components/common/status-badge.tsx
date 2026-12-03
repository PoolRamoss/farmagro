import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS, withAlpha } from '@/constants/colors';
import { FONT_SIZE, FONT_WEIGHT, RADIUS, SPACING } from '@/constants/theme';

interface StatusBadgeProps {
  /** Text shown inside the badge; it always carries the meaning, the color only reinforces it. */
  label: string;
  color?: string;
  size?: 'sm' | 'md';
}

export function StatusBadge({ label, color = COLORS.textMuted, size = 'md' }: StatusBadgeProps) {
  const small = size === 'sm';
  return (
    <View
      style={[styles.badge, { borderColor: color, backgroundColor: withAlpha(color, '18') }, small && styles.badgeSmall]}
      accessibilityLabel={`Estado: ${label}`}
    >
      <View style={[styles.dot, { backgroundColor: color }, small && styles.dotSmall]} />
      <Text style={[styles.text, { color }, small && styles.textSmall]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: SPACING.xs,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  badgeSmall: { paddingHorizontal: SPACING.sm, paddingVertical: 2 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  dotSmall: { width: 5, height: 5 },
  text: { fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.bold },
  textSmall: { fontSize: FONT_SIZE.xs },
});
