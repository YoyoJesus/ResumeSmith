<script lang="ts">
	import { onDestroy, tick } from 'svelte';
	import { pageview } from '@vercel/analytics';
	import { trapDialogTab } from '$lib/dialog-focus';
	import { fly, fade } from 'svelte/transition';
	import { onetStore } from '$lib/onet-store';
	import { onetSectionLabels } from '$lib/onet-types';
	import type { OnetOccupation, OnetOccupationRef, OnetSectionName, TailorEdit } from '$lib/onet-types';
	import type { ResumeData } from '$lib/types';
	import { appendBullet, appendSkill, appendSkillToNewCategory, bulletTargets, skillTargets } from '$lib/onet-insert';
	import {
		sameRevision,
		stageTailorReview,
		applyTailorReview,
		pickOutcome,
		undoTailorReview,
		type TailorSuggestion,
		type TailorUndo,
	} from '$lib/onet-review';
	import { MAX_HIDDEN_KEYWORDS, tryAddHiddenKeyword, withoutHiddenKeywords } from '$lib/hidden-keywords';
	import { aiFilled } from '$lib/ai-highlight';
	import { createOnetSearch } from '$lib/onet-search';
	import OnetInsertMenu from './OnetInsertMenu.svelte';

	let {
		open = $bindable(),
		data = $bindable(),
		pageCount = null,
		onInserted,
	}: { open: boolean; data: ResumeData; pageCount?: number | null; onInserted: () => void } = $props();

	let query = $state('');
	let results = $state<OnetOccupationRef[]>([]);
	let searching = $state(false);
	let searched = $state(false);
	let occupation = $state<OnetOccupation | null>(null);
	let loading = $state(false);
	let error = $state('');
	let expanded = $state<OnetSectionName | null>('tasks');
	// Key of the item whose insert menu is showing, e.g. "tasks:1234".
	let menuFor = $state<string | null>(null);
	let tailoring = $state(false);
	let tailorError = $state('');
	let tailorNote = $state('');
	let review = $state<{ submitted: ResumeData; suggestions: TailorSuggestion[] } | null>(null);
	let selectedIds = $state<string[]>([]);
	let undo = $state<TailorUndo | null>(null);
	let undoHighlights: string[] = [];
	// Picked in the JobSmith bar while the current occupation still has unapplied suggestions.
	let pendingSwitch = $state<OnetOccupationRef | null>(null);
	let switchNotice = $state<HTMLElement>();
	let reviewHeading = $state<HTMLElement>();
	let tailorButton = $state<HTMLButtonElement>();
	const reviewStale = $derived(review !== null && !sameRevision(review.submitted, data));
	const undoStale = $derived(undo !== null && !sameRevision(undo.after, data));
	let keywordInput = $state('');
	let keywordError = $state('');
	let tailorController: AbortController | null = null;
	let tailorRequest = 0;
	let loadRequest = 0;
	let searchTimer: ReturnType<typeof setTimeout> | undefined;
	let drawer = $state<HTMLElement>();
	let searchInput = $state<HTMLInputElement>();

	const GENERIC_ERROR = "Can't reach O*NET. Check your connection and retry.";
	const search = createOnetSearch(
		async (keyword, signal) => {
			const res = await fetch(`/api/onet/search?keyword=${encodeURIComponent(keyword)}`, { signal });
			if (!res.ok) throw new Error(await readError(res));
			return (await res.json()).occupations;
		},
		(state) => {
			results = state.results;
			searching = state.searching;
			searched = state.searched;
			error = state.error;
		},
		GENERIC_ERROR,
	);

	onDestroy(() => {
		clearTimeout(searchTimer);
		search.invalidate();
		abandonPendingTailor();
	});

	$effect(() => {
		if (!open) return;
		const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
		return () => opener?.focus();
	});

	$effect(() => {
		if (!open) return;
		const showingOccupation = occupation !== null;
		void tick().then(() => (switchNotice ?? (showingOccupation ? drawer : (searchInput ?? drawer)))?.focus());
	});

	async function readError(res: Response): Promise<string> {
		try {
			const body = await res.json();
			return body?.error?.message ?? GENERIC_ERROR;
		} catch {
			return GENERIC_ERROR;
		}
	}

	function onQueryInput() {
		clearTimeout(searchTimer);
		search.invalidate();
		const keyword = query;
		if (keyword.trim()) searchTimer = setTimeout(() => void search.run(keyword), 300);
	}

	async function load(ref: OnetOccupationRef) {
		clearTimeout(searchTimer);
		search.invalidate();
		onetStore.select(ref);
		onetStore.saveToStorage();
		results = [];
		query = '';
		searched = false;
		loading = true;
		error = '';
		occupation = null;
		const requestId = ++loadRequest;
		try {
			const res = await fetch(`/api/onet/occupation/${encodeURIComponent(ref.code)}`);
			if (requestId !== loadRequest) return;
			if (!res.ok) {
				const message = await readError(res);
				if (requestId !== loadRequest) return;
				error = message;
			} else {
				const body = await res.json();
				if (requestId !== loadRequest) return;
				occupation = body.occupation;
			}
		} catch {
			if (requestId !== loadRequest) return;
			error = GENERIC_ERROR;
		} finally {
			if (requestId === loadRequest) loading = false;
		}
	}

	function abandonPendingTailor() {
		tailorController?.abort();
		tailorController = null;
		tailorRequest++;
		tailoring = false;
	}

	function changeOccupation() {
		pendingSwitch = null;
		review = null;
		selectedIds = [];
		occupation = null;
		error = '';
		tailorError = '';
		tailorNote = '';
		abandonPendingTailor();
		onetStore.clear();
		onetStore.saveToStorage();
	}

	function switchOccupation(ref: OnetOccupationRef) {
		changeOccupation();
		void load(ref);
	}

	/** Opens the drawer for an occupation picked elsewhere on the page. */
	export function openFor(ref: OnetOccupationRef) {
		open = true;
		const outcome = pickOutcome(occupation?.code, ref.code, review !== null);
		if (outcome === 'ask') {
			pendingSwitch = ref;
		} else if (outcome === 'switch') {
			switchOccupation(ref);
		} else {
			// Restoring a backup can change the stored occupation while this one is still loaded.
			onetStore.select(ref);
			onetStore.saveToStorage();
		}
	}

	function keepOccupation() {
		pendingSwitch = null;
		(reviewHeading ?? drawer)?.focus();
	}

	// Reload the occupation the user picked in a previous session. The edge cache
	// makes this cheap, which is why the payload itself is never persisted.
	$effect(() => {
		if (!open || occupation || loading || error) return;
		const saved = $onetStore;
		if (saved) load(saved);
	});

	function applyPaths(paths: (string | null)[]) {
		const kept = paths.filter((p): p is string => p !== null);
		for (const path of kept) aiFilled.add(path);
		if (kept.length > 0) onInserted();
		menuFor = null;
	}

	function insertBullet(kind: 'experience' | 'project' | 'education' | 'leadership', id: string, text: string) {
		const result = appendBullet(data, kind, id, text);
		data = result.data;
		applyPaths([result.path]);
	}

	function insertSkill(categoryId: string, name: string) {
		const result = appendSkill(data, categoryId, name);
		data = result.data;
		applyPaths([result.path]);
	}

	function insertNewSkillCategory(category: string, name: string) {
		const result = appendSkillToNewCategory(data, category, name);
		data = result.data;
		applyPaths(result.paths);
	}

	function setHiddenKeywordsEnabled(enabled: boolean) {
		data = { ...data, hiddenKeywords: { ...data.hiddenKeywords, enabled } };
	}

	function addManualKeyword() {
		const { keywords, error } = tryAddHiddenKeyword(data.hiddenKeywords.keywords, keywordInput);
		keywordError = error;
		if (error) return;
		data = { ...data, hiddenKeywords: { ...data.hiddenKeywords, keywords } };
		keywordInput = '';
	}

	function removeKeyword(keyword: string) {
		data = {
			...data,
			hiddenKeywords: {
				...data.hiddenKeywords,
				keywords: data.hiddenKeywords.keywords.filter((item) => item !== keyword),
			},
		};
	}

	// The AI response is staged in memory. Only Apply selected changes the resume.
	async function autoTailor() {
		if (!occupation || tailoring || review) return;
		tailoring = true;
		tailorError = '';
		tailorNote = '';
		const submitted: ResumeData = JSON.parse(JSON.stringify(data));
		const controller = new AbortController();
		tailorController = controller;
		const requestId = ++tailorRequest;
		try {
			const res = await fetch('/api/onet/tailor', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					resume: withoutHiddenKeywords(submitted),
					code: occupation.code,
					pageCount,
					...(data.hiddenKeywords.enabled ? { keywords: true } : {}),
				}),
				signal: controller.signal,
			});
			if (requestId !== tailorRequest) return;
			if (!res.ok) {
				tailorError = await readError(res);
				return;
			}

			const edits: TailorEdit[] = (await res.json()).edits ?? [];
			if (requestId !== tailorRequest) return;

			const result = stageTailorReview(submitted, data, edits);
			if (result.stale) {
				tailorError = 'Your resume changed while tailoring was running. Review your edits, then try again.';
				return;
			}
			if (result.suggestions.length === 0) {
				tailorNote = 'No changes. Your resume already covers these suggestions, or no supported changes were found.';
				return;
			}
			review = { submitted, suggestions: result.suggestions };
			selectedIds = result.suggestions.map((suggestion) => suggestion.id);
			await tick();
			reviewHeading?.focus();
		} catch {
			if (controller.signal.aborted) return;
			tailorError = GENERIC_ERROR;
		} finally {
			if (tailorController === controller) tailorController = null;
			if (requestId === tailorRequest) tailoring = false;
		}
	}

	function discardReview() {
		review = null;
		selectedIds = [];
		tailorNote = 'Suggestions discarded. Your resume was not changed.';
		void tick().then(() => tailorButton?.focus());
	}

	function applySelected() {
		if (!review || selectedIds.length === 0) return;
		const result = applyTailorReview(review.submitted, data, review.suggestions, selectedIds);
		if (result.stale) {
			tailorError = 'Your resume changed. Discard these suggestions and request a new batch.';
			return;
		}
		undoHighlights = [...aiFilled];
		undo = result.undo;
		data = result.data;
		// Removals can shift indexed highlights, so start a fresh highlight set.
		aiFilled.clear();
		for (const path of result.paths) aiFilled.add(path);
		if (result.applied > 0) {
			onInserted();
			pageview({ route: '/event/tailoring-applied', path: '/event/tailoring-applied' });
		}
		review = null;
		selectedIds = [];
		tailorNote = `${result.applied} ${result.applied === 1 ? 'suggestion applied' : 'suggestions applied'}.`;
		void tick().then(() => tailorButton?.focus());
	}

	function undoApplied() {
		if (!undo) return;
		const result = undoTailorReview(data, undo);
		if (result.stale) {
			tailorError = 'Your resume changed after applying suggestions. Undo is no longer available.';
			return;
		}
		data = result.data;
		undo = null;
		aiFilled.clear();
		for (const path of undoHighlights) aiFilled.add(path);
		onInserted();
		tailorNote = 'Tailoring changes undone.';
		void tick().then(() => tailorButton?.focus());
	}

	function toggleSuggestion(id: string, checked: boolean) {
		selectedIds = checked ? [...selectedIds, id] : selectedIds.filter((selected) => selected !== id);
	}

	function toggleMenu(key: string) {
		menuFor = menuFor === key ? null : key;
	}

	function toggleSection(name: OnetSectionName) {
		expanded = expanded === name ? null : name;
		menuFor = null;
	}

	function close() {
		clearTimeout(searchTimer);
		search.invalidate();
		open = false;
		menuFor = null;
		pendingSwitch = null;
		// Clear the error so reopening retries. The auto-load effect below bails
		// while `error` is set, so a stale one would wedge the drawer shut.
		error = '';
	}

	function onKeydown(e: KeyboardEvent) {
		if (e.key === 'Escape') {
			e.preventDefault();
			close();
			return;
		}
		trapDialogTab(e, drawer);
	}

	// Bullet-shaped sections (tasks, work activities) go into experience or
	// projects; everything else goes into a skills category.
	let bulletDests = $derived(bulletTargets(data));
	let skillDests = $derived(skillTargets(data));

	function sectionCount(occ: OnetOccupation, name: OnetSectionName): number {
		if (name === 'technologySkills') return occ.technologySkills.reduce((n, c) => n + c.examples.length, 0);
		return (occ[name] as unknown[]).length;
	}

	const SECTION_ORDER: OnetSectionName[] = [
		'tasks',
		'technologySkills',
		'detailedWorkActivities',
		'skills',
		'knowledge',
		'abilities',
	];
