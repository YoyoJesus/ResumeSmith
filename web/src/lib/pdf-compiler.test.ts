import { beforeEach, expect, it, vi } from 'vitest';

type MockFont = { info: { family: string }[]; blob: () => Uint8Array };

const mocks = vi.hoisted(() => {
	const session = {
		renderSvg: vi
			.fn()
			.mockResolvedValue(
				'<svg class="typst-doc"><g class="typst-page" data-page-width="595" data-page-height="842"></g><g class="typst-page" data-page-width="612.5" data-page-height="792"></g></svg>',
			),
		retrievePagesInfo: vi.fn(),
	};
	return {
		pdf: vi.fn().mockResolvedValue(new Uint8Array([1])),
		vector: vi.fn().mockResolvedValue(new Uint8Array([2])),
		runWithSession: vi.fn(async (_options, work) => work(session)),
		setCompilerInitOptions: vi.fn(),
		loadFonts: vi.fn((fonts: MockFont[], _options: unknown) => ({ fonts })),
		initWasm: vi.fn().mockResolvedValue(undefined),
		instances: 0,
		session,
	};
});

vi.mock('@myriaddreamin/typst.ts/dist/esm/options.init.mjs', async (importOriginal) => ({
	...(await importOriginal<object>()),
	loadFonts: mocks.loadFonts,
}));

vi.mock('@myriaddreamin/typst.ts/dist/esm/contrib/snippet.mjs', () => ({
	TypstSnippet: class {
		constructor() {
			mocks.instances++;
		}
		setCompilerInitOptions = mocks.setCompilerInitOptions;
		setRendererInitOptions = vi.fn();
		pdf = mocks.pdf;
		vector = mocks.vector;
		getRenderer = vi.fn().mockResolvedValue({ runWithSession: mocks.runWithSession });
	},
}));

vi.mock('@myriaddreamin/typst-ts-web-compiler', () => ({ default: mocks.initWasm }));
vi.mock('@myriaddreamin/typst-ts-renderer', () => ({ default: mocks.initWasm }));

const fetchMock = vi.fn(async (_url: string) => new Response(new Uint8Array([7])));
vi.stubGlobal('fetch', fetchMock);

import { compileToPdf, compileToPreview, setDocumentFonts } from './pdf-compiler';

beforeEach(() => {
	vi.clearAllMocks();
	setDocumentFonts([]);
});

it('reads each page size from the rendered SVG without creating PageInfo handles', async () => {
	const preview = await compileToPreview('#pagebreak()');

	expect(preview).toEqual({
		svg: '<svg class="typst-doc"><g class="typst-page" data-page-width="595" data-page-height="842"></g><g class="typst-page" data-page-width="612.5" data-page-height="792"></g></svg>',
		pages: [
			{ pageOffset: 0, width: 595, height: 842 },
			{ pageOffset: 1, width: 612.5, height: 792 },
		],
	});
	expect(mocks.vector).toHaveBeenCalledWith({ mainContent: '#pagebreak()' });
	expect(mocks.runWithSession).toHaveBeenCalledWith(
		{ format: 'vector', artifactContent: new Uint8Array([2]) },
		expect.any(Function),
	);
	expect(mocks.session.retrievePagesInfo).not.toHaveBeenCalled();
});

it('does not create PageInfo handles across repeated multi-page previews', async () => {
	for (let i = 0; i < 5; i++) {
		await expect(compileToPreview(`Revision ${i}`)).resolves.toHaveProperty('pages.length', 2);
	}
	expect(mocks.session.retrievePagesInfo).not.toHaveBeenCalled();
});

it.each([
	'<svg class="typst-doc"></svg>',
	'<svg><g class="typst-page" data-page-width="595"></g></svg>',
	'<svg><g class="typst-page" data-page-width="0" data-page-height="842"></g></svg>',
])('rejects preview SVG without valid page metadata', async (svg) => {
	mocks.session.renderSvg.mockResolvedValueOnce(svg);
	await expect(compileToPreview('Hello')).rejects.toThrow(/page|pages/);
	expect(mocks.session.retrievePagesInfo).not.toHaveBeenCalled();
});

