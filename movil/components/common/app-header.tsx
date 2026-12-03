import React from 'react';
import { StatusBar, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { IconButton } from './icon-button';
import { COLORS } from '@/constants/colors';
import { FONT_SIZE, FONT_WEIGHT, SHADOW, SPACING } from '@/constants/theme';

export interface HeaderAction {
  icon: keyof typeof Ionicons.glyphMap;
  accessibilityLabel: string;
  onPress: () => void;
}

interface AppHeaderProps {
  title: string;
  subtitle?: string;
  onBackPress?: () => void;
  actions?: HeaderAction[];
}

export function AppHeader({ title, subtitle, onBackPress, actions = [] }: AppHeaderProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { paddingTop: insets.top + SPACING.sm }]}>
      <StatusBar backgroundColor={COLORS.primaryDark} barStyle="light-content" />
      <View style={styles.content}>
        {onBackPress ? (
          <IconButton icon="arrow-back" accessibilityLabel="Volver" onPress={onBackPress} color={COLORS.white} />
        ) : (
          <View style={styles.placeholder} />
        )}
        <View style={styles.titleContainer}>
          <View style={styles.logoRow}>
            <Ionicons name="leaf" size={11} color={COLORS.accent} />
            <Text style={styles.appName}>FARMAGRO</Text>
          </View>
          <Text style={styles.title} numberOfLines={1} accessibilityRole="header">
            {title}
          </Text>
          {subtitle ? (
            <Text style={styles.subtitle} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        <View style={styles.actions}>
          {actions.length === 0 ? <View style={styles.placeholder} /> : null}
          {actions.map((action) => (
            <IconButton
              key={action.accessibilityLabel}
              icon={action.icon}
              accessibilityLabel={action.accessibilityLabel}
              onPress={action.onPress}
              color={COLORS.white}
            />
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.primaryDark,
    paddingBottom: SPACING.md,
    paddingHorizontal: SPACING.sm,
    ...SHADOW.md,
  },
  content: { flexDirection: 'row', alignItems: 'center', gap: SPACING.xs },
  placeholder: { width: 40, height: 40 },
  actions: { flexDirection: 'row', alignItems: 'center' },
  titleContainer: { flex: 1, alignItems: 'center' },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 3, marginBottom: 1 },
  appName: { color: COLORS.accent, fontSize: FONT_SIZE.xs, fontWeight: FONT_WEIGHT.bold, letterSpacing: 1.5 },
  title: { color: COLORS.white, fontSize: FONT_SIZE.lg, fontWeight: FONT_WEIGHT.bold },
  subtitle: { color: COLORS.accent, fontSize: FONT_SIZE.xs, marginTop: 1, fontWeight: FONT_WEIGHT.medium },
});
