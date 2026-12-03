import { useCallback } from 'react';
import FormField from '../../../shared/components/FormField';
import Modal from '../../../shared/components/Modal';
import {
  DOCUMENT_MAX_LENGTH,
  DOCUMENT_TYPE,
  DOCUMENT_TYPE_LABELS,
  DOCUMENT_TYPES,
  type DocumentType,
} from '../../../shared/constants/documents';
import { USER_ROLE, ROLE_LABELS, USER_ROLES, isUserRole } from '../../../shared/constants/roles';
import { useAsyncAction } from '../../../shared/hooks/useAsyncAction';
import { useValidatedForm } from '../../../shared/hooks/useValidatedForm';
import { onValidOption } from '../../../shared/utils/formEvents';
import { formatLocation, useGeographicLocations } from '../../locations/hooks/useGeographicLocations';
import type { Person, PersonRequest } from '../types/person.types';
import {
  toPersonFormValues,
  toPersonRequest,
  validatePersonField,
  validatePersonForm,
  type PersonFormValues,
} from '../utils/personForm';
import formStyles from '../../../shared/styles/Form.module.css';
import pageStyles from '../../../shared/styles/AdminPage.module.css';

interface PersonFormModalProps {
  /** Person being edited, or null to create a new one. */
  person: Person | null;
  onClose: () => void;
  /** Persists the person; must reject on failure so the dialog stays open. */
  onSave: (request: PersonRequest) => Promise<void>;
}

/**
 * Create/edit dialog. The parent mounts it with `key={person?.id ?? 'new'}`,
 * so switching records always starts from fresh initial values.
 */
