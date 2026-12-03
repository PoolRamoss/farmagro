import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS } from '@/constants/colors';
import { FONT_SIZE, FONT_WEIGHT, RADIUS, SPACING } from '@/constants/theme';

export const REPORT_TITLE = 'Reporte general de FarmAgro';
export const PROJECT_NAME = 'FARMAGRO';

interface ReportHeaderProps {
  /** Emission date already formatted in Lima time. */
  issuedAt: string;
}

export function ReportHeader({ issuedAt }: ReportHeaderProps) {
  return (
    <View style={styles.card}>
      <Text style={styles.title} accessibilityRole="header">
        {REPORT_TITLE}
      </Text>
      <Text style={styles.line}>Proyecto: {PROJECT_NAME}</Text>
      <Text style={styles.line}>Fecha de emisión: {issuedAt}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: COLORS.primary, borderRadius: RADIUS.md, padding: SPACING.md, gap: 2 },
  title: { fontSize: FONT_SIZE.lg, fontWeight: FONT_WEIGHT.extrabold, color: COLORS.white },
  line: { fontSize: FONT_SIZE.sm, color: COLORS.white },
});
