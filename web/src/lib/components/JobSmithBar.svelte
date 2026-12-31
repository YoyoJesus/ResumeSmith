<script lang="ts">
	import { onMount } from 'svelte';
	import BackupModal from '$lib/components/BackupModal.svelte';
	import { connectJobSmith, JOBSMITH_BRIDGE_URL, type LinkedJob } from '$lib/jobsmith';
	import { onetStore } from '$lib/onet-store';
	import { backupFilename, createBackup, parseBackup, type ResumeBackup } from '$lib/resume-backup';
	import type { ResumeData } from '$lib/types';

	let { jobId, data, onRestore }: { jobId: string; data: ResumeData; onRestore: (backup: ResumeBackup) => void } =
		$props();
	let frame: HTMLIFrameElement;
	let bridge: ReturnType<typeof connectJobSmith>;
	let job = $state.raw<LinkedJob | null>(null);
	let busy = $state(true);
	let status = $state('Looking for the linked JobSmith job...');
	let error = $state('');
	let offer = $state.raw<ResumeBackup | null>(null);
	let confirmOpen = $state(false);
	let jobName = $derived(job && ([job.role, job.company].filter(Boolean).join(' at ') || 'Untitled job'));

	onMount(() => {
		bridge = connectJobSmith(jobId, frame.contentWindow!);
		void run('', async () => {
			job = await bridge.load();
			return '';
		});
		return () => bridge.close();
	});

	async function run(progress: string, action: () => Promise<string>) {
		busy = true;
		if (progress) status = progress;
		error = '';
		try {
			status = await action();
		} catch (cause) {
			status = '';
			error = cause instanceof Error ? cause.message : 'Could not reach JobSmith.';
		} finally {
			busy = false;
		}
	}

	function load() {
		if (busy) return;
		void run('Loading from JobSmith...', async () => {
			// Ask again, because the job may have changed since this page opened.
			job = await bridge.load();
			if (!job.resume) return 'This job has no resume yet.';
			offer = parseBackup(job.resume.content);
			confirmOpen = true;
			return '';
		});
	}

	function save() {
		if (busy) return;
		void run('Saving to JobSmith...', async () => {
			const name = backupFilename();
			const content = createBackup(data, $onetStore);
			await bridge.save(name, content);
			if (job) job = { ...job, resume: { name, content } };
			return 'Resume saved to the job.';
		});
	}
</script>

<iframe bind:this={frame} src={JOBSMITH_BRIDGE_URL} title="JobSmith connection" hidden></iframe>

<section aria-label="Linked JobSmith job" class="border-b border-blue-200 bg-blue-50 text-sm text-blue-950">
	<div class="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2 sm:px-6 lg:px-8">
		<div class="min-w-0 flex-1 basis-64 wrap-anywhere">
			{#if jobName}
				<p>JobSmith job: <strong>{jobName}</strong></p>
				{#if job?.resume}<p class="text-xs text-blue-900">Saving replaces the resume attached to this job.</p>{/if}
			{/if}
			<p role="status">{status}</p>
			{#if error}
				<p role="alert" class="text-red-700">
					{error} To move a resume as a file, use More → Backup / restore.
				</p>
			{/if}
		</div>
		{#if job}
			<!-- aria-disabled keeps focus on the button while JobSmith answers. -->
			<div class="flex flex-wrap gap-2">
				<button class="secondary aria-disabled:opacity-60" aria-disabled={busy} onclick={load}>Load from job</button>
				<button class="primary aria-disabled:opacity-60" aria-disabled={busy} onclick={save}>Save to job</button>
			</div>
		{/if}
	</div>
</section>

<BackupModal
	bind:open={confirmOpen}
	{data}
	{offer}
	onRestore={(backup) => {
		onRestore(backup);
		status = 'Resume loaded from the job.';
	}}
/>
