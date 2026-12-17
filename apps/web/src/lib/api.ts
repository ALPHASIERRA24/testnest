import { healthResponseSchema, type HealthResponse } from '@testnest/shared';

const API_BASE_URL = import.meta.env.VITE_API_URL ?? '';

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function getApiUrl(path: string): string {
  return `${API_BASE_URL}${path}`;
}

let refreshPromise: Promise<boolean> | null = null;

async function tryRefreshSession(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = fetch(getApiUrl('/api/v1/auth/refresh'), {
      method: 'POST',
      credentials: 'include',
    })
      .then((res) => res.ok)
      .catch(() => false)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

export async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
  retryOnUnauthorized = true,
): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(getApiUrl(path), {
    ...init,
    headers,
    credentials: 'include',
  });

  if (
    response.status === 401 &&
    retryOnUnauthorized &&
    !path.startsWith('/api/v1/auth/login') &&
    !path.startsWith('/api/v1/auth/signup') &&
    !path.startsWith('/api/v1/auth/refresh')
  ) {
    const refreshed = await tryRefreshSession();
    if (refreshed) {
      return apiFetch<T>(path, init, false);
    }
  }

  const text = await response.text();
  const payload = text ? (JSON.parse(text) as unknown) : null;

  if (!response.ok) {
    const errObj =
      payload && typeof payload === 'object' && 'error' in payload
        ? (payload as { error?: { code?: string; message?: string; details?: unknown } }).error
        : undefined;
    throw new ApiClientError(
      response.status,
      errObj?.code ?? 'REQUEST_FAILED',
      errObj?.message ?? `Request failed with status ${response.status}`,
      errObj?.details,
    );
  }

  return payload as T;
}

export async function fetchHealth(): Promise<HealthResponse> {
  const json = await apiFetch<unknown>('/api/v1/health', {}, false);
  return healthResponseSchema.parse(json);
}
