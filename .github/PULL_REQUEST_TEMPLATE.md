<!-- Thanks for contributing to Card-Perks! Fill in the relevant section and delete the rest. -->

## What does this PR do?

<!-- One or two lines. -->

## Type

- [ ] New card (data)
- [ ] Fix to an existing card (data)
- [ ] Code change (backend / frontend / scripts)
- [ ] Docs

---

### If this is a DATA PR (adding or fixing a card)

- [ ] **One card file only** — `data/cards/<slug>.yaml`, no other files changed
- [ ] Slug is lowercase, hyphen-separated, `product-name-issuer`
- [ ] `source` is the **official bank page** URL (not an aggregator or AI summary)
- [ ] Fees, reward rates, and caps match the source **exactly**
- [ ] No perks listed that aren't stated on the page
- [ ] Unknown fields are `null`, not guessed
- [ ] `last_verified` is today's date
- [ ] `npm run validate` passes locally

**Source URL:** <!-- paste the official page link so a maintainer can verify -->

---

### If this is a CODE PR

- [ ] `npm test` passes
- [ ] No secrets or `.env` committed
- [ ] Change is focused (one concern)
- [ ] Added/updated tests for new logic

## Related issue

<!-- e.g. Closes #123 -->
