import type { FormEvent } from 'react';
import { useSubmission } from '../../../shared/hooks/useSubmission';
import type { PurchaseRequest } from '../types/purchase.types';
import { usePurchaseCatalog } from './usePurchaseCatalog';
import { usePurchaseDraft } from './usePurchaseDraft';

interface UseNewPurchaseOptions {
  userId: string;
  /** Persists the purchase; must reject on failure so the draft is kept. */
  onCreate: (request: PurchaseRequest) => Promise<void>;
  /** Runs once the purchase has been saved (the dialog closes). */
  onSaved: () => void;
}

/**
 * New purchase dialog flow. It only wires three hooks, each with one responsibility:
 * - `usePurchaseCatalog` loads the suppliers and products;
 * - `usePurchaseDraft` owns the order draft, validates it and builds the request;
 * - `useSubmission` saves the request once at a time and closes the dialog after a successful save.
 * The dialog only renders what this hook returns.
 */
export function useNewPurchase({ userId, onCreate, onSaved }: UseNewPurchaseOptions) {
  const catalog = usePurchaseCatalog();
  const draft = usePurchaseDraft(catalog.data.products, userId);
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
