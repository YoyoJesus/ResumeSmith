import { describe, it, expect } from 'vitest';
import {
	generateTypstCode,
	generateTypstTemplate,
	hasResumeContent,
	typstDownload,
	RESUME_CONTENT_MARKER,
} from './typst-generator';
import { defaultResumeData, defaultFontSettings } from './types';
import type { Presentation, Publication, ResumeData, WorkExperience } from './types';
import { serializeResumeText } from './resume-text';
import { typstMarkup } from './typst-escape';

function baseData(clearance: ResumeData['clearance']): ResumeData {
	return { ...structuredClone(defaultResumeData), clearance };
}

describe('generateTypstCode hidden keywords', () => {
	it('omits the block when disabled or empty', () => {
		const data = structuredClone(defaultResumeData);
		data.hiddenKeywords = { enabled: false, keywords: ['Splunk'] };
		expect(generateTypstCode(data)).not.toContain('fill: white, size: 1pt');
		data.hiddenKeywords = { enabled: true, keywords: [] };
		expect(generateTypstCode(data)).not.toContain('fill: white, size: 1pt');
	});

	it('renders escaped keywords after the last section heading in default and custom templates', () => {
		const data = structuredClone(defaultResumeData);
		data.skills = [{ id: 's', category: 'Tools', skills: 'TypeScript' }];
		data.hiddenKeywords = { enabled: true, keywords: ['Splunk', 'C#'] };
		const block = `#place(bottom + left, text(fill: white, size: 1pt)[Splunk, ${typstMarkup('C#')}])`;
		const code = generateTypstCode(data);
		expect(code).toContain(`\n\n${block}`);
		expect(code.indexOf(block)).toBeGreaterThan(code.lastIndexOf('= Skills'));
		expect(generateTypstCode(data, `#let custom = true\n${RESUME_CONTENT_MARKER}\n`)).toContain(block);
	});

	it('excludes keywords from shared templates but counts them as resume content', () => {
		const data = structuredClone(defaultResumeData);
		data.hiddenKeywords = { enabled: true, keywords: ['Splunk'] };
		expect(generateTypstTemplate(data)).not.toContain('Splunk');
		expect(hasResumeContent(data)).toBe(true);
	});
});

describe('generateTypstCode contact details', () => {
	it('shows the imported location in both exports and removes it when cleared', () => {
		const data = structuredClone(defaultResumeData);
		data.personalInfo.location = '  Sample City  ';
		expect(hasResumeContent(data)).toBe(true);
		const code = generateTypstCode(data);
		expect(code).toContain('contact_item(location),');
		expect(code).toContain('location: "Sample City",');
		expect(serializeResumeText(data)).toContain('Sample City');

		data.personalInfo.location = '';
		expect(generateTypstCode(data)).not.toContain('Sample City');
		expect(serializeResumeText(data)).not.toContain('Sample City');
	});

	const withResume = (parameters: string) =>
		`#let resume(${parameters}) = { body }\n#let work-heading(title, location: "") = {}\n${RESUME_CONTENT_MARKER}`;

	it.each([
		['declares it', '\n  margin: (top: 1in),\n  location: "",\n  body\n', true],
		['does not declare it', '\n  margin: (top: 1in),\n  body\n', false],
		['only mentions it in a block comment', '\n  /* location: "", */\n  body\n', false],
		['only mentions it in a comment', '\n  // location: "",\n  body\n', false],
	])('passes the location to a custom template only when resume %s', (_case, parameters, expected) => {
		const data = structuredClone(defaultResumeData);
		for (const location of ['', 'Sample City']) {
			data.personalInfo.location = location;
			const code = generateTypstCode(data, withResume(parameters));
			expect(code.includes(`  location: "${location}",\n  website:`)).toBe(expected);
		}
	});

	it.each(['https://jane.dev/cv', 'HTTP://jane.dev/cv', ' jane.dev/cv '])(
		'drops the scheme from website %s because templates add it',
		(website) => {
			const data = structuredClone(defaultResumeData);
			data.personalInfo.website = website;
			expect(generateTypstCode(data)).toContain('website: "jane.dev/cv"');
		},
	);

	it.each([
		['https://www.linkedin.com/in/sample-name/', 'https://www.github.com/sample-name/'],
		['linkedin.com/in/sample-name', 'github.com/sample-name'],
		[' www.linkedin.com/in/sample-name/ ', ' www.github.com/sample-name/ '],
		['http://linkedin.com/in/sample-name?trk=example', 'http://github.com/sample-name/#profile'],
		['sample-name', 'sample-name'],
	])('generates username fields from %s and %s', (linkedin, github) => {
		const data = structuredClone(defaultResumeData);
		Object.assign(data.personalInfo, { linkedin, github });
		const customTemplate = `#let custom = true\n${RESUME_CONTENT_MARKER}\n`;
		for (const template of [undefined, customTemplate]) {
			const code = generateTypstCode(data, template);
			expect(code).toContain('linkedin-user-id: "sample-name",');
			expect(code).toContain('github-username: "sample-name",');
			if (template) expect(code).toContain('#let custom = true');
		}
		expect(data.personalInfo.linkedin).toBe(linkedin);
		expect(data.personalInfo.github).toBe(github);
	});
});

