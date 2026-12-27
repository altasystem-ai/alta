# Opening the repository: the documents

Everything written to prepare the code for an open-source release. The owner answered the decisions on 2026-12-06; the
repository is public since. Part of the GitHub settings are still proposals. Read the first section first.

## 1. Decisions

- [DECISIONS.md](DECISIONS.md): the questions only the owner answers (how the repository becomes public, what
  stays private, licence, DCO or CLA, name, chart ids, signing, paid charts, governance, telemetry, what to do before
  opening). Each has a recommendation, the options, and the owner's answer.

## 2. Audit

The secrets and openness audits run before the opening are kept by the maintainers, outside this repository.
`gitleaks` runs on every pull request (the `secrets` lane of CI).

## 3. What is open, under which terms

- [OPEN-PRIVATE-SPLIT.md](OPEN-PRIVATE-SPLIT.md): what is open, what stays private, and what breaks if the cloud
  control plane moves to its own repository.
- [LICENSING.md](LICENSING.md): which folder is under which licence, and the analysis behind it.
- [NAMING.md](NAMING.md): the names decided, and the candidates considered before (none verified).
- [TELEMETRY.md](TELEMETRY.md): optional, off until the person says yes; the closed list of what is sent.

## 4. The format and its trust model

- [SPEC-VERSIONING.md](SPEC-VERSIONING.md): how the formats are versioned and what a reader does with a field it
  does not know.
- [SECURITY-MODEL.md](SECURITY-MODEL.md): what protects a person's machine, from the closed lists to the consent step.
- [THREAT-MODEL.md](THREAT-MODEL.md): the threats, one table per kind, and the known limits.
- [CORE-AGENTS-CHART-GAP.md](CORE-AGENTS-CHART-GAP.md): what the core agents' chart declares, and what it does not yet.
- [BROWSER-LIVE-SIGNIN.md](BROWSER-LIVE-SIGNIN.md): how a hosted world will show its agent's browser live, so the owner signs in to a site (design, not built).

## 5. Marketplace

- [MARKETPLACE-MODERATION.md](MARKETPLACE-MODERATION.md): review, badges, reports, withdrawal.
- [MARKETPLACE-PAID.md](MARKETPLACE-PAID.md): paid charts and author payouts (design only, no code).

## 6. Contributions, packages, releases

- [CONTRIBUTION-FLOW.md](CONTRIBUTION-FLOW.md): CI, review and merge for outside contributors.
- [RELEASE-PROCESS.md](RELEASE-PROCESS.md): versions and npm releases with Changesets.
- [PACKAGES.md](PACKAGES.md): the four npm packages, which ones are published, and their public surface.
- [github-settings.proposed.md](github-settings.proposed.md) and
  [github-rulesets.proposed.json](github-rulesets.proposed.json): the GitHub settings and rulesets proposed; no
  ruleset is applied.

## 7. Documentation and tools

- [DOCS-AUDIT.md](DOCS-AUDIT.md): the documentation site scored page by page, its glossary, and every comparison
  that waits for the naming decision.
- [CLI-SHAPE.md](CLI-SHAPE.md): a proposal to group the `alta` verbs (nothing renamed).
- [UI-KIT-BACKLOG.md](UI-KIT-BACKLOG.md): the components the marketplace will need from the UI kit.

## Elsewhere in the repository

- Root: `README.md`, `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`, `GOVERNANCE.md`, `MAINTAINERS.md`,
  `ROADMAP.md`, `TRADEMARKS.md`, `SUPPORT.md`, `NOTICE`, `THIRD-PARTY-NOTICES`.
- [../../rfcs/README.md](../../rfcs/README.md): how a change to a format is proposed.
- `registry/`: the template of the public charts repository (`altasystem-ai/registry`): its tools, workflows, documents and
  page, with two example charts. A change to one of them is made in both.
