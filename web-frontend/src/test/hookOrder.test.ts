import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import eslintConfig from '../../eslint.config.js?raw';

/**
 * Rule: hooks are called in a stable order. Every component (`PascalCase`) and custom hook (`useX`) calls all of
 * its hooks before its first early `return`, so a render that returns early never skips a hook that the
 * previous render called. Read with the TypeScript parser; ESLint (`react-hooks/rules-of-hooks`) also rejects
 * hooks inside conditions, loops and handlers.
 */
const SOURCES = Object.entries(import.meta.glob<string>('/src/**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true }))
  .filter(([path]) => !path.includes('.test.') && !path.startsWith('/src/test/'));

type FunctionNode = ts.FunctionDeclaration | ts.ArrowFunction | ts.FunctionExpression | ts.MethodDeclaration;

function isFunctionNode(node: ts.Node): node is FunctionNode {
  return ts.isFunctionDeclaration(node) || ts.isArrowFunction(node) || ts.isFunctionExpression(node) || ts.isMethodDeclaration(node);
}

function isHookName(name: string): boolean {
  return /^use[A-Z0-9]/.test(name);
}

/** Components and custom hooks declared in a file, with their bodies. */
function componentsAndHooks(file: ts.SourceFile): { name: string; body: ts.Block }[] {
  const found: { name: string; body: ts.Block }[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isFunctionDeclaration(node) && node.name && node.body) found.push({ name: node.name.text, body: node.body });
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer
      && (ts.isArrowFunction(node.initializer) || ts.isFunctionExpression(node.initializer)) && ts.isBlock(node.initializer.body)) {
      found.push({ name: node.name.text, body: node.initializer.body });
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return found.filter(({ name }) => /^[A-Z]/.test(name) || isHookName(name));
}

/** Walks a statement without entering nested functions (callbacks have their own rules). */
function someNode(node: ts.Node, test: (child: ts.Node) => boolean): boolean {
  if (test(node)) return true;
  return Boolean(ts.forEachChild(node, (child) => (isFunctionNode(child) ? undefined : someNode(child, test) || undefined)));
}

function hookCalls(statement: ts.Statement): string[] {
  const calls: string[] = [];
  someNode(statement, (node) => {
    if (ts.isCallExpression(node)) {
      const callee = node.expression;
      const name = ts.isIdentifier(callee) ? callee.text : ts.isPropertyAccessExpression(callee) ? callee.name.text : '';
      if (isHookName(name)) calls.push(name);
    }
    return false;
  });
  return calls;
}

/** Hooks called after the first statement that can return early. */
function hooksAfterEarlyReturn(body: ts.Block): string[] {
  const late: string[] = [];
  let returned = false;
  for (const statement of body.statements) {
    if (returned) late.push(...hookCalls(statement));
    if (someNode(statement, ts.isReturnStatement)) returned = true;
  }
  return late;
}

function parse(path: string, source: string): ts.SourceFile {
  return ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, path.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
}

describe('hooks are called in a stable order', () => {
  const analysed = SOURCES.flatMap(([path, source]) => {
    const file = parse(path, source);
    return componentsAndHooks(file).map(({ name, body }) => ({ at: `${path}:${file.getLineAndCharacterOfPosition(body.getStart(file)).line + 1}`, name, body }));
  });

  it('reads every component and custom hook of src/', () => {
    expect(analysed.length).toBeGreaterThan(100);
    expect(analysed.some(({ name }) => name === 'AccountPage')).toBe(true);
  });

  it('every component and custom hook calls all its hooks before its first early return', () => {
    const late = analysed.flatMap(({ at, name, body }) => hooksAfterEarlyReturn(body).map((hook) => `${at} ${name} calls ${hook} after an early return`));
    expect(late).toEqual([]);
  });

  it('AccountPage returns early only after its single hook; the account hooks live in CustomerAccount', () => {
    const [accountPage] = analysed.filter(({ name }) => name === 'AccountPage');
    const hooksBeforeReturn = accountPage.body.statements
      .slice(0, accountPage.body.statements.findIndex((statement) => someNode(statement, ts.isReturnStatement)))
      .flatMap(hookCalls);
    expect(hooksBeforeReturn).toEqual(['useAuthStore']);
    expect(analysed.find(({ name }) => name === 'CustomerAccount')?.at).toContain('/src/features/storefront/pages/AccountPage.tsx');
  });

  it('detects a hook called after an early return, so the check above is not empty', () => {
    const file = parse('/example.tsx', 'function Example() { const a = useA(); if (!a) return null; const b = useB(); return b; }');
    const [example] = componentsAndHooks(file);
    expect(hooksAfterEarlyReturn(example.body)).toEqual(['useB']);
  });

  it('ESLint reports any hook called conditionally, in a loop or in a handler (react-hooks/rules-of-hooks: error)', () => {
    expect(eslintConfig).toContain("'react-hooks/rules-of-hooks': 'error'");
  });
});
