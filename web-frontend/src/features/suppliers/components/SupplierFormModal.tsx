import FormField from '../../../shared/components/FormField';
import Modal from '../../../shared/components/Modal';
import { DOCUMENT_MAX_LENGTH } from '../../../shared/constants/documents';
import { PRODUCT_CATEGORIES } from '../../../shared/constants/productCategories';
import { useAsyncAction } from '../../../shared/hooks/useAsyncAction';
import { useValidatedForm } from '../../../shared/hooks/useValidatedForm';
import { formatLocation, useGeographicLocations } from '../../locations/hooks/useGeographicLocations';
import { SUPPLIER_DOCUMENT_TYPES, type Supplier, type SupplierRequest } from '../types/supplier.types';
import {
  toSupplierFormValues,
  toSupplierRequest,
  validateSupplierField,
  validateSupplierForm,
} from '../utils/supplierForm';
import formStyles from '../../../shared/styles/Form.module.css';
import pageStyles from '../../../shared/styles/AdminPage.module.css';

interface SupplierFormModalProps {
  supplier: Supplier | null;
  onClose: () => void;
  /** Persists the supplier; must reject on failure so the dialog stays open. */
  onSave: (request: SupplierRequest) => Promise<void>;
}

/** Create/edit dialog; remounted per record through `key` by the parent. */
export default function SupplierFormModal({ supplier, onClose, onSave }: SupplierFormModalProps) {
  const isEdit = supplier !== null;
  const save = useAsyncAction();
  const { locations, loadError: locationsError } = useGeographicLocations();
  const { values, errors, setField, validate } = useValidatedForm(toSupplierFormValues(supplier), {
    validateField: validateSupplierField,
    validateForm: validateSupplierForm,
  });

  const toggleCategory = (category: string) => {
    const selected = values.productCategories;
    setField(
      'productCategories',
      selected.includes(category) ? selected.filter((item) => item !== category) : [...selected, category],
    );
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    const saved = await save.run(() => onSave(toSupplierRequest(values)));
    if (saved) onClose();
  };

  return (
    <Modal
      title={isEdit ? 'Editar proveedor' : 'Nuevo proveedor'}
      subtitle={isEdit ? supplier.businessName : 'Completa los datos del proveedor'}
      onClose={onClose}
      closeDisabled={save.isPending}
      footer={
        <>
          <button type="button" className={pageStyles.btnSecondary} onClick={onClose} disabled={save.isPending}>
            Cancelar
          </button>
          <button type="submit" form="supplier-form" className={pageStyles.btnPrimary} disabled={save.isPending}>
            {save.isPending ? 'Guardando...' : isEdit ? 'Guardar cambios' : 'Crear proveedor'}
          </button>
        </>
      }
    >
      <form
        id="supplier-form"
        className={formStyles.form}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void handleSubmit();
        }}
      >
        {save.error && <div className={formStyles.formError} role="alert">{save.error}</div>}

        <div className={formStyles.divider}>Datos de la empresa</div>
        <div className={formStyles.field} role="group" aria-label="Tipo de documento">
          <span className={formStyles.label}>Tipo de documento</span>
          <div className={formStyles.chipGroup}>
            {SUPPLIER_DOCUMENT_TYPES.map((documentType) => (
              <button key={documentType} type="button" aria-pressed={values.documentType === documentType}
                className={`${formStyles.chip} ${values.documentType === documentType ? formStyles.chipActive : ''}`}
                onClick={() => setField('documentType', documentType)}>
                {documentType}
              </button>
            ))}
          </div>
        </div>

        <div className={formStyles.formRow}>
          <FormField label="N° de documento" error={errors.documentNumber}>
            {(control) => (
              <input {...control} className={formStyles.input} value={values.documentNumber}
                maxLength={DOCUMENT_MAX_LENGTH[values.documentType]} placeholder="20123456789"
                onChange={(event) => setField('documentNumber', event.target.value)} />
            )}
          </FormField>
          <FormField label="Razón social" error={errors.businessName}>
            {(control) => (
              <input {...control} className={formStyles.input} value={values.businessName} placeholder="Empresa S.A.C."
                onChange={(event) => setField('businessName', event.target.value)} />
            )}
          </FormField>
        </div>

        <div className={formStyles.divider}>Contacto</div>
        <div className={formStyles.formRow}>
          <FormField label="Persona de contacto">
            {(control) => (
              <input {...control} className={formStyles.input} value={values.contactName} placeholder="Nombre del contacto"
                onChange={(event) => setField('contactName', event.target.value)} />
            )}
          </FormField>
          <FormField label="Teléfono" error={errors.phone}>
            {(control) => (
              <input {...control} className={formStyles.input} type="tel" inputMode="numeric" maxLength={9}
                value={values.phone} placeholder="9 dígitos" onChange={(event) => setField('phone', event.target.value)} />
            )}
          </FormField>
        </div>
        <div className={formStyles.formRow}>
          <FormField label="Correo electrónico" error={errors.email}>
            {(control) => (
              <input {...control} className={formStyles.input} type="email" value={values.email}
                placeholder="correo@empresa.com" onChange={(event) => setField('email', event.target.value)} />
            )}
          </FormField>
          <FormField label="Dirección" error={errors.address}>
            {(control) => (
              <input {...control} className={formStyles.input} value={values.address} placeholder="Av. Principal 123"
                onChange={(event) => setField('address', event.target.value)} />
            )}
          </FormField>
        </div>

        <FormField label="Ubicación (ubigeo)" error={errors.ubigeoId ?? locationsError ?? undefined}>
          {(control) => (
            <select {...control} className={formStyles.input} value={values.ubigeoId ?? ''}
              onChange={(event) => setField('ubigeoId', Number(event.target.value) || null)}>
              <option value="">Seleccione ubicación...</option>
              {locations.map((location) => (
                <option key={location.ubigeoId} value={location.ubigeoId}>{formatLocation(location)}</option>
              ))}
            </select>
          )}
        </FormField>

        <div className={formStyles.divider}>Categorías de productos</div>
        <div className={formStyles.field} role="group" aria-label="Categorías que provee">
          <span className={formStyles.label}>Selecciona las categorías que provee</span>
          <div className={formStyles.chipGroup}>
            {PRODUCT_CATEGORIES.map((category) => {
              const selected = values.productCategories.includes(category.value);
              return (
                <button key={category.value} type="button" aria-pressed={selected}
                  className={`${formStyles.chip} ${selected ? formStyles.chipActive : ''}`}
                  onClick={() => toggleCategory(category.value)}>
                  {category.label}
                </button>
              );
            })}
          </div>
        </div>
      </form>
    </Modal>
  );
}