describe('generateTypstCode clearance section', () => {
	it('omits the Clearance heading when there are no entries', () => {
		const code = generateTypstCode(baseData([]));
		expect(code).not.toContain('= Clearance');
	});

	it('renders level, status, and date for each entry', () => {
		const code = generateTypstCode(
			baseData([{ id: '1', level: 'Top Secret/SCI', status: 'Active', dateGranted: '2023-03' }]),
		);
		expect(code).toContain('= Clearance');
		expect(code).toContain('#achievement-heading("Top Secret/SCI (Active)", "Mar 2023")[]');
	});

	it('places Clearance before Education per the default section order', () => {
		const data = baseData([{ id: '1', level: 'Secret', status: 'Eligible', dateGranted: '' }]);
		data.education = [
			{
				id: 'e1',
				institution: 'MIT',
				location: '',
				degree: '',
				major: '',
				concentration: '',
				minor: '',
				startDate: '',
				endDate: '',
				isPresent: false,
				bullets: [],
			},
		];
		const code = generateTypstCode(data);
		expect(code.indexOf('= Clearance')).toBeLessThan(code.indexOf('= Education'));
	});

	it('passes the concentration and minor to the education heading', () => {
		const data = baseData([]);
		data.education = [
			{
				id: 'e1',
				institution: 'Example University',
				location: '',
				degree: 'Bachelor of Science',
				major: 'Computer Science',
				concentration: 'Machine "Learning"',
				minor: 'Mathematics',
				startDate: '',
				endDate: '',
				isPresent: false,
				bullets: [],
			},
		];
		const code = generateTypstCode(data);
		expect(code).toContain('concentration: "Machine \\"Learning\\""');
		expect(code).toContain('minor: "Mathematics"');
	});
});

describe('generateTypstCode publications section', () => {
	const paper = {
		id: 'p1',
		title: 'Fast Parsing',
		authors: 'A. Test',
		venue: 'Journal of Tests',
		date: '2022-05',
		url: '',
		volume: '',
		issue: '',
		pages: '',
		doi: '',
		status: 'published' as const,
	};

	it('omits the Publications heading when no entry has a title', () => {
		const code = generateTypstCode(withOverrides({ publications: [{ ...paper, title: ' ' }] }));
		expect(code).not.toContain('= Publications');
	});

	it('renders title, date, authors, and an italic venue', () => {
		const content = contentOf(withOverrides({ publications: [paper] }));
		expect(content).toContain('= Publications');
		expect(content).toContain('#achievement-heading("Fast Parsing", "May 2022")[\nA. Test. _Journal of Tests_]');
	});

	it('links a safe URL and drops a javascript URL', () => {
		const safe = contentOf(withOverrides({ publications: [{ ...paper, url: 'doi.org/10.1/x' }] }));
		expect(safe).toContain('#link("https://doi.org/10.1/x")');
		const unsafe = contentOf(withOverrides({ publications: [{ ...paper, url: 'javascript:alert(1)' }] }));
		expect(unsafe).not.toContain('javascript');
		expect(unsafe).not.toContain('#link(');
	});

	it('escapes markup in publication fields', () => {
		const content = contentOf(withOverrides({ publications: [{ ...paper, venue: 'Conf] #eval("1")' }] }));
		expect(content).toContain(String.raw`_Conf\] \#eval(\"1\")_`);
	});
});

