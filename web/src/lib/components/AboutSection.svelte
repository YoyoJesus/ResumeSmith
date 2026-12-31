<!-- Server-rendered copy below the editor. Keep every claim here in sync with the code and the README. -->
<script lang="ts">
	import { GuideSection } from 'smithui';

	const image = {
		src: '/sample-resume.webp',
		alt: 'Sample one-page resume for the fictional Jordan Example, with profile, experience, projects, education, leadership, skills, and certification sections',
		width: 384,
		height: 543,
	};
</script>

{#snippet external(href: string, label: string)}
	<a {href} target="_blank" rel="noopener noreferrer">{label}</a>
{/snippet}

<div id="about" tabindex="-1" role="group" aria-labelledby="about-heading" class="focus:outline-none">
	<GuideSection
		id="about-heading"
		title="How to make a resume with ResumeSmith"
		{image}
		caption="A resume made with ResumeSmith's built-in template. The person and employers are made up."
	>
		{#snippet steps()}
			<li>
				<strong>Add your details.</strong> Type into the form, or import an existing PDF, DOCX, or TXT file and let AI fill
				it in for you to check.
			</li>
			<li>
				<strong>Watch the preview.</strong> The page is typeset again as you edit, so you can see the layout and page count
				before you export.
			</li>
			<li>
				<strong>Adjust the layout.</strong> Reorder sections, change fonts, sizes, and colors, or load your own Typst template.
			</li>
			<li>
				<strong>Download it.</strong> Save a PDF, or take the Typst source or plain text from the More menu.
			</li>
		{/snippet}

		<h2>What sets it apart</h2>
		<dl class="mt-4 grid gap-x-12 gap-y-6 md:grid-cols-2 [&_dd]:mt-1 [&_dt]:font-semibold [&_dt]:text-gray-900">
			<div>
				<dt>Your resume stays in your browser unless you choose to send it.</dt>
				<dd>There is no account and no resume database. The preview and PDF are made on your device.</dd>
			</div>
			<div>
				<dt>You can take the source with you.</dt>
				<dd>
					The layout is written in
					{@render external('https://typst.app', 'Typst')}, an open source typesetting system. Download the .typ file
					and keep editing it elsewhere, or start from the
					<a href="/typst-resume-template">Typst resume template</a>.
				</dd>
			</div>
			<div>
				<dt>You review AI edits before they apply.</dt>
				<dd>
					Tailoring compares your resume with an O*NET occupation and suggests changes. You can untick any of them, and
					nothing changes until you apply the rest.
				</dd>
			</div>
			<div>
				<dt>It handles academic CVs too.</dt>
				<dd>
					CV mode adds page numbers, running headers, and publications from a BibTeX file in APA, Chicago, IEEE, or MLA
					style.
				</dd>
			</div>
		</dl>

		{#snippet faq()}
			<div>
				<dt>Is ResumeSmith free?</dt>
				<dd>
					Yes. There is no paid plan, sign-up, or watermark. AI requests are limited to a few per minute so the service
					stays available. The code is
					{@render external('https://github.com/YoyoJesus/ResumeSmith', 'open source on GitHub')}.
				</dd>
			</div>
			<div>
				<dt>Do I have to use AI?</dt>
				<dd>No. The editor, preview, and every export work without it.</dd>
			</div>
			<div>
				<dt>What do the AI features send?</dt>
				<dd>
					Importing reads your file in the browser and shows you the text first. If you continue, that text, the file
					name, and basic document measurements go to ResumeSmith's server, which passes the text to OpenAI. Tailoring
					sends your resume to the server, which passes it to OpenAI without your contact details. Converting a Word
					template uploads the whole .docx file, and its text, layout, and document properties (such as the author's
					name) go to OpenAI. ResumeSmith does not save any of it, and asks OpenAI not to store the responses.
				</dd>
			</div>
			<div>
				<dt>Where is my resume saved?</dt>
				<dd>
					In this browser's local storage, so it does not follow you to another device. Use More, then Backup / restore,
					to download a copy you can load elsewhere. Delete saved data in the same menu clears it.
				</dd>
			</div>
			<div>
				<dt>Which file formats can I use?</dt>
				<dd>
					Export to PDF, Typst (.typ), or plain text (.txt). Import from PDF, DOCX, or TXT, up to 5 MB. There is no Word
					export.
				</dd>
			</div>
			<div>
				<dt>Can applicant tracking systems read the PDF?</dt>
				<dd>
					The PDF contains real, selectable text rather than a picture of it. Systems differ, so we can't promise how
					each one reads it. If a form asks for pasted text, use Copy resume text in the More menu.
				</dd>
			</div>
			<div>
				<dt>Is the page A4 or US Letter?</dt>
				<dd>
					The built-in template is A4. For US Letter, open Template and download the starter file. Change <code
						>paper: "a4"</code
					>
					to <code>paper: "us-letter"</code> in it, then load it in the same dialog.
				</dd>
			</div>
		{/snippet}

		{#snippet links()}
			<a href="/typst-resume-template">Typst resume template</a>
			{@render external('https://www.toolsmith.online/', 'More free tools')}
		{/snippet}
	</GuideSection>
</div>
