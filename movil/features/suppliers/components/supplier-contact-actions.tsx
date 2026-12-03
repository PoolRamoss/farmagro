import React, { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { AppButton, InlineAlert } from '@/components/common';
import { COLORS } from '@/constants/colors';
import { SPACING } from '@/constants/theme';
import type { Supplier } from '@/types/supplier.types';
import { supplierCallUrl, supplierWhatsAppUrl } from '../utils/supplier-contact';

const OPEN_FAILED_MESSAGE: Record<'call' | 'whatsapp', string> = {
  call: 'No se pudo abrir el marcador de llamadas en este dispositivo.',
  whatsapp: 'No se pudo abrir WhatsApp. Verifica que esté instalado o inténtalo desde el navegador.',
};

/** Calls the supplier, or opens a WhatsApp chat when their phone is a mobile, straight from their record. */
export function SupplierContactActions({ supplier }: { supplier: Supplier }) {
  const [error, setError] = useState<string | null>(null);
  const callUrl = supplierCallUrl(supplier.phone);
  const whatsAppUrl = supplierWhatsAppUrl(supplier.phone, supplier.businessName);

  const open = async (url: string, channel: 'call' | 'whatsapp') => {
    setError(null);
    try {
      await Linking.openURL(url);
    } catch {
      setError(OPEN_FAILED_MESSAGE[channel]);
    }
  };

  if (!callUrl) {
    return <InlineAlert message="El teléfono registrado no es válido; corrígelo para poder llamar o escribir al proveedor." />;
  }

  return (
    <View style={styles.root}>
      <View style={styles.buttons}>
        <AppButton label="Llamar" icon="call-outline" variant="outline" style={styles.button}
          onPress={() => void open(callUrl, 'call')}
          accessibilityHint={`Abre el marcador con el número ${supplier.phone}`} />
        {whatsAppUrl ? (
          <AppButton label="WhatsApp" icon="logo-whatsapp" style={[styles.button, styles.whatsapp]}
            onPress={() => void open(whatsAppUrl, 'whatsapp')}
            accessibilityHint="Abre un chat de WhatsApp con el proveedor y un saludo listo para enviar" />
        ) : null}
      </View>
      <InlineAlert message={error} onDismiss={() => setError(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { paddingHorizontal: SPACING.md, gap: SPACING.sm },
  buttons: { flexDirection: 'row', gap: SPACING.sm },
  button: { flex: 1 },
  whatsapp: { backgroundColor: COLORS.success, borderColor: COLORS.success },
});