const fetched = () => fetchMock.mock.calls.map(([url]) => url);

it('builds the default compiler without web fonts', async () => {
	vi.resetModules();
	const fresh = await import('./pdf-compiler');
	fresh.setDocumentFonts(['Libertinus Serif', 'New Computer Modern']);
	await fresh.compileToPdf('Hi');

	const [fonts] = mocks.loadFonts.mock.calls[0];
	expect(fonts).toHaveLength(17);
	expect(fetched().sort()).toEqual([
		'/fonts/LibertinusSerif-Bold.otf',
		'/fonts/LibertinusSerif-Regular.otf',
		'/typst_ts_renderer_bg.wasm',
		'/typst_ts_web_compiler_bg.wasm',
	]);
});

it('downloads a font Typst asks for and compiles again with it', async () => {
	vi.resetModules();
	const fresh = await import('./pdf-compiler');
	await fresh.initCompiler();
	const mathFont = () =>
		mocks.loadFonts.mock.lastCall![0].find((font) => font.info[0].family === 'New Computer Modern Math')!;
	const seen: number[] = [];
	mocks.pdf.mockClear();
	mocks.pdf.mockImplementation(async ({ mainContent }: { mainContent: string }) => {
		if (mainContent) seen.push(mathFont().blob().length);
		return new Uint8Array([seen.length]);
	});

	await expect(fresh.compileToPdf('$x$')).resolves.toEqual(new Uint8Array([2]));
	expect(seen).toEqual([0, 1]);
	expect(fetched().filter((url) => url.includes('NewCMMath'))).toHaveLength(1);
	expect(fetched().filter((url) => url.endsWith('.wasm'))).toHaveLength(2);
	mocks.pdf.mockResolvedValue(new Uint8Array([1]));
});

it('reports a font that cannot be downloaded and retries on the next compile', async () => {
	vi.resetModules();
	const fresh = await import('./pdf-compiler');
	await fresh.initCompiler();
	mocks.pdf.mockImplementation(async ({ mainContent }: { mainContent: string }) => {
		if (mainContent) mocks.loadFonts.mock.lastCall![0][0].blob();
		return new Uint8Array([1]);
	});

	fetchMock.mockResolvedValueOnce(new Response(null, { status: 503 }));
	await expect(fresh.compileToPdf('`x`')).rejects.toThrow('Could not download /fonts/');
	await expect(fresh.compileToPdf('`x`')).resolves.toEqual(new Uint8Array([1]));
	mocks.pdf.mockResolvedValue(new Uint8Array([1]));
});

it('retries the WASM download after a failure', async () => {
	vi.resetModules();
	const fresh = await import('./pdf-compiler');
	mocks.initWasm.mockRejectedValueOnce(new Error('offline')).mockRejectedValueOnce(new Error('offline'));
	await expect(fresh.compileToPdf('Hi')).rejects.toThrow('offline');
	await expect(fresh.compileToPdf('Hi')).resolves.toEqual(new Uint8Array([1]));
});

it('builds one compiler for a web font selection and reuses it', async () => {
	const before = mocks.instances;
	setDocumentFonts(['Lato', 'Libertinus Serif']);
	await compileToPdf('Hi');
	await compileToPreview('Hi');

	expect(mocks.instances).toBe(before + 1);
	expect(mocks.loadFonts).toHaveBeenCalledTimes(1);
	const [fonts] = mocks.loadFonts.mock.calls[0];
	expect(fonts).toHaveLength(21);
	expect(fonts.slice(0, 4).every((font) => font.info[0].family === 'Lato')).toBe(true);
	expect(mocks.setCompilerInitOptions).toHaveBeenCalledWith(expect.objectContaining({ beforeBuild: [{ fonts }] }));
});
