import React from 'react';
import { Image, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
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
import { FONT_SIZE, FONT_WEIGHT, LIST_BOTTOM_PADDING, SPACING } from '@/constants/theme';
import { useSignOut } from '@/features/auth/hooks/use-sign-out';
import { useAuthStore } from '@/store/auth.store';
import { getInitials } from '@/utils/format';
import { useCurrentPerson } from '../hooks/use-current-person';
import { useProfilePhoto } from '../hooks/use-profile-photo';

/** Profile screen shared by every role: account data from the API plus sign-out. */
export function ProfileView() {
  const fullName = useAuthStore((state) => state.fullName);
  const role = useAuthStore((state) => state.role);
  const requestSignOut = useSignOut();
  const { data: person, loading, error, refreshing, refetch, refresh } = useCurrentPerson();
  const photo = useProfilePhoto();
  const roleColor = role ? ROLE_COLORS[role] : COLORS.primary;

  return (
    <View style={styles.root}>
      <AppHeader title="Mi perfil" />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[roleColor]} />}
      >
        <View style={[styles.hero, { backgroundColor: withAlpha(roleColor, '14') }]}>
          {photo.photoUri ? (
            <Image source={{ uri: photo.photoUri }} style={styles.avatar} accessibilityLabel="Tu foto de perfil" />
          ) : (
            <View style={[styles.avatar, { backgroundColor: roleColor }]}>
              <Text style={styles.avatarText}>{getInitials(fullName)}</Text>
            </View>
          )}
          <Text style={styles.name} accessibilityRole="header">
            {fullName}
          </Text>
          {role ? <StatusBadge label={ROLE_LABELS[role]} color={roleColor} /> : null}
          <View style={styles.photoActions}>
            <AppButton
              label="Tomar foto"
              icon="camera-outline"
              variant="outline"
              onPress={() => void photo.changePhoto('camera')}
              loading={photo.pending}
              style={styles.photoButton}
              accessibilityHint="Abre la cámara para tomar tu foto de perfil"
            />
            <AppButton
              label="Elegir archivo"
              icon="images-outline"
              variant="outline"
              onPress={() => void photo.changePhoto('library')}
              loading={photo.pending}
              style={styles.photoButton}
              accessibilityHint="Elige una imagen existente de tu galería o de tus archivos"
            />
          </View>
        </View>
        <InlineAlert message={photo.error} onDismiss={photo.dismissError} />

        {loading ? <LoadingState message="Cargando tus datos..." color={roleColor} /> : null}
        {!loading && error ? <ErrorState message={error} onRetry={refetch} /> : null}
        {!loading && !error && person ? (
          <>
            <InfoCard title="Datos personales">
              <InfoRow
                icon="card-outline"
                label="Documento"
                value={`${DOCUMENT_TYPE_LABELS[person.documentType]} · ${person.documentNumber}`}
                iconColor={roleColor}
              />
              <InfoRow icon="call-outline" label="Teléfono" value={person.phone} iconColor={roleColor} />
              <InfoRow icon="mail-outline" label="Correo" value={person.email} iconColor={roleColor} />
              <InfoRow
                icon="shield-checkmark-outline"
                label="Estado de la cuenta"
                value={person.active ? ACTIVE_STATUS_LABELS.active : ACTIVE_STATUS_LABELS.inactive}
                iconColor={roleColor}
              />
            </InfoCard>
            {person.customer ? (
              <InfoCard title="Dirección de entrega">
                <InfoRow icon="location-outline" label="Dirección" value={person.customer.address} iconColor={roleColor} />
                <InfoRow
                  icon="map-outline"
                  label="Ubigeo"
                  value={person.customer.ubigeoId ? String(person.customer.ubigeoId) : undefined}
                  iconColor={roleColor}
                />
              </InfoCard>
            ) : null}
          </>
        ) : null}

        <View style={styles.signOut}>
          <AppButton label="Cerrar sesión" icon="log-out-outline" variant="danger" onPress={requestSignOut} />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  content: { paddingBottom: LIST_BOTTOM_PADDING },
  hero: { alignItems: 'center', paddingVertical: SPACING.xl, gap: SPACING.sm },
  photoActions: { flexDirection: 'row', gap: SPACING.sm, alignSelf: 'stretch' },
  photoButton: { flex: 1 },
  avatar: { width: 80, height: 80, borderRadius: 40, justifyContent: 'center', alignItems: 'center' },
  avatarText: { fontSize: FONT_SIZE.hero, fontWeight: FONT_WEIGHT.extrabold, color: COLORS.white },
  name: { fontSize: FONT_SIZE.xl, fontWeight: FONT_WEIGHT.extrabold, color: COLORS.textPrimary },
  signOut: { paddingHorizontal: SPACING.md, paddingTop: SPACING.lg },
});
