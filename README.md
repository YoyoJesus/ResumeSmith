# ResumeSmith

A privacy-conscious resume and CV builder with live Typst rendering, PDF export, AI-assisted import, O\*NET tailoring, and custom templates.

[Try the deployed app](https://resume.toolsmith.online)

## Features

- Live preview while you edit, with zoom (50% to 200%, fit width, fit page) and a fullscreen view.
- Standard resume sections plus clearance, achievements, publications, presentations, and custom sections. Reorder entries and bullets with keyboard-accessible buttons, and sections in the Layout tab.
- One-page resume or multi-page academic CV. CV mode adds running headers, page numbers, and an optional BibTeX file rendered in APA, Chicago, IEEE, or MLA.
- Export PDF, Typst source, or plain text. Back up and restore your data as JSON.
- Enter a username or paste a LinkedIn or GitHub profile URL in the contact fields.
- Open a job's resume from [JobSmith](https://jobs.toolsmith.online) and save changes back to it (see below).
- Pick heading and body fonts and sizes.
- Import TXT, DOCX, or PDF files. PDF text is extracted locally, with OCR only on pages that need it.
- Search O\*NET occupations and review AI tailoring suggestions one by one before applying them. Optionally add hidden keywords the resume already supports (some applicant tracking systems flag hidden text).
- Upload a custom Typst template per session, or convert a DOCX template with AI.

## Privacy

What leaves the browser depends on the feature:

- **Importing a resume or CV.** The file is read in the browser. Before anything goes to AI, you see the extracted text's metrics and a preview. Clicking **Send to AI and fill in my resume/CV** sends the extracted text, file name, and metrics to `/api/extract`, never the original file. The text and how it was extracted go to OpenAI.
- **Converting a Word template.** Clicking **Convert with AI** uploads the whole DOCX file to `/api/template/convert`. The server sends OpenAI its text, layout, styles, headers, footers, notes, and document properties, which can include the author's name. It does not send images.
- **Loading a Typst template.** The `.typ` file stays in the browser.
- **Tailoring to a job.** Clicking **Suggest resume changes** sends the resume in the editor, without hidden keywords, to `/api/onet/tailor`. The server sends OpenAI the entries and fields it can use, but not the contact section.

The server handles these requests in memory and does not save the content.

Import limits:

- 5 MB file
- 10 PDF pages (30 for an academic CV)
- OCR on at most 4 pages
- 120,000 extracted characters

CV imports are sent in parts of about 10,000 characters (server limit: 12,000 per part, 16 parts). Failed parts can be retried individually.

**Browser storage.** Resume data, the selected occupation, hidden keywords, an optional BibTeX file (up to 256 KB, never sent to the server), and small UI preferences live in `localStorage`. Custom templates live in `sessionStorage` and end with the session. **More → Your data → Delete saved data** clears all of it. Nothing is stored server-side: there is no database.

If the editor warns that it cannot save changes to browser storage, your edits are still on the page. Use **More → Backup / restore → Download current data** before reloading or closing the tab.

**Third parties.**

- OpenAI receives the content listed above for import, template conversion, and tailoring, with `store: false`.
- jsDelivr serves the OCR engine and its English language data when a PDF page needs OCR.
- O\*NET receives occupation searches and the code of the occupation you pick, through ResumeSmith's server. When a [linked job](#jobsmith-link) opens in resume mode, its role is searched automatically, even if you never use the AI. The company and resume are not sent.
- JobSmith's hidden page is loaded from `jobs.toolsmith.online` only when the link has a job ID. No resume content is sent to its server.
- Vercel Web Analytics counts anonymous page views, PDF exports, started and completed document imports, and applied tailoring reviews without cookies. No resume content is sent to it.

Institution and location suggestions come from bundled lists (Hipo university-domains-list, MIT; GeoNames, CC BY 4.0) and are filtered locally. Fonts are hosted in `web/static/fonts/` under the licenses in [LICENSE.txt](web/static/fonts/LICENSE.txt).

## JobSmith link

Open `https://resume.toolsmith.online/#job=JOB_ID` to link the editor to a [JobSmith](https://jobs.toolsmith.online) job. **Load from job** asks before it replaces the resume in the editor and offers a backup first. **Save to job** replaces the resume attached to that job.

In resume mode, the bar also looks up the job's role in O\*NET and lists up to five occupations. Pick one to open **Tailor to job** with it selected, or choose **Not now** to hide the offer for that job until the page is reloaded. Nothing goes to OpenAI until you press **Suggest resume changes**. The offer does not appear if O\*NET finds nothing or is unavailable, or if the role is longer than 100 characters.

This uses a hidden JobSmith page, loaded only when the link has a job ID. The two pages exchange the job's company, role, and resume inside your browser. ResumeSmith then sends only the role to its server and O\*NET for the lookup above. The job ID stays in the URL fragment, which is not sent to a server and is removed from analytics. The copy saved in JobSmith stays there when you delete saved data in ResumeSmith.

Safari gives the hidden page separate storage, so it cannot find the job there. Use **More → Backup / restore** and attach the file in JobSmith instead. The link also works only on `https://resume.toolsmith.online`, not on localhost or preview deployments.

## Local development

You need Node.js LTS and npm. API keys are optional: the editor and PDF export work without them.

```sh
cd web
npm install
cp .env.example .env   # add keys as needed
npm run dev
```

| Variable         | Enables                                                                                |
| ---------------- | -------------------------------------------------------------------------------------- |
| `OPENAI_API_KEY` | Resume extraction, AI tailoring, and DOCX template conversion                          |
| `ONET_API_KEY`   | Occupation search and details ([free key](https://services.onetcenter.org/developer/)) |

Commands, run from `web/`:

| Command                   | Purpose                                      |
| ------------------------- | -------------------------------------------- |
| `npm run dev`             | Development server                           |
| `npm run build`           | Production build                             |
| `npm run preview`         | Preview the production build                 |
| `npm test`                | Vitest suite                                 |
| `npm run test:production` | Smoke test the built server (no keys needed) |
| `npm run check`           | Svelte and TypeScript diagnostics            |
| `npm run lint`            | Prettier check                               |
| `npm run format`          | Prettier format                              |

## Custom templates

A `.typ` template (up to 1 MB) must implement the built-in template's `resume`, section-heading, and `skills` helpers and include this marker:

```typst
// ========== RESUME CONTENT ==========
```

Everything after the marker is replaced with generated content, and the template must compile before it activates. Start from [the example](docs/examples/modern-teal.typ) or download the built-in template from the upload dialog. DOCX templates (up to 4 MB) are converted with AI; Word-only effects and images may be approximated or dropped.

## Deployment

The app targets Vercel Hobby with `web/` as the project root. Set `OPENAI_API_KEY` and `ONET_API_KEY` in the Vercel project for the features that need them. The Vercel build compresses the Typst WebAssembly files with `web/scripts/compress-wasm.mjs`, and `web/vercel.json` serves them with `Content-Encoding: br`.

API safeguards:

- Requests from foreign origins are rejected.
- Rate limit per client IP: 6 AI requests and 60 O\*NET requests per minute (HTTP 429 with `Retry-After`). Limits are in memory per serverless instance, so they are best-effort, not a spending cap.
- 60-second route limit. O\*NET calls time out after 10 seconds, OpenAI after 35 with no retries.
- Request bodies and model output are size-capped per route. A truncated model response is treated as a failure.

Set provider budget alerts before going public, and be ready to revoke the key.

The footer shows a build version: `YYYY.MM.DD.PR` in production (from the merge commit's PR number, or `+<short SHA>` without one) and `Dev` elsewhere. It reads Vercel's system environment variables, which are exposed by default.

## Project layout

```text
.github/       Community files, templates, and CI
docs/          Design notes and example templates
web/           SvelteKit application
template.typ   Built-in Typst template
```

## Community

See [CONTRIBUTING.md](CONTRIBUTING.md), the [Code of Conduct](CODE_OF_CONDUCT.md), and [SECURITY.md](SECURITY.md). Licensed under [GPL-3.0](LICENSE).
