# Security Policy

Only the latest `main` and the production deployment receive fixes.

## Reporting

Report privately through [GitHub's security advisory form](https://github.com/YoyoJesus/resume-generator/security/advisories/new), not a public issue. Include the impact, reproduction steps, and affected routes or files. Use synthetic data only.

Expect an acknowledgment within seven days. Please allow time for a fix before disclosing publicly.

## Boundaries

- API keys stay in server-only environment variables.
- Uploaded content is untrusted and must pass size and validation gates.
- Original resume files stay in the browser; only approved extracted text reaches AI routes.
- Browser storage is convenience storage, not a vault.