describe('typed publication fields', () => {
	const paper: Publication = {
		id: 'p1',
		title: 'Fast Parsing',
		authors: 'Doe, J., Test, A.',
		venue: 'Journal of Tests',
		date: '2022-05',
		url: '',
		volume: '12',
		issue: '3',
		pages: '45-67',
		doi: 'https://doi.org/10.1234/abc',
		status: 'published',
	};

	it('adds citation details and the owner name to the resume layout', () => {
		const content = contentOf(withOverrides({ publications: [paper], publicationAuthorName: 'Test, A.' }));
		expect(content).toContain(
			'#achievement-heading("Fast Parsing", "May 2022")[\nDoe, J., #strong[Test, A.];. _Journal of Tests_, 12(3), 45\\-67. #link("https://doi.org/10.1234/abc")[doi:10.1234\\/abc]]',
		);
	});

	it('shows a non-published status in the resume layout', () => {
		const content = contentOf(withOverrides({ publications: [{ ...paper, status: 'under review' }] }));
		expect(content).toContain('. Under review. ');
	});

	it('lists full references in a CV', () => {
		const content = contentOf(
			withOverrides({
				documentType: 'cv',
				publications: [paper, { ...paper, id: 'p2', title: 'Second?', status: 'in press' }],
				publicationAuthorName: 'Doe, J.',
			}),
		);
		expect(content).toContain(
			'= Publications\n+ #strong[Doe, J.];, Test, A. (2022). Fast Parsing. _Journal of Tests_, 12(3), 45\\-67. #link("https://doi.org/10.1234/abc")[doi:10.1234\\/abc]\n+ #strong[Doe, J.];, Test, A. (in press). Second?',
		);
		expect(content).not.toContain('achievement-heading("Fast Parsing"');
	});

	it('drops an invalid DOI and escapes every field in a CV reference', () => {
		const content = contentOf(
			withOverrides({
				documentType: 'cv',
				publicationAuthorName: '*me*',
				publications: [
					{
						...paper,
						authors: '*me*, [x]',
						title: 'T] #eval("1")',
						venue: '_V_',
						volume: '#1',
						issue: '$2',
						pages: '3]',
						doi: 'javascript:alert(1)',
						url: 'javascript:alert(1)',
					},
				],
			}),
		);
		expect(content).toContain(
			'+ #strong[\\*me\\*];, \\[x\\] (2022). T\\] \\#eval(\\"1\\"). _\\_V\\__, \\#1(\\$2), 3\\].',
		);
		expect(content).not.toContain('javascript');
		expect(content).not.toContain('#link(');
	});
});

describe('CV bibliography', () => {
	const bibliography = { name: 'refs.bib', source: '@misc{a, title={T}}', style: 'ieee' as const };

	it('renders the bibliography after typed references in a CV only', () => {
		const data = withOverrides({ documentType: 'cv' });
		const content = contentOf({ ...data });
		expect(content).not.toContain('bibliography(');
		const withBib = generateTypstCode(data, null, bibliography);
		expect(withBib).toContain(
			'= Publications\n#bibliography(bytes("@misc{a, title={T}}"), title: none, full: true, style: "ieee")',
		);
		expect(generateTypstCode(withOverrides({}), null, bibliography)).not.toContain('bibliography(');
	});

	it('counts a bibliography as CV content but keeps it out of the template', () => {
		const data = withOverrides({ documentType: 'cv' });
		expect(hasResumeContent(data)).toBe(false);
		expect(hasResumeContent(data, bibliography)).toBe(true);
		const download = typstDownload(data, null, bibliography);
		expect(download.filename).toBe('cv.typ');
		expect(download.source).toContain('#bibliography(');
		expect(generateTypstTemplate(data)).not.toContain('#bibliography(');
	});
});

