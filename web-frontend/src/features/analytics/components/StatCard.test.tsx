import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import StatCard from './StatCard';

function renderCard(status: 'loading' | 'error' | 'success', delta?: number) {
  return render(<StatCard label="Ventas del periodo" value="S/ 1 250,00" icon="💰" status={status} delta={delta} />);
}

describe('StatCard', () => {
  it('shows a loading mark and marks the tile busy while the indicator loads', () => {
    renderCard('loading');

    expect(screen.getByRole('article')).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByText('...')).toBeInTheDocument();
  });

  it('shows a dash and announces that the indicator is not available when it fails', () => {
    renderCard('error');

    expect(screen.getByText('—')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('No disponible');
  });

  it('shows the value and its change against the previous period once loaded', () => {
    renderCard('success', 12.5);

    expect(screen.getByText('S/ 1 250,00')).toBeInTheDocument();
    expect(screen.getByText(/12\.5%/)).toBeInTheDocument();
  });
});
