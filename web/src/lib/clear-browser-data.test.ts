import { expect, it } from 'vitest';
import { OWNED_LOCAL_STORAGE_KEYS, OWNED_SESSION_STORAGE_KEYS } from './clear-browser-data';

it('keeps the storage keys that hold existing saved data', () => {
	expect(OWNED_LOCAL_STORAGE_KEYS).toEqual([
		'resumeData',
		'onetSelection',
		'cvBibliography',
		'footerCollapsed',
		'starPromptShown',
	]);
	expect(OWNED_SESSION_STORAGE_KEYS).toEqual(['customTypstTemplate', 'customTypstTemplate:cv']);
});
