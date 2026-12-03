import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import Modal from './Modal';

function ModalHarness() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>Abrir</button>
      {open && (
        <Modal title="Editar producto" onClose={() => setOpen(false)}>
          <label htmlFor="name">Nombre</label>
          <input id="name" />
        </Modal>
      )}
    </>
  );
}

describe('Modal', () => {
  it('exposes a labelled dialog, traps focus inside and returns it on Escape', async () => {
    const user = userEvent.setup({ delay: null });
    render(<ModalHarness />);
    const opener = screen.getByRole('button', { name: 'Abrir' });

    await user.click(opener);
    const dialog = screen.getByRole('dialog', { name: 'Editar producto' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toContainElement(document.activeElement as HTMLElement);

    await user.tab();
    await user.tab();
    expect(dialog).toContainElement(document.activeElement as HTMLElement);

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });
});
