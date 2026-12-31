import type { ResumeData } from './types';

// Set once the star prompt has been shown, so it appears at most once per browser.
export const STAR_PROMPT_STORAGE_KEY = 'starPromptShown';

const filled = (value: string) => value.trim().length > 0;

/** True when at least four of the five core sections have content. */
export function isResumeMostlyFilled(data: ResumeData): boolean {
	const sections = [
		filled(data.personalInfo.name) && filled(data.personalInfo.email),
		filled(data.profile.summary),
		data.education.some((entry) => filled(entry.institution)),
		data.workExperience.some((entry) => filled(entry.title) || filled(entry.company)) ||
			data.projects.some((entry) => filled(entry.name)),
		data.skills.some((entry) => filled(entry.skills)),
	];
	return sections.filter(Boolean).length >= 4;
}
