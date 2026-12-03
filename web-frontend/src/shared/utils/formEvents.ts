import type { ChangeEvent } from 'react';

/**
 * Typed select fields: builds the `onChange` of a `<select>` whose value is a domain code (sales channel, payment
 * method, role, document type...). The DOM always returns a plain string, so the value is checked with the type
 * guard of its code instead of being cast with `as`: only a valid code reaches the typed state.
 */
export function onValidOption<T extends string>(isAllowed: (value: unknown) => value is T, apply: (value: T) => void) {
  return (event: ChangeEvent<HTMLSelectElement>) => {
    const { value } = event.target;
    if (isAllowed(value)) apply(value);
  };
}
