# Security policy

FaraIdeh is a public repository. Please handle security findings responsibly.

## Report privately

Use GitHub's [private vulnerability reporting](https://github.com/mohammad-ali-saberi/FaraIdeh/security) (Security → Report a vulnerability, if available). If unavailable, contact the maintainer privately through the [official contact page](https://fara-ideh.ir/contact) to arrange a suitable secure channel; don't send secrets, personal records or detailed exploit material via a public Issue/PR or contact form. Include affected version, a concise description, impact, non-destructive reproduction using synthetic data, and a suggested mitigation if known. Do not access other users' data or test against the live website without explicit permission. Allow the maintainer to coordinate remediation and disclosure. No response-time or bounty commitment is made.

## Engineering requirements

- Keep credentials out of the repository, public discussions and logs; use scoped environment variables, least privilege and distinct preview/production credentials. Rotate and revoke any exposed secret; deleting a commit is not enough.
- Authenticate and authorize privileged server entry points independently of route middleware/UI. Verify current account status and applicable resource permissions. Reject invalid or untrusted input, minimize returned data, and validate external links/media.
- Use safe password hashing, expiring secure session cookies and appropriate abuse prevention; check session lifecycle, privilege changes and disabled account behavior. Never disclose password hashes or session tokens.
- Follow secure dependency updates, secret scanning/push protection and code-scanning alerts; prioritize genuine risks. Do not treat a successful scan as proof of security.
- Protect personal data and customer materials: collect only needed fields, limit access, use synthetic data for tests/screenshots, sanitize logs, and review retention and deletion procedures privately.
- Keep protected branch rules active; no force pushes, no bot bypass unless specifically approved. Only the maintainer authorizes a protected merge.
- Report a suspected live incident privately, preserve safe evidence, contain the issue, rotate affected credentials if needed, verify the fix, and document a follow-up plan.

These requirements are standards for new and changed code and require verification; they are not a security audit certification. Do not publish internal findings, sensitive infrastructure or private incident details here.

See [Next.js data security](https://nextjs.org/docs/15/app/guides/data-security) and [CONTRIBUTING.md](CONTRIBUTING.md).
