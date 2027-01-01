import { describe, expect, it } from 'vitest';
import { bulletFocusAfterRemove, focusAfterRemove } from './focus-after-remove';

describe('focusAfterRemove', () => {
	it('focuses the add control when the only entry is removed', () => {
		expect(focusAfterRemove(0, 1)).toEqual({ kind: 'add' });
	});

	it('focuses the entry that takes the removed position', () => {
		expect(focusAfterRemove(0, 3)).toEqual({ kind: 'item', index: 0 });
		expect(focusAfterRemove(1, 3)).toEqual({ kind: 'item', index: 1 });
	});

	it('focuses the new last entry when the last entry is removed', () => {
		expect(focusAfterRemove(2, 3)).toEqual({ kind: 'item', index: 1 });
		expect(focusAfterRemove(1, 2)).toEqual({ kind: 'item', index: 0 });
	});

	it('falls back to add for empty or invalid counts', () => {
		expect(focusAfterRemove(0, 0)).toEqual({ kind: 'add' });
	});
});

describe('bulletFocusAfterRemove', () => {
	it('focuses the neighboring remove button when multiple bullets remain', () => {
		expect(bulletFocusAfterRemove(0, 3)).toEqual({ kind: 'remove', index: 0 });
		expect(bulletFocusAfterRemove(1, 3)).toEqual({ kind: 'remove', index: 1 });
		expect(bulletFocusAfterRemove(2, 3)).toEqual({ kind: 'remove', index: 1 });
	});

	it('focuses the remaining bullet textarea when one bullet remains', () => {
		expect(bulletFocusAfterRemove(0, 2)).toEqual({ kind: 'textarea', index: 0 });
		expect(bulletFocusAfterRemove(1, 2)).toEqual({ kind: 'textarea', index: 0 });
	});

	it('focuses the add control when no bullets remain', () => {
		expect(bulletFocusAfterRemove(0, 1)).toEqual({ kind: 'add' });
	});
});
