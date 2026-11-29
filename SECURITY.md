# Security Policy

## Reporting a vulnerability

**Please do not report security issues in public GitHub issues.**

Card-Perks handles an admin authentication flow, JWT secrets, and third-party
API keys (MongoDB Atlas, Groq), so we take security reports seriously.

To report a vulnerability, use GitHub's **private vulnerability reporting**:
go to the repository's **Security** tab → **Report a vulnerability**. If that
is unavailable, contact the maintainers privately:

- Anish Swarnakar — 2025sl93076@wilp.bits-pilani.ac.in
- Shreya Nigam — 2025sl93078@wilp.bits-pilani.ac.in
- Ankita Baidya — 2025sl93052@wilp.bits-pilani.ac.in

Please include:

- a description of the issue and its impact
- steps to reproduce (proof of concept if possible)
- any affected files, endpoints, or configuration

We aim to acknowledge reports within a few days and will keep you updated on
the fix. Please give us a reasonable window to address the issue before any
public disclosure.

## Secrets and configuration

- All secrets live in `server/.env` (and `client/.env`), which are gitignored.
  **Never commit** real `MONGO_URI`, `GROQ_API_KEY`, `ADMIN_PASSWORD`,
  `ADMIN_SECRET`, or any other credential.
- If a secret is ever committed or exposed, **rotate it immediately** (generate
  a new key/password and revoke the old one) and remove it from history.
- Deployment platforms (Render, Vercel) must set these as environment variables
  in their own dashboards, not in committed files.

## Scope

In scope: authentication/authorization flaws, secret exposure, injection, and
data-integrity issues in the API or scripts. Out of scope: the accuracy of
individual card data (report those as a data error — see CONTRIBUTING.md).
