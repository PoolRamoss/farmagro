import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '@/constants/colors';
import { FONT_SIZE, SPACING } from '@/constants/theme';

interface LoadingStateProps {
  message?: string;
  color?: string;
}

export function LoadingState({ message = 'Cargando...', color = COLORS.primary }: LoadingStateProps) {
  return (
    <View style={styles.container} accessibilityRole="progressbar" accessibilityLabel={message} accessibilityLiveRegion="polite">
      <ActivityIndicator size="large" color={color} />
      <Text style={styles.text}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: SPACING.md, paddingVertical: SPACING.xxl },
  text: { color: COLORS.textMuted, fontSize: FONT_SIZE.sm },
});
