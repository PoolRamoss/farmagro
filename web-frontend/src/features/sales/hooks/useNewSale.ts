import type { FormEvent } from 'react';
import { useSubmission } from '../../../shared/hooks/useSubmission';
import type { SaleRequest } from '../types/sale.types';
import { useSaleCatalog } from './useSaleCatalog';
import { useSaleDraft } from './useSaleDraft';

interface UseNewSaleOptions {
  sellerId: string;
  /** Persists the sale; must reject on failure so the draft is kept. */
  onCreate: (request: SaleRequest) => Promise<void>;
  /** Runs once the sale has been saved (the dialog closes). */
  onSaved: () => void;
}

/**
 * Counter-sale dialog flow. It only wires three hooks, each with one responsibility:
 * - `useSaleCatalog` loads the customers and products;
 * - `useSaleDraft` owns the draft, validates it and builds the request;
 * - `useSubmission` saves the request once at a time and closes the dialog after a successful save.
 * The dialog only renders what this hook returns.
 */
export function useNewSale({ sellerId, onCreate, onSaved }: UseNewSaleOptions) {
  const catalog = useSaleCatalog();
  const draft = useSaleDraft(catalog.data.customers, catalog.data.products, sellerId);
  const submission = useSubmission(onCreate, onSaved);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submission.submit(draft.buildRequest());
  };

  return {
    catalog,
    draft,
    isReady: catalog.status === 'success',
    isSaving: submission.isSaving,
    saveError: submission.saveError,
    handleSubmit,
  };
}
