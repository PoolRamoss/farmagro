import type { AxiosAdapter, InternalAxiosRequestConfig } from 'axios';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { httpClient } from '../api/httpClient';
import ImportCatalogModal from './ImportCatalogModal';

const originalAdapter = httpClient.defaults.adapter;

describe('ImportCatalogModal', () => {
  afterEach(() => {
    httpClient.defaults.adapter = originalAdapter;
  });

  it.each(['products', 'suppliers'] as const)('uploads the file to /%s/import and shows the import summary', async (resource) => {
    const requests: InternalAxiosRequestConfig[] = [];
    const adapter: AxiosAdapter = async (config) => {
      requests.push(config);
      const data = { totalRows: 11, importedCount: 10, errorCount: 1, errors: ['Fila 11: documento duplicado'], imported: [] };
      return { data, status: 200, statusText: 'OK', headers: {}, config };
    };
    httpClient.defaults.adapter = adapter;
    const onImported = vi.fn();
    const user = userEvent.setup();

    render(<ImportCatalogModal resource={resource} title="Carga masiva" subtitle="Excel o CSV" description="Plantilla"
      templateFileName="plantilla.xlsx" onClose={vi.fn()} onImported={onImported} />);
    const file = new File(['id;name\n;Glifosato'], 'catalogo.csv', { type: 'text/csv' });
    await user.upload(screen.getByLabelText('Seleccionar archivo (.xlsx, .csv)'), file);
    await user.click(screen.getByRole('button', { name: 'Iniciar carga masiva' }));

    expect(requests).toHaveLength(1);
    expect(requests[0].url).toBe(`/${resource}/import`);
    expect((requests[0].data as FormData).get('file')).toBe(file);
    expect(onImported).toHaveBeenCalledWith(10);
    expect(await screen.findByText('Resumen de importación')).toBeInTheDocument();
    expect(screen.getByText('Fila 11: documento duplicado')).toBeInTheDocument();
  });
});
