import { supplierCallUrl, supplierWhatsAppUrl } from '@/features/suppliers/utils/supplier-contact';

describe('supplier contact links', () => {
  it('dials the 9-digit phone of the supplier', () => {
    expect(supplierCallUrl('987654321')).toBe('tel:987654321');
    expect(supplierCallUrl('+51 987 654 321')).toBe('tel:987654321');
  });

  it('opens WhatsApp with the Peru country code and an encoded greeting', () => {
    const url = supplierWhatsAppUrl('987654321', 'Agro & Sur S.A.C.');
    expect(url).toMatch(/^https:\/\/wa\.me\/51987654321\?text=/);
    expect(decodeURIComponent(url!.split('text=')[1])).toBe(
      'Hola Agro & Sur S.A.C., le escribimos de FarmAgro sobre un pedido de productos.',
    );
  });

  it('offers WhatsApp only for mobile numbers; a landline can still be called', () => {
    expect(supplierCallUrl('016251500')).toBe('tel:016251500');
    expect(supplierWhatsAppUrl('016251500', 'Bayer S.A.')).toBeNull();
  });

  it('offers no link for a phone that is not a valid number', () => {
    expect(supplierCallUrl('12345')).toBeNull();
    expect(supplierWhatsAppUrl('', 'Proveedor')).toBeNull();
    expect(supplierWhatsAppUrl(undefined, 'Proveedor')).toBeNull();
  });
});
