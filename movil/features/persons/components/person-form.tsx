import React, { useCallback } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppInput } from '@/components/common/app-input';
import { ChipGroup, type ChipOption } from '@/components/common/chip-group';
import { FormModal } from '@/components/common/form-modal';
import { COLORS, ROLE_COLORS } from '@/constants/colors';
import { ROLE_LABELS } from '@/constants/labels';
import { FONT_SIZE, FONT_WEIGHT, SPACING } from '@/constants/theme';
import { useAsyncAction } from '@/hooks/use-async-action';
import { useForm } from '@/hooks/use-form';
import { EMPTY_PERSON_FORM, getFullName, toPersonFormValues, toPersonRequest } from '@/services/mappers/person.mapper';
import { PERSON_DOCUMENT_TYPES, ROLES, type Person, type PersonDocumentType, type PersonRequest, type Role } from '@/types/person.types';
import { FIELD_LIMITS } from '@/utils/validators';
import { LocationPicker } from '@/features/locations/components/location-picker';
import { validatePersonForm } from '../utils/person-validation';

const DOCUMENT_TYPE_OPTIONS: ChipOption<PersonDocumentType>[] = PERSON_DOCUMENT_TYPES.map((type) => ({ value: type, label: type }));
const ROLE_OPTIONS: ChipOption<Role>[] = ROLES.map((role) => ({ value: role, label: ROLE_LABELS[role], color: ROLE_COLORS[role] }));

interface PersonFormProps {
  visible: boolean;
  /** Person being edited; omit to create. Remount with `key` when it changes. */
  person?: Person | null;
  onClose: () => void;
  onSubmit: (payload: PersonRequest) => Promise<void>;
}

export function PersonForm({ visible, person, onClose, onSubmit }: PersonFormProps) {
  const isEdit = Boolean(person);
  const validateValues = useCallback((values: typeof EMPTY_PERSON_FORM) => validatePersonForm(values, isEdit), [isEdit]);
  const { values, errors, setField, validate } = useForm(person ? toPersonFormValues(person) : EMPTY_PERSON_FORM, validateValues);
  const { pending, error, run } = useAsyncAction();

  const handleSubmit = async () => {
    if (!validate()) return;
    const saved = await run(() => onSubmit(toPersonRequest(values)));
    if (saved) onClose();
  };

  return (
    <FormModal
      visible={visible}
      title={person ? `Editar a ${getFullName(person)}` : 'Nueva persona'}
      submitLabel={isEdit ? 'Guardar cambios' : 'Crear persona'}
      submitting={pending}
      submitError={error}
      onClose={onClose}
      onSubmit={handleSubmit}
    >
      <SectionTitle label="Datos personales" />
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
        value={values.documentNumber}
        onChangeText={(value) => setField('documentNumber', value)}
        error={errors.documentNumber}
        keyboardType={values.documentType === 'CE' || values.documentType === 'PAS' ? 'default' : 'numeric'}
        maxLength={FIELD_LIMITS.documentNumberMax}
        editable={!pending}
      />
      <AppInput
        label="Nombres"
        value={values.firstNames}
        onChangeText={(value) => setField('firstNames', value)}
        error={errors.firstNames}
        placeholder="Ej: Juan Carlos"
        autoCapitalize="words"
        editable={!pending}
      />
      <AppInput
        label="Apellidos"
        value={values.lastNames}
        onChangeText={(value) => setField('lastNames', value)}
        error={errors.lastNames}
        placeholder="Ej: García López"
        autoCapitalize="words"
        editable={!pending}
      />
      <SectionTitle label="Contacto" />
      <AppInput
        label="Teléfono"
        value={values.phone}
        onChangeText={(value) => setField('phone', value)}
        error={errors.phone}
        keyboardType="phone-pad"
        maxLength={FIELD_LIMITS.phoneDigits}
        placeholder="9 dígitos"
        editable={!pending}
      />
      <AppInput
        label="Correo electrónico"
        value={values.email}
        onChangeText={(value) => setField('email', value)}
        error={errors.email}
        keyboardType="email-address"
        autoComplete="email"
        placeholder="usuario@correo.com"
        editable={!pending}
      />
      <SectionTitle label="Acceso y rol" />
      <AppInput
        label={isEdit ? 'Nueva contraseña (opcional)' : 'Contraseña'}
        value={values.password}
        onChangeText={(value) => setField('password', value)}
        error={errors.password}
        secureTextEntry
        placeholder={`Mínimo ${FIELD_LIMITS.passwordMin} caracteres`}
        editable={!pending}
      />
      <Text style={styles.fieldLabel}>Rol</Text>
      <ChipGroup label="Rol" options={ROLE_OPTIONS} value={values.role} onChange={(value) => setField('role', value)} disabled={pending} />
      {values.role === 'CLIENT' ? (
        <>
          <SectionTitle label="Datos de cliente" />
          <AppInput
            label="Dirección"
            value={values.address}
            onChangeText={(value) => setField('address', value)}
            error={errors.address}
            placeholder="Dirección completa"
            autoCapitalize="sentences"
            multiline
            editable={!pending}
          />
          <LocationPicker
            label="Distrito de entrega"
            value={values.ubigeoId}
            onChange={(value) => setField('ubigeoId', value)}
            error={errors.ubigeoId}
            disabled={pending}
          />
        </>
      ) : null}
    </FormModal>
  );
}

function SectionTitle({ label }: { label: string }) {
  return (
    <View style={styles.sectionRow} accessibilityRole="header">
      <View style={styles.sectionLine} />
      <Text style={styles.sectionLabel}>{label}</Text>
      <View style={styles.sectionLine} />
    </View>
  );
}

const styles = StyleSheet.create({
  sectionRow: { flexDirection: 'row', alignItems: 'center', marginVertical: SPACING.sm + SPACING.xs, gap: SPACING.sm },
  sectionLine: { flex: 1, height: 1, backgroundColor: COLORS.border },
  sectionLabel: {
    fontSize: FONT_SIZE.xs,
    fontWeight: FONT_WEIGHT.bold,
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  fieldLabel: { fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.semibold, color: COLORS.textSecondary, marginBottom: SPACING.xs },
});
