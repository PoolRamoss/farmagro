import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithRouter } from '../../test/renderWithRouter';
import StoreLayout from './StoreLayout';

function renderLayout() {
  return renderWithRouter([{ path: '*', element: <StoreLayout session={null} cartCount={0} onLogout={vi.fn()} /> }], '/');
}

describe('StoreLayout', () => {
  it('opens and closes the store navigation from the menu button on narrow screens', async () => {
    const { user } = renderLayout();
    const menuButton = screen.getByRole('button', { name: 'Abrir menú de navegación' });
    const navigation = screen.getByRole('navigation', { name: 'Navegación de la tienda' });

    expect(menuButton).toHaveAttribute('aria-expanded', 'false');
    expect(menuButton).toHaveAttribute('aria-controls', navigation.id);
    expect(navigation).not.toHaveClass('navOpen');

    await user.click(menuButton);
    expect(menuButton).toHaveAttribute('aria-expanded', 'true');
    expect(menuButton).toHaveAccessibleName('Cerrar menú de navegación');
    expect(navigation).toHaveClass('navOpen');

    await user.keyboard('{Escape}');
    expect(menuButton).toHaveAttribute('aria-expanded', 'false');
    expect(menuButton).toHaveFocus();
  });

  it('closes the menu after choosing a section', async () => {
    const { user } = renderLayout();

    await user.click(screen.getByRole('button', { name: 'Abrir menú de navegación' }));
    await user.click(screen.getByRole('link', { name: 'Catálogo' }));

    expect(screen.getByRole('button', { name: 'Abrir menú de navegación' })).toHaveAttribute('aria-expanded', 'false');
  });
});
