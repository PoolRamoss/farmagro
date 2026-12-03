import { describe, expect, it } from 'vitest';
import packageJson from '../../package.json';

/**
 * Rule: the type check and the build are reproducible and each one runs on its own command.
 * `npm run typecheck` runs only `tsc -b` (no files emitted), `npm run build` runs the same type check
 * before `vite build`, Docker and the CI use the same Node major version.
 */
describe('build and type check are reproducible and can be run separately', () => {
  const { scripts, engines } = packageJson;

  it('npm run typecheck runs only the TypeScript check (tsc -b), without emitting files', () => {
    expect(scripts.typecheck).toBe('tsc -b');
  });

  it('npm run build runs the same type check before vite build, so dist/ is never built with type errors', () => {
    expect(scripts.build).toBe('tsc -b && vite build');
  });

  it('npm run check finishes with the build, in the same order as the CI (lint, tests, build)', () => {
    expect(scripts.check).toBe('npm run lint && npm run test && npm run build');
  });

  it('declares the Node version that Docker (node:20-alpine) and the CI (node-version: 20) use', () => {
    expect(engines.node).toBe('>=20');
  });
});
