import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { IconButton } from '@/components/common/icon-button';
import { StatusBadge } from '@/components/common/status-badge';
import { COLORS, ROLE_COLORS, withAlpha } from '@/constants/colors';
import { ACTIVE_STATUS_LABELS, ROLE_LABELS } from '@/constants/labels';
import { FONT_SIZE, FONT_WEIGHT, RADIUS, SHADOW, SPACING } from '@/constants/theme';
import { getFullName } from '@/services/mappers/person.mapper';
import type { Person } from '@/types/person.types';
import { getInitials } from '@/utils/format';

interface PersonCardProps {
  person: Person;
  onPress: (person: Person) => void;
  /** When provided, edit and activate/deactivate buttons are shown. */
  onEdit?: (person: Person) => void;
  onToggleStatus?: (person: Person) => void;
  accentColor?: string;
}

export function PersonCard({ person, onPress, onEdit, onToggleStatus, accentColor }: PersonCardProps) {
  const fullName = getFullName(person);
  const roleColor = accentColor ?? ROLE_COLORS[person.role];

  return (
    <View style={[styles.card, !person.active && styles.cardInactive]}>
      <Pressable
        style={styles.cardContent}
        onPress={() => onPress(person)}
        accessibilityRole="button"
        accessibilityLabel={`${fullName}, ${ROLE_LABELS[person.role]}`}
        accessibilityHint="Abre el detalle de la persona"
      >
        <View style={[styles.avatar, { backgroundColor: withAlpha(roleColor, '20') }]}>
          <Text style={[styles.initials, { color: roleColor }]}>{getInitials(fullName)}</Text>
        </View>
        <View style={styles.info}>
          <Text style={styles.name} numberOfLines={1}>
            {fullName}
          </Text>
          <View style={styles.row}>
            <StatusBadge label={ROLE_LABELS[person.role]} color={roleColor} size="sm" />
            {!person.active ? <StatusBadge label={ACTIVE_STATUS_LABELS.inactive} color={COLORS.inactive} size="sm" /> : null}
          </View>
          <View style={styles.row}>
            <Ionicons name="card-outline" size={12} color={COLORS.textMuted} />
            <Text style={styles.detail}>
              {person.documentType} · {person.documentNumber}
            </Text>
          </View>
          <Text style={styles.detail} numberOfLines={1}>
            {person.email}
          </Text>
        </View>
        {!onEdit && !onToggleStatus ? <Ionicons name="chevron-forward" size={16} color={COLORS.textMuted} /> : null}
      </Pressable>
      {onEdit || onToggleStatus ? (
        <View style={styles.actions}>
          {onEdit ? (
            <IconButton
              icon="create-outline"
              accessibilityLabel={`Editar a ${fullName}`}
              onPress={() => onEdit(person)}
              color={COLORS.primary}
              size={18}
              style={styles.actionButton}
            />
          ) : null}
          {onToggleStatus ? (
            <IconButton
              icon={person.active ? 'ban-outline' : 'refresh-outline'}
              accessibilityLabel={person.active ? `Desactivar a ${fullName}` : `Restaurar a ${fullName}`}
              onPress={() => onToggleStatus(person)}
              color={person.active ? COLORS.error : COLORS.success}
              size={18}
              style={[styles.actionButton, { backgroundColor: person.active ? COLORS.errorSoft : COLORS.successSoft }]}
            />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm + SPACING.xs,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md - 2,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW.sm,
  },
  cardInactive: { opacity: 0.65, backgroundColor: COLORS.surfaceMuted },
  cardContent: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: SPACING.sm + SPACING.xs },
  avatar: { width: 48, height: 48, borderRadius: 24, justifyContent: 'center', alignItems: 'center' },
  initials: { fontSize: FONT_SIZE.lg, fontWeight: FONT_WEIGHT.bold },
  info: { flex: 1, gap: 3 },
  name: { fontSize: FONT_SIZE.md, fontWeight: FONT_WEIGHT.bold, color: COLORS.textPrimary },
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACING.xs, flexWrap: 'wrap' },
  detail: { fontSize: FONT_SIZE.xs + 1, color: COLORS.textMuted },
  actions: { gap: SPACING.xs },
  actionButton: { backgroundColor: COLORS.primarySoft, borderRadius: RADIUS.sm, minWidth: 36, minHeight: 36 },
});
