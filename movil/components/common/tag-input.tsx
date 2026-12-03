import React, { useId, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { FieldError } from './field-error';
import { IconButton } from './icon-button';
import { COLORS } from '@/constants/colors';
import { FONT_SIZE, FONT_WEIGHT, RADIUS, SPACING } from '@/constants/theme';

interface TagInputProps {
  label: string;
  tags: string[];
  onChange: (tags: string[]) => void;
  placeholder?: string;
  error?: string;
  disabled?: boolean;
}

/**
 * Free-text list editor (categories); each tag has its own labelled remove button. Like AppInput, the field is named by
 * its label and its error is a FieldError (alert icon + text) linked with `aria-describedby`, not only a red border.
 */
export function TagInput({ label, tags, onChange, placeholder, error, disabled = false }: TagInputProps) {
  const [draft, setDraft] = useState('');
  const fieldId = useId();
  const labelId = `${fieldId}-label`;
  const errorId = `${fieldId}-error`;

  const addTag = () => {
    const tag = draft.trim();
    if (tag && !tags.includes(tag)) onChange([...tags, tag]);
    setDraft('');
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label} nativeID={labelId}>
        {label}
      </Text>
      <View style={styles.inputRow}>
        <TextInput
          style={[styles.input, error ? styles.inputError : null]}
          value={draft}
          onChangeText={setDraft}
          onSubmitEditing={addTag}
          placeholder={placeholder}
          placeholderTextColor={COLORS.textMuted}
          editable={!disabled}
          accessibilityLabel={label}
          accessibilityLabelledBy={labelId}
          accessibilityHint={error}
          accessibilityState={{ disabled }}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
        />
        <IconButton
          icon="add"
          accessibilityLabel={`Agregar a ${label.toLowerCase()}`}
          onPress={addTag}
          color={COLORS.white}
          disabled={disabled}
          style={styles.addButton}
        />
      </View>
      <FieldError message={error} nativeID={errorId} />
      <View style={styles.tags}>
        {tags.map((tag) => (
          <View key={tag} style={styles.tag}>
            <Text style={styles.tagLabel}>{tag}</Text>
            <IconButton
              icon="close-circle"
              accessibilityLabel={`Quitar ${tag}`}
              onPress={() => onChange(tags.filter((current) => current !== tag))}
              color={COLORS.primary}
              size={14}
              disabled={disabled}
              style={styles.removeButton}
            />
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: SPACING.md },
  label: { fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.semibold, color: COLORS.textSecondary, marginBottom: SPACING.xs },
  inputRow: { flexDirection: 'row', gap: SPACING.sm },
  input: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.sm,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.md - 2,
    paddingVertical: SPACING.sm + 2,
    fontSize: FONT_SIZE.md,
    color: COLORS.textPrimary,
  },
  inputError: { borderColor: COLORS.error, borderWidth: 2 },
  addButton: { backgroundColor: COLORS.primary, borderRadius: RADIUS.sm, width: 44 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.xs + 2, marginTop: SPACING.sm },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    backgroundColor: COLORS.primarySoft,
    borderRadius: RADIUS.full,
    paddingLeft: SPACING.sm + 2,
  },
  tagLabel: { fontSize: FONT_SIZE.sm, color: COLORS.primary, fontWeight: FONT_WEIGHT.semibold },
  removeButton: { minWidth: 32, minHeight: 32 },
});
