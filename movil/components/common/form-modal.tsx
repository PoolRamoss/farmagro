import React from 'react';
import { KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppButton } from './app-button';
import { IconButton } from './icon-button';
import { COLORS } from '@/constants/colors';
import { FONT_SIZE, FONT_WEIGHT, SPACING } from '@/constants/theme';

interface FormModalProps {
  visible: boolean;
  title: string;
  submitLabel: string;
  submitting: boolean;
  /** Error returned by the server, shown above the submit button. */
  submitError?: string | null;
  onClose: () => void;
  onSubmit: () => void;
  children: React.ReactNode;
}

/**
 * Full-screen form dialog. The Android back button closes it (onRequestClose) and
 * `accessibilityViewIsModal` keeps screen readers inside it while it is open.
 */
export function FormModal({
  visible,
  title,
  submitLabel,
  submitting,
  submitError,
  onClose,
  onSubmit,
  children,
}: FormModalProps) {
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={submitting ? undefined : onClose}>
      <KeyboardAvoidingView
        style={styles.root}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        accessibilityViewIsModal
      >
        <View style={[styles.header, { paddingTop: insets.top + SPACING.sm }]}>
          <IconButton
            icon="close"
            accessibilityLabel="Cerrar formulario"
            onPress={onClose}
            color={COLORS.white}
            disabled={submitting}
          />
          <Text style={styles.title} accessibilityRole="header" numberOfLines={1}>
            {title}
          </Text>
          <View style={styles.headerSpacer} />
        </View>
        <ScrollView
          contentContainerStyle={[styles.body, { paddingBottom: insets.bottom + SPACING.xl }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {children}
          {submitError ? (
            <Text style={styles.submitError} accessibilityRole="alert" accessibilityLiveRegion="polite">
              {submitError}
            </Text>
          ) : null}
          <AppButton label={submitLabel} icon="save-outline" onPress={onSubmit} loading={submitting} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primaryDark,
    paddingBottom: SPACING.md,
    paddingHorizontal: SPACING.sm,
  },
  title: { flex: 1, textAlign: 'center', color: COLORS.white, fontSize: FONT_SIZE.lg, fontWeight: FONT_WEIGHT.bold },
  headerSpacer: { width: 40 },
  body: { padding: SPACING.lg - SPACING.xs },
  submitError: {
    color: COLORS.error,
    fontSize: FONT_SIZE.sm,
    marginBottom: SPACING.md,
    padding: SPACING.sm,
    borderRadius: SPACING.sm,
    backgroundColor: COLORS.errorSoft,
  },
});
