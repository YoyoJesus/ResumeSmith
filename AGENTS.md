# Agent instructions

Follow every rule in [CONTRIBUTING.md](CONTRIBUTING.md). This file adds only what is specific to agents.

- Never push to `main`, even when asked. Use a branch and a PR.
- Commit messages are exactly one line, no body or footer. Example: `fix(onet): ignore stale tailoring responses`
- `gh pr create` and API-created PRs skip the template. Pass this body with `--body-file`, verbatim: keep every heading, replace each comment, tick what you did.

```markdown
## Summary

<!-- What changed, and what user or contributor problem does it solve? -->

## Verification

<!-- List the commands and manual checks you ran, with their results. -->

- [ ] `npm test`
- [ ] `npm run check`
- [ ] `npm run lint`
- [ ] `npm run build`
- [ ] I added or updated tests for changed behavior.
- [ ] I included screenshots or recordings for meaningful UI changes, or marked this not applicable below.

## Risk and deployment

<!-- Note privacy, security, AI-cost, dependency-size, migration, or Vercel implications. Write "None" if not applicable. -->

## Checklist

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
