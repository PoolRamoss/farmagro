import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { IconButton } from './icon-button';
import { COLORS } from '@/constants/colors';
import { FONT_SIZE, RADIUS, SPACING } from '@/constants/theme';

interface InlineAlertProps {
  message: string | null;
  onDismiss?: () => void;
}

/** Announced error banner for failed actions (save, pay, cancel) that keeps the current list visible. */
export function InlineAlert({ message, onDismiss }: InlineAlertProps) {
  if (!message) return null;
  return (
    <View style={styles.container} accessibilityRole="alert" accessibilityLiveRegion="assertive">
      <Ionicons name="alert-circle" size={18} color={COLORS.error} />
      <Text style={styles.text}>{message}</Text>
      {onDismiss ? (
        <IconButton icon="close" accessibilityLabel="Cerrar aviso" onPress={onDismiss} color={COLORS.error} size={16} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginHorizontal: SPACING.md,
    marginTop: SPACING.sm,
    paddingLeft: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.error,
    backgroundColor: COLORS.errorSoft,
  },
  text: { flex: 1, color: COLORS.error, fontSize: FONT_SIZE.sm },
});
