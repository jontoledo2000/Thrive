import PostHog from 'posthog-react-native';

// Cliente compartido — se pasa también al PostHogProvider en _layout.tsx
// para que haya un único cliente en toda la app.
export const posthogClient = new PostHog(
  process.env.EXPO_PUBLIC_POSTHOG_API_KEY || 'phc_vMyUcnEXyXwgfBkTq6D8E4Zcsb7dBFXWKHiCrPjfQg3m',
  {
    host: process.env.EXPO_PUBLIC_POSTHOG_HOST || 'https://eu.i.posthog.com',
  },
);

export function track(event: string, properties?: Record<string, unknown>) {
  posthogClient.capture(event, properties);
}

export function identify(userId: string, properties?: Record<string, unknown>) {
  posthogClient.identify(userId, properties);
}

export function screen(name: string, properties?: Record<string, unknown>) {
  posthogClient.screen(name, properties);
}
