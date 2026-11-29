# Data Ingestion System — Overview

How a credit card goes from a bank's official page into the app's database,
and how to run every step. For contributors and teammates.

## The core idea: files are the source of truth

Card data lives as **YAML files** in `data/cards/` (one file per card). These
are the single source of truth, contributed via one-file pull requests. MongoDB
is just a **derived cache**, rebuilt from the files by a seed script — never
hand-edited.

```
data/cards/*.yaml  ──(npm run seed)──►  MongoDB  ──►  Express API  ──►  React client
   source of truth,                      runtime cache
   PR + CI validated
```

## The ingestion pipeline (how a card gets added)

```
① ACQUIRE   human copies the card's text from the official bank page in a
            real browser, saves it to raw/<slug>.txt (gitignored scratch)
② EXTRACT   an LLM turns that text into draft YAML (automated or manual — below)
③ GENERATE  the draft lands at data/cards/<slug>.yaml
④ VERIFY    human checks the draft against the source: fees exact? rates/caps
            exact? no invented perks? real source URL?  ← always human
⑤ VALIDATE  npm run validate  — structural check against data/schema.json
⑥ COMMIT    one-file PR → CI validates → maintainer confirms source → merge
⑦ SEED      npm run seed  — loads all files into MongoDB
```

**Rule that prevents hallucinated data:** any field not explicitly stated in
the source is `null` — never guessed. Machines check *structure*; humans check
*truth*.

## Commands

| Command | What it does |
|---------|--------------|
| `npm run validate` | Validate every `data/cards/*.yaml` against the schema; reports all errors (file + field), not fail-fast |
| `npm run extract -- raw/<slug>.txt <slug>` | LLM extraction: reads your raw text, calls Groq, writes a draft `data/cards/<slug>.yaml` |
| `npm run seed` | Re-validates, then wipes + reloads MongoDB (idempotent); refuses to run if any file is invalid |
| `npm test` | Run all unit tests (validator + seed + extract) |
| `npm run dev` | Start Express API + Vite client together |

## Automated extraction (Groq)

`scripts/extract.js` sends the acquired text to an LLM so you don't paste by hand.

**Setup:** put a free key in `server/.env`:
```
GROQ_API_KEY=gsk_...          # from console.groq.com
GROQ_MODEL=openai/gpt-oss-120b   # optional; overrides the default model
```

**Run:** `npm run extract -- raw/cashback-sbi.txt cashback-sbi`

**Important:** the output is a *draft*. Free models flatten reward categories,
mis-label perks, and miss details — so Step ④ VERIFY is mandatory, never skipped.

## Validation guard rails (where bad data is caught)

| Gate | Where | Catches |
|------|-------|---------|
| Local validate | your machine, before PR | wrong types, missing fields, bad YAML |
| CI validate | GitHub Actions, every PR | same, for contributors who skipped local |
| Maintainer review | GitHub PR | invented data, wrong fees, dead URL |
| Seed pre-check | before DB write | refuses to load if any file is invalid |

## Card schema (the contract)

Defined in `data/schema.json`. Required: `name`, `issuer`, `fees` (`joining`,
`annual`), `rewards.base_rate`, `eligibility` (`min_age`, `min_monthly_income`),
`perks`, `source`, `last_verified` (YYYY-MM-DD). Nullable: `network`, reward
`cap`, all `eligibility` sub-fields. `rewards.categories` is optional. The
filename (slug, e.g. `cashback-sbi`) is the card's stable MongoDB `_id`.

## Key files

| File | Responsibility |
|------|---------------|
| `data/schema.json` | JSON Schema the validator enforces |
| `data/cards/TEMPLATE.yaml` | empty card to copy |
| `data/cards/*.yaml` | the cards themselves (source of truth) |
| `scripts/validate.js` | validate all card files vs schema |
| `scripts/extract.js` | Groq-based LLM extraction |
| `server/models/Card.js` | Mongoose model mirroring the schema |
| `server/scripts/seed.js` | validate + load files into MongoDB |
| `.github/workflows/validate.yml` | runs validation on every PR |
| `docs/extractor-prompt.md` | the AI extraction prompt |
| `CONTRIBUTING.md` | the full copy → extract → verify → PR flow |

## Design decisions (why it's built this way)

- **Files, not a DB, as source of truth** — keeps the one-file-PR contribution
  flow that makes an OSS catalog work; MongoDB stays a disposable cache.
- **No scraper** — bank sites block automated fetch (verified by a spike); a
  real human in a real browser is the acquisition method, by design.
- **LLM for extraction, not clustering/retrieval** — the job is turning
  heterogeneous free text into structured records; an LLM generalizes across
  every bank's format with zero per-bank code. Clustering/retrieval belong in
  the future search/recommender layer, not here.

## Not done yet (next steps)

- CI should run `npm test`, not just `npm run validate`
- Semantic validation (source HTTPS + reachable, no duplicate slugs, dates sane)
- Freshness check (flag cards with a stale `last_verified`)
- Seed loop hardening (try/catch + `finally` disconnect)
- The serving layer: API query endpoints + React UI (separate later work)
