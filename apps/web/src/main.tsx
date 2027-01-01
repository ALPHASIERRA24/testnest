import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles/index.css';

const sentryDsn = import.meta.env.VITE_SENTRY_DSN;
if (typeof sentryDsn === 'string' && sentryDsn.trim().length > 0) {
  void import('@sentry/react').then((Sentry) => {
    Sentry.init({
      dsn: sentryDsn.trim(),
      beforeSend(event) {
        if (event.request) {
          delete event.request.headers;
          delete event.request.cookies;
        }
        return event;
      },
    });
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
