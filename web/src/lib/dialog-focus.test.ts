import { describe, expect, it } from 'vitest';
import { dialogTabTarget } from './dialog-focus';

describe('dialogTabTarget', () => {
	const stops = ['first', 'middle', 'last'];

	it('enters from the container in either direction', () => {
		expect(dialogTabTarget('dialog', stops, 'dialog', false)).toBe('first');
		expect(dialogTabTarget('dialog', stops, 'dialog', true)).toBe('last');
	});

	it('wraps at the boundaries and leaves ordinary navigation to the browser', () => {
		expect(dialogTabTarget('dialog', stops, 'last', false)).toBe('first');
		expect(dialogTabTarget('dialog', stops, 'first', true)).toBe('last');
		expect(dialogTabTarget('dialog', stops, 'first', false)).toBeUndefined();
		expect(dialogTabTarget('dialog', stops, 'last', true)).toBeUndefined();
		expect(dialogTabTarget('dialog', stops, 'middle', true)).toBeUndefined();
	});

	it.each([false, true])('keeps focus inside with zero or one stop (backward: %s)', (backward) => {
		expect(dialogTabTarget('dialog', [], 'dialog', backward)).toBe('dialog');
		expect(dialogTabTarget('dialog', ['only'], 'only', backward)).toBe('only');
	});
});
