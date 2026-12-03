import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Redirect, useLocalSearchParams } from 'expo-router';
import {
  AppButton,
  AppHeader,
  ErrorState,
  InfoCard,
  InfoRow,
  InlineAlert,
  LoadingState,
  StatusBadge,
} from '@/components/common';
import { COLORS, ROLE_COLORS, withAlpha } from '@/constants/colors';
import { ACTIVE_STATUS_LABELS, DOCUMENT_TYPE_LABELS, ROLE_LABELS } from '@/constants/labels';
import { DETAIL_EDIT_ROLES, DETAIL_ID_PATTERNS, DETAIL_ROUTE_ROLES, ROLE_HOME_ROUTES } from '@/constants/routes';
import { FONT_SIZE, FONT_WEIGHT, SPACING } from '@/constants/theme';
import { PersonForm } from '@/features/persons/components/person-form';
import { usePerson } from '@/features/persons/hooks/use-person';
import { usePersonMutations } from '@/features/persons/hooks/use-person-mutations';
import { useBackNavigation } from '@/hooks/use-back-navigation';
import { getFullName } from '@/services/mappers/person.mapper';
import { useAuthStore } from '@/store/auth.store';
import type { PersonRequest } from '@/types/person.types';
import { formatDateTime, getInitials } from '@/utils/format';
import { canAccess } from '@/utils/route-access';
import { readIdParam } from '@/utils/route-params';

export default function PersonDetailScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const personId = readIdParam(params.id, DETAIL_ID_PATTERNS.person);
  const role = useAuthStore((state) => state.role);
  const goBack = useBackNavigation();
  const [editing, setEditing] = useState(false);
  const { data: person, loading, error, refetch } = usePerson(personId ?? '');
  const { save, statusToggle } = usePersonMutations(refetch);

  const handleUpdate = useCallback(
    async (payload: PersonRequest) => {
      if (personId) await save(payload, personId);
    },
    [personId, save],
  );

  if (role && !canAccess(role, DETAIL_ROUTE_ROLES.person)) return <Redirect href={ROLE_HOME_ROUTES[role]} />;
  const canEdit = canAccess(role, DETAIL_EDIT_ROLES.person);

  return (
    <View style={styles.root}>
      <AppHeader
        title="Persona"
        onBackPress={goBack}
        actions={canEdit && person ? [{ icon: 'create-outline', accessibilityLabel: 'Editar persona', onPress: () => setEditing(true) }] : []}
      />
      {!personId ? <ErrorState message="El enlace de la persona no es válido." onRetry={goBack} retryLabel="Volver" /> : null}
      {personId && loading ? <LoadingState message="Cargando persona..." /> : null}
      {personId && !loading && error ? <ErrorState message={error} onRetry={refetch} /> : null}
      {personId && !loading && !error && person ? (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.hero}>
            <View style={[styles.avatar, { backgroundColor: withAlpha(ROLE_COLORS[person.role], '20') }]}>
              <Text style={[styles.avatarText, { color: ROLE_COLORS[person.role] }]}>{getInitials(getFullName(person))}</Text>
            </View>
            <Text style={styles.name} accessibilityRole="header">
              {getFullName(person)}
            </Text>
            <View style={styles.badges}>
              <StatusBadge label={ROLE_LABELS[person.role]} color={ROLE_COLORS[person.role]} />
              <StatusBadge
                label={person.active ? ACTIVE_STATUS_LABELS.active : ACTIVE_STATUS_LABELS.inactive}
                color={person.active ? COLORS.success : COLORS.inactive}
              />
            </View>
          </View>

          <InfoCard title="Datos personales">
            <InfoRow icon="card-outline" label="Documento" value={`${DOCUMENT_TYPE_LABELS[person.documentType]} · ${person.documentNumber}`} />
            <InfoRow icon="call-outline" label="Teléfono" value={person.phone} />
            <InfoRow icon="mail-outline" label="Correo" value={person.email} />
            <InfoRow icon="time-outline" label="Último acceso" value={formatDateTime(person.lastLogin)} />
          </InfoCard>

          {person.customer ? (
            <InfoCard title="Datos de cliente">
              <InfoRow icon="location-outline" label="Dirección" value={person.customer.address} />
              <InfoRow icon="map-outline" label="Ubigeo" value={person.customer.ubigeoId ? String(person.customer.ubigeoId) : undefined} />
            </InfoCard>
          ) : null}

          {canEdit ? (
            <View style={styles.actions}>
              <InlineAlert message={statusToggle.error} onDismiss={statusToggle.clearError} />
              <AppButton label="Editar persona" icon="create-outline" onPress={() => setEditing(true)} />
              <AppButton
                label={person.active ? 'Desactivar' : 'Restaurar'}
                icon={person.active ? 'ban-outline' : 'refresh-outline'}
                variant={person.active ? 'danger' : 'outline'}
                onPress={() => statusToggle.requestToggle(person)}
                loading={statusToggle.pending}
              />
            </View>
          ) : null}
        </ScrollView>
      ) : null}

      {editing && person ? (
        <PersonForm key={person.id} visible person={person} onClose={() => setEditing(false)} onSubmit={handleUpdate} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  content: { paddingBottom: SPACING.xxl },
  hero: { alignItems: 'center', gap: SPACING.sm, paddingVertical: SPACING.lg },
  avatar: { width: 80, height: 80, borderRadius: 40, justifyContent: 'center', alignItems: 'center' },
  avatarText: { fontSize: FONT_SIZE.hero, fontWeight: FONT_WEIGHT.extrabold },
  name: { fontSize: FONT_SIZE.xl, fontWeight: FONT_WEIGHT.extrabold, color: COLORS.textPrimary, textAlign: 'center' },
  badges: { flexDirection: 'row', gap: SPACING.sm },
  actions: { padding: SPACING.md, gap: SPACING.sm },
});
