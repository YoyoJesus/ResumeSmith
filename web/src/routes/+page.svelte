<script module lang="ts">
	import { browser } from '$app/environment';
	import { initCompiler } from '$lib/pdf-compiler';

	// Starts the large downloads as soon as this code runs instead of after hydration.
	if (browser) initCompiler().catch(console.error);
</script>

<script lang="ts">
	import { onMount } from 'svelte';
	import { pageview } from '@vercel/analytics';
	import {
		AppHeader,
		ConfirmDialog,
		hasSeenStarPrompt,
		markStarPromptSeen,
		MobileWarning,
		PreviewPanel,
		removeOwnedStorageKeys,
		SegmentedControl,
		StarToast,
		TabBar,
		TwoPanelShell,
		type EditorTab,
		type MenuGroup,
	} from 'smithui';
	import { resumeStore } from '$lib/store';
	import { onetStore } from '$lib/onet-store';
	import { footerStore } from '$lib/footer-store';
	import { generateTypstCode, typstDownload } from '$lib/typst-generator';
	import { downloadBlob } from '$lib/browser-download';
	import { copyResumeText, serializeResumeText } from '$lib/resume-text';
	import {
		compileToPdf,
		compileToPreview,
		downloadPdf,
		setDocumentFonts,
		type CompiledPreview,
	} from '$lib/pdf-compiler';
	import type { DocumentType, ResumeData } from '$lib/types';
	import { defaultResumeData, documentTypeOptions } from '$lib/types';
	import { estimateOverOnePage, withDocumentType } from '$lib/resume-utils';
	import { customTemplateStores, type CustomTemplate } from '$lib/template-store';
	import { createPreviewScheduler } from '$lib/preview-scheduler';
	import { bibliographyStore } from '$lib/bibliography-store';
	import { compileErrorMessage } from '$lib/bibliography';
	import { resetHighlights } from '$lib/ai-highlight';
	import type { ResumeBackup } from '$lib/resume-backup';
	import { jobIdFromHash } from '$lib/jobsmith';
	import { OWNED_LOCAL_STORAGE_KEYS, OWNED_SESSION_STORAGE_KEYS } from '$lib/clear-browser-data';
	import { isResumeMostlyFilled, STAR_PROMPT_STORAGE_KEY } from '$lib/star-prompt';

	import PageMeta from '$lib/components/PageMeta.svelte';
	import AboutSection from '$lib/components/AboutSection.svelte';
	import BackupModal from '$lib/components/BackupModal.svelte';
	import JobSmithBar from '$lib/components/JobSmithBar.svelte';
	import UploadModal from '$lib/components/UploadModal.svelte';
	import TemplateModal from '$lib/components/TemplateModal.svelte';
	import OnetDrawer from '$lib/components/OnetDrawer.svelte';
	import AppFooter from '$lib/components/AppFooter.svelte';
	import PersonalForm from '$lib/components/forms/PersonalForm.svelte';
	import ProfileForm from '$lib/components/forms/ProfileForm.svelte';
	import ClearanceForm from '$lib/components/forms/ClearanceForm.svelte';
	import EducationForm from '$lib/components/forms/EducationForm.svelte';
	import ProjectsForm from '$lib/components/forms/ProjectsForm.svelte';
	import ExperienceForm from '$lib/components/forms/ExperienceForm.svelte';
	import LeadershipForm from '$lib/components/forms/LeadershipForm.svelte';
	import SkillsForm from '$lib/components/forms/SkillsForm.svelte';
	import AchievementsForm from '$lib/components/forms/AchievementsForm.svelte';
	import PublicationsForm from '$lib/components/forms/PublicationsForm.svelte';
	import PresentationsForm from '$lib/components/forms/PresentationsForm.svelte';
	import CustomSectionsForm from '$lib/components/forms/CustomSectionsForm.svelte';
	import LayoutForm from '$lib/components/forms/LayoutForm.svelte';
	import FontsForm from '$lib/components/forms/FontsForm.svelte';
	import ColorsForm from '$lib/components/forms/ColorsForm.svelte';

	let data: ResumeData = $state(structuredClone(defaultResumeData));
	// The prerendered page ignores input until saved data is loaded and the controls work.
	let hydrated = $state(false);
	let activeTab = $state('personal');
	let showCode = $state(false);
	let isCompiling = $state(false);
	let compileError = $state<string | null>(null);
	let textExportStatus = $state('');
	let customTemplates = $state<Record<DocumentType, CustomTemplate | null>>({ resume: null, cv: null });
	let customTemplate = $derived(customTemplates[data.documentType]);
	// The bibliography lives in its own store and only ever renders in a CV.
	let bibliography = $derived(data.documentType === 'cv' ? $bibliographyStore : null);
	let typstCode = $derived(generateTypstCode(data, customTemplate?.source, bibliography));
	let preview = $state<CompiledPreview | null>(null);
	let previewError = $state<string | null>(null);
	let isPreviewLoading = $state(false);
	let uploadOpen = $state(false);
	let backupOpen = $state(false);
	let clearDataOpen = $state(false);
	let templateOpen = $state(false);
	let tailorOpen = $state(false);
	let onetDrawer = $state<OnetDrawer>();
	let menuButton = $state<HTMLButtonElement>();
	let showReviewBanner = $state(false);
	let starToastOpen = $state(false);
	let starPromptSeen = true;
	let skipNextPersistence = false;
	let saveFailed = $state(false);
	let jobId = $state<string | null>(null);
	let estimatedOverOnePage = $derived(data.documentType === 'resume' && estimateOverOnePage(data));
	let compiledPageCount = $derived(preview?.pages.length ?? null);
	let importLabel = $derived(data.documentType === 'cv' ? 'Import CV' : 'Import resume');

	const previewScheduler = createPreviewScheduler(compileToPreview, {
		onInvalidate: () => {
			preview = null;
			isPreviewLoading = true;
		},
		onResult: (compiled) => {
			previewError = null;
			preview = compiled;
		},
		onError: (error) => {
			console.error('SVG preview failed:', error);
			previewError = compileErrorMessage(error);
		},
		onSettled: () => (isPreviewLoading = false),
	});

	$effect(() => {
		// Custom templates set their own fonts, so only the built-in template needs web fonts.
		setDocumentFonts(customTemplate ? [] : [data.fontFamilies.heading, data.fontFamilies.body]);
		previewScheduler.schedule(typstCode);
	});

	onMount(() => {
		resumeStore.loadFromStorage();
		onetStore.loadFromStorage();
		footerStore.loadFromStorage();
		customTemplateStores.resume.loadFromStorage();
		customTemplateStores.cv.loadFromStorage();
		bibliographyStore.loadFromStorage();
		starPromptSeen = hasSeenStarPrompt(starPromptStorage(), STAR_PROMPT_STORAGE_KEY);
		const unsub = resumeStore.subscribe((val) => {
			data = val;
		});
		const unsubTemplates = (['resume', 'cv'] as const).map((documentType) =>
			customTemplateStores[documentType].subscribe((value) => {
				customTemplates[documentType] = value;
			}),
		);
		jobId = jobIdFromHash(location.hash);
		hydrated = true;
		const ignoreRepeatedRemoveKeydown = (event: KeyboardEvent) => {
			if (event.key !== 'Enter' || !event.repeat || !(event.target instanceof Element)) return;
			if (!event.target.closest('button.remove')) return;
			event.preventDefault();
			event.stopImmediatePropagation();
		};
		document.addEventListener('keydown', ignoreRepeatedRemoveKeydown, true);
		return () => {
			document.removeEventListener('keydown', ignoreRepeatedRemoveKeydown, true);
			previewScheduler.dispose();
			unsub();
			unsubTemplates.forEach((unsubscribe) => unsubscribe());
		};
	});

	$effect(() => {
		// Track nested edits even on the reset pass, so saving resumes on the next edit.
		const snapshot = $state.snapshot(data);
		if (skipNextPersistence) {
			skipNextPersistence = false;
			saveFailed = false;
			return;
		}
		resumeStore.set(data);
		saveFailed = !resumeStore.saveToStorage(snapshot);
	});

	// Accessing the storage property itself can throw before the editor is interactive.
	function starPromptStorage() {
		try {
			return window.localStorage;
		} catch {
			return undefined;
		}
	}

	function showStarPrompt() {
		if (starPromptSeen) return;
		starPromptSeen = true;
		markStarPromptSeen(starPromptStorage(), STAR_PROMPT_STORAGE_KEY);
		starToastOpen = true;
	}

	$effect(() => {
		if (isResumeMostlyFilled(data)) showStarPrompt();
	});

	function clearBrowserData(): string | null {
		const unavailable = (keys: readonly string[]): ReturnType<typeof removeOwnedStorageKeys> => ({
			removed: [],
			failed: [...keys],
		});
		let localResult = unavailable(OWNED_LOCAL_STORAGE_KEYS);
		let sessionResult = unavailable(OWNED_SESSION_STORAGE_KEYS);
		try {
			localResult = removeOwnedStorageKeys(window.localStorage, OWNED_LOCAL_STORAGE_KEYS);
		} catch {
			/* Storage access can be blocked by the browser. */
		}
		try {
			sessionResult = removeOwnedStorageKeys(window.sessionStorage, OWNED_SESSION_STORAGE_KEYS);
		} catch {
			/* Storage access can be blocked by the browser. */
		}

		// Cancel validation-backed hydrations and reset all application state even if storage is blocked.
		skipNextPersistence = true;
		resumeStore.reset();
		onetStore.clear();
		customTemplateStores.resume.clear();
		customTemplateStores.cv.clear();
		bibliographyStore.clear();
		footerStore.reset();
		resetHighlights();
		activeTab = 'personal';
		showCode = false;
		showReviewBanner = false;
		textExportStatus = '';
		compileError = null;
		previewError = null;
		tailorOpen = false;
		starToastOpen = false;
		starPromptSeen = false;

		const failed = [...localResult.failed, ...sessionResult.failed];
		if (failed.length) {
			return 'The page was reset, but browser storage could not confirm removal of all saved data. Check your browser storage settings and try again.';
		}
		return null;
	}

	async function downloadPdfFile() {
		isCompiling = true;
		compileError = null;
		try {
			const pdfData = await compileToPdf(typstCode);
			downloadPdf(pdfData, `${data.personalInfo.name || 'resume'}.pdf`);
			// Counted as page views because Vercel custom events need a paid plan.
			pageview({ route: '/event/pdf-exported', path: '/event/pdf-exported' });
		} catch (err) {
			console.error('PDF compilation failed:', err);
			compileError = err instanceof Error ? err.message : 'Compilation failed';
		} finally {
			isCompiling = false;
		}
	}

	function downloadTypstFile() {
		const { source, filename } = typstDownload(data, customTemplate?.source, bibliography);
		downloadBlob(new Blob([source], { type: 'text/plain;charset=utf-8' }), filename);
	}

	async function copyTextFile() {
		const copied = await copyResumeText(serializeResumeText(data), navigator.clipboard);
		textExportStatus = copied
			? 'Resume text copied to clipboard.'
			: 'Could not copy resume text. Download .txt is still available.';
	}

	function downloadTextFile() {
		const name = (data.personalInfo.name.trim() || 'resume').replace(/[\\/:*?"<>|]/g, '_');
		downloadBlob(new Blob([serializeResumeText(data)], { type: 'text/plain;charset=utf-8' }), `${name}.txt`);
		textExportStatus = 'Resume text downloaded.';
	}

	function applyBackup(backup: ResumeBackup) {
		resumeStore.set(JSON.parse(JSON.stringify(backup.resume)) as ResumeData);
		if (backup.occupation) onetStore.select(backup.occupation);
		else onetStore.clear();
		resetHighlights();
		showReviewBanner = false;
	}

	function setDocumentType(documentType: DocumentType) {
		// Occupational tailoring does not apply to academic CVs.
		if (documentType === 'cv') tailorOpen = false;
		data = withDocumentType(data, documentType);
	}

	function toggleFooter() {
		footerStore.toggle();
		footerStore.saveToStorage();
	}

	function showAbout() {
		const about = document.getElementById('about');
		about?.focus({ preventScroll: true });
		about?.scrollIntoView();
	}

	const views: { id: 'preview' | 'code'; label: string }[] = [
		{ id: 'preview', label: 'Preview' },
		{ id: 'code', label: 'Code' },
	];

	let menu = $derived<MenuGroup[]>([
		{
			label: 'Document',
			// These are in the bar from xl up.
			class: 'xl:hidden',
			items: [
				{
					label: importLabel,
					hint: 'Fill the form from an existing resume or CV',
					onSelect: () => (uploadOpen = true),
				},
				{
					label: customTemplate ? 'Template: custom' : 'Template',
					hint: 'Change the resume layout',
					onSelect: () => (templateOpen = true),
				},
				...(data.documentType === 'resume'
					? [{ label: 'Tailor to job', hint: 'Match your resume to a job', onSelect: () => (tailorOpen = true) }]
					: []),
			],
		},
		{
			label: 'Other formats',
			items: [
				{
					label: 'Download Typst',
					hint: 'Typst source, or an empty template if there is no content',
					onSelect: downloadTypstFile,
				},
				{ label: 'Copy resume text', hint: 'Readable text for application forms', onSelect: copyTextFile },
				{ label: 'Download .txt', hint: 'The same readable text as a file', onSelect: downloadTextFile },
			],
		},
		{
			label: 'View',
			items: [
				{
					label: $footerStore ? 'Show footer' : 'Hide footer',
					hint: 'Credits, version, and O*NET attribution',
					onSelect: toggleFooter,
				},
				{ label: 'How it works', hint: 'Steps, privacy, formats, and common questions', onSelect: showAbout },
				{ label: 'More free tools', hint: 'Other tools from Toolsmith', href: 'https://www.toolsmith.online/' },
			],
		},
		{
			label: 'Your data',
			items: [
				{
					label: 'Backup / restore',
					hint: 'Download or restore editable resume data',
					onSelect: () => (backupOpen = true),
				},
				{
					label: 'Delete saved data',
					hint: 'Remove saved data from this browser',
					danger: true,
					onSelect: () => (clearDataOpen = true),
				},
			],
		},
	]);

	const tabs: EditorTab[] = [
		{ id: 'personal', label: 'Personal' },
		{ id: 'profile', label: 'Profile' },
		{ id: 'clearance', label: 'Clearance', group: 'more' },
		{ id: 'education', label: 'Education' },
		{ id: 'projects', label: 'Projects' },
		{ id: 'experience', label: 'Experience' },
		{ id: 'leadership', label: 'Leadership', group: 'more' },
		{ id: 'skills', label: 'Skills' },
		{ id: 'achievements', label: 'Achievements', group: 'more' },
		{ id: 'publications', label: 'Publications', group: 'more' },
		{ id: 'presentations', label: 'Presentations', group: 'more' },
		{ id: 'custom', label: 'Custom', group: 'more' },
		{ id: 'layout', label: 'Layout', group: 'appearance' },
		{ id: 'fonts', label: 'Fonts', group: 'appearance' },
		{ id: 'colors', label: 'Colors', group: 'appearance' },
	];
</script>

<PageMeta
	title="Free Resume Builder with PDF Export | ResumeSmith"
	description="Build a resume or academic CV in your browser with a live preview and free PDF export. No account needed. Optional AI import and job tailoring."
/>
<MobileWarning />

<svelte:window onhashchange={() => (jobId = jobIdFromHash(location.hash))} />

{#snippet barButton(label: string, title: string, onclick: () => void, badge = '')}
	<button
		type="button"
		class="px-3! text-sm whitespace-nowrap text-gray-700 hover:bg-gray-100 hover:text-gray-900"
		{title}
		{onclick}
	>
		{label}{#if badge}<span class="sr-only">:</span>
			<span class="ml-1 rounded-full bg-blue-100 px-2 py-0.5 text-xs font-semibold text-blue-800">{badge}</span>{/if}
	</button>
{/snippet}

{#snippet previewPanel()}
	<PreviewPanel
		{showCode}
		{typstCode}
		{preview}
		{previewError}
		{isPreviewLoading}
		documentLabel={data.documentType === 'cv' ? 'CV' : 'Resume'}
	/>
{/snippet}

<div inert={!hydrated}>
	<TwoPanelShell preview={previewPanel}>
		{#snippet header()}
			<AppHeader
				brand="ResumeSmith"
				title="Free resume builder"
				{menu}
				bind:menuButton
				primary={{
					label: isCompiling ? 'Generating...' : 'Download PDF',
					onSelect: downloadPdfFile,
					disabled: isCompiling,
				}}
			>
				{#snippet titleActions()}
					<SegmentedControl
						label="Document type"
						options={documentTypeOptions}
						bind:value={() => data.documentType, setDocumentType}
					/>
				{/snippet}
				{#snippet viewActions()}
					<!-- Below xl these three move into the More menu so the bar stays on one line. -->
					<div class="hidden items-center gap-1 xl:flex">
						{@render barButton(importLabel, 'Fill the form from an existing resume or CV', () => (uploadOpen = true))}
						{@render barButton(
							'Template',
							'Change the resume layout',
							() => (templateOpen = true),
							customTemplate ? 'custom' : '',
						)}
						{#if data.documentType === 'resume'}
							{@render barButton('Tailor to job', 'Match your resume to a job', () => (tailorOpen = true))}
						{/if}
					</div>
					<span class="hidden h-6 w-px bg-gray-200 xl:block" aria-hidden="true"></span>
					<SegmentedControl
						label="Right panel view"
						options={views}
						bind:value={() => (showCode ? 'code' : 'preview'), (view) => (showCode = view === 'code')}
					/>
				{/snippet}
				{#if compileError}
					<div class="mt-3 rounded border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
						{compileError}
					</div>
				{/if}
				<p class="sr-only" role="status" aria-live="polite">{textExportStatus}</p>
				{#if data.documentType === 'cv'}
					{#if compiledPageCount !== null}
						<p class="mt-2 text-sm text-gray-600" aria-live="polite">
							Your CV is {compiledPageCount}
							{compiledPageCount === 1 ? 'page' : 'pages'}.
						</p>
					{/if}
				{:else if compiledPageCount !== null && compiledPageCount > 1}
					<div class="mt-3 rounded border border-yellow-400 bg-yellow-100 px-3 py-2 text-sm text-yellow-800">
						Your resume is {compiledPageCount} pages.
					</div>
				{:else if compiledPageCount === null && estimatedOverOnePage}
					<div class="mt-3 rounded border border-yellow-400 bg-yellow-100 px-3 py-2 text-sm text-yellow-800">
						Your resume may be over one page.
					</div>
				{/if}
			</AppHeader>

			{#if saveFailed}
				<div role="alert" class="sticky top-0 z-20 border-b border-amber-300 bg-amber-50 text-sm text-amber-950">
					<p class="mx-auto max-w-7xl px-4 py-2 sm:px-6 lg:px-8">
						<strong>Changes aren’t being saved to browser storage.</strong>
						Use More → Backup / restore to download your data before leaving this page.
					</p>
				</div>
			{/if}

			{#if jobId}
				{#key jobId}
					<JobSmithBar
						{jobId}
						{data}
						onRestore={applyBackup}
						onTailor={(occupation) => onetDrawer?.openFor(occupation)}
					/>
				{/key}
			{/if}
		{/snippet}

		{#snippet left()}
			{#if showReviewBanner}
				<div
					class="mb-4 flex items-start justify-between gap-2 rounded border border-purple-300 bg-purple-50 px-3 py-2 text-sm text-purple-800"
				>
					<span>Purple fields were filled in automatically. Check them before exporting.</span>
					<button class="secondary text-xs px-2 py-0.5" onclick={() => (showReviewBanner = false)}>Dismiss</button>
				</div>
			{/if}
			<TabBar {tabs} bind:activeTab />

			{#if activeTab === 'personal'}
				<PersonalForm {data} />
			{:else if activeTab === 'profile'}
				<ProfileForm {data} />
			{:else if activeTab === 'clearance'}
				<ClearanceForm {data} />
			{:else if activeTab === 'education'}
				<EducationForm {data} />
			{:else if activeTab === 'projects'}
				<ProjectsForm {data} />
			{:else if activeTab === 'experience'}
				<ExperienceForm {data} />
			{:else if activeTab === 'leadership'}
				<LeadershipForm {data} />
			{:else if activeTab === 'skills'}
				<SkillsForm {data} />
			{:else if activeTab === 'achievements'}
				<AchievementsForm {data} />
			{:else if activeTab === 'publications'}
				<PublicationsForm {data} />
			{:else if activeTab === 'presentations'}
				<PresentationsForm {data} />
			{:else if activeTab === 'custom'}
				<CustomSectionsForm {data} />
			{:else if activeTab === 'layout'}
				<LayoutForm {data} />
			{:else if activeTab === 'fonts'}
				<FontsForm {data} />
			{:else if activeTab === 'colors'}
				<ColorsForm {data} />
			{/if}
		{/snippet}

		{#snippet footer()}
			<AppFooter
				onHide={() => {
					toggleFooter();
					menuButton?.focus();
				}}
			/>
		{/snippet}
	</TwoPanelShell>

	{#if data.documentType === 'resume'}
		<OnetDrawer
			bind:this={onetDrawer}
			bind:open={tailorOpen}
			bind:data
			pageCount={compiledPageCount}
			onInserted={() => (showReviewBanner = true)}
		/>
	{/if}
	<BackupModal bind:open={backupOpen} {data} onRestore={applyBackup} />
	<ConfirmDialog
		bind:open={clearDataOpen}
		title="Delete saved data?"
		confirmLabel="Delete saved data"
		onConfirm={clearBrowserData}
	>
		<p>This permanently deletes data saved in this browser:</p>
		<ul class="list-disc space-y-1 pl-5">
			<li>resume and CV data</li>
			<li>saved occupation</li>
			<li>CV bibliography</li>
			<li>session custom templates for resumes and CVs</li>
		</ul>
		<p>Download a backup first if you may want to restore your resume and occupation.</p>
	</ConfirmDialog>
	<UploadModal
		bind:open={uploadOpen}
		documentType={data.documentType}
		onApplied={() => {
			showReviewBanner = true;
			showStarPrompt();
			pageview({ route: '/event/import-completed', path: '/event/import-completed' });
		}}
	/>
	<TemplateModal bind:open={templateOpen} {data} currentTemplate={customTemplate} />
	<StarToast bind:open={starToastOpen} title="ResumeSmith" repoUrl="https://github.com/YoyoJesus/ResumeSmith" />
</div>

<AboutSection />