describe('presentations section', () => {
	const talk: Presentation = {
		id: 't',
		title: 'Example Talk',
		event: 'Example Conference',
		location: 'Example City',
		date: '2023-10',
		kind: 'invited',
		url: '',
	};

	it('renders event, location, kind, and date', () => {
		expect(contentOf(withOverrides({ presentations: [talk] }))).toContain(
			'= Presentations\n#achievement-heading("Example Talk", "Oct 2023")[\n_Example Conference_, Example City. Invited talk]',
		);
	});

	it('omits untitled talks and unsafe links, and escapes every field', () => {
		expect(contentOf(withOverrides({ presentations: [{ ...talk, title: ' ' }] }))).not.toContain('= Presentations');
		const content = contentOf(
			withOverrides({
				presentations: [{ ...talk, title: 'T") #x', event: '_E_]', location: '#L', url: 'javascript:alert(1)' }],
			}),
		);
		expect(content).toContain('#achievement-heading("T\\") #x", "Oct 2023")[\n_\\_E\\_\\]_, \\#L. Invited talk]');
		expect(content).not.toContain('javascript');
	});
});

describe('generateTypstCode font families', () => {
	it('applies the chosen heading and body fonts', () => {
		const code = generateTypstCode(withOverrides({ fontFamilies: { heading: 'Lato', body: 'Carlito' } }));
		expect(code).toContain('#let heading-font = "Lato"');
		expect(code).toContain('#let body-font = "Carlito"');
		expect(code).toContain('font: body-font, size: font-size');
		expect(code).toContain('#set text(heading-size, font: heading-font');
		expect(code).toContain('text(title-size, font: heading-font');
	});

	it('falls back to the default font for a value outside the curated list', () => {
		const code = generateTypstCode(
			withOverrides({ fontFamilies: { heading: 'Lato"); #eval("1+1', body: 'Wingdings' } }),
		);
		expect(code).not.toContain('eval');
		expect(code).toContain('#let heading-font = "Libertinus Serif"');
		expect(code).toContain('#let body-font = "Libertinus Serif"');
	});
});

describe('custom Typst templates', () => {
	it('uses the uploaded preamble and generated resume content', () => {
		const customTemplate = `#let custom-style = true\n${RESUME_CONTENT_MARKER}\nThis is replaced`;
		const data = withOverrides({ personalInfo: { ...defaultResumeData.personalInfo, name: 'Ada Lovelace' } });
		const code = generateTypstCode(data, customTemplate);

		expect(code).toContain('#let custom-style = true');
		expect(code).toContain('author-name: "Ada Lovelace"');
		expect(code).not.toContain('This is replaced');
		expect(code).not.toContain('#let head-color');
	});

	it('falls back to the built-in template when the marker is absent', () => {
		const code = generateTypstCode(baseData([]), '#let custom-style = true');
		expect(code).toContain('#let head-color');
		expect(code).not.toContain('#let custom-style');
	});
});

describe('generateTypstCode skills section', () => {
	it('includes skills with no category and omits entries with no skills', () => {
		const content = contentOf(
			withOverrides({
				skills: [
					{ id: 's1', category: '', skills: 'Python, SQL' },
					{ id: 's2', category: 'Tools', skills: 'Git' },
					{ id: 's3', category: 'Languages', skills: '   ' },
					{ id: 's4', category: '   ', skills: 'Go' },
				],
			}),
		);

		expect(content).toContain('= Skills\n#skills[\n- Python, SQL\n- *Tools:* Git\n- Go\n]');
		expect(content).not.toContain('- **:');
		expect(content).not.toContain('Languages');
	});

	it('keeps entries with both fields formatted as before', () => {
		const content = contentOf(
			withOverrides({
				skills: [{ id: 's1', category: 'Tools', skills: 'TypeScript' }],
			}),
		);

		expect(content).toContain('= Skills\n#skills[\n- *Tools:* TypeScript\n]');
	});
});

