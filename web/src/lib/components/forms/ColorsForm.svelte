<script lang="ts">
	import { ColorField } from 'smithui';
	import type { ColorSettings, ResumeData } from '$lib/types';
	import { defaultResumeData } from '$lib/types';

	let { data }: { data: ResumeData } = $props();

	const COLORS: { key: keyof ColorSettings; label: string; hint: string }[] = [
		{ key: 'headColor', label: 'Header Color', hint: 'Your name' },
		{ key: 'textColor', label: 'Text Color', hint: 'Body text' },
		{ key: 'accentColor', label: 'Accent Color', hint: 'Section headings and rules' },
		{ key: 'linkColor', label: 'Link Color', hint: 'Email and web links' },
	];

	function resetColorSettings() {
		data.colors = { ...defaultResumeData.colors };
	}
</script>

<div class="editor-form">
	<div class="editor-heading">
		<h2>Color Settings</h2>
		<button type="button" class="editor-action" onclick={resetColorSettings}>Reset to Default</button>
	</div>
	<div class="editor-card">
		{#each COLORS as color (color.key)}
			<ColorField label={color.label} hint={color.hint} bind:value={data.colors[color.key]} />
		{/each}
	</div>
</div>
