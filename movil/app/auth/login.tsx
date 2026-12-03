import React, { useCallback, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AppButton, AppInput, IconButton, InlineAlert } from '@/components/common';
import { COLORS } from '@/constants/colors';
import { FONT_SIZE, FONT_WEIGHT, SHADOW, SPACING } from '@/constants/theme';
import { useLogin } from '@/features/auth/hooks/use-auth-actions';
import { useForm } from '@/hooks/use-form';
import { useAuthStore } from '@/store/auth.store';
import { firstError, validators, type FieldErrors } from '@/utils/validators';

interface LoginValues {
  email: string;
  password: string;
}

const INITIAL_VALUES: LoginValues = { email: '', password: '' };

const validateLogin = (values: LoginValues): FieldErrors<LoginValues> => ({
  email: firstError(values.email, validators.required, validators.email),
  password: firstError(values.password, validators.required),
});

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const sessionExpired = useAuthStore((state) => state.expired);
  const [showPassword, setShowPassword] = useState(false);
  const { values, errors, setField, validate } = useForm(INITIAL_VALUES, validateLogin);
  const { login, pending, error, clearError } = useLogin();

  const handleLogin = useCallback(async () => {
    if (!validate()) return;
    await login({ email: values.email.trim(), password: values.password });
  }, [login, validate, values.email, values.password]);

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar backgroundColor={COLORS.primaryDark} barStyle="light-content" />
      <View style={[styles.hero, { paddingTop: insets.top + SPACING.md }]}>
        <View style={styles.logoCircle}>
          <Ionicons name="leaf" size={38} color={COLORS.white} />
        </View>
        <Text style={styles.appName}>FarmAgro</Text>
        <Text style={styles.tagline}>Sistema de Gestión Agrícola</Text>
      </View>

      <ScrollView
        contentContainerStyle={[styles.form, { paddingBottom: insets.bottom + SPACING.xxl }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.formTitle} accessibilityRole="header">
          Iniciar sesión
        </Text>
        <Text style={styles.formSubtitle}>Ingresa con tu cuenta registrada</Text>

        {sessionExpired ? (
          <Text style={styles.notice} accessibilityRole="alert">
            Tu sesión expiró. Vuelve a iniciar sesión.
          </Text>
        ) : null}

        <AppInput
          label="Correo electrónico"
          icon="mail-outline"
          value={values.email}
          onChangeText={(value) => setField('email', value)}
          error={errors.email}
          placeholder="usuario@farmagro.com"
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
          placeholder="••••••••"
          secureTextEntry={!showPassword}
          autoComplete="password"
          editable={!pending}
          onSubmitEditing={handleLogin}
          trailing={
            <IconButton
              icon={showPassword ? 'eye-off-outline' : 'eye-outline'}
              accessibilityLabel={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              onPress={() => setShowPassword((visible) => !visible)}
              color={COLORS.textMuted}
              size={18}
            />
          }
        />

        <InlineAlert message={error} onDismiss={clearError} />

        <AppButton label="Ingresar" icon="log-in-outline" onPress={handleLogin} loading={pending} style={styles.submit} />

        <View style={styles.footer}>
          <Text style={styles.footerText}>¿No tienes cuenta?</Text>
          <AppButton
            label="Regístrate"
            variant="outline"
            onPress={() => router.push('/auth/register')}
            disabled={pending}
            style={styles.registerButton}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  hero: {
    backgroundColor: COLORS.primaryDark,
    alignItems: 'center',
    paddingBottom: SPACING.xxl,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    gap: SPACING.sm,
  },
  logoCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.sm,
    ...SHADOW.md,
  },
  appName: { fontSize: FONT_SIZE.hero, fontWeight: FONT_WEIGHT.extrabold, color: COLORS.white, letterSpacing: 1 },
  tagline: { fontSize: FONT_SIZE.sm, color: COLORS.accent },
  form: { paddingHorizontal: SPACING.lg, paddingTop: SPACING.xl },
  formTitle: { fontSize: FONT_SIZE.xxl, fontWeight: FONT_WEIGHT.extrabold, color: COLORS.textPrimary },
  formSubtitle: { fontSize: FONT_SIZE.sm, color: COLORS.textMuted, marginTop: SPACING.xs, marginBottom: SPACING.lg },
  notice: {
    color: COLORS.textPrimary,
    backgroundColor: COLORS.warningSoft,
    borderColor: COLORS.warning,
    borderWidth: 1,
    borderRadius: SPACING.sm,
    padding: SPACING.sm,
    marginBottom: SPACING.md,
    fontSize: FONT_SIZE.sm,
  },
  submit: { marginTop: SPACING.md },
  footer: { alignItems: 'center', marginTop: SPACING.lg, gap: SPACING.sm },
  footerText: { fontSize: FONT_SIZE.md, color: COLORS.textMuted },
  registerButton: { alignSelf: 'stretch' },
});
