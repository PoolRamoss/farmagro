import FormField from '../../../shared/components/FormField';
import Modal from '../../../shared/components/Modal';
import { PRODUCT_CATEGORIES } from '../../../shared/constants/productCategories';
import { useState } from 'react';
import { useAsyncAction } from '../../../shared/hooks/useAsyncAction';
import { useValidatedForm } from '../../../shared/hooks/useValidatedForm';
import type { Product, ProductRequest } from '../types/product.types';
import type { ProductImageChange } from '../utils/productImage';
import ProductImageField from './ProductImageField';
import {
  MIN_DESCRIPTION_LENGTH,
  toProductFormValues,
  toProductRequest,
  validateProductField,
  validateProductForm,
} from '../utils/productForm';
import formStyles from '../../../shared/styles/Form.module.css';
import pageStyles from '../../../shared/styles/AdminPage.module.css';

interface ProductFormModalProps {
  product: Product | null;
  onClose: () => void;
  /** Persists the product and its picture change; must reject on failure so the dialog stays open. */
  onSave: (request: ProductRequest, image: ProductImageChange | null) => Promise<void>;
}

/** Create/edit dialog; remounted per record through `key` by the parent. */
export default function ProductFormModal({ product, onClose, onSave }: ProductFormModalProps) {
  const isEdit = product !== null;
  const save = useAsyncAction();
  const [image, setImage] = useState<ProductImageChange | null>(null);
  const { values, errors, setField, validate } = useValidatedForm(toProductFormValues(product), {
    validateField: validateProductField,
    validateForm: validateProductForm,
  });

  const handleSubmit = async () => {
    if (!validate()) return;
    const saved = await save.run(() => onSave(toProductRequest(values, product), image));
    if (saved) onClose();
  };

  return (
    <Modal
      title={isEdit ? 'Editar producto' : 'Nuevo producto'}
      subtitle={isEdit ? product.name : 'Agrega un nuevo agroquímico al catálogo'}
      onClose={onClose}
      closeDisabled={save.isPending}
      footer={
        <>
          <button type="button" className={pageStyles.btnSecondary} onClick={onClose} disabled={save.isPending}>
            Cancelar
          </button>
          <button type="submit" form="product-form" className={pageStyles.btnPrimary} disabled={save.isPending}>
            {save.isPending ? 'Guardando...' : isEdit ? 'Guardar cambios' : 'Crear producto'}
          </button>
        </>
      }
    >
      <form
        id="product-form"
        className={formStyles.form}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void handleSubmit();
        }}
      >
        {save.error && <div className={formStyles.formError} role="alert">{save.error}</div>}

        <div className={formStyles.divider}>Datos del producto</div>
        <div className={formStyles.formRow}>
          <FormField label="Nombre" error={errors.name}>
            {(control) => (
              <input {...control} className={formStyles.input} value={values.name} placeholder="Ej: Roundup Ultra"
                onChange={(event) => setField('name', event.target.value)} />
            )}
          </FormField>
          <FormField label="Marca" error={errors.brand}>
            {(control) => (
              <input {...control} className={formStyles.input} value={values.brand} placeholder="Ej: Bayer"
                onChange={(event) => setField('brand', event.target.value)} />
            )}
          </FormField>
        </div>
        <div className={formStyles.formRow}>
          <FormField label="Categoría" error={errors.category}>
            {(control) => (
              <select {...control} className={formStyles.input} value={values.category}
                onChange={(event) => setField('category', event.target.value)}>
                <option value="">Seleccione...</option>
                {PRODUCT_CATEGORIES.map((category) => (
                  <option key={category.value} value={category.value}>{category.label}</option>
                ))}
              </select>
            )}
          </FormField>
          <FormField label="SKU (opcional)">
            {(control) => (
              <input {...control} className={formStyles.input} value={values.skuCode} placeholder="Ej: PRD001"
                onChange={(event) => setField('skuCode', event.target.value)} />
            )}
          </FormField>
        </div>

        <FormField label="Registro sanitario (opcional)" hint="Ej: SENASA-001. Déjalo vacío si el producto no lo requiere.">
          {(control) => (
            <input {...control} className={formStyles.input} value={values.sanitaryRegistration} maxLength={50}
              placeholder="Ej: SENASA-001"
              onChange={(event) => setField('sanitaryRegistration', event.target.value)} />
          )}
        </FormField>

        <ProductImageField currentUrl={product?.imageUrl} change={image} onChange={setImage} />

        <div className={formStyles.divider}>Presentación y precio comercial</div>
        <div className={formStyles.formRow}>
          <FormField label="Presentación / empaque">
            {(control) => (
              <input {...control} className={formStyles.input} value={values.presentationLabel}
                placeholder="Ej: Botella 1L / Saco 50kg"
                onChange={(event) => setField('presentationLabel', event.target.value)} />
            )}
          </FormField>
          <FormField label="Precio de venta (S/)" error={errors.price}>
            {(control) => (
              <input {...control} className={formStyles.input} type="number" inputMode="decimal" step="0.01" min="0.01"
                value={values.price} placeholder="Ej: 85.00"
                onChange={(event) => setField('price', event.target.value)} />
            )}
          </FormField>
        </div>

        <FormField label="Descripción" error={errors.description} hint={`Mínimo ${MIN_DESCRIPTION_LENGTH} caracteres.`}>
          {(control) => (
            <textarea {...control} className={`${formStyles.input} ${formStyles.textarea}`} rows={3}
              value={values.description} placeholder="Describe el producto"
              onChange={(event) => setField('description', event.target.value)} />
          )}
        </FormField>
      </form>
    </Modal>
  );
}
