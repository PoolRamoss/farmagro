import type { AxiosAdapter } from 'axios';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import spec from '../../docs/api/functional-api.openapi.json';
import { authService } from '../features/auth/services/authService';
import type { RegisterRequest } from '../features/auth/types/auth.types';
import { deliveryService } from '../features/deliveries/services/deliveryService';
import type { Delivery, DeliveryRequest } from '../features/deliveries/types/delivery.types';
import { locationService } from '../features/locations/services/locationService';
import { personService } from '../features/persons/services/personService';
import type { PersonRequest } from '../features/persons/types/person.types';
import { productService } from '../features/products/services/productService';
import type { ProductRequest } from '../features/products/types/product.types';
import { purchaseService } from '../features/purchases/services/purchaseService';
import type { PurchaseRequest } from '../features/purchases/types/purchase.types';
import { saleService } from '../features/sales/services/saleService';
import type { SaleRequest } from '../features/sales/types/sale.types';
import { supplierService } from '../features/suppliers/services/supplierService';
import type { SupplierRequest } from '../features/suppliers/types/supplier.types';
import { downloadCatalogExport } from '../shared/api/catalogExport';
import { downloadCatalogTemplate, importCatalogFile } from '../shared/api/catalogImport';
import { httpClient } from '../shared/api/httpClient';

/**
 * Rule: every method and every input of each call matches its flow and the contract.
 * docs/api/functional-api.openapi.json mirrors the *Rest controllers and DTOs of the functional backend
 *. Each row of CALLS runs one service method and checks that its request uses exactly
 * the HTTP method, the path and the query parameters the contract declares, and that it sends the required
 * query parameters. BODY_CALLS sends a complete body (every field of the request type, nested ones included) and
 * checks that each field is declared in the contract schema and that no read-only id is sent. The contract
 * declares no operation the frontend does not call.
 */

interface SchemaObject {
  $ref?: string;
  type?: string;
  readOnly?: boolean;
  properties?: Record<string, SchemaObject>;
  items?: SchemaObject;
}

interface SpecOperation {
  parameters?: Array<{ name: string; in: string; required?: boolean }>;
  requestBody?: { content: Record<string, { schema: SchemaObject }> };
}

const SPEC = spec as unknown as { paths: Record<string, Record<string, SpecOperation>>; components: { schemas: Record<string, SchemaObject> } };

interface ContractOperation {
  /** `METHOD /path/{param}`, written as in the contract. */
  operation: string;
  method: string;
  pattern: RegExp;
  pathParameters: string[];
  queryParameters: string[];
  requiredQueryParameters: string[];
  /** `Person`, `Sale`... for JSON bodies, `multipart: file` for imports. */
  bodyName?: string;
  bodySchema?: SchemaObject;
}

interface CapturedRequest {
  method: string;
  path: string;
  queryParameters: string[];
  body?: unknown;
}

const HTTP_METHODS = ['get', 'post', 'put', 'patch', 'delete'];

function toPattern(template: string): RegExp {
  return new RegExp(`^${template.replace(/\{[^}]+\}/g, '[^/]+')}$`);
}

function schemaName(schema: SchemaObject): string {
  return schema.$ref?.split('/').pop() ?? '';
}

function resolve(schema: SchemaObject): SchemaObject {
  return schema.$ref ? SPEC.components.schemas[schemaName(schema)] : schema;
}

function describeBody(definition: SpecOperation): Pick<ContractOperation, 'bodyName' | 'bodySchema'> {
  const [contentType, media] = Object.entries(definition.requestBody?.content ?? {})[0] ?? [];
  if (!media) return {};
  const bodyName = contentType === 'multipart/form-data'
    ? `multipart: ${Object.keys(media.schema.properties ?? {}).join(', ')}`
    : schemaName(media.schema);
  return { bodyName, bodySchema: media.schema };
}

const CONTRACT: ContractOperation[] = Object.entries(SPEC.paths)
  .flatMap(([template, operations]) => Object.entries(operations)
    .filter(([method]) => HTTP_METHODS.includes(method))
    .map(([method, definition]) => {
      const query = (definition.parameters ?? []).filter((parameter) => parameter.in === 'query');
      return {
        operation: `${method.toUpperCase()} ${template}`,
        method,
        pattern: toPattern(template),
        pathParameters: [...template.matchAll(/\{([^}]+)\}/g)].map((match) => match[1]),
        queryParameters: query.map((parameter) => parameter.name),
        requiredQueryParameters: query.filter((parameter) => parameter.required).map((parameter) => parameter.name),
        ...describeBody(definition),
      };
    }));

