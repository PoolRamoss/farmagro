import React from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { AppInput } from '@/components/common/app-input';
import { ChipGroup, type ChipOption } from '@/components/common/chip-group';
import { FormModal } from '@/components/common/form-modal';
import { TagInput } from '@/components/common/tag-input';
import { COLORS, TOXICITY_COLORS } from '@/constants/colors';
import { FONT_SIZE, FONT_WEIGHT, RADIUS, SPACING } from '@/constants/theme';
import { useAsyncAction } from '@/hooks/use-async-action';
import { useForm } from '@/hooks/use-form';
import { EMPTY_PRODUCT_FORM, toProductFormValues, toProductRequest } from '@/services/mappers/product.mapper';
import { TOXICITY_LEVELS, type Product, type ProductRequest, type ToxicityLevel } from '@/types/product.types';
import { FIELD_LIMITS } from '@/utils/validators';
import { validateProductForm } from '../utils/product-validation';

const TOXICITY_OPTIONS: ChipOption<ToxicityLevel>[] = TOXICITY_LEVELS.map((level) => ({
  value: level,
  label: `Clase ${level}`,
  color: TOXICITY_COLORS[level],
}));

interface ProductFormProps {
  visible: boolean;
  product?: Product | null;
  onClose: () => void;
  onSubmit: (payload: ProductRequest) => Promise<void>;
}

export function ProductForm({ visible, product, onClose, onSubmit }: ProductFormProps) {
  const { values, errors, setField, validate } = useForm(
    product ? toProductFormValues(product) : EMPTY_PRODUCT_FORM,
    (formValues) => validateProductForm(formValues, !product),
  );
  const { pending, error, run } = useAsyncAction();

  const handleSubmit = async () => {
    if (!validate()) return;
    const saved = await run(() => onSubmit(toProductRequest(values, product ?? undefined)));
    if (saved) onClose();
  };

  return (
    <FormModal
      visible={visible}
      title={product ? 'Editar producto' : 'Nuevo producto'}
      submitLabel={product ? 'Guardar cambios' : 'Crear producto'}
      submitting={pending}
      submitError={error}
      onClose={onClose}
      onSubmit={handleSubmit}
    >
      <AppInput
        label="Nombre del producto"
        value={values.name}
        onChangeText={(value) => setField('name', value)}
        error={errors.name}
        placeholder="Ej: Roundup 480 SL"
        autoCapitalize="sentences"
        editable={!pending}
      />
      <AppInput
        label="Marca"
        value={values.brand}
        onChangeText={(value) => setField('brand', value)}
        error={errors.brand}
        placeholder="Ej: Bayer"
        autoCapitalize="words"
        editable={!pending}
      />
      <AppInput
        label="Descripción"
        value={values.description}
        onChangeText={(value) => setField('description', value)}
        error={errors.description}
        placeholder={`Entre ${FIELD_LIMITS.productDescriptionMin} y ${FIELD_LIMITS.productDescriptionMax} caracteres`}
        autoCapitalize="sentences"
        multiline
        editable={!pending}
      />
      <AppInput
        label="Registro sanitario (opcional)"
        value={values.sanitaryRegistration}
        onChangeText={(value) => setField('sanitaryRegistration', value)}
        error={errors.sanitaryRegistration}
        placeholder="Ej: SENASA-001"
        autoCapitalize="characters"
        editable={!pending}
      />
      <AppInput
        label="Principio activo (opcional)"
        value={values.activeIngredient}
        onChangeText={(value) => setField('activeIngredient', value)}
        placeholder="Ej: Glifosato 48%"
        autoCapitalize="sentences"
        editable={!pending}
      />
      <AppInput
        label="URL de imagen (opcional)"
        value={values.imageUrl}
        onChangeText={(value) => setField('imageUrl', value)}
        error={errors.imageUrl}
        placeholder="https://ejemplo.com/imagen.jpg"
        keyboardType="url"
        editable={!pending}
      />
      {!product ? (
        <AppInput
          label="Precio de venta (S/)"
          value={values.price}
          onChangeText={(value) => setField('price', value)}
          error={errors.price}
          placeholder="Ej: 38.50"
          keyboardType="decimal-pad"
          editable={!pending}
        />
      ) : null}
      {!product ? (
        <Text style={styles.fieldHint}>Se creará una presentación estándar con 100 unidades de stock inicial.</Text>
      ) : null}
      <Text style={styles.fieldLabel}>Nivel de toxicidad</Text>
      <ChipGroup
        label="Nivel de toxicidad"
        options={TOXICITY_OPTIONS}
        value={values.toxicityLevel}
        onChange={(value) => setField('toxicityLevel', value)}
        disabled={pending}
      />
      <View style={styles.switchRow}>
        <View style={styles.switchInfo}>
          <Text style={styles.switchLabel} nativeID="requires-license-label">
            Requiere licencia
          </Text>
          <Text style={styles.switchHint}>El comprador debe presentar licencia de uso</Text>
        </View>
        <Switch
          value={values.requiresLicense}
          onValueChange={(value) => setField('requiresLicense', value)}
          trackColor={{ false: COLORS.border, true: COLORS.primaryLight }}
          thumbColor={values.requiresLicense ? COLORS.primary : COLORS.inactive}
          disabled={pending}
          accessibilityLabel="Requiere licencia"
          accessibilityLabelledBy="requires-license-label"
        />
      </View>
      <TagInput
        label="Categorías"
        tags={values.categories}
        onChange={(categories) => setField('categories', categories)}
        placeholder="Ej: Herbicidas"
        error={errors.categories}
        disabled={pending}
      />
    </FormModal>
  );
}

const styles = StyleSheet.create({
  fieldLabel: { fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.semibold, color: COLORS.textSecondary, marginBottom: SPACING.xs },
  fieldHint: { fontSize: FONT_SIZE.xs + 1, color: COLORS.textMuted, marginTop: -SPACING.xs, marginBottom: SPACING.sm },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.md,
    padding: SPACING.md - 2,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    marginVertical: SPACING.md,
  },
  switchInfo: { flex: 1, marginRight: SPACING.sm + SPACING.xs },
  switchLabel: { fontSize: FONT_SIZE.md, fontWeight: FONT_WEIGHT.bold, color: COLORS.textPrimary },
  switchHint: { fontSize: FONT_SIZE.xs + 1, color: COLORS.textMuted, marginTop: 2 },
});
