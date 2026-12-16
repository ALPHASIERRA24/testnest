import { healthResponseSchema, type HealthResponse } from '@testnest/shared';

const API_BASE_URL = import.meta.env.VITE_API_URL ?? '';

export async function fetchHealth(): Promise<HealthResponse> {
  const response = await fetch(`${API_BASE_URL}/api/v1/health`, {
    credentials: 'include',
  });

  if (!response.ok) {
    throw new Error(`Health check failed with status ${response.status}`);
  }

  const json: unknown = await response.json();
  return healthResponseSchema.parse(json);
}