function withOverrides(overrides: Partial<ResumeData>): ResumeData {
	return { ...structuredClone(defaultResumeData), ...overrides };
}

// The template preamble contains strings like `project-url: ""` and `datetime.today()` as function
// defaults, so assertions about user data have to look at the generated content only.
function contentOf(data: ResumeData): string {
	const [, content] = generateTypstCode(data).split('// ========== RESUME CONTENT ==========');
	if (content === undefined) throw new Error('content marker missing from generated Typst');
	return content;
}

function oneJob(overrides: Partial<WorkExperience>): WorkExperience {
	return {
		id: 'w1',
		title: 'Engineer',
		company: 'Acme',
		location: '',
		startDate: '',
		endDate: '',
		isPresent: true,
		bullets: [],
		...overrides,
	};
}

describe('generateTypstCode sanitization', () => {
	it('escapes a closing bracket in a bullet so it cannot end the content block', () => {
		const content = contentOf(withOverrides({ workExperience: [oneJob({ bullets: ['shipped it] #eval("1+1") ['] })] }));
		expect(content).toContain(String.raw`shipped it\] \#eval(\"1\+1\") \[`);
		expect(content).not.toMatch(/[^\\]\] #eval/);
	});

	it('escapes emphasis markers in a bullet instead of rendering them as formatting', () => {
		const content = contentOf(withOverrides({ workExperience: [oneJob({ bullets: ['grew *sales* by _30_'] })] }));
		expect(content).toContain(String.raw`grew \*sales\* by \_30\_`);
	});

	it('encodes a backslash in a bullet as a codepoint rather than a linebreak', () => {
		const content = contentOf(withOverrides({ workExperience: [oneJob({ bullets: ['ran C:\\build'] })] }));
		expect(content).toContain(String.raw`ran C:\u{5C}build`);
	});

	it('renders a hash in a string field without a stray backslash', () => {
		const content = contentOf(withOverrides({ workExperience: [oneJob({ title: 'C# Developer' })] }));
		expect(content).toContain('"C# Developer"');
	});

	it('closes a quote-based breakout in a string field', () => {
		const content = contentOf(
			withOverrides({ personalInfo: { ...defaultResumeData.personalInfo, name: 'Bob", author: "evil' } }),
		);
		expect(content).toContain(String.raw`author-name: "Bob\", author: \"evil"`);
	});

	it('rejects a date that is not a plain year-month', () => {
		const payload = '2020, month: 1, day: 1) ; let pwned = eval("1+1") ; datetime(year: 2021-01';
		const content = contentOf(withOverrides({ workExperience: [oneJob({ startDate: payload })] }));
		expect(content).not.toContain('pwned');
		expect(content).toContain('  "",\n  "Present"');
		expect(content).not.toContain('datetime.today()');
	});

	it('rejects an out-of-range month', () => {
		const content = contentOf(withOverrides({ workExperience: [oneJob({ startDate: '2020-13' })] }));
		expect(content).not.toContain('month: 13');
		expect(content).not.toContain('datetime.today()');
	});

	it('renders a year-only date as the stated year', () => {
		const content = contentOf(
			withOverrides({ workExperience: [oneJob({ startDate: '2019', endDate: '2021', isPresent: false })] }),
		);
		expect(content).toContain('"2019"');
		expect(content).toContain('"2021"');
		expect(content).not.toContain('datetime.today()');
	});

	it('renders blank inactive dates as blank values', () => {
		const content = contentOf(
			withOverrides({ workExperience: [oneJob({ startDate: '', endDate: '', isPresent: false })] }),
		);
		expect(content).toContain('  "",\n  ""');
		expect(content).not.toContain('datetime.today()');
		expect(content).not.toContain('"Present"');
	});

	it('still renders a valid date', () => {
		const content = contentOf(withOverrides({ workExperience: [oneJob({ startDate: '2020-03' })] }));
		expect(content).toContain('datetime(year: 2020, month: 3, day: 1)');
	});

	it('falls back to the default colour when a colour carries a payload', () => {
		const code = generateTypstCode(
			withOverrides({ colors: { ...defaultResumeData.colors, headColor: '000"); #eval("1+1"); rgb("000' } }),
		);
		expect(code).not.toContain('eval');
		expect(code).toContain('#let head-color = rgb("22227f")');
	});

	it('clamps a font size instead of interpolating it raw', () => {
		const code = generateTypstCode(
			withOverrides({
				fonts: { ...defaultResumeData.fonts, baseSize: 9000, nameSize: '1pt); #eval("1+1"); (' as unknown as number },
			}),
		);
		expect(code).not.toContain('eval');
		expect(code).toContain('#let font-size = 14pt');
		expect(code).toContain(`#let title-size = ${defaultFontSettings.nameSize}pt`);
	});

	it('drops a javascript URL on a project link', () => {
		const content = contentOf(
			withOverrides({
				projects: [{ id: 'p1', name: 'Thing', stack: '', url: 'javascript:alert(1)', award: '', bullets: [] }],
			}),
		);
		expect(content).toContain('project-url: ""');
		expect(content).not.toContain('javascript');
	});

	it('assumes https for a bare project domain', () => {
		const content = contentOf(
			withOverrides({
				projects: [{ id: 'p1', name: 'Thing', stack: '', url: 'example.com/x', award: '', bullets: [] }],
			}),
		);
		expect(content).toContain('project-url: "https://example.com/x"');
	});
});

