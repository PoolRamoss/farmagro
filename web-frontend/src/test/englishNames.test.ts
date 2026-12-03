import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { LOCATIONS_EMPTY_ERROR, LOCATIONS_LOAD_ERROR } from '../features/locations/hooks/useGeographicLocations';

/**
 * Rule: code names are in English. This covers folders, files and every declared name (variables, constants,
 * functions, components, hooks, classes, types, interfaces, enum members, properties and parameters), read with
 * the TypeScript parser. Spanish is only used in text the user reads (labels, messages, placeholders, export file
 * names) and in test data: those are string values, not names. Two Peruvian official terms have no English
 * equivalent and are kept: `ubigeo` (INEI location code, field `ubigeoId` of the backend contract) and `igv`
 * (the sales tax).
 */
const SPANISH_WORDS = new Set([
  'activo', 'actualizar', 'administrador', 'agregar', 'almacen', 'almacenero', 'apellido', 'archivo', 'aviso',
  'boleta', 'boton', 'buscar', 'buscador', 'calcular', 'campo', 'cantidad', 'cargando', 'cargar', 'carrito',
  'categoria', 'cerrar', 'clave', 'cliente', 'clientes', 'codigo', 'compra', 'compras', 'comprobante', 'contrasena',
  'correo', 'crear', 'cuenta', 'departamento', 'descripcion', 'descuento', 'detalle', 'direccion', 'distrito',
  'documento', 'editar', 'eliminar', 'empresa', 'entrega', 'entregas', 'estado', 'exportar', 'factura', 'fecha',
  'filtro', 'formulario', 'ganancia', 'guardar', 'importar', 'impuesto', 'inactivo', 'inicio', 'inventario',
  'lista', 'listado', 'listar', 'mensaje', 'monto', 'mostrar', 'movimiento', 'nombre', 'nueva', 'nuevo',
  'obtener', 'pago', 'pagina', 'pedido', 'persona', 'personas', 'precio', 'presentacion', 'producto', 'productos',
  'proveedor', 'proveedores', 'provincia', 'quitar', 'registrar', 'repartidor', 'reporte', 'resumen', 'rol',
  'sesion', 'tabla', 'tienda', 'tipo', 'ubicacion', 'ubicaciones', 'unidad', 'usuario', 'usuarios', 'validar',
  'valor', 'vendedor', 'venta', 'ventas',
]);

/** `useGeographicLocations` → use, geographic, locations; `LOCATIONS_LOAD_ERROR` → locations, load, error. */
function words(name: string): string[] {
  return name
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .split(/[^A-Za-z]+/)
    .filter(Boolean)
    .map((word) => word.toLowerCase());
}

function spanishWordsIn(name: string): string[] {
  return words(name).filter((word) => SPANISH_WORDS.has(word));
}

const ALL_PATHS = Object.keys(import.meta.glob('/src/**/*'));
const SOURCES = Object.entries(import.meta.glob<string>('/src/**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true }));
const FEATURE_FOLDERS = [...new Set(ALL_PATHS.filter((path) => path.startsWith('/src/features/')).map((path) => path.split('/')[3]))];

function isDeclaration(node: ts.Node): node is ts.NamedDeclaration {
  return ts.isVariableDeclaration(node) || ts.isFunctionDeclaration(node) || ts.isClassDeclaration(node)
    || ts.isInterfaceDeclaration(node) || ts.isTypeAliasDeclaration(node) || ts.isEnumDeclaration(node)
    || ts.isEnumMember(node) || ts.isPropertySignature(node) || ts.isPropertyDeclaration(node)
    || ts.isMethodDeclaration(node) || ts.isParameter(node) || ts.isBindingElement(node);
}

/** Every name the file declares, with its line. String values and object keys of test data are not names. */
function declaredNames(path: string, source: string): { name: string; at: string }[] {
  const kind = path.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const file = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, kind);
  const names: { name: string; at: string }[] = [];
  const visit = (node: ts.Node) => {
    if (isDeclaration(node) && node.name && ts.isIdentifier(node.name)) {
      const line = file.getLineAndCharacterOfPosition(node.name.getStart(file)).line + 1;
      names.push({ name: node.name.text, at: `${path}:${line}` });
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return names;
}

describe('code names are in English (folders, files and declared names)', () => {
  it('reads every application file, test and stylesheet of src/', () => {
    expect(SOURCES.length).toBeGreaterThan(250);
    expect(ALL_PATHS.some((path) => path.endsWith('.test.tsx'))).toBe(true);
    expect(ALL_PATHS.some((path) => path.endsWith('.module.css'))).toBe(true);
  });

  it('folder and file names under src/ are English words', () => {
    const segments = [...new Set(ALL_PATHS.flatMap((path) => path.split('/').slice(2)))];
    expect(segments.filter((segment) => spanishWordsIn(segment.split('.')[0]).length > 0)).toEqual([]);
  });

  it('declared names (variables, constants, functions, components, types, properties, parameters) are English words', () => {
    const names = SOURCES.flatMap(([path, source]) => declaredNames(path, source));
    expect(names.length).toBeGreaterThan(3000);
    const spanish = names.filter(({ name }) => spanishWordsIn(name).length > 0).map(({ name, at }) => `${at} ${name}`);
    expect(spanish).toEqual([]);
  });

  it('feature folders are English nouns: persons, products and locations are the plurals of person, product and location', () => {
    expect(FEATURE_FOLDERS).toEqual(expect.arrayContaining(['persons', 'products', 'locations']));
    for (const folder of FEATURE_FOLDERS) expect(spanishWordsIn(folder), folder).toEqual([]);
  });

  it('user messages are Spanish values behind English names (LOCATIONS_LOAD_ERROR, LOCATIONS_EMPTY_ERROR)', () => {
    expect(words('LOCATIONS_LOAD_ERROR')).toEqual(['locations', 'load', 'error']);
    expect(spanishWordsIn('LOCATIONS_LOAD_ERROR')).toEqual([]);
    expect(LOCATIONS_LOAD_ERROR).toMatch(/^No se pudo cargar el catálogo de ubigeos/);
    expect(LOCATIONS_EMPTY_ERROR).toMatch(/^El catálogo de ubigeos está vacío/);
  });

  it('the word list detects Spanish names, so the checks above are not empty', () => {
    expect(spanishWordsIn('useListarProductos')).toEqual(['listar', 'productos']);
    expect(spanishWordsIn('PERSONAS_ERROR')).toEqual(['personas']);
    expect(spanishWordsIn('ubigeoId')).toEqual([]);
  });
});
