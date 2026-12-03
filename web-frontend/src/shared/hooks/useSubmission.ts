import { useAsyncAction } from './useAsyncAction';

/**
 * Persistence step of a form, kept apart from the draft or form state that builds the request.
 * `submit(request)` saves a validated request once at a time (a `null` request, i.e. an invalid
 * draft, is not sent) and calls `onSaved` only after the save succeeds. On failure the message
 * stays in `saveError` and the form keeps its values so the user can retry.
 */
export function useSubmission<TRequest>(save: (request: TRequest) => Promise<void>, onSaved: () => void) {
  const action = useAsyncAction();

  const submit = async (request: TRequest | null): Promise<void> => {
    if (request === null) return;
    const saved = await action.run(() => save(request));
    if (saved) onSaved();
  };

  return {
    submit,
    isSaving: action.isPending,
    saveError: action.error,
  };
}
