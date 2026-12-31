import type { TypstSnippet } from '@myriaddreamin/typst.ts/dist/esm/contrib/snippet.mjs';
import type { LazyFont } from '@myriaddreamin/typst.ts/dist/esm/options.init.mjs';
import { downloadBlob } from './browser-download';
import { fontAssets, fontFilesFor } from './fonts';

export interface PreviewPage {
	pageOffset: number;
	width: number;
	height: number;
}

export interface CompiledPreview {
	svg: string;
	pages: PreviewPage[];
}

function pageInfoFromSvg(svg: string): PreviewPage[] {
	const pages = [...svg.matchAll(/<g\b[^>]*\bclass="[^"]*\btypst-page\b[^"]*"[^>]*>/g)].map(([tag], pageOffset) => {
		const width = Number(tag.match(/\bdata-page-width="([^"]+)"/)?.[1]);
		const height = Number(tag.match(/\bdata-page-height="([^"]+)"/)?.[1]);
		if (!Number.isFinite(width) || width <= 0 || !Number.isFinite(height) || height <= 0) {
			throw new Error('Preview page is missing valid dimensions');
		}
		return { pageOffset, width, height };
	});
	if (pages.length === 0) throw new Error('Preview contains no pages');
	return pages;
}

interface Compiler {
	typst: TypstSnippet;
	/** Fonts Typst asked for before they were downloaded. */
	missingFonts: Set<string>;
}

// Every template uses these, so they download alongside the compiler. Other fonts wait until a document needs them.
const PRELOADED_FONT_FILES = ['/fonts/LibertinusSerif-Regular.otf', '/fonts/LibertinusSerif-Bold.otf'];

const fontData = new Map<string, Uint8Array>();

async function downloadFont(file: string): Promise<void> {
	if (fontData.has(file)) return;
	const response = await fetch(file);
	if (!response.ok) throw new Error(`Could not download ${file} (${response.status})`);
	fontData.set(file, new Uint8Array(await response.arrayBuffer()));
}

type FontMetadata = { info: object[]; conditions: object[] };

/** Describes a font from its metadata, so Typst picks fonts as usual but only reads the files it uses. */
function lazyFont(file: string, metadata: FontMetadata, missingFonts: Set<string>): LazyFont {
	return {
		...metadata,
		blob: () => {
			const data = fontData.get(file);
			if (!data) missingFonts.add(file);
			return data ?? new Uint8Array();
		},
	};
}

type WasmGlue = { default: (options: { module_or_path: Promise<Response> }) => Promise<unknown> };

const wasmLoads = new Map<string, Promise<unknown>>();

/** Loads a WASM module once. Every compiler shares it, and a failed download can be retried. */
function loadWasm(url: string, importGlue: () => Promise<WasmGlue>): Promise<unknown> {
	const existing = wasmLoads.get(url);
	if (existing) return existing;

	const response = fetch(url);
	const loading = importGlue().then((glue) => glue.default({ module_or_path: response }));
	wasmLoads.set(url, loading);
	loading.catch(() => wasmLoads.delete(url));
	return loading;
}

const loadCompilerWasm = () =>
	loadWasm('/typst_ts_web_compiler_bg.wasm', () => import('@myriaddreamin/typst-ts-web-compiler'));
const loadRendererWasm = () => loadWasm('/typst_ts_renderer_bg.wasm', () => import('@myriaddreamin/typst-ts-renderer'));

// Typst fonts are fixed when a compiler is built, so each font set gets its own compiler. Only the
// web fonts a resume actually selects are offered to it; built-in fonts are part of every compiler.
const compilers = new Map<string, Promise<Compiler>>();
let documentFontFiles: string[] = [];

function compilerFor(files: string[]): Promise<Compiler> {
	const key = files.join('\n');
	const existing = compilers.get(key);
	if (existing) return existing;

	// Keep the default compiler warm, but drop compilers for fonts the resume no longer uses.
	for (const other of compilers.keys()) {
		if (other !== '') compilers.delete(other);
	}

	const compiler = (async () => {
		// Only previews need the renderer, so its download starts here but its errors surface there.
		loadRendererWasm().catch(() => {});
		const [{ TypstSnippet }, { loadFonts, _resolveAssets }, { default: fontInfo }] = await Promise.all([
			import('@myriaddreamin/typst.ts/dist/esm/contrib/snippet.mjs'),
			import('@myriaddreamin/typst.ts/dist/esm/options.init.mjs'),
			import('./font-info.json'),
			loadCompilerWasm(),
			...[...files, ...PRELOADED_FONT_FILES].map(downloadFont),
		]);
		const metadata: Record<string, FontMetadata> = fontInfo;
		const missingFonts = new Set<string>();
		const fonts = [...files, ..._resolveAssets(fontAssets)].map((file) => lazyFont(file, metadata[file], missingFonts));
		const typst = new TypstSnippet();
		typst.setCompilerInitOptions({ beforeBuild: [loadFonts(fonts, { assets: false })] });
		await typst.pdf({ mainContent: '' });
		return { typst, missingFonts };
	})();
	compilers.set(key, compiler);
	compiler.catch(() => compilers.delete(key));
	return compiler;
}

/** Compiles, downloading any font the document turns out to need and compiling again with it. */
async function compile(run: (typst: TypstSnippet) => Promise<Uint8Array | undefined>): Promise<{
	typst: TypstSnippet;
	data: Uint8Array | undefined;
}> {
	const files = documentFontFiles;
	for (;;) {
		const compiler = compilerFor(files);
		const { typst, missingFonts } = await compiler;
		const [result] = await Promise.allSettled([run(typst)]);
		if (missingFonts.size === 0) {
			if (result.status === 'rejected') throw result.reason;
			return { typst, data: result.value };
		}
		// Typst remembers that a font was unavailable, so this compiler cannot be used again.
		const key = files.join('\n');
		if (compilers.get(key) === compiler) compilers.delete(key);
		await Promise.all([...missingFonts].map(downloadFont));
	}
}

/** Sets the font families the next compilations must be able to render. */
export function setDocumentFonts(families: string[]): void {
	documentFontFiles = fontFilesFor(families);
}

export async function initCompiler(): Promise<void> {
	await compilerFor([]);
}

export async function compileToPdf(typstCode: string): Promise<Uint8Array> {
	try {
		const { data: pdfData } = await compile((typst) => typst.pdf({ mainContent: typstCode }));
		if (!pdfData) throw new Error('PDF compilation returned no data');
		return pdfData;
	} catch (err) {
		const message = err instanceof Error ? err.message : String(err);
		throw new Error(message);
	}
}

export async function compileToPreview(typstCode: string): Promise<CompiledPreview> {
	try {
		const { typst, data: vectorData } = await compile((typst) => typst.vector({ mainContent: typstCode }));
		if (!vectorData) throw new Error('Preview compilation returned no data');

		await loadRendererWasm();
		const renderer = await typst.getRenderer();
		return renderer.runWithSession({ format: 'vector', artifactContent: vectorData }, async (session) => {
			const svg = await session.renderSvg({});
			// The SVG carries each page's dimensions. retrievePagesInfo() creates temporary WASM
			// PageInfo handles that its wrapper does not free before the render session ends.
			return { svg, pages: pageInfoFromSvg(svg) };
		});
	} catch (err) {
		const message = err instanceof Error ? err.message : String(err);
		throw new Error(message);
	}
}

export function downloadPdf(pdfData: Uint8Array, filename: string = 'resume.pdf'): void {
	const blob = new Blob([new Uint8Array(pdfData)], { type: 'application/pdf' });
	downloadBlob(blob, filename);
}
