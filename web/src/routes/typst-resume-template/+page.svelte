<script lang="ts">
	import PageMeta from '$lib/components/PageMeta.svelte';

	const linkClass =
		'rounded-sm text-blue-700 underline underline-offset-2 hover:text-blue-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600';
	const codeClass = 'overflow-x-auto rounded-lg bg-gray-900 p-4 text-sm text-gray-100';

	const compileExample = `typst compile typst-resume-template.typ
typst watch typst-resume-template.typ`;

	const jobExample = `#work-heading(
  "Operations Analyst",
  "Sample Logistics Co.",
  "Springfield",
  datetime(year: 2022, month: 3, day: 1),
  "Present"
)[
  - Built a dashboard used by three warehouse teams
  - Documented 40 recurring data checks
]`;

	const letterExample = `#show: resume.with(
  paper: "us-letter",
  author-name: "Jordan Example",
  // ...
)`;

	const helpers = [
		['resume', 'Page size, margins, name, and contact line'],
		['work-heading', 'Jobs and leadership roles'],
		['project-heading', 'Projects, with an optional link, tools, and award'],
		['education-heading', 'Schools, degrees, and minors'],
		['achievement-heading', 'Certifications, publications, talks, and custom entries'],
		['skills', 'Skill lists without bullet marks'],
	];
</script>

{#snippet external(href: string, label: string)}
	<a {href} target="_blank" rel="noopener noreferrer" class={linkClass}>{label}</a>
{/snippet}

<PageMeta
	path="typst-resume-template"
	title="Typst Resume Template: Free .typ Download | ResumeSmith"
	description="Download a one-file Typst resume template with no packages to install. Learn how to compile, edit, and switch it to US Letter, or fill it in online."
/>

<div class="min-h-screen bg-white text-gray-700">
	<header class="border-b border-gray-200">
		<div class="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
			<a href="/" class="text-xl font-bold text-gray-900">ResumeSmith</a>
			<a href="/" class={linkClass}>Open the resume builder</a>
		</div>
	</header>

	<main class="mx-auto max-w-5xl px-4 py-10 sm:px-6 [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:text-gray-900">
		<div class="grid items-start gap-10 md:grid-cols-[3fr_2fr]">
			<div>
				<h1 class="text-3xl font-bold text-gray-900 sm:text-4xl">Typst resume template</h1>
				<p class="mt-4 text-lg">
					A one-page resume in a single {@render external('https://typst.app', 'Typst')} file. It imports no packages and
					uses Libertinus Serif, which the Typst command line tool includes, so there is nothing else to install.
				</p>
				<p class="mt-6">
					<a
						href="/typst-resume-template.typ"
						download="typst-resume-template.typ"
						class="inline-block rounded-md bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
						>Download the .typ file</a
					>
				</p>
				<p class="mt-3 text-sm text-gray-600">
					It comes filled in with a made-up person, so you can see how each entry is written.
				</p>

				<h2 class="mt-10">Compile it</h2>
				<p class="mt-3">
					Upload the file to the Typst web app, or use the command line. The second command rebuilds the PDF each time
					you save.
				</p>
				<pre class="mt-4 {codeClass}"><code>{compileExample}</code></pre>
			</div>
			<figure>
				<img
					src="/sample-resume.webp"
					alt="The Typst resume template compiled to one page, with blue small-caps section headings"
					width="1191"
					height="1684"
					class="h-auto w-full border border-gray-200 shadow-md"
				/>
				<figcaption class="mt-3 text-sm text-gray-600">The template, compiled.</figcaption>
			</figure>
		</div>

		<div class="max-w-3xl">
			<h2 class="mt-12">Edit the content</h2>
			<p class="mt-3">
				Colors and font sizes are at the top of the file. Your resume starts after the RESUME CONTENT comment. Each job
				is one call, with its bullets in square brackets:
			</p>
			<pre class="mt-4 {codeClass}"><code>{jobExample}</code></pre>
			<p class="mt-4">
				Dates can be a <code>datetime</code> or plain text such as <code>"Present"</code>. In bullets, put a backslash
				before <code>#</code>, <code>$</code>, <code>@</code>, <code>*</code>, and <code>_</code> when you want the
				character itself. For example, write <code>C\#</code> or <code>\$40,000</code>.
			</p>

			<h2 class="mt-12">Switch from A4 to US Letter</h2>
			<p class="mt-3">The page is A4 by default. Add one line where the content begins:</p>
			<pre class="mt-4 {codeClass}"><code>{letterExample}</code></pre>
			<p class="mt-4">Letter paper is shorter, so check that a full page still fits.</p>

			<h2 class="mt-12">Fill it in without writing Typst</h2>
			<p class="mt-3">
				<a href="/" class={linkClass}>ResumeSmith</a> is a free form-based editor for this template. It shows the page as
				you type and exports a PDF. To get the code, choose Download Typst in the More menu. If the form is empty, you get
				the template with no content. No account is needed.
			</p>
		</div>

		<div class="max-w-3xl">
			<h2 class="mt-12">Use your own Typst template</h2>
			<p class="mt-3">
				You can also bring your own design to the editor. Choose Template and load a .typ file of up to 1 MB. It needs
				the line <code class="break-words">// ========== RESUME CONTENT ==========</code> and these functions before it:
			</p>
			<dl class="mt-4 space-y-2">
				{#each helpers as [name, purpose] (name)}
					<div>
						<dt class="font-mono text-sm font-semibold text-gray-900">{name}</dt>
						<dd>{purpose}</dd>
					</div>
				{/each}
			</dl>
			<p class="mt-4">
				For a working file to edit, choose Download starter file in the same dialog. Everything after that line is
				replaced with what you enter in the form, so content you typed into the file is not imported. The template is
				test-compiled before it is used, and it is forgotten when you close the tab.
			</p>
		</div>
	</main>

	<footer class="border-t border-gray-200">
		<p class="mx-auto max-w-5xl px-4 py-6 text-sm sm:px-6">
			ResumeSmith is part of Toolsmith. {@render external('https://www.toolsmith.online/', 'More free tools')}
		</p>
	</footer>
</div>
