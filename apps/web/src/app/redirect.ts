/** Extract a safe in-app redirect path from router location state. */
export function getSafeRedirectFromState(state: unknown): string | null {
  const raw = (state as { from?: unknown } | null)?.from;
  if (typeof raw !== 'string') return null;
  return raw.startsWith('/') && !raw.startsWith('//') ? raw : null;
}
