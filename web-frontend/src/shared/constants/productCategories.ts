/** Product categories as stored in MongoDB (`products.categories`), with their UI labels. */
export const PRODUCT_CATEGORIES = [
  { value: 'Herbicides', label: 'Herbicidas' },
  { value: 'Insecticides', label: 'Insecticidas' },
  { value: 'Fungicides', label: 'Fungicidas' },
  { value: 'Fertilizers', label: 'Fertilizantes' },
  { value: 'Acaricides', label: 'Acaricidas' },
  { value: 'Nematicides', label: 'Nematicidas' },
  { value: 'Rodenticides', label: 'Rodenticidas' },
  { value: 'Biostimulants', label: 'Bioestimulantes' },
] as const;

export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number]['value'];

export function getCategoryLabel(value: string): string {
  const match = PRODUCT_CATEGORIES.find(
    (category) => category.value.toLowerCase() === value.toLowerCase(),
  );
  return match?.label ?? value;
}

export function matchesCategory(categories: readonly string[], selected: string): boolean {
  if (!selected) return true;
  const target = selected.toLowerCase();
  return categories.some((category) => category.toLowerCase() === target);
}
