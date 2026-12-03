import React, { useCallback, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AppButton, AppInput, ChipGroup, IconButton, InlineAlert, type ChipOption } from '@/components/common';
import { COLORS } from '@/constants/colors';
import { DOCUMENT_TYPE_LABELS } from '@/constants/labels';
import { LOGIN_ROUTE } from '@/constants/routes';
import { FONT_SIZE, FONT_WEIGHT, SHADOW, SPACING } from '@/constants/theme';
import { useRegister } from '@/features/auth/hooks/use-auth-actions';
import { useForm } from '@/hooks/use-form';
import { PERSON_DOCUMENT_TYPES, type PersonDocumentType } from '@/types/person.types';
import { FIELD_LIMITS, firstError, personDocumentError, validators, type FieldErrors } from '@/utils/validators';

interface RegisterValues {
  documentType: PersonDocumentType;
  documentNumber: string;
  firstNames: string;
  lastNames: string;
  phone: string;
  email: string;
  password: string;
  confirmPassword: string;
}

const INITIAL_VALUES: RegisterValues = {
  documentType: 'DNI',
  documentNumber: '',
  firstNames: '',
  lastNames: '',
  phone: '',
  email: '',
  password: '',
  confirmPassword: '',
};

const DOCUMENT_TYPE_OPTIONS: ChipOption<PersonDocumentType>[] = PERSON_DOCUMENT_TYPES.map((type) => ({
  value: type,
  label: DOCUMENT_TYPE_LABELS[type],
}));

/** Mirrors RegisterRequestDTO validation. */
const validateRegister = (values: RegisterValues): FieldErrors<RegisterValues> => ({
  documentNumber: firstError(
    values.documentNumber,
    validators.required,
    validators.maxLength(FIELD_LIMITS.documentNumberMax),
    (value) => personDocumentError(values.documentType, value),
  ),
  firstNames: firstError(values.firstNames, validators.required, validators.maxLength(FIELD_LIMITS.nameMax)),
  lastNames: firstError(
    values.lastNames,
    ...(values.documentType === 'RUC' ? [] : [validators.required]),
    validators.maxLength(FIELD_LIMITS.nameMax),
  ),
  phone: firstError(values.phone, validators.required, validators.phone),
  email: firstError(values.email, validators.required, validators.email, validators.maxLength(FIELD_LIMITS.nameMax)),
  password: firstError(
    values.password,
    validators.required,
    validators.minLength(FIELD_LIMITS.passwordMin),
    validators.maxLength(FIELD_LIMITS.passwordMax),
  ),
  confirmPassword: values.confirmPassword === values.password ? undefined : 'Las contraseñas no coinciden.',
});

