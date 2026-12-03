import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { getErrorMessage } from '../../../shared/api/apiError';
import { DOCUMENT_TYPE, isDocumentType } from '../../../shared/constants/documents';
import { onValidOption } from '../../../shared/utils/formEvents';
import { useGeographicLocations } from '../../locations/hooks/useGeographicLocations';
import { useAuthStore } from '../store/authStore';
import { getHomeRouteForRole } from '../utils/authRedirects';
import {
  EMPTY_REGISTER_FORM,
  resolveDistrictId,
  toRegisterRequest,
  validateRegisterForm,
  type RegisterFormErrors,
  type RegisterFormValues,
} from '../utils/registerValidation';
import { useLocationCascade } from './useLocationCascade';

type TextField = Exclude<keyof RegisterFormValues, 'documentType' | 'ubigeoId'>;

/**
 * State and flow of the register screen, so `RegisterPage` only renders: field values and errors, the
 * department → province → district cascade, validation before sending, the submit and the redirect once the
 * session opens.
 */
export function useRegisterForm() {
  const [values, setValues] = useState<RegisterFormValues>(EMPTY_REGISTER_FORM);
  const [errors, setErrors] = useState<RegisterFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const { register, loading, user } = useAuthStore();
  const navigate = useNavigate();
  const { locations, loadError: locationsError } = useGeographicLocations();
  const cascade = useLocationCascade(locations);
  const ubigeoId = resolveDistrictId(values.ubigeoId, cascade.districts);

  useEffect(() => {
    if (user) navigate(getHomeRouteForRole(user.role), { replace: true });
  }, [user, navigate]);

  const updateField = (field: TextField) => (event: ChangeEvent<HTMLInputElement>) => {
    const { value } = event.target;
    setValues((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => ({ ...previous, [field]: undefined }));
  };

  const changeDocumentType = onValidOption(isDocumentType, (documentType) => {
    setValues((previous) => ({
      ...previous,
      documentType,
      documentNumber: '',
      firstNames: '',
      lastNames: '',
      businessName: '',
    }));
    setErrors({});
  });

  const changeDistrict = (event: ChangeEvent<HTMLSelectElement>) => {
    setValues((previous) => ({ ...previous, ubigeoId: Number(event.target.value) || null }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);
    const candidate = { ...values, ubigeoId };
    const validationErrors = validateRegisterForm(candidate);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    try {
      await register(toRegisterRequest(candidate));
    } catch (registerError: unknown) {
      setSubmitError(getErrorMessage(registerError, 'No se pudo registrar la cuenta. Intenta nuevamente.'));
    }
  };

  return {
    values,
    errors,
    submitError,
    loading,
    isCompany: values.documentType === DOCUMENT_TYPE.ruc,
    cascade,
    locationsError,
    ubigeoId,
    updateField,
    changeDocumentType,
    changeDistrict,
    handleSubmit,
  };
}
