import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '@/constants/colors';
import { FONT_SIZE, FONT_WEIGHT, ICON_SIZE, RADIUS, SPACING } from '@/constants/theme';

type ButtonVariant = 'primary' | 'outline' | 'danger';

interface AppButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  icon?: keyof typeof Ionicons.glyphMap;
  loading?: boolean;
  disabled?: boolean;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
}

const VARIANT_COLORS: Record<ButtonVariant, { background: string; border: string; text: string }> = {
  primary: { background: COLORS.primary, border: COLORS.primary, text: COLORS.white },
  outline: { background: COLORS.white, border: COLORS.primary, text: COLORS.primary },
  danger: { background: COLORS.white, border: COLORS.error, text: COLORS.error },
};

export function AppButton({
  label,
  onPress,
  variant = 'primary',
  icon,
  loading = false,
  disabled = false,
  accessibilityHint,
  style,
}: AppButtonProps) {
  const palette = VARIANT_COLORS[variant];
  const isDisabled = disabled || loading;

  return (
    <TouchableOpacity
      style={[styles.button, { backgroundColor: palette.background, borderColor: palette.border }, isDisabled && styles.disabled, style]}
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
    >
      {loading ? (
        <ActivityIndicator color={palette.text} />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={ICON_SIZE.md} color={palette.text} /> : null}
          <Text style={[styles.label, { color: palette.text }]}>{label}</Text>
        </>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    minHeight: 48,
    paddingVertical: SPACING.sm + SPACING.xs,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 2,
  },
  label: { fontSize: FONT_SIZE.lg, fontWeight: FONT_WEIGHT.bold },
  disabled: { opacity: 0.6 },
});
