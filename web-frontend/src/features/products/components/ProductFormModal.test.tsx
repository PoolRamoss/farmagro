import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../../shared/api/apiError';
import ProductFormModal from './ProductFormModal';

async function fillValidProduct(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('Nombre'), 'Glifosato 480');
  await user.type(screen.getByLabelText('Marca'), 'Bayer');
  await user.selectOptions(screen.getByLabelText('Categoría'), 'Herbicides');
  await user.type(screen.getByLabelText('Precio de venta (S/)'), '38.50');
  await user.type(screen.getByLabelText('Descripción'), 'Herbicida sistémico de amplio espectro');
}

describe('ProductFormModal', () => {
  it('blocks submission and explains each invalid field', async () => {
    const user = userEvent.setup({ delay: null });
    const onSave = vi.fn();
    render(<ProductFormModal product={null} onClose={vi.fn()} onSave={onSave} />);

    await user.click(screen.getByRole('button', { name: 'Crear producto' }));

    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Nombre')).toHaveAccessibleDescription('Ingresa el nombre comercial.');
    expect(screen.getByLabelText('Precio de venta (S/)')).toHaveAttribute('aria-invalid', 'true');
  });

  it('keeps the dialog open with the entered values when the server rejects the product', async () => {
    const user = userEvent.setup({ delay: null });
    const onClose = vi.fn();
    const onSave = vi.fn().mockRejectedValue(new ApiError('validation', 'El SKU ya está registrado', 409));
    render(<ProductFormModal product={null} onClose={onClose} onSave={onSave} />);

    await fillValidProduct(user);
    await user.click(screen.getByRole('button', { name: 'Crear producto' }));

    expect(await screen.findByText('El SKU ya está registrado')).toBeInTheDocument();
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({
      name: 'Glifosato 480',
      categories: ['Herbicides'],
      price: 38.5,
    }));
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Nombre')).toHaveValue('Glifosato 480');
    expect(screen.getByRole('button', { name: 'Crear producto' })).toBeEnabled();
  });

  it('closes after a successful save', async () => {
    const user = userEvent.setup({ delay: null });
    const onClose = vi.fn();
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<ProductFormModal product={null} onClose={onClose} onSave={onSave} />);

    await fillValidProduct(user);
    await user.click(screen.getByRole('button', { name: 'Crear producto' }));

    await vi.waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  });
});
