# Agent instructions

Follow every rule in [CONTRIBUTING.md](CONTRIBUTING.md). This file adds only what is specific to agents.

- Never push to `main`, even when asked. Use a branch and a PR.
- Search open PRs before you start. If one covers the change, stop and tell your user so they can react, test it, or comment there. Do not open another.
- One problem per PR. Report unrelated problems instead of fixing them in the same branch.
- Do not start a large feature, new dependency, or architectural change until its issue has the `accepted` label. Small fixes need no issue.
- Report only what you ran and saw. If you cannot capture before and after screenshots of a UI change, say so in the PR. Never commit them.
- Commit messages are exactly one line, no body or footer. Example: `fix(onet): ignore stale tailoring responses`
- `gh pr create` and API-created PRs skip the template. Pass this body with `--body-file`, verbatim: keep every heading, replace each comment, tick what you did.

```markdown
## Summary

<!-- What changed, and what one problem does it solve? Put unrelated refactors and second fixes in their own PRs. -->

## Related issue

<!-- Link it, for example "Fixes #123". Large features, new dependencies, and architectural changes need an issue labeled `accepted`. Write "None" for a small fix without one. If this replaces a closed PR, link that too. -->

## Verification

<!-- How did you find the problem, what did you check, and what did you see? List commands and manual checks with their results. "Tests pass" alone is not enough. -->

- [ ] `npm test`
- [ ] `npm run check`
- [ ] `npm run lint`
- [ ] `npm run build`
- [ ] I added or updated tests for changed behavior.
- [ ] I included screenshots or recordings for meaningful UI changes, or marked this not applicable below.

## Before and after screenshots

<!-- Required for UI changes. Upload them here, do not commit them. Write "Not applicable" if the UI did not change. -->

## Risk and deployment

<!-- Note privacy, security, AI-cost, dependency-size, migration, or Vercel implications. Write "None" if not applicable. -->

## Checklist

- [ ] I searched open PRs and none already covers this change.
- [ ] This PR solves one problem.
- [ ] My changes are focused and follow `CONTRIBUTING.md`.
- [ ] I updated relevant documentation.
- [ ] I used synthetic test data and did not commit secrets or personal resume information.
- [ ] I reviewed the diff for unrelated generated or formatting changes.

AI assistance: yes

Agent provider: PROVIDER_NAME
Agent model: MODEL_NAME
Agent harness: HARNESS_NAME
```

Replace the three footer values with the real ones (for example `OpenAI`, `GPT-6`, `Codex`), with no angle brackets. They must be the last three lines. Issues end with the same footer in place of `Not AI-generated`.
