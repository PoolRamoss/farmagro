import React, { useId } from 'react';
import { StyleSheet, Text, TextInput, View, type KeyboardTypeOptions, type TextInputProps } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '@/constants/colors';
import { FONT_SIZE, FONT_WEIGHT, RADIUS, SPACING } from '@/constants/theme';
import { FieldError } from './field-error';

interface AppInputProps {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  error?: string;
  placeholder?: string;
  keyboardType?: KeyboardTypeOptions;
  autoCapitalize?: TextInputProps['autoCapitalize'];
  autoComplete?: TextInputProps['autoComplete'];
  secureTextEntry?: boolean;
  maxLength?: number;
  multiline?: boolean;
  editable?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  /** Extra control rendered inside the field, e.g. a show-password toggle. */
  trailing?: React.ReactNode;
  onSubmitEditing?: () => void;
}

/**
 * Text field whose label and error are announced with the input. The error is a FieldError (alert icon + text linked
 * with `aria-describedby`), so it is not conveyed by the red border alone.
 */
export function AppInput({
  label,
  value,
  onChangeText,
  error,
  placeholder,
  keyboardType = 'default',
  autoCapitalize = 'none',
  autoComplete,
  secureTextEntry,
  maxLength,
  multiline = false,
  editable = true,
  icon,
  trailing,
  onSubmitEditing,
}: AppInputProps) {
  const fieldId = useId();
  const labelId = `${fieldId}-label`;
  const errorId = `${fieldId}-error`;

  return (
    <View style={styles.container}>
      <Text style={styles.label} nativeID={labelId}>
        {label}
      </Text>
      <View style={[styles.inputBox, error ? styles.inputBoxError : null, !editable && styles.inputBoxDisabled]}>
        {icon ? <Ionicons name={icon} size={18} color={COLORS.textMuted} /> : null}
        <TextInput
          style={[styles.input, multiline && styles.multiline]}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder ?? label}
          placeholderTextColor={COLORS.textMuted}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          autoComplete={autoComplete}
          secureTextEntry={secureTextEntry}
          maxLength={maxLength}
          multiline={multiline}
          numberOfLines={multiline ? 3 : 1}
          editable={editable}
          onSubmitEditing={onSubmitEditing}
          accessibilityLabel={label}
          accessibilityLabelledBy={labelId}
          accessibilityHint={error}
          accessibilityState={{ disabled: !editable }}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
        />
        {trailing}
      </View>
      <FieldError message={error} nativeID={errorId} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: SPACING.md },
  label: {
    fontSize: FONT_SIZE.sm,
    fontWeight: FONT_WEIGHT.semibold,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    backgroundColor: COLORS.white,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    paddingHorizontal: SPACING.md - 2,
  },
  inputBoxError: { borderColor: COLORS.error, borderWidth: 2 },
  inputBoxDisabled: { backgroundColor: COLORS.surfaceMuted },
  input: { flex: 1, paddingVertical: SPACING.sm + SPACING.xs, fontSize: FONT_SIZE.md, color: COLORS.textPrimary },
  multiline: { height: 80, textAlignVertical: 'top' },
});