describe('typst download payload', () => {
	const customTemplate = `#let custom-marker = 1\n${RESUME_CONTENT_MARKER}\n`;

	function filledData(): ResumeData {
		const data = structuredClone(defaultResumeData);
		data.personalInfo.name = 'Jordan Example';
		data.personalInfo.email = 'jordan@example.com';
		data.profile.summary = 'Synthetic summary text.';
		data.skills = [{ id: 's1', category: 'Languages', skills: 'TypeScript' }];
		data.colors.accentColor = '#123456';
		return data;
	}

	it('treats default data and unrendered fields as having no content', () => {
		const data = structuredClone(defaultResumeData);
		expect(hasResumeContent(data)).toBe(false);
		data.personalInfo.location = '   ';
		data.workExperience = [
			{
				id: 'w1',
				title: '',
				company: '',
				location: '',
				startDate: '',
				endDate: '',
				isPresent: false,
				bullets: ['Orphan bullet'],
			},
		];
		expect(hasResumeContent(data)).toBe(false);
	});

	it('detects any rendered content', () => {
		const data = structuredClone(defaultResumeData);
		data.personalInfo.email = 'someone@example.com';
		expect(hasResumeContent(data)).toBe(true);
	});

	it('downloads the full resume source when content exists', () => {
		const data = filledData();
		expect(typstDownload(data, customTemplate)).toEqual({
			source: generateTypstCode(data, customTemplate),
			filename: 'Jordan Example.typ',
		});
	});

	it('falls back to the active template when there is no content', () => {
		const data = structuredClone(defaultResumeData);
		data.colors.accentColor = '#123456';
		const { source, filename } = typstDownload(data, customTemplate);
		expect(filename).toBe('resume-template.typ');
		expect(source).toContain('#let custom-marker = 1');
		expect(source).toContain(RESUME_CONTENT_MARKER);
	});

	it('keeps styling but strips every piece of resume content from the template', () => {
		const data = filledData();
		const template = generateTypstTemplate(data);
		expect(template).toContain('acct-color = rgb("123456")');
		expect(template).toContain(RESUME_CONTENT_MARKER);
		for (const value of ['Jordan Example', 'jordan@example.com', 'Synthetic summary text.', 'TypeScript']) {
			expect(template).not.toContain(value);
		}
		expect(template).toBe(generateTypstTemplate(structuredClone({ ...defaultResumeData, colors: data.colors })));
	});
});

