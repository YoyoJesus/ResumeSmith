import type { RequestHandler } from './$types';
import { sampleResume } from '$lib/sample-resume';
import { generateTypstCode } from '$lib/typst-generator';

// Generated at build time, so the download always matches the template the editor uses.
export const prerender = true;

export const GET: RequestHandler = () =>
	new Response(generateTypstCode(sampleResume), { headers: { 'content-type': 'text/plain; charset=utf-8' } });
