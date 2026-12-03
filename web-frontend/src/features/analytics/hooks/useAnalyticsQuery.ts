import { useAsyncResource } from '../../../shared/hooks/useAsyncResource';

/**
 * A method of one of the `*AnalyticsService` objects. Each one requests the body as `unknown`
 * and validates it with `analyticsParsers` (`toRecord`, `toDistribution`, `readRequiredList`)
 * before returning it: a body with the wrong shape rejects with an `invalid-response` ApiError.
 * So `T` is always a parsed value, never a cast of the raw payload.
 */
export type ValidatedAnalyticsLoader<T> = (signal: AbortSignal) => Promise<T>;

/**
 * Loads one analytics indicator. `loader` must be memoized with its parameters;
 * stale requests are cancelled when they change (see useAsyncResource). The hook casts
 * nothing: it hands the UI the value the loader already validated, or the message of
 * the rejected (invalid) response.
 */
export function useAnalyticsQuery<T>(loader: ValidatedAnalyticsLoader<T>) {
  return useAsyncResource<T | null>(loader, null);
}
