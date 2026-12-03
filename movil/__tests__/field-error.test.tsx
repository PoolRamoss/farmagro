import React from 'react';
import { Text, TextInput } from 'react-native';
import type { ReactTestInstance, ReactTestRenderer } from 'react-test-renderer';
import { AppInput } from '@/components/common/app-input';
import { FieldError } from '@/components/common/field-error';
import { TagInput } from '@/components/common/tag-input';
import { FormSection } from '@/features/sales/components/form-section';
import { render, textsOf } from './support/render';

const MESSAGE = 'Campo requerido.';

/** First element announced as an alert (the FieldError row). */
function findAlert(tree: ReactTestRenderer): ReactTestInstance | undefined {
  return tree.root.findAll((node) => node.props.accessibilityRole === 'alert')[0];
}

/** An error must not rely on color: it needs readable text and an icon next to it. */
function expectTextAndIcon(alert: ReactTestInstance | undefined) {
  expect(alert).toBeDefined();
  expect(textsOf(alert!)).toContain(MESSAGE);
  expect(alert!.findAll((node) => node.props.name === 'alert-circle').length).toBeGreaterThan(0);
}

describe('form errors are communicated without depending on color', () => {
  it.each([
    ['AppInput', <AppInput key="app-input" label="Nombres" value="" onChangeText={() => undefined} error={MESSAGE} />],
    ['TagInput', <TagInput key="tag-input" label="Categorías" tags={[]} onChange={() => undefined} error={MESSAGE} />],
  ])('%s shows its error as text with an alert icon, marks the field invalid and links it with aria-describedby', async (_name, element) => {
    const tree = await render(element);
    const alert = findAlert(tree);
    const input = tree.root.findByType(TextInput);

    expectTextAndIcon(alert);
    expect(input.props['aria-invalid']).toBe(true);
    expect(input.props['aria-describedby']).toBe(alert!.props.nativeID);
    expect(input.props.accessibilityLabelledBy).toEqual(expect.any(String));
  });

  it.each([
    ['AppInput', <AppInput key="app-input" label="Nombres" value="" onChangeText={() => undefined} />],
    ['TagInput', <TagInput key="tag-input" label="Categorías" tags={[]} onChange={() => undefined} />],
  ])('%s without an error is not marked invalid and announces nothing', async (_name, element) => {
    const tree = await render(element);
    const input = tree.root.findByType(TextInput);

    expect(findAlert(tree)).toBeUndefined();
    expect(input.props['aria-invalid']).toBe(false);
    expect(input.props['aria-describedby']).toBeUndefined();
  });

  it('a step of the new-sale flow shows its error as text with an alert icon, not only a red border', async () => {
    const tree = await render(
      <FormSection title="Cliente" icon="person" color="#2e7d32" error={MESSAGE}>
        <Text>Contenido</Text>
      </FormSection>,
    );
    expectTextAndIcon(findAlert(tree));
  });

  it('FieldError renders nothing when there is no message', async () => {
    expect((await render(<FieldError message={null} />)).toJSON()).toBeNull();
    expect((await render(<FieldError message="" />)).toJSON()).toBeNull();
  });
});
