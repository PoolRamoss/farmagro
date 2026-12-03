import { describe, expect, it, vi } from 'vitest';
import { confirmChange } from './confirmation';

describe('confirmChange', () => {
  it('lets the change go ahead without a notice when the user accepts', () => {
    const notify = vi.fn();
    const confirm = vi.fn(() => true);

    expect(confirmChange(confirm, notify, '¿Anular la venta B001-1?', 'la venta B001-1')).toBe(true);
    expect(confirm).toHaveBeenCalledWith('¿Anular la venta B001-1?');
    expect(notify).not.toHaveBeenCalled();
  });

  it('announces that nothing changed when the user declines', () => {
    const notify = vi.fn();

    expect(confirmChange(() => false, notify, '¿Anular la venta B001-1?', 'la venta B001-1')).toBe(false);
    expect(notify).toHaveBeenCalledWith('Operación cancelada: la venta B001-1 no se modificó.', 'info');
  });
});
