import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { AppInput } from '@/components/common/app-input';
import { ChipGroup, type ChipOption } from '@/components/common/chip-group';
import { FormModal } from '@/components/common/form-modal';
import { TagInput } from '@/components/common/tag-input';
import { COLORS } from '@/constants/colors';
import { FONT_SIZE, FONT_WEIGHT, SPACING } from '@/constants/theme';
import { useAsyncAction } from '@/hooks/use-async-action';
import { useForm } from '@/hooks/use-form';
import { EMPTY_SUPPLIER_FORM, toSupplierFormValues, toSupplierRequest } from '@/services/mappers/supplier.mapper';
import {
  SUPPLIER_DOCUMENT_TYPES,
  type Supplier,
  type SupplierDocumentType,
  type SupplierRequest,
} from '@/types/supplier.types';
import { FIELD_LIMITS } from '@/utils/validators';
import { LocationPicker } from '@/features/locations/components/location-picker';
import { validateSupplierForm } from '../utils/supplier-validation';

const DOCUMENT_TYPE_OPTIONS: ChipOption<SupplierDocumentType>[] = SUPPLIER_DOCUMENT_TYPES.map((type) => ({
  value: type,
  label: type,
}));

interface SupplierFormProps {
  visible: boolean;
  supplier?: Supplier | null;
  onClose: () => void;
  onSubmit: (payload: SupplierRequest) => Promise<void>;
}

export function SupplierForm({ visible, supplier, onClose, onSubmit }: SupplierFormProps) {
  const { values, errors, setField, validate } = useForm(
    supplier ? toSupplierFormValues(supplier) : EMPTY_SUPPLIER_FORM,
    validateSupplierForm,
  );
  const { pending, error, run } = useAsyncAction();

  const handleSubmit = async () => {
    if (!validate()) return;
    const saved = await run(() => onSubmit(toSupplierRequest(values)));
    if (saved) onClose();
  };

  return (
    <FormModal
      visible={visible}
      title={supplier ? 'Editar proveedor' : 'Nuevo proveedor'}
      submitLabel={supplier ? 'Guardar cambios' : 'Crear proveedor'}
      submitting={pending}
      submitError={error}
      onClose={onClose}
      onSubmit={handleSubmit}
    >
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
        placeholder="Ej: 20123456789"
        keyboardType={values.documentType === 'CE' ? 'default' : 'numeric'}
        maxLength={FIELD_LIMITS.supplierDocumentNumberMax}
        editable={!pending}
      />
      <AppInput
        label="Razón social"
        value={values.businessName}
        onChangeText={(value) => setField('businessName', value)}
        error={errors.businessName}
        placeholder="Ej: Agroquímicos SAC"
        autoCapitalize="words"
        editable={!pending}
      />
      <AppInput
        label="Contacto (opcional)"
        value={values.contactName}
        onChangeText={(value) => setField('contactName', value)}
        placeholder="Ej: Juan Pérez"
        autoCapitalize="words"
        editable={!pending}
      />
      <AppInput
        label="Teléfono"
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
        value={values.email}
        onChangeText={(value) => setField('email', value)}
        error={errors.email}
        placeholder="proveedor@ejemplo.com"
        keyboardType="email-address"
        editable={!pending}
      />
      <AppInput
        label="Dirección"
        value={values.address}
        onChangeText={(value) => setField('address', value)}
        error={errors.address}
        placeholder="Av. Principal 123, Lima"
        autoCapitalize="sentences"
        editable={!pending}
      />
      <LocationPicker
        label="Ubicación"
        value={values.ubigeoId}
        onChange={(value) => setField('ubigeoId', value)}
        error={errors.ubigeoId}
        disabled={pending}
      />
      <TagInput
        label="Categorías de productos"
        tags={values.productCategories}
        onChange={(categories) => setField('productCategories', categories)}
        placeholder="Ej: Fungicidas"
        disabled={pending}
      />
    </FormModal>
  );
}

const styles = StyleSheet.create({
  fieldLabel: { fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.semibold, color: COLORS.textSecondary, marginBottom: SPACING.xs },
});
