import { describe, it, expect, vi, afterEach } from 'vitest';
import { get } from 'svelte/store';
import { createResumeStore, mergeWithDefaults } from './store';
import { RESUME_STORAGE_KEY } from './resume-backup';
import { defaultResumeData } from './types';

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('loadFromStorage', () => {
	it('keeps free-text dates from saved data', () => {
		const saved = { achievements: [{ id: 'a', title: 'Award', date: 'Spring 2023', description: '' }] };
		vi.stubGlobal('window', { localStorage: { getItem: () => JSON.stringify(saved) } });
		const store = createResumeStore();
		store.loadFromStorage();
		expect(get(store).achievements[0].date).toBe('Spring 2023');
	});
});

describe('saveToStorage', () => {
	it('reports a failed write and saves the current edits when storage recovers', () => {
		const setItem = vi.fn().mockImplementationOnce(() => {
			throw new DOMException('Full', 'QuotaExceededError');
		});
		vi.stubGlobal('window', { localStorage: { setItem } });
		const store = createResumeStore();
		const data = get(store);
		data.personalInfo.name = 'Alex';

		expect(store.saveToStorage(data)).toBe(false);
		expect(get(store).personalInfo.name).toBe('Alex');

		data.personalInfo.name = 'Alex Example';
		expect(store.saveToStorage(data)).toBe(true);
		expect(setItem).toHaveBeenLastCalledWith(RESUME_STORAGE_KEY, JSON.stringify(data));
	});

	it('reports failure when the browser blocks access to localStorage itself', () => {
		vi.stubGlobal('window', {
			get localStorage() {
				throw new DOMException('Blocked', 'SecurityError');
			},
		});
		expect(createResumeStore().saveToStorage(defaultResumeData)).toBe(false);
	});
});

