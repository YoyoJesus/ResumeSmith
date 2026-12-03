import type { ResumeData } from './types';

// Set once the star prompt has been shown, so it appears at most once per browser.
export const STAR_PROMPT_STORAGE_KEY = 'starPromptShown';
export const STAR_PROMPT_REPO_URL = 'https://github.com/YoyoJesus/ResumeSmith';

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

export function hasSeenStarPrompt(storage: Pick<Storage, 'getItem'> | undefined): boolean {
	try {
		return storage?.getItem(STAR_PROMPT_STORAGE_KEY) === 'true';
	} catch {
		return false;
	}
}

export function markStarPromptSeen(storage: Pick<Storage, 'setItem'> | undefined): void {
	try {
		storage?.setItem(STAR_PROMPT_STORAGE_KEY, 'true');
	} catch {
		// Storage may be blocked; the prompt then only stays hidden for this page load.
	}
}
