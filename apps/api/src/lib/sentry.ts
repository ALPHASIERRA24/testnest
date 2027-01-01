import * as Sentry from '@sentry/node';
import { env } from '../config/env.js';

let initialized = false;

const SENSITIVE_KEYS = ['password', 'token', 'secret', 'authorization', 'cookie'];

function scrubObject(input: unknown): unknown {
  if (!input || typeof input !== 'object') return input;
  if (Array.isArray(input)) return input.map(scrubObject);

  const output: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    const lower = key.toLowerCase();
    if (SENSITIVE_KEYS.some((s) => lower.includes(s))) {
      output[key] = '[Filtered]';
    } else {
      output[key] = scrubObject(value);
    }
  }
  return output;
}

/** Enable Sentry error tracking only when SENTRY_DSN is explicitly set. */
export function initApiSentry(): void {
  if (initialized || !env.SENTRY_DSN) {
    return;
  }

  Sentry.init({
    dsn: env.SENTRY_DSN,
    environment: env.NODE_ENV,
    beforeSend(event) {
      if (event.request) {
        if (event.request.headers) {
          delete event.request.headers.authorization;
          delete event.request.headers.cookie;
        }
        delete event.request.cookies;
        if (event.request.data) {
          event.request.data = scrubObject(event.request.data);
        }
      }
      if (event.extra) {
        event.extra = scrubObject(event.extra) as Record<string, unknown>;
      }
      return event;
    },
  });

  initialized = true;
}

export function captureApiException(err: unknown): void {
  if (!initialized) return;
  Sentry.captureException(err);
}
