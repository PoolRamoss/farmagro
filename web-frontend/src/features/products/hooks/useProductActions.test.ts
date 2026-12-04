import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../../shared/api/apiError';
import { productService } from '../services/productService';
import type { ProductRequest } from '../types/product.types';
import { useProductActions } from './useProductActions';

vi.mock('../services/productService', () => ({
  productService: { create: vi.fn(), update: vi.fn(), uploadImage: vi.fn(), removeImage: vi.fn(), deactivate: vi.fn(), restore: vi.fn() },
}));

const REQUEST = {} as ProductRequest;
const PHOTO = new File(['png'], 'foto.png', { type: 'image/png' });

function setup() {
  const notify = vi.fn();
  const onChanged = vi.fn();
  const { result } = renderHook(() => useProductActions({ notify, onChanged }));
  return { actions: result.current, notify, onChanged };
}

describe('useProductActions.save with a picture', () => {
  it('creates the product and then uploads the picture to the id the server assigned', async () => {
    vi.mocked(productService.create).mockResolvedValue({ id: 'PRD051' } as never);
    vi.mocked(productService.uploadImage).mockResolvedValue({ id: 'PRD051' } as never);
    const { actions, notify } = setup();

    await act(() => actions.save(null, REQUEST, { kind: 'upload', file: PHOTO }));

    expect(productService.uploadImage).toHaveBeenCalledWith('PRD051', PHOTO);
    expect(notify).toHaveBeenLastCalledWith('Producto creado correctamente.', 'success');
  });

  it('does not touch pictures when the user did not change it', async () => {
    vi.mocked(productService.create).mockResolvedValue({ id: 'PRD051' } as never);
    const { actions } = setup();

    await act(() => actions.save(null, REQUEST, null));

    expect(productService.uploadImage).not.toHaveBeenCalled();
    expect(productService.removeImage).not.toHaveBeenCalled();
  });

  it('removes the picture of an edited product', async () => {
    vi.mocked(productService.update).mockResolvedValue({ id: 'PRD001' } as never);
    vi.mocked(productService.removeImage).mockResolvedValue({ id: 'PRD001' } as never);
    const { actions } = setup();

    await act(() => actions.save({ id: 'PRD001' } as never, REQUEST, { kind: 'remove' }));

    expect(productService.removeImage).toHaveBeenCalledWith('PRD001');
  });

  it('keeps the saved product and says the picture failed, without rejecting so the product is not duplicated', async () => {
    vi.mocked(productService.create).mockResolvedValue({ id: 'PRD051' } as never);
    vi.mocked(productService.uploadImage).mockRejectedValue(new ApiError('validation', 'La imagen no puede superar los 2 MB', 413));
    const { actions, notify, onChanged } = setup();

    await act(() => actions.save(null, REQUEST, { kind: 'upload', file: PHOTO }));

    expect(notify).toHaveBeenLastCalledWith(
      'El producto se guardó, pero la imagen no: La imagen no puede superar los 2 MB Edítalo para intentarlo de nuevo.', 'error');
    expect(onChanged).toHaveBeenCalled();
  });
});
