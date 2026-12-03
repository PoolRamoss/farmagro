import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import ChartCard from './ChartCard';

describe('ChartCard', () => {
  it('isolates a failing indicator with a visible error and a retry action', async () => {
    const reload = vi.fn();
    render(
      <ChartCard title="Ventas por canal" resource={{ status: 'error', error: 'Service error: SQL Server timeout', reload }} isEmpty={false}>
        <p>chart</p>
      </ChartCard>,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Service error: SQL Server timeout');
    expect(screen.queryByText('chart')).not.toBeInTheDocument();
    await userEvent.setup({ delay: null }).click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('distinguishes an empty indicator from loaded data', () => {
    const resource = { status: 'success' as const, error: null, reload: vi.fn() };
    const { rerender } = render(
      <ChartCard title="Lotes" resource={resource} isEmpty emptyMessage="No hay lotes por vencer."><p>tabla</p></ChartCard>,
    );
    expect(screen.getByText('No hay lotes por vencer.')).toBeInTheDocument();

    rerender(
      <ChartCard title="Lotes" resource={resource} isEmpty={false} exportRows={[{ batch: 'LOT-1' }]}><p>tabla</p></ChartCard>,
    );
    expect(screen.getByText('tabla')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Descargar CSV de Lotes' })).toBeInTheDocument();
  });
});
