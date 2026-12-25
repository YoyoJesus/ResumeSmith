import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { compile } from 'svelte/compiler';
import { render } from 'svelte/server';
import { beforeAll, describe, expect, it } from 'vitest';

const file = fileURLToPath(new URL('./components/PreviewPanel.svelte', import.meta.url));

const props = {
	showCode: false,
	typstCode: '',
	preview: null,
	previewError: null,
	isPreviewLoading: false,
	documentLabel: 'Resume',
};

function stripComments(html: string): string {
	return html.replace(/<!--.*?-->/g, '');
}

async function renderPanel(overrides: Record<string, unknown> = {}): Promise<string> {
	const { default: PreviewPanel } = await import('./components/PreviewPanel.svelte');
	return stripComments(render(PreviewPanel, { props: { ...props, ...overrides } }).body);
}

describe('PreviewPanel', () => {
	let html: string;

	beforeAll(async () => {
		html = await renderPanel();
	});

	it('compiles without accessibility warnings', () => {
		const result = compile(readFileSync(file, 'utf8'), { filename: file, generate: false });
		expect(result.warnings.filter((warning) => warning.code.startsWith('a11y_'))).toEqual([]);
	});

	it('shows the placeholder when nothing has compiled', () => {
		expect(html).toContain('Preview will appear here');
		expect(html).not.toContain('role="alert"');
	});

	it('shows a readable, screen-reader-announced message when the compile failed', async () => {
		const failing = await renderPanel({ previewError: 'failed to load font (cdn.jsdelivr.net)' });
		expect(failing).toContain('The preview could not be compiled:');
		expect(failing).toContain('failed to load font (cdn.jsdelivr.net)');
		// Announced to screen readers in the panel; the fullscreen dialog renders its copy on open.
		expect(failing).toContain('role="alert"');
		// The placeholder is gone once the failure is known.
		expect(failing).not.toContain('Preview will appear here');
	});

	it('keeps showing the compiled preview while no new error arrived', async () => {
		const recovered = await renderPanel({
			preview: { svg: '<svg></svg>', pages: [{ pageOffset: 0, width: 100, height: 100 }] },
		});
		expect(recovered).not.toContain('role="alert"');
		expect(recovered).toContain('1 page');
	});

	it('still renders the code view while the preview is failing', async () => {
		const codeView = await renderPanel({ showCode: true, previewError: 'font missing' });
		expect(codeView).toContain('Typst Code');
		expect(codeView).toContain('Copy');
	});
});