function findOperation(request: CapturedRequest): ContractOperation | undefined {
  return CONTRACT.find((entry) => entry.method === request.method && entry.pattern.test(request.path));
}

/** Fields of a body that the schema does not declare, or that it marks as read-only (nested objects included). */
function fieldProblems(value: unknown, schema: SchemaObject, at: string): string[] {
  const resolved = resolve(schema);
  if (Array.isArray(value)) {
    const items = resolved.items;
    return items ? value.flatMap((item, index) => fieldProblems(item, items, `${at}[${index}]`)) : [];
  }
  if (value === null || typeof value !== 'object' || !resolved.properties) return [];
  return Object.entries(value).flatMap(([field, child]) => {
    const property = resolved.properties?.[field];
    if (!property) return [`${at}.${field} is not declared in ${schemaName(schema) || 'the schema'}`];
    if (property.readOnly) return [`${at}.${field} is read-only`];
    return fieldProblems(child, property, `${at}.${field}`);
  });
}

/** A request type with every optional field filled in, nested objects and arrays included. */
type Complete<T> = { [K in keyof T]-?: Complete<NonNullable<T[K]>> };

const AUTH_RESPONSE = { id: 'PER001', role: 'ADMIN', email: 'a@farmagro.pe', firstNames: 'Ana', lastNames: 'Q' };
const SAMPLE_DELIVERY = { idDelivery: 5, deliveryType: 'Pickup', reference: 'REF-5', status: 'PENDING' } as Delivery;
const IMPORT_FILE = new File(['name'], 'catalog.csv', { type: 'text/csv' });
const IMAGE_FILE = new File(['png'], 'foto.png', { type: 'image/png' });

const REGISTER: Complete<RegisterRequest> = {
  documentType: 'DNI', documentNumber: '12345678', firstNames: 'Ana', lastNames: 'Diaz', phone: '987654321',
  email: 'ana@mail.com', password: 'secret1', address: 'Fundo Santa Rosa', ubigeoId: 150501,
};
const PERSON: Complete<PersonRequest> = {
  documentType: 'DNI', documentNumber: '12345678', firstNames: 'Ana', lastNames: 'Diaz', phone: '987654321',
  email: 'ana@mail.com', passwordHash: 'secret1', role: 'CLIENT', avatarUrl: 'https://img.farmagro.pe/ana.png',
  customer: { address: 'Fundo Santa Rosa', ubigeoId: 150501 },
};
const PRODUCT: Complete<ProductRequest> = {
  name: 'Glyphosate 480', brand: 'Bayer', description: 'Systemic herbicide', categories: ['Herbicides'],
  skuCode: 'GLY-480', sanitaryRegistration: 'PQUA-1234-SENASA', price: 38,
  presentations: [{ _id: 'PST001', label: 'Jug 1L', sale_price: 38, current_stock: 10, batches: [] }],
};
const SUPPLIER: Complete<SupplierRequest> = {
  documentType: 'RUC', documentNumber: '20601234567', businessName: 'Agro Valle SAC', contactName: 'Luis Rojas',
  phone: '987654321', email: 'ventas@agrovalle.pe', address: 'Av. Industrial 120', ubigeoId: 150501, productCategories: ['Herbicides'],
};
const SALE: Complete<SaleRequest> = {
  saleDate: '2026-12-01T10:00:00', invoiceNumber: 'B001-000001', voucherType: 'RECEIPT', paymentMethod: 'Cash',
  subtotal: 100, discount: 0, igv: 18, total: 118, status: 'PENDING', notes: 'Web order', salesChannel: 'Web',
  mongoIdCustomer: 'PER006', mongoIdUser: 'PER002',
  details: [{ quantity: 1, unitPrice: 100, itemDiscount: 0, subtotal: 100, mongoIdProduct: 'PRD001', mongoIdPresentation: 'PST001', mongoIdBatch: 'LOT001' }],
  delivery: { deliveryType: 'Delivery', deliveryAddress: 'Km 12, Fundo Santa Rosa', reference: 'Blue gate', ubigeoId: 150501 },
};
const PURCHASE: Complete<PurchaseRequest> = {
  purchaseDate: '2026-12-01T10:00:00', invoiceNumber: 'F001-000123', expectedDeliveryDate: '2026-12-05T10:00:00',
  subtotal: 100, igv: 18, total: 118, status: 'PENDING', notes: 'Monthly order', mongoIdSupplier: 'SUP001', mongoIdUser: 'PER002',
  details: [{
    quantity: 10, unitPrice: 10, subtotal: 100, mongoIdProduct: 'PRD001', mongoIdPresentation: 'PST001', mongoIdBatch: 'LOT001',
    newBatch: { batchNumber: 'L-2026-12', manufactureDate: '2026-11-01', expirationDate: '2028-11-01' },
  }],
};
const DELIVERY: Complete<DeliveryRequest> = {
  deliveryType: 'Delivery', reference: 'Fundo Santa Rosa', deliveryAddress: 'Km 12', ubigeoId: 150501,
  scheduledDate: '2026-12-02T09:00:00', actualDate: '2026-12-02T11:00:00', status: 'PENDING', notes: 'Call before arriving', saleId: 7,
};
const STORED_DELIVERY: Complete<Delivery> = { idDelivery: 5, ...DELIVERY };