describe('academic CV template', () => {
	const cv = (): ResumeData => withOverrides({ documentType: 'cv' });

	it('numbers pages and adds a running header only for a CV', () => {
		const cvCode = generateTypstCode(cv());
		expect(cvCode).toContain('Page #counter(page).display() of #counter(page).final().first()');
		expect(cvCode).toContain('[Curriculum Vitae]');
		expect(cvCode).toContain('title: "Curriculum Vitae | " + author-name');
		const resumeCode = generateTypstCode(withOverrides({}));
		expect(resumeCode).not.toContain('counter(page)');
		expect(resumeCode).toContain('title: "Resume | " + author-name');
		expect(resumeCode).toContain('top-margin: 0.15in');
	});

	it('uses the same content helpers, so section content is identical in both documents', () => {
		const data = cv();
		data.profile.summary = 'Synthetic *summary*.';
		expect(contentOf(data)).toBe(contentOf({ ...data, documentType: 'resume' }));
	});

	it('keeps the CV layout in the content-free template and names downloads after the document', () => {
		const data = cv();
		expect(generateTypstTemplate(data)).toContain('[Curriculum Vitae]');
		expect(typstDownload(data).filename).toBe('cv-template.typ');
		data.profile.summary = 'Synthetic summary.';
		expect(typstDownload(data).filename).toBe('cv.typ');
	});
});

describe('custom sections', () => {
	const grants = (overrides: Partial<ResumeData['customSections'][number]> = {}): ResumeData =>
		withOverrides({
			customSections: [
				{
					id: 'g',
					heading: 'Grants',
					entries: [
						{ id: 'e1', title: 'Example Grant', date: '2021 - 2024', bullets: ['Principal investigator.', ' '] },
					],
					...overrides,
				},
			],
			sectionOrder: ['custom:g', ...defaultResumeData.sectionOrder],
		});

	it('renders a heading and entries with dates and bullets through an existing helper', () => {
		const content = contentOf(grants());
		expect(content).toContain(
			'= Grants\n#achievement-heading("Example Grant", "2021 - 2024")[\n  - Principal investigator.]',
		);
	});

	it('follows the section order', () => {
		const data = grants();
		data.profile.summary = 'Synthetic summary.';
		const content = contentOf(data);
		expect(content.indexOf('= Grants')).toBeLessThan(content.indexOf('= Profile'));
		data.sectionOrder = [...defaultResumeData.sectionOrder, 'custom:g'];
		const reordered = contentOf(data);
		expect(reordered.indexOf('= Grants')).toBeGreaterThan(reordered.indexOf('= Profile'));
	});

	it('omits a section without a heading or without titled entries', () => {
		expect(contentOf(grants({ heading: '  ' }))).not.toContain('achievement-heading');
		const untitled = grants({ entries: [{ id: 'e', title: ' ', date: '', bullets: ['orphan'] }] });
		expect(contentOf(untitled)).not.toContain('Grants');
		expect(hasResumeContent(untitled)).toBe(false);
	});

	it('escapes the heading, title, date, and bullets', () => {
		const content = contentOf(
			grants({
				heading: '= Talks #eval("x")',
				entries: [{ id: 'e', title: 'A "quoted" \\ title', date: '2020") #eval("x', bullets: ['close] #eval("1")'] }],
			}),
		);
		expect(content).toContain('= \\= Talks \\#eval(\\"x\\")');
		expect(content).toContain('#achievement-heading("A \\"quoted\\" \\\\ title", "2020\\") #eval(\\"x")');
		expect(content).toContain('  - close\\] \\#eval(\\"1\\")]');
	});

	it('ignores an order entry whose custom section no longer exists', () => {
		const data = withOverrides({ sectionOrder: ['custom:missing', ...defaultResumeData.sectionOrder] });
		expect(() => generateTypstCode(data)).not.toThrow();
		expect(hasResumeContent(data)).toBe(false);
	});
});
