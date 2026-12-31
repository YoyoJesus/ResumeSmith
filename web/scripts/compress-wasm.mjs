// Vercel compresses responses quickly rather than tightly. Maximum Brotli makes the compiler download about 30%
// smaller. The files keep their names, so vercel.json must send them with `Content-Encoding: br`.
// Only the Vercel build runs this. It overwrites committed files, so run `git restore static` after a local run.
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { brotliCompress, constants } from 'node:zlib';

const compress = promisify(brotliCompress);
const root = join(import.meta.dirname, '..', 'static');

await Promise.all(
	['typst_ts_web_compiler_bg.wasm', 'typst_ts_renderer_bg.wasm'].map(async (name) => {
		const path = join(root, name);
		const wasm = await readFile(path);
		if (wasm.toString('latin1', 0, 4) !== '\0asm') throw new Error(`${name} is not uncompressed WebAssembly`);
		const compressed = await compress(wasm, {
			params: {
				[constants.BROTLI_PARAM_QUALITY]: constants.BROTLI_MAX_QUALITY,
				[constants.BROTLI_PARAM_LGWIN]: constants.BROTLI_MAX_WINDOW_BITS,
				[constants.BROTLI_PARAM_SIZE_HINT]: wasm.length,
			},
		});
		await writeFile(path, compressed);
		console.log(`Compressed ${name}: ${wasm.length} to ${compressed.length} bytes`);
	}),
);
