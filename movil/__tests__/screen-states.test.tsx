import React from 'react';
import CustomerCatalogScreen from '@/app/(tabs)/(customer)/catalog';
import { ApiError } from '@/services/api-error';
import { ProductService } from '@/services/product.service';
import type { Product } from '@/types/product.types';
import { findPressable, interact, render, textsOf } from './support/render';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('react-native-safe-area-context', () => jest.requireActual('react-native-safe-area-context/jest/mock').default);
jest.mock('@/services/product.service', () => ({ ProductService: { list: jest.fn() } }));

const listProducts = jest.mocked(ProductService.list);

const PRODUCT: Product = {
  id: 'PRD001',
  name: 'Fertilizante foliar',
  requiresLicense: false,
  categories: ['Fertilizantes'],
  active: true,
  presentations: [],
  presentationRecords: [],
};

describe('a remote screen connects its loading, error and empty states (customer catalog, rendered)', () => {
  beforeEach(() => listProducts.mockReset());

  it('shows the loading state while the products are requested', async () => {
    listProducts.mockReturnValue(new Promise<Product[]>(() => undefined));
    const tree = await render(<CustomerCatalogScreen />);

    expect(tree.root.findAll((node) => node.props.accessibilityRole === 'progressbar').length).toBeGreaterThan(0);
    expect(textsOf(tree)).toContain('Cargando catálogo...');
  });

  it('turns a failed request into an error with Reintentar, and the retry shows the empty state for an empty answer', async () => {
    listProducts.mockRejectedValueOnce(new ApiError('network', 'No hay conexión con el servidor.'));
    const tree = await render(<CustomerCatalogScreen />);

    expect(textsOf(tree)).toEqual(expect.arrayContaining(['No hay conexión con el servidor.', 'Reintentar']));
    expect(textsOf(tree)).not.toContain('Cargando catálogo...');

    listProducts.mockResolvedValueOnce([]);
    await interact(() => findPressable(tree, 'Reintentar').props.onPress());

    expect(listProducts).toHaveBeenCalledTimes(2);
    expect(textsOf(tree)).toContain('Sin productos');
    expect(textsOf(tree)).not.toContain('No hay conexión con el servidor.');
  });

  it('lists the products that arrive instead of the empty state', async () => {
    listProducts.mockResolvedValueOnce([PRODUCT]);
    const tree = await render(<CustomerCatalogScreen />);

    expect(textsOf(tree)).toContain(PRODUCT.name);
    expect(textsOf(tree)).not.toContain('Sin productos');
  });
});

// The project has no Node typings; jest runs from the project root, so relative paths reach the screens.
const fs = jest.requireActual<{
  readFileSync: (path: string, encoding: 'utf8') => string;
  readdirSync: (path: string, options: { withFileTypes: true }) => { name: string; isDirectory: () => boolean }[];
}>('fs');

/** Screens that load a remote list, with what each one shows when the answer is empty. */
const REMOTE_LISTS: [string, string][] = [
  ['app/(tabs)/(admin)/index.tsx', 'Sin ventas hoy'],
  ['app/(tabs)/(admin)/more.tsx', '<EmptyState'],
  ['app/(tabs)/(admin)/persons.tsx', '<EmptyState'],
  ['app/(tabs)/(admin)/products.tsx', '<EmptyState'],
  ['app/(tabs)/(admin)/reports.tsx', '<EmptyState'],
  ['app/(tabs)/(admin)/suppliers.tsx', '<EmptyState'],
  ['app/(tabs)/(courier)/history.tsx', '<EmptyState'],
  ['app/(tabs)/(courier)/index.tsx', '<EmptyState'],
  ['app/(tabs)/(customer)/catalog.tsx', '<EmptyState'],
  ['app/(tabs)/(customer)/index.tsx', '<EmptyState'],
  ['app/(tabs)/(customer)/orders.tsx', '<EmptyState'],
  ['app/(tabs)/(seller)/customers.tsx', '<EmptyState'],
  ['app/(tabs)/(seller)/sales.tsx', '<EmptyState'],
  ['app/(tabs)/(warehouse)/index.tsx', 'No hay alertas pendientes.'],
  ['app/(tabs)/(warehouse)/inventory.tsx', '<EmptyState'],
  ['app/(tabs)/(warehouse)/receiving.tsx', '<EmptyState'],
  ['features/sales/components/customer-picker.tsx', 'No hay clientes que coincidan.'],
  ['features/sales/components/product-picker.tsx', 'No hay productos que coincidan.'],
];

/** Screens that load one record: an id that does not exist comes back as an error, so there is no empty list. */
const SINGLE_RECORDS = [
  'app/details/person/[id].tsx',
  'app/details/product/[id].tsx',
  'app/details/supplier/[id].tsx',
  'features/profile/components/profile-view.tsx',
];

/** RoleGuard shows a loading state while the saved session is restored; it loads nothing from the API. */
const NOT_REMOTE = ['features/auth/components/role-guard.tsx'];

function screenFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = `${dir}/${entry.name}`;
    if (entry.isDirectory()) return screenFiles(path);
    return entry.name.endsWith('.tsx') ? [path] : [];
  });
}

const RETRYABLE_ERROR = /<ErrorState[^>]*onRetry=/;

describe('every screen that loads remote data shows loading, error and empty states', () => {
  it.each(REMOTE_LISTS)('%s shows a loading state, an error with Reintentar and an empty state (%s)', (file, emptyState) => {
    const source = fs.readFileSync(file, 'utf8');
    expect(source).toContain('<LoadingState');
    expect(source).toMatch(RETRYABLE_ERROR);
    expect(source).toContain(emptyState);
  });

  it.each(SINGLE_RECORDS)('%s shows a loading state and an error with Reintentar (a missing record is an error)', (file) => {
    const source = fs.readFileSync(file, 'utf8');
    expect(source).toContain('<LoadingState');
    expect(source).toMatch(RETRYABLE_ERROR);
  });

  it('lists every screen that shows a loading state, so a new remote screen cannot skip the check', () => {
    const listed = new Set([...REMOTE_LISTS.map(([file]) => file), ...SINGLE_RECORDS, ...NOT_REMOTE]);
    const withLoading = ['app', 'features', 'components']
      .flatMap(screenFiles)
      .filter((file) => !file.startsWith('components/common/') && fs.readFileSync(file, 'utf8').includes('<LoadingState'));
    expect(withLoading.filter((file) => !listed.has(file))).toEqual([]);
  });
});
