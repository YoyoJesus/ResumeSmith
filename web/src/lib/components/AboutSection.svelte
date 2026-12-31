<!-- Server-rendered copy below the editor. Keep every claim here in sync with the code and the README. -->
<script lang="ts">
	const linkClass =
		'rounded-sm text-blue-700 underline underline-offset-2 hover:text-blue-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600';
</script>

{#snippet external(href: string, label: string)}
	<a {href} target="_blank" rel="noopener noreferrer" class={linkClass}>{label}</a>
{/snippet}

<section
	id="about"
	tabindex="-1"
	aria-labelledby="about-heading"
	class="border-t border-gray-200 bg-white text-gray-700 focus:outline-none"
>
	<div class="mx-auto flex max-w-7xl flex-col gap-12 px-4 py-12 sm:px-6 lg:px-8">
		<div class="grid items-start gap-8 lg:grid-cols-2 lg:gap-12">
			<div>
				<h2 id="about-heading" class="text-2xl font-bold text-gray-900">How to make a resume with ResumeSmith</h2>
				<ol class="mt-4 list-decimal space-y-3 pl-5">
					<li>
						<strong>Add your details.</strong> Type into the form, or import an existing PDF, DOCX, or TXT file and let AI
						fill it in for you to check.
					</li>
					<li>
						<strong>Watch the preview.</strong> The page is typeset again as you edit, so you can see the layout and page
						count before you export.
					</li>
					<li>
						<strong>Adjust the layout.</strong> Reorder sections, change fonts, sizes, and colors, or load your own Typst
						template.
					</li>
					<li>
						<strong>Download it.</strong> Save a PDF, or take the Typst source or plain text from the More menu.
					</li>
				</ol>
			</div>

			<figure class="w-full max-w-sm">
				<img
					src="/sample-resume.webp"
					alt="Sample one-page resume for the fictional Jordan Example, with profile, experience, projects, education, leadership, skills, and certification sections"
					width="1191"
					height="1684"
					loading="lazy"
					class="h-auto w-full border border-gray-200 shadow"
				/>
				<figcaption class="mt-2 text-sm text-gray-600">
					A resume made with ResumeSmith's built-in template. The person and employers are made up.
				</figcaption>
			</figure>
		</div>

		<div>
			<h2 class="text-2xl font-bold text-gray-900">What sets it apart</h2>
			<dl class="mt-4 grid gap-x-12 gap-y-6 md:grid-cols-2">
				<div>
					<dt class="font-semibold text-gray-900">Your resume stays in your browser unless you choose to send it.</dt>
					<dd class="mt-1">There is no account and no resume database. The preview and PDF are made on your device.</dd>
				</div>
				<div>
					<dt class="font-semibold text-gray-900">You can take the source with you.</dt>
					<dd class="mt-1">
						The layout is written in
						{@render external('https://typst.app', 'Typst')}, an open source typesetting system. Download the .typ file
						and keep editing it elsewhere, or start from the
						<a href="/typst-resume-template" class={linkClass}>Typst resume template</a>.
					</dd>
				</div>
				<div>
					<dt class="font-semibold text-gray-900">You review AI edits before they apply.</dt>
					<dd class="mt-1">
						Tailoring compares your resume with an O*NET occupation and suggests changes. You can untick any of them,
						and nothing changes until you apply the rest.
					</dd>
				</div>
				<div>
					<dt class="font-semibold text-gray-900">It handles academic CVs too.</dt>
					<dd class="mt-1">
						CV mode adds page numbers, running headers, and publications from a BibTeX file in APA, Chicago, IEEE, or
						MLA style.
					</dd>
				</div>
			</dl>
		</div>
		<div>
			<h2 class="text-2xl font-bold text-gray-900">Frequently asked questions</h2>
			<dl class="mt-4 grid gap-x-12 gap-y-6 md:grid-cols-2">
				<div>
					<dt class="font-semibold text-gray-900">Is ResumeSmith free?</dt>
					<dd class="mt-1">
						Yes. There is no paid plan, sign-up, or watermark. AI requests are limited to a few per minute so the
						service stays available. The code is
						{@render external('https://github.com/YoyoJesus/ResumeSmith', 'open source on GitHub')}.
					</dd>
				</div>
				<div>
					<dt class="font-semibold text-gray-900">Do I have to use AI?</dt>
					<dd class="mt-1">No. The editor, preview, and every export work without it.</dd>
				</div>
				<div>
					<dt class="font-semibold text-gray-900">What do the AI features send?</dt>
					<dd class="mt-1">
						Importing reads your file in the browser and shows you the text first. If you continue, that text, the file
						name, and basic document measurements go to ResumeSmith's server, which passes the text to OpenAI. Tailoring
						sends your resume to the server, which passes it to OpenAI without your contact details. Converting a Word
						template uploads the whole .docx file, and its text, layout, and document properties (such as the author's
						name) go to OpenAI. ResumeSmith does not save any of it, and asks OpenAI not to store the responses.
					</dd>
				</div>
				<div>
					<dt class="font-semibold text-gray-900">Where is my resume saved?</dt>
					<dd class="mt-1">
						In this browser's local storage, so it does not follow you to another device. Use More, then Backup /
						restore, to download a copy you can load elsewhere. Delete saved data in the same menu clears it.
					</dd>
				</div>
				<div>
					<dt class="font-semibold text-gray-900">Which file formats can I use?</dt>
					<dd class="mt-1">
						Export to PDF, Typst (.typ), or plain text (.txt). Import from PDF, DOCX, or TXT, up to 5 MB. There is no
						Word export.
					</dd>
				</div>
				<div>
					<dt class="font-semibold text-gray-900">Can applicant tracking systems read the PDF?</dt>
					<dd class="mt-1">
						The PDF contains real, selectable text rather than a picture of it. Systems differ, so we can't promise how
						each one reads it. If a form asks for pasted text, use Copy resume text in the More menu.
					</dd>
				</div>
				<div>
					<dt class="font-semibold text-gray-900">Is the page A4 or US Letter?</dt>
					<dd class="mt-1">
						The built-in template is A4. For US Letter, open Template and download the starter file. Change <code
							>paper: "a4"</code
						>
						to <code>paper: "us-letter"</code> in it, then load it in the same dialog.
					</dd>
				</div>
			</dl>
		</div>

		<nav aria-label="Related links" class="flex flex-wrap gap-x-6 gap-y-3 border-t border-gray-200 pt-6">
			<a href="/typst-resume-template" class={linkClass}>Typst resume template</a>
			{@render external('https://www.toolsmith.online/', 'More free tools')}
		</nav>
	</div>
</section>
