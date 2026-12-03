import { Link } from 'react-router-dom';
import { DOCUMENT_MAX_LENGTH, DOCUMENT_TYPE, type DocumentType } from '../../../shared/constants/documents';
import { ROUTES } from '../../../shared/constants/routes';
import AuthField from '../components/AuthField';
import AuthLayout from '../components/AuthLayout';
import { useRegisterForm } from '../hooks/useRegisterForm';
import { MIN_PASSWORD_LENGTH } from '../utils/registerValidation';
import styles from '../Auth.module.css';

const REGISTER_IMAGE = 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?q=80&w=1200&auto=format&fit=crop';
const FORM_ERROR_ID = 'register-error';

const DOCUMENT_OPTIONS: Array<{ value: DocumentType; label: string }> = [
  { value: DOCUMENT_TYPE.dni, label: 'DNI (Persona Natural)' },
  { value: DOCUMENT_TYPE.ruc, label: 'RUC (Empresa / Factura)' },
  { value: DOCUMENT_TYPE.foreignerCard, label: 'C.E. (Extranjería)' },
  { value: DOCUMENT_TYPE.passport, label: 'Pasaporte' },
];

/** Register screen: renders the state and handlers of useRegisterForm. */
export default function RegisterPage() {
  const {
    values, errors, submitError, loading, isCompany, cascade, locationsError, ubigeoId,
    updateField, changeDocumentType, changeDistrict, handleSubmit,
  } = useRegisterForm();

  return (
    <AuthLayout
      wide
      imageUrl={REGISTER_IMAGE}
      imageAlt="Agricultura y cosecha"
      quote={<>"Únete a los productores que<br /><em>confían en FarmaGro</em>"</>}
      caption="Registro oficial de clientes · Compra online directa"
      subtitle="Registro de Nuevo Cliente"
    >
      <h1 className={`${styles.title} ${styles.titleCompact}`}>Crea tu cuenta</h1>
      <p className={styles.subtitle}>Regístrate para realizar compras en línea y recibir tus productos en campo.</p>

      {submitError && <div id={FORM_ERROR_ID} className={styles.error} role="alert">{submitError}</div>}

      <form onSubmit={handleSubmit} noValidate aria-describedby={submitError ? FORM_ERROR_ID : undefined}>
        <div className={styles.gridDocument}>
          <AuthField label="Tipo Doc.">
            {(control) => (
              <select {...control} className={styles.input} value={values.documentType} onChange={changeDocumentType}>
                {DOCUMENT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            )}
          </AuthField>
          <AuthField label={isCompany ? 'N° RUC (11 dígitos)' : 'N° Documento'} error={errors.documentNumber}>
            {(control) => (
              <input {...control} className={styles.input} type="text" inputMode={values.documentType === DOCUMENT_TYPE.dni || isCompany ? 'numeric' : 'text'}
                maxLength={DOCUMENT_MAX_LENGTH[values.documentType]}
                placeholder={isCompany ? '20601234567' : '71234567'}
                value={values.documentNumber} onChange={updateField('documentNumber')} required />
            )}
          </AuthField>
        </div>

        {isCompany ? (
          <AuthField label="Razón Social de la Empresa" error={errors.businessName}>
            {(control) => (
              <input {...control} className={styles.input} type="text" placeholder="Ej: Agroindustrias del Valle S.A.C."
                value={values.businessName} onChange={updateField('businessName')} required />
            )}
          </AuthField>
        ) : (
          <div className={styles.gridHalf}>
            <AuthField label="Nombres" error={errors.firstNames}>
              {(control) => (
                <input {...control} className={styles.input} type="text" autoComplete="given-name" placeholder="Juan Carlos"
                  value={values.firstNames} onChange={updateField('firstNames')} required />
              )}
            </AuthField>
            <AuthField label="Apellidos" error={errors.lastNames}>
              {(control) => (
                <input {...control} className={styles.input} type="text" autoComplete="family-name" placeholder="Pérez Quispe"
                  value={values.lastNames} onChange={updateField('lastNames')} required />
              )}
            </AuthField>
          </div>
        )}

        <div className={styles.gridHalf}>
          <AuthField label="Teléfono" error={errors.phone}>
            {(control) => (
              <input {...control} className={styles.input} type="tel" inputMode="numeric" autoComplete="tel" maxLength={9}
                placeholder="987654321" value={values.phone} onChange={updateField('phone')} />
            )}
          </AuthField>
          <AuthField label="Correo Electrónico" error={errors.email}>
            {(control) => (
              <input {...control} className={styles.input} type="email" autoComplete="email" placeholder="tu@correo.com"
                value={values.email} onChange={updateField('email')} required />
            )}
          </AuthField>
        </div>

        <p className={styles.sectionLabel}>Ubicación de despacho / parcela</p>

        <div className={styles.gridHalf}>
          <AuthField label="Departamento">
            {(control) => (
              <select {...control} className={styles.input} value={cascade.selectedDepartment}
                onChange={(event) => cascade.changeDepartment(event.target.value)}>
                {cascade.departments.map((department) => <option key={department} value={department}>{department}</option>)}
              </select>
            )}
          </AuthField>
          <AuthField label="Provincia">
            {(control) => (
              <select {...control} className={styles.input} value={cascade.selectedProvince}
                onChange={(event) => cascade.changeProvince(event.target.value)}>
                {cascade.provinces.map((province) => <option key={province} value={province}>{province}</option>)}
              </select>
            )}
          </AuthField>
        </div>

        <AuthField label="Distrito de Entrega" error={errors.ubigeoId ?? locationsError ?? undefined}>
          {(control) => (
            <select {...control} className={styles.input} value={ubigeoId ?? ''} required
              onChange={changeDistrict}>
              {cascade.districts.map((district) => (
                <option key={district.ubigeoId} value={district.ubigeoId}>
                  {district.district} (Cód. {district.ubigeoId})
                </option>
              ))}
            </select>
          )}
        </AuthField>

        <AuthField label="Dirección exacta / Fundo / Parcela" error={errors.address}>
          {(control) => (
            <input {...control} className={styles.input} type="text" autoComplete="street-address"
              placeholder="Ej: Fundo Santa Rosa, Km 140 Panamericana Sur / Parcela 12"
              value={values.address} onChange={updateField('address')} required />
          )}
        </AuthField>

        <div className={styles.gridHalf}>
          <AuthField label="Contraseña" error={errors.password}>
            {(control) => (
              <input {...control} className={styles.input} type="password" autoComplete="new-password"
                placeholder={`Mínimo ${MIN_PASSWORD_LENGTH} caracteres`}
                value={values.password} onChange={updateField('password')} required />
            )}
          </AuthField>
          <AuthField label="Confirmar Contraseña" error={errors.confirmPassword}>
            {(control) => (
              <input {...control} className={styles.input} type="password" autoComplete="new-password"
                placeholder="Repite la contraseña"
                value={values.confirmPassword} onChange={updateField('confirmPassword')} required />
            )}
          </AuthField>
        </div>

        <button className={styles.btn} type="submit" disabled={loading}>
          {loading ? 'Creando tu cuenta...' : 'Completar Registro'}
        </button>
      </form>

      <span className={styles.publicLink}>
        ¿Ya tienes una cuenta registrada? <Link to={ROUTES.login}>Inicia sesión aquí →</Link>
      </span>
      <span className={`${styles.publicLink} ${styles.publicLinkTight}`}>
        <Link to={ROUTES.catalog}>Ver productos sin registrarme</Link>
      </span>
    </AuthLayout>
  );
}
