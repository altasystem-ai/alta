# Roadmap

Where the project is going, in the order we expect to work on it. Nothing here has a date. Items move when an RFC is
accepted or when the work lands; follow the issues for detail.

## Now

- **Locality and external services in `alta.chart/0.1`**: a chart says whether it runs on the machine only, works
  offline first, or needs online services, and lists those services; `alta lint` checks the claim against what the
  chart names. See [RFC 0001](rfcs/0001-locality-and-external-services.md).
- **Marketplace metadata** on a chart (publisher, keywords, categories, icon, changes), all optional.
- **A repository index** (`alta.index/0.1`) and `alta repo` to add, update and search chart repositories.
- **Packages ready for npm**: `@altasystem/sdk`, `@altasystem/cli`, `@altasystem/ui-core`, `@altasystem/ui`.
- **Contribution flow**: CI on pull requests, CLA check, code owners, the pull request template.

## Next

- **Signed charts**: attestations (DSSE envelopes, Ed25519), `alta verify`, publisher keys in the index.
- **Computed risk level** for every chart, shown on the consent step and by `alta chart inspect`.
- **The core agents** on the chart protocol, like any third-party chart.
- **A public charts repository** with automated review: lint, digest, file-type gate, text heuristics, a network-off
  install test for charts that say they are local. See
  [docs/oss/MARKETPLACE-MODERATION.md](docs/oss/MARKETPLACE-MODERATION.md).

## Later

- **Release history and rollback**, pinning a release with a reason, a fingerprint of installed files before an
  upgrade.
- **A market window in the game**, reading the same index as the CLI.
- **`alta.chart/0.2`**: `locality` required on every kind that installs something, `author` as an object,
  `publisher/id` chart ids, SPDX licence expressions required. Through RFCs.
- **Paid charts and author payouts**: design only for now, see
  [docs/oss/MARKETPLACE-PAID.md](docs/oss/MARKETPLACE-PAID.md).

## Not planned

Templating inside charts, scripts run from a downloaded chart, an option that removes the consent step, telemetry or
update checks the person did not ask for ([docs/oss/TELEMETRY.md](docs/oss/TELEMETRY.md)), installs or updates
that happen in the background.
