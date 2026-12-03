// The project has no Node typings; jest runs from the project root, so relative paths reach the source folders.
const fs = jest.requireActual<{
  existsSync: (path: string) => boolean;
  readdirSync: (path: string, options: { withFileTypes: true }) => { name: string; isDirectory: () => boolean }[];
}>('fs');

/** Own source folders; configuration files, node_modules and generated output are outside the rule. */
const SOURCE_DIRS = ['app', 'components', 'constants', 'features', 'hooks', 'services', 'store', 'types', 'utils', '__tests__'];

/**
 * kebab-case file name: lowercase words joined by `-`, optionally followed by role suffixes joined by `.`
 * (`http-client.ts`, `sale-draft-storage.ts`, `auth.service.ts`, `sales-feed.store.ts`, `report.types.ts`).
 */
const KEBAB_CASE_FILE = /^[a-z0-9]+(?:-[a-z0-9]+)*(?:\.[a-z0-9]+(?:-[a-z0-9]+)*)*\.tsx?$/;

/** Names that Expo Router reserves: `_layout.tsx` for layouts and `[param].tsx` for dynamic segments. */
const EXPO_ROUTER_FILE = /^(?:_layout|\[[a-z]+\])\.tsx$/;

function sourceFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = `${dir}/${entry.name}`;
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

const fileName = (path: string) => path.slice(path.lastIndexOf('/') + 1);

describe('file naming: own .ts and .tsx files use kebab-case', () => {
  it.each(SOURCE_DIRS)('every file in %s/ is kebab-case, keeping role suffixes such as .service, .store, .types and .mapper', (dir) => {
    const files = sourceFiles(dir);
    const offenders = files.filter((path) => !KEBAB_CASE_FILE.test(fileName(path)) && !EXPO_ROUTER_FILE.test(fileName(path)));
    expect(files.length).toBeGreaterThan(0);
    expect(offenders).toEqual([]);
  });

  it.each([
    ['services/auth.service.ts', 'entity "auth" + role suffix ".service"'],
    ['services/sale.service.ts', 'entity "sale" + role suffix ".service"'],
    ['store/sales-feed.store.ts', 'entity "sales-feed" + role suffix ".store"'],
    ['features/reports/report.types.ts', 'entity "report" + role suffix ".types"'],
    ['services/mappers/person.mapper.ts', 'entity "person" + role suffix ".mapper"'],
    ['features/sales/utils/sale-draft-storage.ts', 'three words joined by "-"'],
  ])('%s is kebab-case: %s', (path) => {
    expect(fs.existsSync(path)).toBe(true);
    expect(KEBAB_CASE_FILE.test(fileName(path))).toBe(true);
  });

  it.each(['AuthService.ts', 'authService.ts', 'auth_service.ts', 'Auth.service.ts', 'sales-Feed.store.ts', 'sale--draft.ts'])(
    'rejects %s, which is not kebab-case',
    (name) => {
      expect(KEBAB_CASE_FILE.test(name)).toBe(false);
    },
  );

  it('keeps the Expo Router names only inside app/', () => {
    const routerFiles = SOURCE_DIRS.flatMap(sourceFiles).filter((path) => EXPO_ROUTER_FILE.test(fileName(path)));
    expect(routerFiles.length).toBeGreaterThan(0);
    expect(routerFiles.filter((path) => !path.startsWith('app/'))).toEqual([]);
  });
});
