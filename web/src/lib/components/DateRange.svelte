<script lang="ts">
	import { aiFilled, clearHighlight } from '$lib/ai-highlight';
	import MonthField from './MonthField.svelte';

	let {
		startDate = $bindable(),
		endDate = $bindable(),
		isPresent = $bindable(),
		path = '',
		endLabel = 'End Date',
		presentLabel = 'Currently active',
	}: {
		startDate: string;
		endDate: string;
		isPresent: boolean;
		path?: string;
		endLabel?: string;
		presentLabel?: string;
	} = $props();
	const uid = $props.id();
</script>

<div>
	<label for={`${uid}-start-date`}>Start Date</label>
	<MonthField
		id={`${uid}-start-date`}
		label="Start Date"
		bind:value={startDate}
		highlighted={aiFilled.has(`${path}.startDate`)}
		oninput={() => clearHighlight(`${path}.startDate`)}
	/>
</div>
<div>
	<label for={`${uid}-end-date`}>{endLabel}</label>
	<MonthField
		id={`${uid}-end-date`}
		label={endLabel}
		bind:value={endDate}
		disabled={isPresent}
		highlighted={aiFilled.has(`${path}.endDate`)}
		oninput={() => clearHighlight(`${path}.endDate`)}
	/>
	<label class="editor-check mt-1">
		<input type="checkbox" bind:checked={isPresent} />
		<span>{presentLabel}</span>
	</label>
</div>
