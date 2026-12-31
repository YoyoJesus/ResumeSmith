import type { OnetOccupationRef } from './onet-types';

/** The search route rejects longer keywords. */
export const MAX_ONET_KEYWORD = 100;

export type OnetSearchState = {
	results: OnetOccupationRef[];
	searching: boolean;
	searched: boolean;
	error: string;
};

const emptyState = (): OnetSearchState => ({ results: [], searching: false, searched: false, error: '' });

export function createOnetSearch(
	request: (keyword: string, signal: AbortSignal) => Promise<OnetOccupationRef[]>,
	update: (state: OnetSearchState) => void,
	fallbackError: string,
) {
	let generation = 0;
	let controller: AbortController | null = null;

	function invalidate() {
		generation++;
		controller?.abort();
		controller = null;
		update(emptyState());
	}

	async function run(keyword: string) {
		invalidate();
		if (!keyword.trim()) return;

		const current = generation;
		const active = new AbortController();
		controller = active;
		update({ results: [], searching: true, searched: false, error: '' });
		try {
			const results = await request(keyword, active.signal);
			if (current !== generation) return;
			update({ results, searching: false, searched: true, error: '' });
		} catch (error) {
			if (current !== generation) return;
			update({
				results: [],
				searching: false,
				searched: true,
				error: error instanceof Error ? error.message : fallbackError,
			});
		} finally {
			if (controller === active) controller = null;
		}
	}

	return { run, invalidate };
}

/** Looks up a linked job's role, once per role. A failure is reported as no occupations. */
export function createRoleLookup(
	request: (keyword: string, signal: AbortSignal) => Promise<OnetOccupationRef[]>,
	update: (occupations: OnetOccupationRef[]) => void,
) {
	const search = createOnetSearch(request, (state) => update(state.results), '');
	let lastRole = '';

	async function lookUp(jobRole: string) {
		const role = jobRole.trim();
		if (role === lastRole) return;
		lastRole = role;
		await search.run(role.length <= MAX_ONET_KEYWORD ? role : '');
	}

	return { lookUp, close: search.invalidate };
}
