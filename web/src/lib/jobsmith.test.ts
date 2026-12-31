import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { connectJobSmith, jobIdFromHash, JOBSMITH_ORIGIN, withoutFragment } from './jobsmith';

const job = { company: 'Example Inc', role: 'Developer', resume: { name: 'cv.json', content: '{}' } };

function setup() {
	const host = new EventTarget();
	const frame = { postMessage: vi.fn() };
	const bridge = connectJobSmith('job-1', frame, host as unknown as Window);
	const receive = async (data: unknown, origin = JOBSMITH_ORIGIN, source: unknown = frame) => {
		host.dispatchEvent(Object.assign(new Event('message'), { data, origin, source }));
		await vi.advanceTimersByTimeAsync(0);
	};
	return { frame, bridge, receive };
}

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe('jobIdFromHash', () => {
	it.each([
		['#job=abc-123', 'abc-123'],
		['', null],
		['#', null],
		['#job=', null],
		['#other=1', null],
	])('reads %j as %j', (hash, id) => expect(jobIdFromHash(hash)).toBe(id));
});

it('removes the job ID from analytics addresses', () => {
	const event = { type: 'pageview', url: 'https://resume.toolsmith.online/#job=abc' };
	expect(withoutFragment(event)).toEqual({ type: 'pageview', url: 'https://resume.toolsmith.online/' });
});

describe('connectJobSmith', () => {
	it('waits for the bridge, then loads and saves with the exact target origin', async () => {
		const { frame, bridge, receive } = setup();
		const loaded = bridge.load();
		await vi.advanceTimersByTimeAsync(0);
		expect(frame.postMessage).not.toHaveBeenCalled();
		await receive({ type: 'ready' });
		expect(frame.postMessage).toHaveBeenCalledWith({ id: 1, type: 'load', jobId: 'job-1' }, JOBSMITH_ORIGIN);
		await receive({ id: 1, ok: true, job });
		await expect(loaded).resolves.toEqual(job);

		const saved = bridge.save('cv.json', '{}');
		await receive(null);
		const message = { id: 2, type: 'save', jobId: 'job-1', name: 'cv.json', content: '{}' };
		expect(frame.postMessage).toHaveBeenLastCalledWith(message, JOBSMITH_ORIGIN);
		await receive({ id: 2, ok: true });
		await expect(saved).resolves.toBeUndefined();
	});

	it('ignores other origins, other windows, and unknown IDs', async () => {
		const { frame, bridge, receive } = setup();
		const loaded = bridge.load();
		const failed = expect(loaded).rejects.toThrow('did not answer');
		await receive({ type: 'ready' }, 'https://evil.example');
		await receive({ type: 'ready' }, JOBSMITH_ORIGIN, {});
		expect(frame.postMessage).not.toHaveBeenCalled();
		await receive({ type: 'ready' });
		await receive({ id: 1, ok: true, job }, 'https://evil.example');
		await receive({ id: 1, ok: true, job }, JOBSMITH_ORIGIN, {});
		await receive({ id: 9, ok: true, job });
		await vi.advanceTimersByTimeAsync(10_000);
		await failed;
	});

	it.each([
		undefined,
		{ ...job, company: 1 },
		{ company: 'Example Inc', role: 'Developer' },
		{ ...job, resume: { name: 'cv.json' } },
	])('rejects a malformed job %#', async (bad) => {
		const { bridge, receive } = setup();
		const failed = expect(bridge.load()).rejects.toThrow('does not understand');
		await receive({ type: 'ready' });
		await receive({ id: 1, ok: true, job: bad });
		await failed;
	});

	it('shows the error JobSmith sends', async () => {
		const { bridge, receive } = setup();
		const failed = expect(bridge.load()).rejects.toThrow('No such job.');
		await receive({ type: 'ready' });
		await receive({ id: 1, ok: false, error: 'No such job.' });
		await failed;
	});

	it('never sends a save that already timed out', async () => {
		const { frame, bridge, receive } = setup();
		const failed = expect(bridge.save('cv.json', '{}')).rejects.toThrow('did not answer');
		await vi.advanceTimersByTimeAsync(10_000);
		await failed;
		await receive({ type: 'ready' });
		expect(frame.postMessage).not.toHaveBeenCalled();
	});

	it('says a sent save may have finished when no answer comes', async () => {
		const { bridge, receive } = setup();
		const failed = expect(bridge.save('cv.json', '{}')).rejects.toThrow('did not confirm the save');
		await receive({ type: 'ready' });
		await vi.advanceTimersByTimeAsync(10_000);
		await failed;
	});
});