export default function PersonFormModal({ person, onClose, onSave }: PersonFormModalProps) {
  const isEdit = person !== null;
  const { locations, loadError: locationsError } = useGeographicLocations();
  const save = useAsyncAction();

  const validateField = useCallback(
    (field: keyof PersonFormValues, values: PersonFormValues) => validatePersonField(field, values, isEdit),
    [isEdit],
  );
  const validateForm = useCallback((values: PersonFormValues) => validatePersonForm(values, isEdit), [isEdit]);
  const { values, errors, setField, patchValues, setErrors, validate } = useValidatedForm(
    toPersonFormValues(person),
    { validateField, validateForm },
  );

  const isCompany = values.documentType === DOCUMENT_TYPE.ruc;

  const changeDocumentType = (documentType: DocumentType) => {
    patchValues({ documentType, documentNumber: '', lastNames: '' });
    setErrors((previous) => ({ ...previous, documentNumber: undefined, lastNames: undefined }));
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    const saved = await save.run(() => onSave(toPersonRequest(values, isEdit)));
    if (saved) onClose();
  };

  return (
    <Modal
      title={isEdit ? 'Editar persona' : 'Nueva persona'}
      subtitle={isEdit ? `Editando: ${person.firstNames} ${person.lastNames}` : 'Completa los datos'}
      onClose={onClose}
      closeDisabled={save.isPending}
      footer={
        <>
          <button type="button" className={pageStyles.btnSecondary} onClick={onClose} disabled={save.isPending}>
            Cancelar
          </button>
          <button type="submit" form="person-form" className={pageStyles.btnPrimary} disabled={save.isPending}>
            {save.isPending ? 'Guardando...' : isEdit ? 'Guardar cambios' : 'Crear persona'}
          </button>
        </>
      }
    >
      <form
        id="person-form"
        className={formStyles.form}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void handleSubmit();
        }}
      >
        {save.error && <div className={formStyles.formError} role="alert">{save.error}</div>}

        <div className={formStyles.divider}>Datos personales</div>

        <div className={formStyles.field} role="group" aria-label="Tipo de documento">
          <span className={formStyles.label}>Tipo de documento</span>
          <div className={formStyles.chipGroup}>
            {DOCUMENT_TYPES.map((documentType) => (
              <button
                key={documentType}
                type="button"
                aria-pressed={values.documentType === documentType}
                className={`${formStyles.chip} ${values.documentType === documentType ? formStyles.chipActive : ''}`}
                onClick={() => changeDocumentType(documentType)}
              >
                {DOCUMENT_TYPE_LABELS[documentType]}
              </button>
            ))}
          </div>
        </div>

        <div className={formStyles.formRow}>
          <FormField label={isCompany ? 'N° RUC (11 dígitos)' : 'Número de documento'} error={errors.documentNumber}>
            {(control) => (
              <input {...control} className={formStyles.input} value={values.documentNumber}
                maxLength={DOCUMENT_MAX_LENGTH[values.documentType]}
                placeholder={isCompany ? '20601234567' : 'Ej: 12345678'}
                onChange={(event) => setField('documentNumber', event.target.value)} />
            )}
          </FormField>
          <FormField label="Rol">
            {(control) => (
              <select {...control} className={formStyles.input} value={values.role}
                onChange={onValidOption(isUserRole, (role) => setField('role', role))}>
                {USER_ROLES.map((role) => <option key={role} value={role}>{ROLE_LABELS[role]}</option>)}
              </select>
            )}
          </FormField>
        </div>

        {isCompany ? (
          <FormField label="Razón social de la empresa" error={errors.firstNames}>
            {(control) => (
              <input {...control} className={formStyles.input} value={values.firstNames}
                placeholder="Ej: Agroindustrias del Valle S.A.C."
                onChange={(event) => setField('firstNames', event.target.value)} />
            )}
          </FormField>
        ) : (
          <div className={formStyles.formRow}>
            <FormField label="Nombres" error={errors.firstNames}>
              {(control) => (
                <input {...control} className={formStyles.input} value={values.firstNames} placeholder="Juan Carlos"
                  onChange={(event) => setField('firstNames', event.target.value)} />
              )}
            </FormField>
            <FormField label="Apellidos" error={errors.lastNames}>
              {(control) => (
                <input {...control} className={formStyles.input} value={values.lastNames} placeholder="García López"
                  onChange={(event) => setField('lastNames', event.target.value)} />
              )}
            </FormField>
          </div>
        )}

        <div className={formStyles.divider}>Contacto y acceso</div>

        <div className={formStyles.formRow}>
          <FormField label="Teléfono" error={errors.phone}>
            {(control) => (
              <input {...control} className={formStyles.input} type="tel" inputMode="numeric" maxLength={9}
                value={values.phone} placeholder="9 dígitos"
                onChange={(event) => setField('phone', event.target.value)} />
            )}
          </FormField>
          <FormField label="Correo electrónico" error={errors.email}>
            {(control) => (
              <input {...control} className={formStyles.input} type="email" value={values.email}
                placeholder="usuario@email.com" onChange={(event) => setField('email', event.target.value)} />
            )}
          </FormField>
        </div>

        <FormField label={isEdit ? 'Nueva contraseña (opcional)' : 'Contraseña'} error={errors.password}>
          {(control) => (
            <input {...control} className={formStyles.input} type="password" autoComplete="new-password"
              value={values.password} placeholder="••••••••"
              onChange={(event) => setField('password', event.target.value)} />
          )}
        </FormField>

        {values.role === USER_ROLE.customer && (
          <>
            <div className={formStyles.divider}>Datos de cliente y ubicación</div>
            <div className={formStyles.formRow}>
              <FormField label="Dirección / Fundo" error={errors.address}>
                {(control) => (
                  <input {...control} className={formStyles.input} value={values.address}
                    placeholder="Dirección o parcela" onChange={(event) => setField('address', event.target.value)} />
                )}
              </FormField>
              <FormField label="Distrito de entrega (ubigeo)" error={errors.ubigeoId ?? locationsError ?? undefined}>
                {(control) => (
                  <select {...control} className={formStyles.input} value={values.ubigeoId ?? ''}
                    onChange={(event) => setField('ubigeoId', Number(event.target.value) || null)}>
                    <option value="">Seleccione distrito...</option>
                    {locations.map((location) => (
                      <option key={location.ubigeoId} value={location.ubigeoId}>{formatLocation(location)}</option>
                    ))}
                  </select>
                )}
              </FormField>
            </div>
          </>
        )}
      </form>
    </Modal>
  );
}
