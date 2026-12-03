import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, withAlpha } from '@/constants/colors';
import { FONT_SIZE, FONT_WEIGHT, RADIUS, SHADOW, SPACING } from '@/constants/theme';
import { FieldError } from '@/components/common/field-error';

interface FormSectionProps {
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  /** Validation message for the whole step (e.g. "Selecciona un cliente"). */
  error?: string;
  children: React.ReactNode;
}

/** Numbered step of the new-sale flow; a step error is a FieldError (alert icon + text) besides the red border. */
export function FormSection({ title, icon, color, error, children }: FormSectionProps) {
  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <View style={[styles.icon, { backgroundColor: withAlpha(color, '18') }]}>
          <Ionicons name={icon} size={16} color={color} />
        </View>
        <Text style={styles.title} accessibilityRole="header">
          {title}
        </Text>
      </View>
      <View style={[styles.card, error ? styles.cardError : null]}>{children}</View>
      <FieldError message={error} />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { paddingHorizontal: SPACING.md, paddingTop: SPACING.md },
  header: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, marginBottom: SPACING.sm },
  icon: { width: 30, height: 30, borderRadius: RADIUS.sm, justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: FONT_SIZE.md, fontWeight: FONT_WEIGHT.bold, color: COLORS.textPrimary },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.md,
    gap: SPACING.sm,
    ...SHADOW.sm,
  },
  cardError: { borderColor: COLORS.error, borderWidth: 2 },
});
