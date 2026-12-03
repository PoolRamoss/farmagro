import React from 'react';
import { StyleSheet, TouchableOpacity, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '@/constants/colors';
import { HIT_SLOP, ICON_SIZE } from '@/constants/theme';

interface IconButtonProps {
  icon: keyof typeof Ionicons.glyphMap;
  /** Required: an icon alone has no accessible name. */
  accessibilityLabel: string;
  onPress: () => void;
  color?: string;
  size?: number;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function IconButton({
  icon,
  accessibilityLabel,
  onPress,
  color = COLORS.textPrimary,
  size = ICON_SIZE.md,
  disabled = false,
  style,
}: IconButtonProps) {
  return (
    <TouchableOpacity
      style={[styles.button, disabled && styles.disabled, style]}
      onPress={onPress}
      disabled={disabled}
      hitSlop={HIT_SLOP}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
    >
      <Ionicons name={icon} size={size} color={color} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: { minWidth: 40, minHeight: 40, justifyContent: 'center', alignItems: 'center', borderRadius: 20 },
  disabled: { opacity: 0.5 },
});
