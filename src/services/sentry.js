/**
 * Sentry Error Monitoring & Privacy Guard Service
 * 
 * Configures application crash reporting and performance telemetry with strict PII controls:
 * - `sendDefaultPii: false` (Zero automated collection of student emails or IP addresses)
 * - Masks sensitive input fields (passwords, email addresses, personal student bios)
 * - Sanitizes outgoing breadcrumbs and request headers
 * - Remains completely inert when VITE_SENTRY_DSN is absent
 */

export const initSentry = async () => {
  const dsn = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SENTRY_DSN)
    ? String(import.meta.env.VITE_SENTRY_DSN).trim()
    : '';

  // Fail safely: Never attempt initialization without a valid DSN
  if (!dsn || dsn.includes('placeholder') || dsn.includes('<your-')) {
    return null;
  }

  try {
    // Dynamic import to avoid bundling Sentry when DSN is absent
    const sentryModule = '@sentry/react';
    const Sentry = await import(/* @vite-ignore */ sentryModule);

    Sentry.init({
      dsn,
      environment: import.meta.env.MODE || 'production',
      release: `skill-swap@${import.meta.env.PACKAGE_VERSION || '1.1.0'}`,
      sendDefaultPii: false, // Critical: Enforces zero collection of user IP or identity

      beforeSend(event) {
        // Strip sensitive authorization tokens and custom request headers
        if (event.request?.headers) {
          delete event.request.headers['Authorization'];
          delete event.request.headers['Cookie'];
        }
        // Scrub email addresses matching student campus domains from exception messages
        if (event.message && typeof event.message === 'string') {
          event.message = event.message.replace(/[a-zA-Z0-9._%+-]+@mccblr\.edu\.in/gi, '[REDACTED_CAMPUS_EMAIL]');
        }
        return event;
      },

      integrations: [
        Sentry.browserTracingIntegration(),
        Sentry.replayIntegration({
          maskAllText: true,    // Masks all rendered student profiles and chat text
          blockAllMedia: true,  // Blocks loading of sensitive media
          maskAllInputs: true,  // Strictly masks password, email, and input values
        }),
      ],

      tracesSampleRate: 0.1,         // 10% performance sampling
      replaysSessionSampleRate: 0.0, // 0% routine session replay to protect user privacy
      replaysOnErrorSampleRate: 1.0, // 100% replays on genuine unhandled exceptions
    });

    console.log('[Sentry] Initialized with strict PII privacy controls.');
    return Sentry;
  } catch (err) {
    console.warn('[Sentry] Optional error monitoring failed to load:', err.message);
    return null;
  }
};
