<script lang="ts">
	let { path = '', title, description }: { path?: string; title: string; description: string } = $props();

	const site = 'https://resume.toolsmith.online/';
	const image = `${site}og-image.png`;
	let url = $derived(site + path);

	// Describes the app itself, so only the home page carries it.
	let structuredData = $derived(
		JSON.stringify({
			'@context': 'https://schema.org',
			'@type': 'WebApplication',
			name: 'ResumeSmith',
			url,
			description,
			image,
			applicationCategory: 'BusinessApplication',
			operatingSystem: 'Any',
			browserRequirements: 'Requires JavaScript and WebAssembly',
			isAccessibleForFree: true,
			offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
		}),
	);
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	<link rel="canonical" href={url} />
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content="ResumeSmith" />
	<meta property="og:url" content={url} />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta property="og:image" content={image} />
	<meta property="og:image:type" content="image/png" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta property="og:image:alt" content="ResumeSmith, a free resume builder, beside a sample one-page resume" />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content={title} />
	<meta name="twitter:description" content={description} />
	<meta name="twitter:image" content={image} />
	<meta name="twitter:image:alt" content="ResumeSmith, a free resume builder, beside a sample one-page resume" />
	{#if !path}
		{@html `<script type="application/ld+json">${structuredData}</` + 'script>'}
	{/if}
</svelte:head>