/** Every call that sends a body, with a complete body: [contract operation, service method, call]. */
const BODY_CALLS: Array<[operation: string, serviceMethod: string, call: () => Promise<unknown>]> = [
  ['POST /auth/login', 'authService.login', () => authService.login('a@farmagro.pe', 'secret')],
  ['POST /auth/register', 'authService.register', () => authService.register(REGISTER)],
  ['POST /persons', 'personService.create', () => personService.create(PERSON)],
  ['PUT /persons/{id}', 'personService.update', () => personService.update('PER001', PERSON)],
  ['POST /persons/import', 'importCatalogFile', () => importCatalogFile('persons', IMPORT_FILE)],
  ['POST /products', 'productService.create', () => productService.create(PRODUCT)],
  ['PUT /products/{id}', 'productService.update', () => productService.update('PRD001', PRODUCT)],
  ['POST /products/import', 'importCatalogFile', () => importCatalogFile('products', IMPORT_FILE)],
  ['POST /products/{id}/image', 'productService.uploadImage', () => productService.uploadImage('PRD001', IMAGE_FILE)],
  ['POST /suppliers', 'supplierService.create', () => supplierService.create(SUPPLIER)],
  ['PUT /suppliers/{id}', 'supplierService.update', () => supplierService.update('SUP001', SUPPLIER)],
  ['POST /suppliers/import', 'importCatalogFile', () => importCatalogFile('suppliers', IMPORT_FILE)],
  ['POST /sales', 'saleService.create', () => saleService.create(SALE)],
  ['PUT /sales/{id}', 'saleService.update', () => saleService.update(1, SALE)],
  ['POST /purchases', 'purchaseService.create', () => purchaseService.create(PURCHASE)],
  ['PUT /purchases/{id}', 'purchaseService.update', () => purchaseService.update(3, PURCHASE)],
  ['POST /deliveries', 'deliveryService.create', () => deliveryService.create(DELIVERY)],
  ['PUT /deliveries/{id}', 'deliveryService.update', () => deliveryService.update(5, DELIVERY)],
  ['PUT /deliveries/{id}', 'deliveryService.advance', () => deliveryService.advance(STORED_DELIVERY, 'DELIVERED')],
];

