import React from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { IconButton } from './icon-button';
import { COLORS } from '@/constants/colors';
import { FONT_SIZE, RADIUS, SHADOW, SPACING } from '@/constants/theme';

interface SearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  /** Accessible name of the field; defaults to the placeholder. */
  accessibilityLabel?: string;
}

export function SearchBar({ value, onChangeText, placeholder = 'Buscar...', accessibilityLabel }: SearchBarProps) {
  return (
    <View style={styles.container}>
      <View style={styles.box}>
        <Ionicons name="search-outline" size={17} color={COLORS.textMuted} />
        <TextInput
          style={styles.input}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={COLORS.textMuted}
          returnKeyType="search"
          autoCorrect={false}
          accessibilityLabel={accessibilityLabel ?? placeholder}
          accessibilityRole="search"
        />
        {value.length > 0 ? (
          <IconButton
            icon="close-circle"
            accessibilityLabel="Limpiar búsqueda"
            onPress={() => onChangeText('')}
            color={COLORS.textMuted}
            size={17}
          />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    paddingLeft: SPACING.md,
    paddingRight: SPACING.xs,
    minHeight: 44,
    gap: SPACING.sm,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    ...SHADOW.sm,
  },
  input: { flex: 1, fontSize: FONT_SIZE.md, color: COLORS.textPrimary, paddingVertical: SPACING.sm },
});