</script>

{#if open}
	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
	<div class="fixed inset-0 z-40 bg-black/30" transition:fade={{ duration: 150 }} onclick={close}></div>

	<div
		bind:this={drawer}
		class="fixed right-0 top-0 z-50 flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
		transition:fly={{ x: 400, duration: 200 }}
		role="dialog"
		aria-modal="true"
		aria-labelledby="tailor-dialog-title"
		tabindex="-1"
		onkeydown={onKeydown}
	>
		<div class="flex items-center justify-between border-b border-gray-200 px-4 py-3">
			<h2 id="tailor-dialog-title" class="text-lg font-semibold">Tailor to a job</h2>
			<button class="secondary px-2 py-1 text-sm" onclick={close}>Close</button>
		</div>

		<div class="flex-1 overflow-y-auto px-4 py-4">
			{#if !occupation}
				<label for="onet-search">Search O*NET occupations</label>
				<input
					bind:this={searchInput}
					id="onet-search"
					type="text"
					bind:value={query}
					oninput={onQueryInput}
					placeholder="software developer, nurse, electrician..."
				/>

				{#if searching}
					<p class="mt-3 text-sm text-gray-500">Searching...</p>
				{:else if error}
					<p class="mt-3 rounded border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
				{:else if results.length > 0}
					<ul class="mt-3 space-y-1">
						{#each results as ref (ref.code)}
							<li>
								<button
									class="w-full rounded border border-gray-200 bg-white px-3 py-2 text-left text-sm font-normal hover:border-blue-300 hover:bg-blue-50"
									onclick={() => load(ref)}
								>
									<span class="font-medium">{ref.title}</span>
									{#if ref.brightOutlook}
										<span class="ml-2 rounded bg-yellow-100 px-1.5 py-0.5 text-xs text-yellow-800">Bright outlook</span>
									{/if}
									<span class="mt-0.5 block text-xs text-gray-500">{ref.code}</span>
								</button>
							</li>
						{/each}
					</ul>
				{:else if searched}
					<p class="mt-3 text-sm text-gray-500">No occupations matched that search.</p>
				{:else}
					<p class="mt-3 text-sm text-gray-500">Search for the job you're applying to.</p>
				{/if}
			{:else}
				{#if pendingSwitch}
					{@const picked = pendingSwitch}
					<div class="mb-4 rounded border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
						<p bind:this={switchNotice} tabindex="-1">
							{#if review}
								You have suggestions for <strong>{occupation.title}</strong> that are not applied yet. Switching to
								<strong>{picked.title}</strong> discards them.
							{:else}
								Switch from <strong>{occupation.title}</strong> to <strong>{picked.title}</strong>?
							{/if}
						</p>
						<div class="mt-2 flex flex-wrap gap-2">
							<button class="secondary text-xs" onclick={keepOccupation}>Keep current job</button>
							<button class="secondary text-xs" onclick={() => switchOccupation(picked)}>
								{review ? 'Discard and switch' : 'Switch'}
							</button>
						</div>
					</div>
				{/if}
				<div class="mb-4 flex items-start justify-between gap-2">
					<div class="min-w-0">
						<p class="text-xs text-gray-500">Tailoring for</p>
						<h3 class="font-semibold">{occupation.title}</h3>
						<details class="mt-1 text-xs text-gray-600">
							<summary class="cursor-pointer text-gray-500 hover:text-gray-800">About this job</summary>
							<p class="mt-1">{occupation.description}</p>
						</details>
					</div>
					<button class="secondary shrink-0 px-2 py-1 text-xs" onclick={changeOccupation}>Change job</button>
				</div>

				<section class="mb-5 rounded-lg border border-blue-200 bg-blue-50 p-3">
					<h4 class="text-sm font-semibold text-blue-950">Let AI do it</h4>
					<p class="mt-0.5 text-xs text-blue-900">
						AI suggests changes for this job. Review before and after text, then apply only the suggestions you choose.
					</p>
					<label class="mt-3 flex items-center gap-2 text-sm text-blue-950">
						<input
							type="checkbox"
							checked={data.hiddenKeywords.enabled}
							onchange={(event) => setHiddenKeywordsEnabled(event.currentTarget.checked)}
						/>
						Add hidden keywords
					</label>
					<p class="mt-1 text-xs text-blue-900">
						Adds keywords your resume already supports in invisible text for applicant tracking systems. Some systems
						show recruiters the extracted text or flag hidden text.
					</p>
					{#if data.hiddenKeywords.enabled}
						<div class="mt-2 flex flex-wrap gap-1">
							{#each data.hiddenKeywords.keywords as keyword (keyword)}
								<span class="inline-flex items-center gap-1 rounded bg-white px-2 py-1 text-xs text-blue-950">
									{keyword}
									<button
										type="button"
										class="px-1"
										aria-label={`Remove keyword ${keyword}`}
										onclick={() => removeKeyword(keyword)}>×</button
									>
								</span>
							{/each}
						</div>
						<label for="hidden-keyword-input" class="mt-2 block text-xs font-medium text-blue-950"
							>Add a hidden keyword</label
						>
						<input
							id="hidden-keyword-input"
							type="text"
							bind:value={keywordInput}
							oninput={() => (keywordError = '')}
							onkeydown={(event) => {
								if (event.key === 'Enter') {
									event.preventDefault();
									addManualKeyword();
								}
							}}
						/>
						{#if keywordError}
							<p class="mt-1 text-xs text-red-700" role="alert">{keywordError}</p>
						{/if}
						<p class="mt-1 text-xs text-blue-900">{data.hiddenKeywords.keywords.length} / {MAX_HIDDEN_KEYWORDS}</p>
					{/if}
					<button
						bind:this={tailorButton}
						class="primary mt-2 w-full text-sm disabled:opacity-60"
						onclick={autoTailor}
						disabled={tailoring || review !== null}
					>
						{tailoring ? 'Finding suggestions...' : 'Suggest resume changes'}
					</button>
					{#if review}
						<section aria-labelledby="tailor-review-title" class="mt-3 rounded border border-blue-200 bg-white p-3">
							<h4 bind:this={reviewHeading} id="tailor-review-title" tabindex="-1" class="font-semibold">
								Review suggestions
							</h4>
							<p class="mt-1 text-xs text-gray-600">
								Your resume has not changed. Checked suggestions will be applied together. Uncheck a suggestion to
								reject it.
							</p>
							{#if reviewStale}
								<p role="alert" class="mt-2 text-sm text-red-700">
									Your resume changed. Discard this batch and request new suggestions.
								</p>
							{/if}
							<div class="my-2 flex gap-2">
								<button
									class="secondary text-xs"
									onclick={() => (selectedIds = review!.suggestions.map((item) => item.id))}>Select all</button
								>
								<button class="secondary text-xs" onclick={() => (selectedIds = [])}>Reject all</button>
							</div>
							<ul class="space-y-3">
								{#each review.suggestions as suggestion (suggestion.id)}
									<li class="rounded border border-gray-200 p-2 text-xs">
										<label class="flex items-start gap-2 font-semibold">
											<input
												type="checkbox"
												checked={selectedIds.includes(suggestion.id)}
												onchange={(event) => toggleSuggestion(suggestion.id, event.currentTarget.checked)}
											/>
											<span>{suggestion.label}: {suggestion.location}</span>
										</label>
										<dl class="mt-2 space-y-1 break-words">
											<dt class="font-semibold">Before</dt>
											<dd class="whitespace-pre-wrap">{suggestion.before || '(empty)'}</dd>
											<dt class="font-semibold">After</dt>
											<dd class="whitespace-pre-wrap">{suggestion.after || '(removed)'}</dd>
										</dl>
									</li>
								{/each}
							</ul>
							<p class="mt-2 text-xs" aria-live="polite">
								{selectedIds.length} of {review.suggestions.length} selected
							</p>
							<div class="mt-2 flex flex-wrap gap-2">
								<button
									class="primary text-sm disabled:opacity-60"
									disabled={reviewStale || selectedIds.length === 0}
									onclick={applySelected}>Apply selected</button
								>
								<button class="secondary text-sm" onclick={discardReview}>Discard batch</button>
							</div>
						</section>
					{/if}
					{#if undo}
						<button
							class="secondary mt-2 text-sm disabled:opacity-60"
							disabled={undoStale || review !== null || tailoring}
							onclick={undoApplied}>Undo tailoring changes</button
						>
						{#if undoStale}<p class="mt-1 text-xs text-gray-600">
								Undo unavailable because your resume changed after applying suggestions.
							</p>{/if}
					{/if}
					{#if tailorNote}
						<p role="status" class="mt-2 rounded border border-blue-200 bg-white px-3 py-2 text-xs text-gray-700">
							{tailorNote}
						</p>
					{/if}
					{#if tailorError}
						<p class="mt-2 rounded border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-700">{tailorError}</p>
					{/if}
				</section>

				<h4 class="text-sm font-semibold text-gray-900">Or add items yourself</h4>
				<p class="mb-2 text-xs text-gray-500">Open a list and choose Add to copy an item into your resume.</p>

				{#each SECTION_ORDER as name (name)}
					{@const unavailable = occupation.unavailable.includes(name)}
					<div class="mb-2 rounded border border-gray-200">
						<button
							class="flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-medium hover:bg-gray-50"
							onclick={() => toggleSection(name)}
							disabled={unavailable}
							aria-expanded={expanded === name}
						>
							<svg
								class="h-4 w-4 shrink-0 text-gray-400 transition-transform {expanded === name ? 'rotate-90' : ''}"
								fill="none"
								stroke="currentColor"
								viewBox="0 0 24 24"
								aria-hidden="true"
								><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path></svg
							>
							<span class="flex-1" class:text-gray-400={unavailable}>{onetSectionLabels[name]}</span>
							<span class="text-xs font-normal text-gray-500">
								{unavailable ? 'No data' : `${sectionCount(occupation, name)} items`}
							</span>
						</button>

						{#if expanded === name && !unavailable}
							<div class="space-y-2 border-t border-gray-200 px-3 py-2">
								{#if name === 'tasks' || name === 'detailedWorkActivities'}
									{#each occupation[name] as item (item.id)}
										{@const key = `${name}:${item.id}`}
										<div>
											<div class="flex items-start gap-2">
												<p class="flex-1 text-sm text-gray-700">{item.text}</p>
												<button
													class="secondary shrink-0 px-2 py-0.5 text-xs"
													onclick={() => toggleMenu(key)}
													aria-expanded={menuFor === key}
													title="Add this to your resume">{menuFor === key ? 'Cancel' : 'Add'}</button
												>
											</div>
											{#if menuFor === key}
												<OnetInsertMenu
													heading="Add as a bullet point to:"
													targets={bulletDests}
													emptyMessage="Add an experience or project on the Experience or Projects tab first, then come back."
													onPick={(id) => {
														const target = bulletDests.find((t) => t.id === id)!;
														insertBullet(target.kind, id, item.text);
													}}
												/>
											{/if}
										</div>
									{/each}
								{:else if name === 'technologySkills'}
									{#each occupation.technologySkills as category (category.category)}
										<div>
											<p class="text-xs font-medium text-gray-500">{category.category}</p>
											<div class="mt-1 space-y-1">
												{#each category.examples as example (example.name)}
													{@const key = `tech:${category.category}:${example.name}`}
													<div>
														<div class="flex items-center gap-2">
															<p class="flex-1 text-sm text-gray-700">
																{example.name}
																{#if example.hot}
																	<span class="ml-1 rounded bg-orange-100 px-1 py-0.5 text-xs text-orange-800"
																		>In demand</span
																	>
																{/if}
															</p>
															<button
																class="secondary shrink-0 px-2 py-0.5 text-xs"
																onclick={() => toggleMenu(key)}
																aria-expanded={menuFor === key}
																title="Add this to your resume">{menuFor === key ? 'Cancel' : 'Add'}</button
															>
														</div>
														{#if menuFor === key}
															<OnetInsertMenu
																heading="Add to skill category:"
																targets={skillDests}
																allowNew
																onPick={(id) => insertSkill(id, example.name)}
																onCreate={(cat) => insertNewSkillCategory(cat, example.name)}
															/>
														{/if}
													</div>
												{/each}
											</div>
										</div>
									{/each}
								{:else}
									{#each occupation[name] as element (element.id)}
										{@const key = `${name}:${element.id}`}
										<div>
											<div class="flex items-start gap-2">
												<div class="flex-1">
													<p class="text-sm font-medium text-gray-700">{element.name}</p>
													<p class="text-xs text-gray-500">{element.description}</p>
												</div>
												<button
													class="secondary shrink-0 px-2 py-0.5 text-xs"
													onclick={() => toggleMenu(key)}
													aria-expanded={menuFor === key}
													title="Add this to your resume">{menuFor === key ? 'Cancel' : 'Add'}</button
												>
											</div>
											{#if menuFor === key}
												<OnetInsertMenu
													heading="Add to skill category:"
													targets={skillDests}
													allowNew
													onPick={(id) => insertSkill(id, element.name)}
													onCreate={(cat) => insertNewSkillCategory(cat, element.name)}
												/>
											{/if}
										</div>
									{/each}
								{/if}
							</div>
						{/if}
					</div>
				{/each}
			{/if}

			{#if loading}
				<p class="mt-3 text-sm text-gray-500">Loading occupation data...</p>
			{/if}
			{#if error && occupation}
				<p class="mt-3 rounded border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
			{/if}
		</div>

		<p class="border-t border-gray-200 px-4 py-2 text-xs text-gray-500">
			Data from
			<a
				href="https://services.onetcenter.org/"
				target="_blank"
				rel="noopener noreferrer"
				class="underline hover:text-gray-700">O*NET Web Services</a
			>
			(USDOL/ETA), CC BY 4.0.
		</p>
	</div>
{/if}
