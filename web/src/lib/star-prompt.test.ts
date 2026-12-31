import { describe, expect, it } from 'vitest';
import { defaultResumeData, type ResumeData } from './types';
import { isResumeMostlyFilled } from './star-prompt';

function resume(overrides: Partial<ResumeData>): ResumeData {
	return { ...structuredClone(defaultResumeData), ...overrides };
}

const personalInfo = { ...defaultResumeData.personalInfo, name: 'Sam Example', email: 'sam@example.com' };
const education = [
	{
		id: 'e1',
		institution: 'Example University',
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
const skills = [{ id: 's1', category: 'Languages', skills: 'TypeScript' }];

describe('isResumeMostlyFilled', () => {
	it('is false for a blank resume', () => {
		expect(isResumeMostlyFilled(defaultResumeData)).toBe(false);
	});

	it('is false with only three core sections filled', () => {
		expect(isResumeMostlyFilled(resume({ personalInfo, education, skills }))).toBe(false);
	});

	it('is true once four core sections are filled', () => {
		expect(isResumeMostlyFilled(resume({ personalInfo, education, skills, profile: { summary: 'Engineer.' } }))).toBe(
			true,
		);
	});

	it('ignores whitespace-only fields and empty entries', () => {
		const blankSkills = [{ id: 's1', category: 'Languages', skills: '  ' }];
		expect(
			isResumeMostlyFilled(resume({ personalInfo, education, skills: blankSkills, profile: { summary: ' ' } })),
		).toBe(false);
	});
});