describe('mergeWithDefaults', () => {
	it('does not rewrite saved dates', () => {
		const merged = mergeWithDefaults({
			clearance: [{ id: 'c', level: 'Secret', status: 'Active', dateGranted: 'Summer 2022' }],
			achievements: [{ id: 'a', title: 'Award', date: '2022-5', description: '' }],
		});
		expect(merged.clearance[0].dateGranted).toBe('Summer 2022');
		expect(merged.achievements[0].date).toBe('2022-5');
		expect(merged.workExperience).toEqual(defaultResumeData.workExperience);
	});

	it('defaults and normalizes hidden keywords', () => {
		expect(mergeWithDefaults({}).hiddenKeywords).toEqual({ enabled: false, keywords: [] });
		expect(
			mergeWithDefaults({ hiddenKeywords: { enabled: true, keywords: ['Go', 'go'] } } as never).hiddenKeywords,
		).toEqual({
			enabled: true,
			keywords: ['Go'],
		});
	});

	it('fills in fields missing from old saved data (e.g. clearance) with defaults', () => {
		const { clearance, ...withoutClearance } = defaultResumeData;
		const merged = mergeWithDefaults(withoutClearance as Partial<typeof defaultResumeData>);
		expect(merged.clearance).toEqual([]);
	});

	it('adds default font families to data saved before they existed', () => {
		const { fontFamilies, ...withoutFontFamilies } = defaultResumeData;
		const merged = mergeWithDefaults(withoutFontFamilies);
		expect(merged.fontFamilies).toEqual({ heading: 'Libertinus Serif', body: 'Libertinus Serif' });
	});

	it('adds publications to data saved before the section existed', () => {
		const { publications, ...withoutPublications } = defaultResumeData;
		const merged = mergeWithDefaults({
			...withoutPublications,
			sectionOrder: withoutPublications.sectionOrder.filter((id) => id !== 'publications'),
		});
		expect(merged.publications).toEqual([]);
		expect(merged.sectionOrder).toContain('publications');
	});

	it('loads data saved before document types existed as a resume', () => {
		const { documentType, ...legacy } = defaultResumeData;
		expect(mergeWithDefaults(legacy).documentType).toBe('resume');
	});

	it('keeps a saved CV document type and rejects an unknown one', () => {
		expect(mergeWithDefaults({ documentType: 'cv' }).documentType).toBe('cv');
		expect(mergeWithDefaults({ documentType: 'letter' as never }).documentType).toBe('resume');
	});

	it('adds an empty custom section list to data saved before custom sections existed', () => {
		const { customSections, ...legacy } = defaultResumeData;
		const merged = mergeWithDefaults(legacy);
		expect(merged.customSections).toEqual([]);
		expect(merged.sectionOrder).toEqual(defaultResumeData.sectionOrder);
	});

	it('keeps custom sections in their saved order and appends any missing from the order', () => {
		const merged = mergeWithDefaults({
			customSections: [
				{ id: 'a', heading: 'Grants', entries: [] },
				{ id: 'b', heading: 'Teaching', entries: [] },
			],
			sectionOrder: ['custom:b', 'profile', 'custom:gone'] as never,
		});
		expect(merged.sectionOrder[0]).toBe('custom:b');
		expect(merged.sectionOrder[1]).toBe('profile');
		expect(merged.sectionOrder).not.toContain('custom:gone');
		expect(merged.sectionOrder.at(-1)).toBe('custom:a');
	});

	it('repairs or drops malformed custom sections', () => {
		const merged = mergeWithDefaults({
			customSections: [
				{ id: 'a', heading: 7, entries: [{ title: 'Entry', bullets: ['ok', 3], date: null }, 'junk'] },
				{ id: 'a', heading: 'Duplicate', entries: [] },
				{ heading: 'No id', entries: [] },
				null,
			] as never,
		});
		expect(merged.customSections).toHaveLength(1);
		expect(merged.customSections[0].heading).toBe('');
		expect(merged.customSections[0].entries).toEqual([
			{ id: expect.any(String), title: 'Entry', date: '', bullets: ['ok'] },
		]);
		expect(merged.customSections[0].entries[0].id).not.toBe('');
	});

	it('adds citation fields to publications saved before they existed', () => {
		const merged = mergeWithDefaults({
			publications: [
				{ id: 'p', title: 'Paper', authors: 'A', venue: 'V', date: '2020-01', url: '' },
				{ id: 'q', title: 'Other', status: 'retracted', volume: 4 },
			] as never,
		});
		expect(merged.publications[0]).toEqual({
			id: 'p',
			title: 'Paper',
			authors: 'A',
			venue: 'V',
			date: '2020-01',
			url: '',
			volume: '',
			issue: '',
			pages: '',
			doi: '',
			status: 'published',
		});
		expect(merged.publications[1].status).toBe('published');
		expect(merged.publications[1].volume).toBe('');
		expect(merged.publicationAuthorName).toBe('');
	});

	it('adds presentations to data saved before the section existed and repairs malformed entries', () => {
		const { presentations, ...legacy } = defaultResumeData;
		const merged = mergeWithDefaults({
			...legacy,
			sectionOrder: legacy.sectionOrder.filter((id) => id !== 'presentations'),
		});
		expect(merged.presentations).toEqual([]);
		expect(merged.sectionOrder.at(-1)).toBe('presentations');

		const repaired = mergeWithDefaults({ presentations: [{ id: 'p', title: 'Talk', kind: 'keynote' }, 5] as never });
		expect(repaired.presentations).toEqual([
			{ id: 'p', title: 'Talk', event: '', location: '', date: '', kind: 'contributed', url: '' },
		]);
	});

	it('preserves fields present in the saved data', () => {
		const saved = { ...defaultResumeData, personalInfo: { ...defaultResumeData.personalInfo, name: 'Ada' } };
		const merged = mergeWithDefaults(saved);
		expect(merged.personalInfo.name).toBe('Ada');
	});

	it('deep-merges nested settings and appends newly introduced sections', () => {
		const merged = mergeWithDefaults({
			personalInfo: { name: 'Ada' } as Partial<
				typeof defaultResumeData.personalInfo
			> as typeof defaultResumeData.personalInfo,
			fonts: { baseSize: 10 } as typeof defaultResumeData.fonts,
			sectionOrder: ['experience', 'profile'],
		});

		expect(merged.personalInfo.name).toBe('Ada');
		expect(merged.personalInfo.github).toBe('');
		expect(merged.fonts.baseSize).toBe(10);
		expect(merged.fonts.nameSize).toBe(defaultResumeData.fonts.nameSize);
		expect(merged.sectionOrder.slice(0, 2)).toEqual(['experience', 'profile']);
		expect(merged.sectionOrder).toContain('clearance');
	});

	it('blanks the concentration and minor of education saved before they existed', () => {
		const legacy = { id: 'e1', institution: 'Example University', degree: 'Bachelor of Science', major: 'Biology' };
		const merged = mergeWithDefaults({ education: [legacy as never] });
		expect(merged.education[0]).toMatchObject({ ...legacy, concentration: '', minor: '' });
	});

	it('returns fresh nested defaults rather than shared mutable objects', () => {
		const first = mergeWithDefaults({});
		first.personalInfo.name = 'Changed';
		first.sectionOrder.pop();
		const second = mergeWithDefaults({});

		expect(second.personalInfo.name).toBe('');
		expect(second.sectionOrder).toEqual(defaultResumeData.sectionOrder);
	});
});