/** Every functional call of the frontend: [contract operation, service method, call]. */
const CALLS: Array<[operation: string, serviceMethod: string, call: () => Promise<unknown>]> = [
  ['POST /auth/login', 'authService.login', () => authService.login('a@farmagro.pe', 'secret')],
  ['POST /auth/register', 'authService.register', () => authService.register({
    documentType: 'DNI', documentNumber: '12345678', firstNames: 'A', lastNames: 'B', email: 'a@b.pe', password: 'secret1',
  })],

  ['GET /persons', 'personService.getAll', () => personService.getAll()],
  ['GET /persons/status', 'personService.getByStatus', () => personService.getByStatus(true)],
  ['GET /persons/role/{role}', 'personService.getByRole', () => personService.getByRole('CLIENT')],
  ['POST /persons', 'personService.create', () => personService.create({} as PersonRequest)],
  ['PUT /persons/{id}', 'personService.update', () => personService.update('PER001', {} as PersonRequest)],
  ['PATCH /persons/{id}/delete', 'personService.deactivate', () => personService.deactivate('PER001')],
  ['PATCH /persons/{id}/restore', 'personService.restore', () => personService.restore('PER001')],
  ['GET /persons/export/excel', 'downloadCatalogExport', () => downloadCatalogExport('persons', 'excel', 'active', 'personas')],
  ['GET /persons/export/pdf', 'downloadCatalogExport', () => downloadCatalogExport('persons', 'pdf', 'all', 'personas')],
  ['GET /persons/template/excel', 'downloadCatalogTemplate', () => downloadCatalogTemplate('persons', 'plantilla_personas.xlsx')],
  ['POST /persons/import', 'importCatalogFile', () => importCatalogFile('persons', IMPORT_FILE)],

  ['GET /products', 'productService.getAll', () => productService.getAll()],
  ['GET /products/active', 'productService.getActive', () => productService.getActive()],
  ['POST /products', 'productService.create', () => productService.create({} as ProductRequest)],
  ['PUT /products/{id}', 'productService.update', () => productService.update('PRD001', {} as ProductRequest)],
  ['PATCH /products/{id}/delete', 'productService.deactivate', () => productService.deactivate('PRD001')],
  ['PATCH /products/{id}/restore', 'productService.restore', () => productService.restore('PRD001')],
  ['POST /products/{id}/image', 'productService.uploadImage', () => productService.uploadImage('PRD001', IMAGE_FILE)],
  ['DELETE /products/{id}/image', 'productService.removeImage', () => productService.removeImage('PRD001')],
  ['GET /products/export/excel', 'downloadCatalogExport', () => downloadCatalogExport('products', 'excel', 'inactive', 'productos')],
  ['GET /products/export/pdf', 'downloadCatalogExport', () => downloadCatalogExport('products', 'pdf', 'all', 'productos')],
  ['GET /products/template/excel', 'downloadCatalogTemplate', () => downloadCatalogTemplate('products', 'plantilla_productos.xlsx')],
  ['POST /products/import', 'importCatalogFile', () => importCatalogFile('products', IMPORT_FILE)],

  ['GET /suppliers', 'supplierService.getAll', () => supplierService.getAll()],
  ['GET /suppliers/status', 'supplierService.getByStatus', () => supplierService.getByStatus(false)],
  ['POST /suppliers', 'supplierService.create', () => supplierService.create({} as SupplierRequest)],
  ['PUT /suppliers/{id}', 'supplierService.update', () => supplierService.update('SUP001', {} as SupplierRequest)],
  ['PATCH /suppliers/{id}/delete', 'supplierService.deactivate', () => supplierService.deactivate('SUP001')],
  ['PATCH /suppliers/{id}/restore', 'supplierService.restore', () => supplierService.restore('SUP001')],
  ['GET /suppliers/export/excel', 'downloadCatalogExport', () => downloadCatalogExport('suppliers', 'excel', 'all', 'proveedores')],
  ['GET /suppliers/export/pdf', 'downloadCatalogExport', () => downloadCatalogExport('suppliers', 'pdf', 'active', 'proveedores')],
  ['GET /suppliers/template/excel', 'downloadCatalogTemplate', () => downloadCatalogTemplate('suppliers', 'plantilla_proveedores.xlsx')],
  ['POST /suppliers/import', 'importCatalogFile', () => importCatalogFile('suppliers', IMPORT_FILE)],

  ['GET /sales', 'saleService.getAll', () => saleService.getAll()],
  ['GET /sales/status/{status}', 'saleService.getByStatus', () => saleService.getByStatus('PAID')],
  ['GET /sales/customer/{mongoIdCustomer}', 'saleService.getByCustomer', () => saleService.getByCustomer('PER006')],
  ['POST /sales', 'saleService.create', () => saleService.create({} as SaleRequest)],
  ['PUT /sales/{id}', 'saleService.update', () => saleService.update(1, {} as SaleRequest)],
  ['PATCH /sales/{id}/pay', 'saleService.pay', () => saleService.pay(1)],
  ['PATCH /sales/{id}/cancel', 'saleService.cancel', () => saleService.cancel(1)],
  ['PATCH /sales/{id}/restore', 'saleService.restore', () => saleService.restore(1)],

  ['GET /purchases', 'purchaseService.getAll', () => purchaseService.getAll()],
  ['GET /purchases/status/{status}', 'purchaseService.getByStatus', () => purchaseService.getByStatus('PENDING')],
  ['POST /purchases', 'purchaseService.create', () => purchaseService.create({} as PurchaseRequest)],
  ['PUT /purchases/{id}', 'purchaseService.update', () => purchaseService.update(3, {} as PurchaseRequest)],
  ['PATCH /purchases/{id}/delete', 'purchaseService.cancel', () => purchaseService.cancel(3)],
  ['PATCH /purchases/{id}/restore', 'purchaseService.restore', () => purchaseService.restore(3)],

  ['GET /deliveries', 'deliveryService.getAll', () => deliveryService.getAll()],
  ['GET /deliveries/status/{status}', 'deliveryService.getByStatus', () => deliveryService.getByStatus('PENDING')],
  ['GET /deliveries/sale/{saleId}', 'deliveryService.getBySale', () => deliveryService.getBySale(7)],
  ['POST /deliveries', 'deliveryService.create', () => deliveryService.create({} as DeliveryRequest)],
  ['PUT /deliveries/{id}', 'deliveryService.update', () => deliveryService.update(5, {} as DeliveryRequest)],
  ['PUT /deliveries/{id}', 'deliveryService.advance', () => deliveryService.advance(SAMPLE_DELIVERY, 'ON_THE_WAY')],
  ['PATCH /deliveries/{id}/cancel', 'deliveryService.cancel', () => deliveryService.cancel(5)],
  ['PATCH /deliveries/{id}/restore', 'deliveryService.restore', () => deliveryService.restore(5)],

  ['GET /ubigeo', 'locationService.getAll', () => locationService.getAll()],
  ['GET /ubigeo/department/{department}', 'locationService.getByDepartment', () => locationService.getByDepartment('Lima')],
  ['GET /ubigeo/department/{department}/province/{province}', 'locationService.getByDepartmentAndProvince',
    () => locationService.getByDepartmentAndProvince('Lima', 'Cañete')],
];

