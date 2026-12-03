import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../../shared/api/apiError';
import type { Sale } from '../types/sale.types';
import EditSaleModal from './EditSaleModal';

const PENDING_SALE: Sale = {
  idSale: 5,
  saleDate: '2026-11-14T10:00:00',
  invoiceNumber: 'F001-0525',
  voucherType: 'INVOICE',
  paymentMethod: 'Cash',
  subtotal: 1700,
  discount: 0,
  igv: 306,
  total: 2006,
  status: 'PENDING',
  notes: 'Large farm order',
  salesChannel: 'Store',
  mongoIdCustomer: 'PER010',
  mongoIdUser: 'PER003',
  details: [{
    idSaleDetail: 5, quantity: 20, unitPrice: 85, itemDiscount: 0, subtotal: 1700, saleId: 5,
    mongoIdProduct: 'PRD003', mongoIdPresentation: 'PST003', mongoIdBatch: 'LOT003',
  }],
};

describe('EditSaleModal', () => {
  it('sends the edited header with the registered lines unchanged and closes', async () => {
    const user = userEvent.setup({ delay: null });
    const onClose = vi.fn();
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<EditSaleModal sale={PENDING_SALE} onClose={onClose} onSave={onSave} />);

    await user.selectOptions(screen.getByLabelText('Método de pago'), 'Yape');
    await user.selectOptions(screen.getByLabelText('Canal de venta'), 'WhatsApp');
    await user.clear(screen.getByLabelText('Notas / observaciones'));
    await user.type(screen.getByLabelText('Notas / observaciones'), 'Paga al recoger');
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await vi.waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    const [sale, request] = onSave.mock.calls[0];
    expect(sale).toBe(PENDING_SALE);
    expect(request).toMatchObject({
      invoiceNumber: 'F001-0525', paymentMethod: 'Yape', salesChannel: 'WhatsApp', notes: 'Paga al recoger',
      subtotal: 1700, discount: 0, igv: 306, total: 2006, status: 'PENDING', mongoIdCustomer: 'PER010',
    });
    expect(request.details).toEqual([{
      quantity: 20, unitPrice: 85, itemDiscount: 0, subtotal: 1700,
      mongoIdProduct: 'PRD003', mongoIdPresentation: 'PST003', mongoIdBatch: 'LOT003',
    }]);
  });

  it('shows on the notes field why they cannot be saved and saves once they are corrected', async () => {
    const user = userEvent.setup({ delay: null });
    const onClose = vi.fn();
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<EditSaleModal sale={PENDING_SALE} onClose={onClose} onSave={onSave} />);
    const notes = screen.getByLabelText('Notas / observaciones');

    await user.clear(notes);
    await user.click(notes);
    await user.paste('a'.repeat(201));
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(onSave).not.toHaveBeenCalled();
    expect(notes).toHaveAttribute('aria-invalid', 'true');
    expect(notes).toHaveAccessibleDescription(expect.stringContaining('Las notas no pueden superar los 200 caracteres.'));
    expect(notes).toHaveValue('a'.repeat(201));

    await user.type(notes, '{Backspace}');
    expect(notes).toHaveAttribute('aria-invalid', 'false');
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await vi.waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(onSave.mock.calls[0][1]).toMatchObject({ notes: 'a'.repeat(200) });
  });

  it('keeps the dialog open and shows the server error when the update is rejected', async () => {
    const user = userEvent.setup({ delay: null });
    const onClose = vi.fn();
    const onSave = vi.fn().mockRejectedValue(new ApiError('validation', 'No se puede editar una venta que ya ha sido pagada', 400));
    render(<EditSaleModal sale={PENDING_SALE} onClose={onClose} onSave={onSave} />);

    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('No se puede editar una venta que ya ha sido pagada');
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Guardar cambios' })).toBeEnabled();
  });
});
