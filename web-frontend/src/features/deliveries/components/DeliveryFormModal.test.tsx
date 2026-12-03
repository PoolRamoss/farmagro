import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../../shared/api/apiError';
import type { Delivery } from '../types/delivery.types';
import DeliveryFormModal from './DeliveryFormModal';

vi.mock('../../locations/hooks/useGeographicLocations', () => ({
  useGeographicLocations: () => ({
    locations: [{ ubigeoId: 2, department: 'La Libertad', province: 'Trujillo', district: 'El Porvenir' }],
    loadError: null,
  }),
  formatLocation: (location: { district: string; province: string }) => `${location.district} - ${location.province}`,
}));

const PENDING_DELIVERY: Delivery = {
  idDelivery: 5,
  deliveryType: 'Delivery',
  reference: 'Km 48',
  deliveryAddress: 'Km 48 Carretera Central',
  ubigeoId: 2,
  scheduledDate: '2026-11-16T09:00:00',
  status: 'PENDING',
  saleId: 5,
};

describe('DeliveryFormModal', () => {
  it('schedules a PENDING delivery for the given sale', async () => {
    const user = userEvent.setup({ delay: null });
    const onClose = vi.fn();
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<DeliveryFormModal delivery={null} saleId={12} onClose={onClose} onSave={onSave} />);

    await user.type(screen.getByLabelText('Referencia'), 'Fundo Los Laureles');
    await user.selectOptions(screen.getByLabelText('Distrito'), '2');
    await user.type(screen.getByLabelText('Fecha y hora programadas'), '2026-11-20T10:30');
    await user.click(screen.getByRole('button', { name: 'Programar entrega' }));

    await vi.waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(onSave).toHaveBeenCalledWith({
      deliveryType: 'Delivery',
      reference: 'Fundo Los Laureles',
      deliveryAddress: undefined,
      ubigeoId: 2,
      scheduledDate: '2026-11-20T10:30:00',
      actualDate: undefined,
      status: 'PENDING',
      notes: undefined,
      saleId: 12,
    });
  });

  it('explains the missing required fields next to each input and does not save', async () => {
    const user = userEvent.setup({ delay: null });
    const onSave = vi.fn();
    render(<DeliveryFormModal delivery={null} saleId={12} onClose={vi.fn()} onSave={onSave} />);

    await user.click(screen.getByRole('button', { name: 'Programar entrega' }));

    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Referencia')).toHaveAccessibleDescription('Ingresa una referencia (ej. ciudad, fundo o tienda).');
    expect(screen.getByLabelText('Distrito')).toHaveAttribute('aria-invalid', 'true');
  });

  it('keeps the stored status when editing and shows the server error if it fails', async () => {
    const user = userEvent.setup({ delay: null });
    const onClose = vi.fn();
    const onSave = vi.fn().mockRejectedValue(new ApiError('validation', 'No se puede editar un delivery anulado', 400));
    render(<DeliveryFormModal delivery={PENDING_DELIVERY} onClose={onClose} onSave={onSave} />);

    await user.clear(screen.getByLabelText('Referencia'));
    await user.type(screen.getByLabelText('Referencia'), 'Km 50');
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('No se puede editar un delivery anulado');
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ reference: 'Km 50', status: 'PENDING', saleId: 5 }));
    expect(onClose).not.toHaveBeenCalled();
  });
});
