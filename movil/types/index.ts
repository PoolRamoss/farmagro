/**
 * Domain contracts. Each module is a kebab-case `<entity>.types.ts` file (`person.types.ts`, `sale.types.ts`): the
 * entity name plus the `.types` role suffix. The naming rule is checked by __tests__/file-naming.test.ts.
 */
export * from './auth.types';
export * from './delivery.types';
export * from './location.types';
export * from './person.types';
export * from './product.types';
export * from './purchase.types';
export * from './sale.types';
export * from './supplier.types';
