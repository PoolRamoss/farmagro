import type React from 'react';
import { act, create, type ReactTestInstance, type ReactTestRenderer } from 'react-test-renderer';

/** Renders inside act(), so effects and the requests they start have settled before the assertions. */
export async function render(element: React.ReactElement): Promise<ReactTestRenderer> {
  let tree!: ReactTestRenderer;
  await act(async () => {
    tree = create(element);
  });
  return tree;
}

/** Runs an interaction (press, retry) inside act() and waits for the updates it causes. */
export async function interact(action: () => unknown): Promise<void> {
  await act(async () => {
    await action();
  });
}

/** Host (native) Text node; React's element type does not list React Native host names, hence the cast. */
export function isHostText(node: ReactTestInstance): boolean {
  return (node.type as unknown) === 'Text';
}

/** Every string drawn by the host Text nodes under `node`, in render order. */
export function textsOf(node: ReactTestInstance | ReactTestRenderer): string[] {
  const root = 'root' in node ? node.root : node;
  return root
    .findAll(isHostText)
    .flatMap((text) => (Array.isArray(text.props.children) ? text.props.children : [text.props.children]))
    .filter((child): child is string | number => typeof child === 'string' || typeof child === 'number')
    .map(String);
}

/** Pressable control whose accessible label or visible text is `label` (buttons such as «Reintentar»). */
export function findPressable(tree: ReactTestRenderer, label: string): ReactTestInstance {
  const matches = tree.root.findAll(
    (node) => typeof node.props.onPress === 'function' && (node.props.accessibilityLabel === label || textsOf(node).includes(label)),
  );
  if (matches.length === 0) throw new Error(`No pressable control labelled "${label}"`);
  return matches[0];
}
