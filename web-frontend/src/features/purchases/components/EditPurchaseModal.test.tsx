import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../../shared/api/apiError';
import type { Purchase } from '../types/purchase.types';
import EditPurchaseModal from './EditPurchaseModal';

const PENDING_PURCHASE: Purchase = {
  idPurchase: 2,
  purchaseDate: '2026-11-10T09:00:00',
  invoiceNumber: 'F001-0301',
  expectedDeliveryDate: '2026-11-20T00:00:00',
  subtotal: 5700,
  igv: 1026,
  total: 6726,
  status: 'PENDING',
  notes: 'Potato campaign order',
  mongoIdSupplier: 'SUP001',
  mongoIdUser: 'PER001',
  details: [{
    idPurchaseDetails: 2, quantity: 150, unitPrice: 38, subtotal: 5700,
    mongoIdProduct: 'PRD001', mongoIdPresentation: 'PST001', mongoIdBatch: 'LOT001',
  }],
};

describe('EditPurchaseModal', () => {
  it('confirms the reception (PAID) with the stored lines unchanged and closes', async () => {
    const user = userEvent.setup({ delay: null });
    const onClose = vi.fn();
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<EditPurchaseModal purchase={PENDING_PURCHASE} onClose={onClose} onSave={onSave} />);

    await user.click(screen.getByRole('checkbox', { name: /Confirmar recepción/ }));
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await vi.waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    const [, request] = onSave.mock.calls[0];
    expect(request).toMatchObject({
      status: 'PAID', invoiceNumber: 'F001-0301', purchaseDate: '2026-11-10T09:00:00',
      expectedDeliveryDate: '2026-11-20T00:00:00', subtotal: 5700, mongoIdSupplier: 'SUP001', mongoIdUser: 'PER001',
    });
    expect(request.details).toEqual([{
      quantity: 150, unitPrice: 38, subtotal: 5700,
      mongoIdProduct: 'PRD001', mongoIdPresentation: 'PST001', mongoIdBatch: 'LOT001',
    }]);
  });

  it('blocks an expected delivery before the purchase date and explains it next to the field', async () => {
    const user = userEvent.setup({ delay: null });
    const onSave = vi.fn();
    render(<EditPurchaseModal purchase={PENDING_PURCHASE} onClose={vi.fn()} onSave={onSave} />);

    await user.clear(screen.getByLabelText('Fecha de entrega prevista'));
    await user.type(screen.getByLabelText('Fecha de entrega prevista'), '2026-11-01');
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Fecha de entrega prevista'))
      .toHaveAccessibleDescription('La fecha de entrega no puede ser anterior a la fecha de la compra.');
  });

  it('keeps the dialog open with the server message when the update fails', async () => {
    const user = userEvent.setup({ delay: null });
    const onClose = vi.fn();
    const onSave = vi.fn().mockRejectedValue(new ApiError('validation', 'El proveedor está inactivo', 400));
    render(<EditPurchaseModal purchase={PENDING_PURCHASE} onClose={onClose} onSave={onSave} />);

    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('El proveedor está inactivo');
    expect(onClose).not.toHaveBeenCalled();
  });
});