function readBody(data: unknown): unknown {
  if (typeof data === 'string') return JSON.parse(data) as unknown;
  if (data instanceof FormData) return Object.fromEntries([...data.keys()].map((field) => [field, 'binary']));
  return data;
}

describe('functional API contract (docs/api/functional-api.openapi.json)', () => {
  const captured: CapturedRequest[] = [];
  const originalAdapter = httpClient.defaults.adapter;

  beforeEach(() => {
    captured.length = 0;
    const adapter: AxiosAdapter = async (config) => {
      const queryParameters = Object.entries((config.params ?? {}) as Record<string, unknown>)
        .filter(([, value]) => value !== undefined).map(([key]) => key);
      captured.push({
        method: (config.method ?? 'get').toLowerCase(),
        path: (config.url ?? '').split('?')[0],
        queryParameters,
        body: readBody(config.data),
      });
      const data = config.url?.startsWith('/auth/') ? AUTH_RESPONSE : config.method === 'get' ? [] : { id: 'X1', name: 'X' };
      return { data, status: 200, statusText: 'OK', headers: {}, config };
    };
    httpClient.defaults.adapter = adapter;
  });

  afterEach(() => {
    httpClient.defaults.adapter = originalAdapter;
  });

  it.each(CALLS)('%s — %s sends the declared method, path and query parameters, required ones included', async (operation, _serviceMethod, call) => {
    await call().catch(() => undefined);

    expect(captured.length).toBeGreaterThan(0);
    for (const request of captured) {
      const declared = findOperation(request);
      expect(declared?.operation, `${request.method.toUpperCase()} ${request.path}`).toBe(operation);
      expect(request.queryParameters.filter((parameter) => !declared?.queryParameters.includes(parameter))).toEqual([]);
      expect(declared?.requiredQueryParameters.filter((parameter) => !request.queryParameters.includes(parameter))).toEqual([]);
    }
  });

  it.each(BODY_CALLS)('%s — %s sends only body fields declared in the contract schema, nested ones included, and no read-only id', async (operation, _serviceMethod, call) => {
    await call().catch(() => undefined);

    const [request] = captured;
    const declared = findOperation(request);
    expect(declared?.operation).toBe(operation);
    expect(declared?.bodySchema, `${operation} declares no request body`).toBeDefined();
    expect(Object.keys(request.body as object).length).toBeGreaterThan(0);
    expect(fieldProblems(request.body, declared?.bodySchema ?? {}, 'body')).toEqual([]);
  });

  it('checks the body of every contract operation that declares one', () => {
    const withBody = CONTRACT.filter((entry) => entry.bodySchema).map((entry) => entry.operation);
    expect(withBody.length).toBe(18);
    expect(withBody.filter((operation) => !BODY_CALLS.some(([checked]) => checked === operation))).toEqual([]);
  });

  it('detects an undeclared or read-only body field, so the body checks above are not empty', () => {
    const sale = { $ref: '#/components/schemas/Sale' };
    expect(fieldProblems({ idSale: 1, total: 10, extra: true }, sale, 'body')).toEqual(['body.idSale is read-only', 'body.extra is not declared in Sale']);
    expect(fieldProblems({ delivery: { courierName: 'X' } }, sale, 'body')).toEqual(['body.delivery.courierName is not declared in SaleDelivery']);
  });

  it('declares no operation that the frontend does not call', () => {
    const called = new Set(CALLS.map(([operation]) => operation));
    expect(CONTRACT.map((entry) => entry.operation).filter((operation) => !called.has(operation))).toEqual([]);
    expect(called.size).toBe(CONTRACT.length);
  });
});
