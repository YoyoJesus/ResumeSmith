// Measures entry headings with the Typst build the app ships. Grid rows have no gap by default, so a
// two-row heading prints its second row over the first unless the template adds one.
import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { $typst } from '@myriaddreamin/typst.ts';
import { generateTypstCode } from './typst-generator';
import { generateTypstTemplateFromDesign, type TemplateDesign } from './server/template-conversion';
import { defaultResumeData } from './types';

const COMPILER_WASM = 'node_modules/@myriaddreamin/typst-ts-web-compiler/pkg/typst_ts_web_compiler_bg.wasm';
const RENDERER_WASM = 'node_modules/@myriaddreamin/typst-ts-renderer/pkg/typst_ts_renderer_bg.wasm';

$typst.setCompilerInitOptions({ getModule: () => readFileSync(COMPILER_WASM).buffer });
$typst.setRendererInitOptions({ getModule: () => readFileSync(RENDERER_WASM).buffer });

const DESIGN: TemplateDesign = {
	paper: 'us-letter',
	margins: { top: 0.5, bottom: 0.5, left: 0.6, right: 0.6 },
	baseSize: 9,
	nameSize: 24,
	contactSize: 8,
	headingSize: 11,
	nameAlignment: 'left',
	primaryColor: '0F766E',
	textColor: '183153',
	mutedColor: '52606D',
	sectionFillColor: 'E6FFFB',
	sectionStyle: 'filled',
	entryLayout: 'split',
	uppercaseName: true,
	uppercaseHeadings: true,
	showHeaderRule: true,
};

const DATES = 'datetime(year: 2020, month: 1, day: 1), datetime(year: 2021, month: 1, day: 1)';

it.each([
	['built-in', null],
	['modern-teal example', readFileSync('../docs/examples/modern-teal.typ', 'utf8')],
	['converted DOCX', generateTypstTemplateFromDesign(DESIGN)],
])('keeps the second heading row clear of the first in the %s template', { timeout: 300000 }, async (_name, source) => {
	const checks = `
#context {
  let height(body) = measure(width: 500pt, body).height
  // Two rows are about 1.3em tall when they touch and 1.8em or more with normal line spacing.
  let minimum = 1.6em.to-absolute()
  assert(height(work-heading("Engineer", "Example", "NY", ${DATES}, [])) > minimum, message: "work rows overlap")
  assert(height(education-heading("School", "NY", "BS", "Art", ${DATES}, [])) > minimum, message: "education rows overlap")
}`;
	const document = generateTypstCode(structuredClone(defaultResumeData), source);
	await expect($typst.svg({ mainContent: document + checks })).resolves.toBeTruthy();
});
