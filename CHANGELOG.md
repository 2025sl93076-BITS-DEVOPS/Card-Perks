# Changelog

All notable changes to this project are documented here.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added
- Data ingestion system: card JSON schema, `validate` script, `seed` script,
  Mongoose `Card` model, and the YAML card files under `data/cards/`.
- Groq-based `extract` script for AI-assisted card extraction.
- CI workflow that validates all card files on every PR.
- Cards API (`/api/cards`), admin panel, chat advisor, quiz, reward calculator,
  and the React client.
- Weekly card-monitoring job that flags upstream data changes as admin alerts.
- Contributor docs (`CONTRIBUTING.md`, `docs/extractor-prompt.md`,
  `docs/DATA-INGESTION.md`) and community health files.
