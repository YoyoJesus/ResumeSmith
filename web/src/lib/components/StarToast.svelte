<script lang="ts">
	import { fly } from 'svelte/transition';
	import { STAR_PROMPT_REPO_URL } from '$lib/star-prompt';

	let { open = $bindable(false) }: { open: boolean } = $props();
</script>

{#if open}
	<div
		role="status"
		aria-live="polite"
		transition:fly={{ y: -12, duration: 200 }}
		class="fixed top-18 right-4 left-4 z-50 flex items-start gap-3 rounded-lg border border-gray-200 bg-white p-4 text-sm shadow-lg sm:left-auto sm:w-80"
	>
		<svg aria-hidden="true" viewBox="0 0 16 16" class="mt-0.5 size-5 shrink-0 text-amber-500" fill="currentColor">
			<path
				d="M8 .25a.75.75 0 0 1 .673.418l1.882 3.815 4.21.612a.75.75 0 0 1 .416 1.279l-3.046 2.97.719 4.192a.75.75 0 0 1-1.088.791L8 12.347l-3.766 1.98a.75.75 0 0 1-1.088-.79l.72-4.194L.818 6.374a.75.75 0 0 1 .416-1.28l4.21-.611L7.327.668A.75.75 0 0 1 8 .25Z"
			/>
		</svg>
		<div class="min-w-0 flex-1">
			<p class="font-medium text-gray-900">Finding ResumeSmith useful?</p>
			<p class="mt-0.5 text-gray-600">A star on GitHub helps other people find the project.</p>
			<a
				href={STAR_PROMPT_REPO_URL}
				target="_blank"
				rel="noopener noreferrer"
				onclick={() => (open = false)}
				class="mt-2 inline-flex items-center gap-1.5 rounded-full border border-blue-200 px-2.5 py-1 font-medium text-blue-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
			>
				Star on GitHub
			</a>
		</div>
		<button
			type="button"
			aria-label="Dismiss"
			onclick={() => (open = false)}
			class="-mt-1 -mr-1 rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700 focus-visible:outline-2 focus-visible:outline-blue-600"
		>
			<svg aria-hidden="true" viewBox="0 0 16 16" class="size-4" fill="currentColor">
				<path
					d="M3.72 3.72a.75.75 0 0 1 1.06 0L8 6.94l3.22-3.22a.75.75 0 1 1 1.06 1.06L9.06 8l3.22 3.22a.75.75 0 1 1-1.06 1.06L8 9.06l-3.22 3.22a.75.75 0 0 1-1.06-1.06L6.94 8 3.72 4.78a.75.75 0 0 1 0-1.06Z"
				/>
			</svg>
		</button>
	</div>
{/if}
