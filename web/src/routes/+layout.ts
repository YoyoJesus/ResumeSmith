import { dev } from '$app/environment';
import { injectAnalytics } from '@vercel/analytics/sveltekit';
import { withoutFragment } from '$lib/jobsmith';

injectAnalytics({ mode: dev ? 'development' : 'production', beforeSend: withoutFragment });

export const prerender = true;
