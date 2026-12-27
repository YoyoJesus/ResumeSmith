export type RemoveFocusTarget = { kind: 'item'; index: number } | { kind: 'add' };

/**
 * Where focus should land after removing the item at `removedIndex` from a list
 * that had `count` items before removal. Prefers the item that takes the removed
 * position, then the new last item, then the add control when none remain.
 */
export function focusAfterRemove(removedIndex: number, count: number): RemoveFocusTarget {
	const remaining = count - 1;
	if (remaining <= 0) return { kind: 'add' };
	return { kind: 'item', index: Math.min(Math.max(removedIndex, 0), remaining - 1) };
}

export type BulletFocusTarget =
	| { kind: 'remove'; index: number }
	| { kind: 'textarea'; index: number }
	| { kind: 'add' };

/**
 * Where focus should land after removing a bullet. When multiple bullets remain,
 * focus the neighboring remove button; when one remains (no remove button shown),
 * focus its textarea; when none remain, focus the add control.
 */
export function bulletFocusAfterRemove(removedIndex: number, count: number): BulletFocusTarget {
	const target = focusAfterRemove(removedIndex, count);
	if (target.kind === 'add') return { kind: 'add' };
	if (count - 1 === 1) return { kind: 'textarea', index: target.index };
	return { kind: 'remove', index: target.index };
}
