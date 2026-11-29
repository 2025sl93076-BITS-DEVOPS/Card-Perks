# Contributing to Card-Perks

Card-Perks is an open, community-maintained catalog of Indian credit cards.
Thanks for helping — whether you're adding card data, writing code, or
maintaining the project. Please be respectful and constructive in all
discussions and reviews.

There are three ways to contribute, each with its own guide below:

- **[Data contributor](#data-contributor)** — add or fix a card (no coding needed)
- **[Code contributor](#code-contributor)** — work on the API, client, or scripts
- **[Maintainer](#maintainer)** — review, merge, seed, and operate the project

## How pull requests work here

Everyone contributes through a fork + PR (nobody pushes to `main` directly):

1. **Fork** the repo on GitHub.
2. **Clone** your fork: `git clone https://github.com/<you>/Card-Perks.git`
3. **Branch**: `git checkout -b <type>/<short-desc>` (e.g. `data/add-hdfc-regalia`, `fix/card-list-sort`)
4. Make your change, commit, and **push to your fork**.
5. Open a **pull request** against the upstream `main`. CI must pass and a maintainer must approve before merge.

---

# Data contributor

For adding a new card or fixing wrong data. No coding required — just a
browser and the ability to run one validation command.

## Prerequisites

- Node.js 18+ and npm 9+ (to run `npm run validate`)
- A real browser (no headless tools — bank sites block automated fetching)
- Optional: a free `GROQ_API_KEY` (console.groq.com) if you use the automated extractor

## One-time setup

```bash
git clone https://github.com/<you>/Card-Perks.git
cd Card-Perks
npm install
npm run install:all
cp server/.env.example server/.env   # set MONGO_URI; GROQ_API_KEY if extracting
```

## Add a new card

### Step 1 — ACQUIRE
Open the official bank page for the card in a real browser. Copy all the
relevant text (fees, rewards, eligibility, perks). Save the URL — it becomes
the `source`. Save the copied text to `raw/<slug>.txt` (`raw/` is gitignored scratch).

### Step 2 — EXTRACT
Turn the text into a draft YAML, either way:

**Automated (recommended):**
```bash
npm run extract -- raw/<slug>.txt <slug>
```
Needs `GROQ_API_KEY` in `server/.env`. Writes `data/cards/<slug>.yaml`. Set
`GROQ_MODEL` to use a different Groq model.

**Manual:** open `docs/extractor-prompt.md`, paste the page text where it says
`[PASTE THE CARD PAGE TEXT HERE]`, send it to any AI model, and save the
returned YAML to `data/cards/<slug>.yaml`.

Either way the output is a **draft** — the LLM may flatten reward categories,
mis-label perks, or miss details.

### Step 3 — VERIFY (the most important step)
Open the draft and the official page side by side. Check: fees exact? reward
rates and caps exact? no perks that aren't on the page? source URL correct?
Fix anything wrong by hand. **If a field is not stated on the page, it must be
`null` — never guess.**

### Step 4 — VALIDATE
```bash
npm run validate
```
Fix every error it reports (file + field + message). This checks *structure*
only — accuracy is your job in Step 3.

### Step 5 — COMMIT & PR
Save as `data/cards/<slug>.yaml`. The slug is lowercase, hyphen-separated,
`product-name-issuer` (e.g. `regalia-hdfc`).
```bash
git add data/cards/<slug>.yaml
git commit -m "Add: <Card Name>"
```
Push to your fork and open a PR titled `Add: <full card name>`. One card file
per PR — don't touch other files.

## Fix an existing card

Found a wrong fee, rate, or perk? Fix it directly:

1. Edit `data/cards/<slug>.yaml` with the correct value, checked against the
   official source.
2. Update `last_verified` to today's date (`YYYY-MM-DD`).
3. Commit on a `fix/<slug>` branch and open a PR titled `Fix: <Card Name> — <what changed>`.
4. In the PR description, state what you changed and link the official source
   showing the correct value.

One card per PR for fixes too.

## Report a data error (without fixing it)

If you spot wrong data but can't fix it yourself, open a GitHub **issue** with:
- the card slug (e.g. `cashback-sbi`)
- what's wrong and what it should be
- the official source URL that proves it

## Data rules (non-negotiable)

- **Every card cites a real official `source` URL** — no aggregators, no AI summaries.
- **Unknown values are `null`**, never guessed.
- **One card file per PR.**

---

# Code contributor

For working on the Express API (`server/`), React client (`client/`), or the
data scripts (`scripts/`).

## Setup & run

```bash
npm install
npm run install:all
cp server/.env.example server/.env   # set MONGO_URI, GROQ_API_KEY, admin vars
npm run dev                          # starts API (5000) + client (5173)
```

If port 5000 is busy (e.g. macOS AirPlay), set a different `PORT` in
`server/.env` and `VITE_API_URL` in `client/.env` to match.

## Project layout

| Path | What |
|------|------|
| `client/` | Vite + React frontend (pages, components, `api.js`) |
| `server/` | Express API — `routes/`, `models/`, `services/`, `scripts/seed.js` |
| `scripts/` | `validate.js` (schema check), `extract.js` (Groq extraction) |
| `data/` | `schema.json` + the card YAML files (source of truth) |

## Testing

```bash
npm test          # runs all unit tests (validate + seed + extract)
```
Write tests for any new logic, test-first where you can. Keep the suite green
before opening a PR.

## Code style

- **ESM throughout** (`"type": "module"`), Node 18+.
- Client lint: `npm run lint --prefix client` (oxlint).
- Match the existing patterns in the file you're editing.

## Branch & PR conventions

- Branch: `feature/<desc>` or `fix/<desc>`.
- Keep PRs focused — one concern per PR.
- PR description: what changed and why; link any related issue.
- **CI must pass** (validation + build) before review.

## Don'ts

- Never commit `.env` or any secret (keys, passwords, Atlas URIs).
- Never hand-edit MongoDB — it's a derived cache; edit the YAML files and re-seed.

---

# Maintainer

For the core team with merge rights.

## Reviewing a data PR

1. Click the `source` URL — does it open the correct official bank page?
2. Do `fees.joining` and `fees.annual` match the page exactly?
3. Do reward rates and caps match — no rounding, no paraphrasing?
4. Are there any perks in the list that aren't stated on the page?
5. Do the `null` fields make sense (data genuinely absent from the source)?

Structure is already enforced by CI; your job is **truth**.

## Reviewing a code PR

- Tests pass and CI is green.
- No secrets committed; no hand-edited DB assumptions.
- Scope is focused and matches the PR description.

## Merge rules

- `main` is protected: no direct pushes, CI green + at least one approving review.
- Use `CODEOWNERS` so data and code PRs reach the right reviewer.

## Seeding & deploy

- `npm run seed` re-validates then **wipes and reloads** the `cards` collection.
  Against a shared Atlas DB this affects everyone — run it deliberately, not casually.
- Backend deploys to a long-running host (e.g. Render) so the weekly monitor works;
  frontend to Vercel/GitHub Pages. Keep `VITE_API_URL` and `CLIENT_ORIGIN` in sync.

## Data freshness

- A weekly `node-cron` job (`server/services/cardMonitor.js`) fetches each card's
  `source` and flags changes as alerts.
- Review pending alerts in the admin panel (`/api/alerts`) and open fix PRs for
  any card whose terms changed.
