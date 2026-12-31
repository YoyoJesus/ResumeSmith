<script lang="ts">
	import '../app.css';
	let { children } = $props();
</script>

<svelte:head>
	<meta name="application-name" content="ResumeSmith" />
</svelte:head>

{@render children()}
