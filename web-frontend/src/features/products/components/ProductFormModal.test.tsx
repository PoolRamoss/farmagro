import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../../shared/api/apiError';
import type { Product } from '../types/product.types';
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
    }), null);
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

  it('sends the picture chosen from the computer together with the product', async () => {
    const user = userEvent.setup({ delay: null });
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<ProductFormModal product={null} onClose={vi.fn()} onSave={onSave} />);
    const photo = new File(['png'], 'foto.png', { type: 'image/png' });

    await fillValidProduct(user);
    await user.upload(screen.getByLabelText('Imagen del producto (opcional)'), photo);
    await user.click(screen.getByRole('button', { name: 'Crear producto' }));

    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ name: 'Glifosato 480' }), { kind: 'upload', file: photo });
  });

  it('rejects a file that is not a supported image before sending anything', async () => {
    const user = userEvent.setup({ delay: null, applyAccept: false });
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<ProductFormModal product={null} onClose={vi.fn()} onSave={onSave} />);

    await fillValidProduct(user);
    await user.upload(screen.getByLabelText('Imagen del producto (opcional)'), new File(['x'], 'nota.pdf', { type: 'application/pdf' }));
    await user.click(screen.getByRole('button', { name: 'Crear producto' }));

    expect(screen.getByText('La imagen debe ser JPG, PNG o WebP.')).toBeInTheDocument();
    expect(onSave).toHaveBeenCalledWith(expect.anything(), null);
  });

  it('lets the user take the current picture away when editing', async () => {
    const user = userEvent.setup({ delay: null });
    const onSave = vi.fn().mockResolvedValue(undefined);
    const product = {
      id: 'PRD001', name: 'Glifosato 480', brand: 'Bayer', description: 'Herbicida sistémico de amplio espectro',
      categories: ['Herbicides'], price: 38, imageUrl: '/uploads/products/PRD001-a.png', status: true, presentations: [],
    } as unknown as Product;
    render(<ProductFormModal product={product} onClose={vi.fn()} onSave={onSave} />);

    expect(screen.getByAltText('Vista previa de la imagen del producto')).toHaveAttribute('src', '/uploads/products/PRD001-a.png');
    await user.click(screen.getByRole('button', { name: 'Quitar la imagen actual' }));
    expect(screen.queryByAltText('Vista previa de la imagen del producto')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(onSave).toHaveBeenCalledWith(expect.anything(), { kind: 'remove' });
  });
});
