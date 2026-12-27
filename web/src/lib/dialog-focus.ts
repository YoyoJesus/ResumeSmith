export function dialogTabTarget<T>(dialog: T, stops: readonly T[], active: T | null, backward: boolean): T | undefined {
	if (!stops.length) return dialog;
	const first = stops[0];
	const last = stops.at(-1);
	if (active === dialog || active === (backward ? first : last)) {
		return backward ? last : first;
	}
}

export function trapDialogTab(event: KeyboardEvent, dialog: HTMLElement | undefined) {
	if (event.key !== 'Tab' || !dialog) return;

	const controls = dialog.querySelectorAll<HTMLElement>(
		'button, input, select, textarea, summary, a[href], [tabindex]',
	);
	const stops = Array.from(controls).filter(
		(element) =>
			element.tabIndex >= 0 &&
			!element.matches(':disabled') &&
			!element.closest('[inert], details:not([open]) > :not(summary)') &&
			element.getClientRects().length > 0 &&
			getComputedStyle(element).visibility === 'visible',
	);
	const active = document.activeElement;
	const target = dialogTabTarget(dialog, stops, active instanceof HTMLElement ? active : null, event.shiftKey);
	if (target) {
		event.preventDefault();
		target.focus();
	}
}
