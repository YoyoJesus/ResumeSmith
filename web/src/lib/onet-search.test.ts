import { describe, expect, it, vi } from 'vitest';
import { createOnetSearch, createRoleLookup, type OnetSearchState } from './onet-search';
import type { OnetOccupationRef } from './onet-types';

function deferred<T>() {
	let resolve!: (value: T) => void;
	let reject!: (reason: Error) => void;
	const promise = new Promise<T>((yes, no) => {
		resolve = yes;
		reject = no;
	});
	return { promise, resolve, reject };
}

const engineer: OnetOccupationRef = { code: '15-1252.00', title: 'Software Developer', brightOutlook: true };
const nurse: OnetOccupationRef = { code: '29-1141.00', title: 'Registered Nurse', brightOutlook: false };

describe('latest O*NET search', () => {
	it('keeps the newer result when requests finish out of order', async () => {
		const first = deferred<OnetOccupationRef[]>();
		const second = deferred<OnetOccupationRef[]>();
		const update = vi.fn<(state: OnetSearchState) => void>();
		const request = vi.fn((keyword: string) => (keyword === 'engineer' ? first.promise : second.promise));
		const search = createOnetSearch(request, update, 'Network error');

		const oldRun = search.run('engineer');
		const newRun = search.run('nurse');
		second.resolve([nurse]);
		await newRun;
		first.resolve([engineer]);
		await oldRun;

		expect(update).toHaveBeenLastCalledWith({ results: [nurse], searching: false, searched: true, error: '' });
	});

	it('ignores a late success after the query is cleared', async () => {
		const pending = deferred<OnetOccupationRef[]>();
		const update = vi.fn<(state: OnetSearchState) => void>();
		const search = createOnetSearch(() => pending.promise, update, 'Network error');
		const run = search.run('engineer');
		search.invalidate();
		pending.resolve([engineer]);
		await run;
		expect(update).toHaveBeenLastCalledWith({ results: [], searching: false, searched: false, error: '' });
	});

	it('ignores a late error after closing or selecting an occupation', async () => {
		const pending = deferred<OnetOccupationRef[]>();
		const update = vi.fn<(state: OnetSearchState) => void>();
		const search = createOnetSearch(() => pending.promise, update, 'Network error');
		const run = search.run('engineer');
		search.invalidate();
		pending.reject(new Error('Old failure'));
		await run;
		expect(update).toHaveBeenLastCalledWith({ results: [], searching: false, searched: false, error: '' });
	});

	it('reports a current failure and resets it for the next query', async () => {
		const update = vi.fn<(state: OnetSearchState) => void>();
		const search = createOnetSearch(
			async () => {
				throw new Error('Service unavailable');
			},
			update,
			'Network error',
		);
		await search.run('engineer');
		expect(update).toHaveBeenLastCalledWith({
			results: [],
			searching: false,
			searched: true,
			error: 'Service unavailable',
		});
		search.invalidate();
		expect(update).toHaveBeenLastCalledWith({ results: [], searching: false, searched: false, error: '' });
	});
});

describe('linked job role lookup', () => {
	function setup(request = vi.fn(async (_role: string, _signal: AbortSignal) => [engineer])) {
		const update = vi.fn<(occupations: OnetOccupationRef[]) => void>();
		return { request, update, lookup: createRoleLookup(request, update) };
	}

	it('searches for the trimmed role once, however often the job is loaded', async () => {
		const { request, update, lookup } = setup();
		await lookup.lookUp(' Software Developer ');
		await lookup.lookUp('Software Developer');
		expect(request).toHaveBeenCalledTimes(1);
		expect(request.mock.calls[0][0]).toBe('Software Developer');
		expect(update).toHaveBeenLastCalledWith([engineer]);
	});

	it.each(['', '   ', 'x'.repeat(101)])('does not search for %j', async (role) => {
		const { request, lookup } = setup();
		await lookup.lookUp(role);
		expect(request).not.toHaveBeenCalled();
	});

	it('searches for a role at the length limit', async () => {
		const { request, lookup } = setup();
		await lookup.lookUp('x'.repeat(100));
		expect(request).toHaveBeenCalledTimes(1);
	});

	it.each(['', 'x'.repeat(101)])('clears the old occupations when the role becomes %j', async (role) => {
		const { update, lookup } = setup();
		await lookup.lookUp('Software Developer');
		await lookup.lookUp(role);
		expect(update).toHaveBeenLastCalledWith([]);
	});

	it('reports a failure as no occupations', async () => {
		const { update, lookup } = setup(vi.fn(async () => Promise.reject(new Error('Rate limited'))));
		await expect(lookup.lookUp('Software Developer')).resolves.toBeUndefined();
		expect(update).toHaveBeenLastCalledWith([]);
	});

	it('ignores late answers for an earlier role and after closing', async () => {
		const first = deferred<OnetOccupationRef[]>();
		const second = deferred<OnetOccupationRef[]>();
		const { update, lookup } = setup(vi.fn((role: string) => (role === 'Nurse' ? second.promise : first.promise)));
		const oldRun = lookup.lookUp('Software Developer');
		const newRun = lookup.lookUp('Nurse');
		first.resolve([engineer]);
		await oldRun;
		lookup.close();
		second.resolve([nurse]);
		await newRun;
		expect(update).not.toHaveBeenCalledWith([engineer]);
		expect(update).not.toHaveBeenCalledWith([nurse]);
	});
});