export default function RegisterScreen() {
  const insets = useSafeAreaInsets();
  const [showPassword, setShowPassword] = useState(false);
  const [registered, setRegistered] = useState(false);
  const { values, errors, setField, validate } = useForm(INITIAL_VALUES, validateRegister);
  const { register, pending, error, clearError } = useRegister();
  const goToLogin = useCallback(() => router.replace(LOGIN_ROUTE), []);

  const handleRegister = async () => {
    if (!validate()) return;
    const created = await register({
        documentType: values.documentType,
        documentNumber: values.documentNumber.trim(),
        firstNames: values.firstNames.trim(),
        lastNames: values.lastNames.trim(),
        phone: values.phone.trim(),
        email: values.email.trim(),
        password: values.password,
      });
    if (created) setRegistered(true);
  };

  const passwordToggle = (
    <IconButton
      icon={showPassword ? 'eye-off-outline' : 'eye-outline'}
      accessibilityLabel={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
      onPress={() => setShowPassword((visible) => !visible)}
      color={COLORS.textMuted}
      size={18}
    />
  );

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar backgroundColor={COLORS.primaryDark} barStyle="light-content" />
      <View style={[styles.hero, { paddingTop: insets.top + SPACING.md }]}>
        <IconButton
          icon="arrow-back"
          accessibilityLabel="Volver al inicio de sesión"
          onPress={() => (router.canGoBack() ? router.back() : goToLogin())}
          color={COLORS.white}
          disabled={pending}
          style={[styles.backButton, { top: insets.top + SPACING.sm }]}
        />
        <View style={styles.logoCircle}>
          <Ionicons name="person-add-outline" size={30} color={COLORS.white} />
        </View>
        <Text style={styles.title} accessibilityRole="header">
          Crear cuenta
        </Text>
        <Text style={styles.tagline}>FarmAgro — Registro de clientes</Text>
      </View>

      <ScrollView
        contentContainerStyle={[styles.form, { paddingBottom: insets.bottom + SPACING.xxl }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {registered ? (
          <View style={styles.success} accessibilityRole="alert" accessibilityLiveRegion="polite">
            <Ionicons name="checkmark-circle" size={48} color={COLORS.success} />
            <Text style={styles.successTitle}>¡Cuenta creada!</Text>
            <Text style={styles.successText}>Ya puedes iniciar sesión con tu correo y contraseña.</Text>
            <AppButton label="Ir al inicio de sesión" icon="log-in-outline" onPress={goToLogin} style={styles.fullWidth} />
          </View>
        ) : (
          <>
            <Text style={styles.fieldLabel}>Tipo de documento</Text>
            <ChipGroup
              label="Tipo de documento"
              options={DOCUMENT_TYPE_OPTIONS}
              value={values.documentType}
              onChange={(value) => setField('documentType', value)}
              disabled={pending}
            />
            <AppInput
              label="Número de documento"
              icon="card-outline"
              value={values.documentNumber}
              onChangeText={(value) => setField('documentNumber', value)}
              error={errors.documentNumber}
              placeholder="Ej: 12345678"
              keyboardType={values.documentType === 'CE' || values.documentType === 'PAS' ? 'default' : 'numeric'}
              maxLength={FIELD_LIMITS.documentNumberMax}
              editable={!pending}
            />
            <AppInput
              label="Nombres"
              icon="person-outline"
              value={values.firstNames}
              onChangeText={(value) => setField('firstNames', value)}
              error={errors.firstNames}
              placeholder="Ej: Juan Carlos"
              autoCapitalize="words"
              editable={!pending}
            />
            <AppInput
              label="Apellidos"
              icon="person-outline"
              value={values.lastNames}
              onChangeText={(value) => setField('lastNames', value)}
              error={errors.lastNames}
              placeholder="Ej: García López"
              autoCapitalize="words"
              editable={!pending}
            />
            <AppInput
              label="Teléfono"
              icon="call-outline"
              value={values.phone}
              onChangeText={(value) => setField('phone', value)}
              error={errors.phone}
              placeholder="9 dígitos"
              keyboardType="phone-pad"
              maxLength={FIELD_LIMITS.phoneDigits}
              editable={!pending}
            />
            <AppInput
              label="Correo electrónico"
              icon="mail-outline"
              value={values.email}
              onChangeText={(value) => setField('email', value)}
              error={errors.email}
              placeholder="correo@ejemplo.com"
              keyboardType="email-address"
              autoComplete="email"
              editable={!pending}
            />
            <AppInput
              label="Contraseña"
              icon="lock-closed-outline"
              value={values.password}
              onChangeText={(value) => setField('password', value)}
              error={errors.password}
              placeholder={`Mínimo ${FIELD_LIMITS.passwordMin} caracteres`}
              secureTextEntry={!showPassword}
              editable={!pending}
              trailing={passwordToggle}
            />
            <AppInput
              label="Confirmar contraseña"
              icon="shield-checkmark-outline"
              value={values.confirmPassword}
              onChangeText={(value) => setField('confirmPassword', value)}
              error={errors.confirmPassword}
              placeholder="Repite la contraseña"
              secureTextEntry={!showPassword}
              editable={!pending}
            />
            <InlineAlert message={error} onDismiss={clearError} />
            <AppButton label="Crear cuenta" icon="person-add-outline" onPress={handleRegister} loading={pending} style={styles.submit} />
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  hero: {
    backgroundColor: COLORS.primaryDark,
    alignItems: 'center',
    paddingBottom: SPACING.xl,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    gap: SPACING.sm,
  },
  backButton: { position: 'absolute', left: SPACING.md },
  logoCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    ...SHADOW.md,
  },
  title: { fontSize: FONT_SIZE.xxl, fontWeight: FONT_WEIGHT.extrabold, color: COLORS.white },
  tagline: { fontSize: FONT_SIZE.sm, color: COLORS.accent },
  form: { paddingHorizontal: SPACING.lg, paddingTop: SPACING.lg },
  fieldLabel: { fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.semibold, color: COLORS.textSecondary, marginBottom: SPACING.xs },
  submit: { marginTop: SPACING.sm },
  success: { alignItems: 'center', gap: SPACING.sm, paddingTop: SPACING.xl },
  successTitle: { fontSize: FONT_SIZE.xl, fontWeight: FONT_WEIGHT.extrabold, color: COLORS.textPrimary },
  successText: { fontSize: FONT_SIZE.md, color: COLORS.textSecondary, textAlign: 'center', marginBottom: SPACING.md },
  fullWidth: { alignSelf: 'stretch' },
});
