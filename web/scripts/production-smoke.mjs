import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { Server } from '../.svelte-kit/output/server/index.js';
import { manifest } from '../.svelte-kit/output/server/manifest.js';

// Initialize immediately, as the Vercel entrypoint does. A browser top-level-await
// transform on server chunks previously left Server's options undefined here.
const server = new Server(manifest);
await server.init({ env: {} });

for (const [path, method, status, code] of [
	['/api/onet/search?keyword=engineer', 'GET', 502, 'auth'],
	['/api/onet/occupation/15-1252.00', 'GET', 502, 'auth'],
	['/api/extract', 'POST', 400, 'invalid_file'],
	['/api/onet/tailor', 'POST', 400, 'invalid_code'],
	['/api/template/convert', 'POST', 400, 'invalid_file'],
]) {
	test(`production server handles ${method} ${path}`, async () => {
		const response = await server.respond(
			new Request(`https://example.test${path}`, {
				method,
				headers: { origin: 'https://example.test', 'content-type': 'application/json' },
				...(method === 'POST' ? { body: '{}' } : {}),
			}),
			{ getClientAddress: () => '127.0.0.1' },
		);
		assert.equal(response.status, status);
		assert.equal((await response.json()).error.code, code);
	});
}

test('prerendered home page has its metadata and copy without JavaScript', async () => {
	const html = await readFile(new URL('../.svelte-kit/output/prerendered/pages/index.html', import.meta.url), 'utf8');
	assert.equal(html.match(/<title>/g)?.length, 1);
	assert.match(html, /<title>Free Resume Builder with PDF Export \| ResumeSmith<\/title>/);
	assert.match(html, /<link rel="canonical" href="https:\/\/resume\.toolsmith\.online\/"/);
	assert.match(html, /<script type="application\/ld\+json">/);
	const headings = [...html.matchAll(/<h1[^>]*>(.*?)<\/h1>/g)].map((match) => match[1]);
	assert.deepEqual(headings, ['Free resume builder']);
	assert.match(html, /What do the AI features send\?/);
	assert.match(html, /src="\/sample-resume\.webp"/);
});

test('prerendered Typst template page links a complete, package-free template', async () => {
	const pages = new URL('../.svelte-kit/output/prerendered/pages/', import.meta.url);
	const html = await readFile(new URL('typst-resume-template.html', pages), 'utf8');
	assert.equal(html.match(/<h1[ >]/g)?.length, 1);
	assert.match(html, /<link rel="canonical" href="https:\/\/resume\.toolsmith\.online\/typst-resume-template"/);
	assert.match(html, /href="\/typst-resume-template\.typ"/);
	const template = await readFile(new URL('typst-resume-template.typ', pages), 'utf8');
	assert.match(template, /author-name: "Jordan Example"/);
	assert.doesNotMatch(template, /#import/);
});
