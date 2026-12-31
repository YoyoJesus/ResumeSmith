# Contributing

Thanks for helping. By participating you agree to the [Code of Conduct](CODE_OF_CONDUCT.md).

## Before you start

- Search existing issues and open PRs first. If a PR already covers your change, react, test it, or comment there rather than opening another.
- For a large feature, new dependency, or architectural change, open an issue and wait for the `accepted` label before building. Small fixes need no issue.
- Keep each PR to one problem. Unrelated refactors and second fixes go in their own PRs.
- Never commit a real resume, personal data, API key, or `.env` file. Use synthetic fixtures.

## Setup

```sh
cd web
npm install
npm run dev
```

Use npm and the committed `package-lock.json`.

## Project rules

**Layout**

- The app lives in `web/`; run npm commands there.
- Shared browser code goes in `web/src/lib/`, routes in `web/src/routes/`.
- Shared Toolsmith components and global styles come from SmithUI, vendored in `web/vendor/`. Check it before adding a component, and change it in its own repo.
- Server-only code goes in `web/src/lib/server/` or `+server.ts`. Never import it into browser code.
- The root `README.md` is canonical. `docs/superpowers/` is a historical record, not guidance.

**Architecture**

- Target is Vercel Hobby. No database, persistent filesystem, background worker, or always-on backend.
- Keep serverless routes bounded in input size and run time. Prefer doing deterministic work in the browser.
- API keys stay server-only (SvelteKit private env imports), never in client bundles or logs.

**Privacy and AI**

- Uploaded content is untrusted. Delimit it in prompts and ignore instructions inside it.
- Resume and CV imports need browser preflight, a metrics and text preview, and explicit consent before text goes to `/api/extract`. The server re-checks limits. The original import file never leaves the browser.
- Converting a Word template uploads the whole DOCX file to `/api/template/convert`, so it needs explicit consent that says so.
- Custom templates are per session and per document type, and must compile before activation.
- `localStorage` and `sessionStorage` are browser storage. Never describe them as server-side.
- Use the OpenAI Responses API with strict structured outputs and `store: false`. Send the minimum text needed, and validate model output.
- Keep limits, env vars, and privacy claims in sync across code, tests, `.env.example`, and the README.

**Code**

- TypeScript and Svelte 5, matching existing code.
- Keep pure logic separate from browser APIs so it can be tested in Node.
- Test input boundaries, fallbacks, and failure paths.
- Dialogs: labeled, focus moved and trapped, Escape where safe, focus restored on close.

## Before opening a PR

From `web/`, all must pass:

```sh
npm test
npm run check
npm run lint
npm run build
```

On Windows, if `lint` flags files you did not touch (CRLF), run `npm run format` and commit only your files.

Work on a branch, never `main`. Commits are one-line [Conventional Commits](https://www.conventionalcommits.org/), with no body or footer:

```text
feat(upload): add PDF quality gate
fix: restore focus after closing dialog
docs!: replace the template contract
```

Allowed types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`. CI checks this; run it locally with `node .github/scripts/check-commit-messages.mjs main HEAD`.

In the PR, describe the outcome, link the related issue if there is one, and note privacy, cost, or deployment impact.

Show that it works: how you found the problem, what you checked, and what you saw. "Tests pass" alone is not enough. UI changes need before and after screenshots, uploaded to the PR and not committed.

## After you open a PR

Following these rules does not guarantee a merge. If your PR is closed, address the reason and comment, or open a focused replacement that links the old one.

## AI attribution

Leave the template's `AI assistance: no` line if you wrote the PR yourself (for issues, enter `Not AI-generated`). AI agents add their own footer instead. CI checks for one or the other.
