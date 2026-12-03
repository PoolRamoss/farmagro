import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '@/constants/colors';
import { FONT_SIZE, SPACING } from '@/constants/theme';

interface FieldErrorProps {
  message?: string | null;
  /** Id that the field references with `aria-describedby`, so the error is read together with the field. */
  nativeID?: string;
}

/**
 * Validation message shown under a form field. An error never depends on color alone: it is written as text next to
 * an alert icon, it is announced as an alert when it appears, and the field points at it with `aria-describedby`.
 * Every form control (AppInput, TagInput, LocationPicker, the steps of a new sale) shows its errors through it.
 */
export function FieldError({ message, nativeID }: FieldErrorProps) {
  if (!message) return null;
  return (
    <View style={styles.row} nativeID={nativeID} accessibilityRole="alert" accessibilityLiveRegion="polite">
      <Ionicons name="alert-circle" size={13} color={COLORS.error} />
      <Text style={styles.text}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACING.xs, marginTop: SPACING.xs },
  text: { flex: 1, color: COLORS.error, fontSize: FONT_SIZE.sm },
});
