import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import AboutSection from './components/AboutSection.svelte';
import AppFooter from './components/AppFooter.svelte';
import PageMeta from './components/PageMeta.svelte';
import { footerStore } from './footer-store';

const SITE = 'https://resume.toolsmith.online/';
const staticFile = (name: string) => readFileSync(fileURLToPath(new URL(`../../static/${name}`, import.meta.url)));

describe('search metadata', () => {
	const { head } = render(PageMeta, { props: { title: 'Title', description: 'Description' } });
	const content = (key: string) => head.match(new RegExp(`(?:name|property)="${key}" content="([^"]*)"`))?.[1];

	it('points the canonical, sitemap, and robots.txt at the production host', () => {
		expect(head).toContain(`<link rel="canonical" href="${SITE}"`);
		expect(content('og:url')).toBe(SITE);
		expect(staticFile('sitemap.xml').toString()).toContain(`<loc>${SITE}</loc>`);
		expect(staticFile('robots.txt').toString()).toContain(`Sitemap: ${SITE}sitemap.xml`);
	});

	it('shares an absolute image that exists at its declared size', () => {
		const image = content('og:image') ?? '';
		expect(image.startsWith(SITE)).toBe(true);
		expect(content('twitter:image')).toBe(image);
		const png = staticFile(image.slice(SITE.length));
		expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
		expect([content('og:image:width'), content('og:image:height')]).toEqual(['1200', '630']);
	});

	it('gives other pages their own canonical, listed in the sitemap, without the app data', () => {
		const path = 'typst-resume-template';
		const page = render(PageMeta, { props: { path, title: 'Title', description: 'Description' } }).head;
		expect(page).toContain(`<link rel="canonical" href="${SITE}${path}"`);
		expect(page).not.toContain('application/ld+json');
		expect(staticFile('sitemap.xml').toString()).toContain(`<loc>${SITE}${path}</loc>`);
	});

	it('emits valid structured data without ratings', () => {
		const json = JSON.parse(head.match(/<script type="application\/ld\+json">(.*?)<\/script>/)?.[1] ?? '');
		expect(json).toMatchObject({ '@type': 'WebApplication', url: SITE, offers: { price: '0' } });
		expect(json).not.toHaveProperty('aggregateRating');
		expect(json).not.toHaveProperty('review');
	});
});

it('keeps the Toolsmith link on the page when the footer is hidden', () => {
	(globalThis as { __APP_VERSION__?: string }).__APP_VERSION__ = 'Test';
	const link = 'href="https://www.toolsmith.online/"';
	expect(render(AppFooter, { props: { onHide: () => {} } }).body).toContain(link);
	footerStore.toggle();
	try {
		expect(render(AppFooter, { props: { onHide: () => {} } }).body).not.toContain(link);
		expect(render(AboutSection).body).toContain(link);
	} finally {
		footerStore.reset();
	}
});
