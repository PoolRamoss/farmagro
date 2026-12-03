import { FIELD_LIMITS } from '@/utils/validators';

/** Peru's country code: supplier phones are stored as the 9 local digits. */
const PERU_COUNTRY_CODE = '51';

function localDigits(phone: string | undefined): string | null {
  const digits = (phone ?? '').replace(/\D/g, '');
  if (digits.length === FIELD_LIMITS.phoneDigits) return digits;
  // Accepts a number already saved with the country code (51 + 9 digits).
  if (digits.length === FIELD_LIMITS.phoneDigits + PERU_COUNTRY_CODE.length && digits.startsWith(PERU_COUNTRY_CODE)) {
    return digits.slice(PERU_COUNTRY_CODE.length);
  }
  return null;
}

/** `tel:` link that opens the phone dialer, or null when the stored phone is not a valid number. */
export function supplierCallUrl(phone: string | undefined): string | null {
  const digits = localDigits(phone);
  return digits ? `tel:${digits}` : null;
}

/** Peruvian mobile numbers are the 9-digit ones starting with 9; landlines (01..., 044...) have no WhatsApp. */
const MOBILE_PREFIX = '9';

/** WhatsApp chat with the supplier and a greeting ready to send, or null when the phone is not a mobile. */
export function supplierWhatsAppUrl(phone: string | undefined, businessName: string): string | null {
  const digits = localDigits(phone);
  if (!digits?.startsWith(MOBILE_PREFIX)) return null;
  const greeting = `Hola ${businessName}, le escribimos de FarmAgro sobre un pedido de productos.`;
  return `https://wa.me/${PERU_COUNTRY_CODE}${digits}?text=${encodeURIComponent(greeting)}`;
}
