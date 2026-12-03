import type { AxiosAdapter, InternalAxiosRequestConfig } from 'axios';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { httpClient } from '../api/httpClient';
import { useCatalogExport } from '../hooks/useCatalogExport';
import ExportControls from './ExportControls';

const originalAdapter = httpClient.defaults.adapter;

function SuppliersExport({ notify }: { notify: (message: string) => void }) {
  const exporter = useCatalogExport('suppliers', 'proveedores_farmagro', notify);
  return <ExportControls onExport={(format, status) => void exporter.exportFile(format, status)} disabled={exporter.isExporting} />;
}

describe('ExportControls', () => {
  afterEach(() => {
    httpClient.defaults.adapter = originalAdapter;
  });

  it('sends the selected record status to the export endpoint of the catalog', async () => {
    const requests: InternalAxiosRequestConfig[] = [];
    const adapter: AxiosAdapter = async (config) => {
      requests.push(config);
      return { data: new Blob(['x']), status: 200, statusText: 'OK', headers: {}, config };
    };
    httpClient.defaults.adapter = adapter;
    window.URL.createObjectURL = vi.fn(() => 'blob:export');
    window.URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    const notify = vi.fn();
    const user = userEvent.setup();

    render(<SuppliersExport notify={notify} />);
    await user.selectOptions(screen.getByLabelText('Estado de los registros a exportar'), 'inactive');
    await user.click(screen.getByRole('button', { name: 'Exportar PDF' }));
    await user.selectOptions(screen.getByLabelText('Estado de los registros a exportar'), 'active');
    await user.click(screen.getByRole('button', { name: 'Exportar Excel' }));

    expect(requests.map((request) => [request.url, request.params])).toEqual([
      ['/suppliers/export/pdf', { status: 'inactive' }],
      ['/suppliers/export/excel', { status: 'active' }],
    ]);
    expect(notify).toHaveBeenLastCalledWith('Archivo Excel (activos) descargado.');
  });
});
