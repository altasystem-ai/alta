# Release process

Two packages are published to npm: `@altasystem/cli` and `@altasystem/sdk`, a fixed pair (one version for both).
`@altasystem/ui-core` and `@altasystem/ui` are ready but keep `"private": true`, so nothing publishes them. They are
versioned with [Changesets](https://github.com/changesets/changesets) and published by
`.github/workflows/release.yml` with [npm provenance](https://docs.npmjs.com/generating-provenance-statements) through
trusted publishing. The game, the desktop app and the docs site keep their own version and `CHANGELOG.md` and are not
part of this process.

## How a change becomes a release

1. **In the pull request**: the contributor adds a changeset (`npm run changeset`, see `.changeset/README.md`). CI's
   `changeset` lane reminds them when a package changed without one; it never blocks.
2. **On `main`**: `release.yml` collects the changeset files into version bumps and changelog entries, in one pull
   request titled "Version packages". It is reviewed and merged like any other pull request (CI, code owner, merge
   queue).
3. **Publish**: the merge of that pull request is a push to `main` with no changeset left, so `release.yml` runs
   `npx changeset publish`: each public package whose version is not on npm yet is published with a provenance
   statement, and gets its git tag (`@altasystem/cli@<version>`) and its GitHub release. A package that failed (a
   transient error) is published by a re-run of the job, which skips what is already on npm.

**The app first, then the command.** `alta` writes the newest format of a chart, and the Mac app reads the formats it was
built with. When a format changes, the release of the app that reads it is published before the "Version packages" pull
request is merged: otherwise `npx @altasystem/cli` writes charts that no installed app can read.

No npm token exists anywhere: the job proves its identity to npm with a short-lived OIDC token (`id-token: write`),
and npm accepts it because each package names this repository and the workflow `release.yml` as its trusted
publisher. Pull requests opened with `GITHUB_TOKEN` do not start other workflows, so CI on the "Version packages"
pull request starts when a maintainer closes and reopens it.

## A new package

npm lets a package name its trusted publisher only once the package exists. To open one more package: remove its
`"private": true` and add it to `PUBLISHED` in `tests/packages-publish.test.ts`; after the merge, the owner publishes
its first version once from their own machine (`npm publish --provenance=false` in the package's folder, with npm's
2FA), then names the trusted publisher:

```sh
npm trust github @altasystem/<name> --repo altasystem-ai/alta --file release.yml --allow-publish --yes
```

Every later version goes through `release.yml`.

## Docs, catalogue and Mac app (prepared, not run)

Hosts: docs at https://docs.altasystem.ai, the charts catalogue at https://registry.altasystem.ai (its
`index.json` is the default repository `alta` of `alta repo`), the game's site at https://world.altasystem.ai,
the worlds on `*.altaworlds.com`. DNS is the owner's.

- **Docs** (`.github/workflows/docs-deploy.yml`, `docs-site/wrangler.toml`): create the Cloudflare Pages project
  `alta-docs` and its custom domain `docs.altasystem.ai`; in `altasystem-ai/alta`, create the environment
  `docs-deploy` (deployment branch `main` only) with the secrets `CLOUDFLARE_API_TOKEN` (a token limited to
  "Cloudflare Pages: Edit" on that account) and `CLOUDFLARE_ACCOUNT_ID`; then set the repository variable
  `DOCS_DEPLOY_ENABLED` to `true`. The job runs only on a push to `main` of the public repository.
- **Catalogue** (`registry/.github/workflows/index.yml`, in `altasystem-ai/registry`): create the Pages project
  `alta-charts` and its domain `registry.altasystem.ai`; in the environment `index-signing` (branch `main` only), add
  `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` next to `CHARTS_INDEX_SIGNING_KEY`; set the variables
  `CHARTS_INDEX_URL=https://registry.altasystem.ai/index.json`, `CHARTS_ARCHIVES_URL=https://registry.altasystem.ai/archives`,
  then `CHARTS_INDEX_ENABLED=true`. The official key (D7) exists since 2026-12-06: the
  private half is `CHARTS_INDEX_SIGNING_KEY`, the public half `index-key.pub` in the registry, pinned in `DEFAULT_REPO`
  (`core/charts/repos.ts`).
- **Mac app** (`electron-builder.yml`, `publish`: GitHub Releases of `altasystem-ai/alta`, as a draft): a local
  `npm run dist` never publishes (`--publish never`). To publish a release, on the owner's Mac with the Developer ID
  identity: first `bash scripts/ci/app-release-gate.sh <version>`, which plays the conformance charts and the app's
  channel connections, the Telegram group with one topic per agent (`scripts/ci/live-telegram-group.mjs`) and Telegram
  paired after an install without a channel (`scripts/ci/live-telegram-install.mjs`), on a real
  OpenClaw in a throwaway home (`scripts/ci/live-openclaw.sh`) and writes its proof,
  `dist-app/Alta-OS-<version>.live.txt`, only when they pass: no proof, no release, and the proof is joined to the
  draft below. With a bot kept for tests (its token in `~/.alta-live/telegram-token`, mode 600) the Telegram
  connection is played to the bot's answer; without it the proof says the answer was not tried. Then
  `npm run dist` (signed and notarized), then
  `shasum -a 256 Alta-OS-<version>-arm64.dmg > Alta-OS-<version>-arm64.dmg.sha256` (in `dist-app/`), then
  `gh release create v<version> "dist-app/Alta-OS-<version>-arm64.dmg" "dist-app/Alta-OS-<version>-arm64.dmg.sha256"
  "dist-app/Alta-OS-<version>.live.txt" --repo altasystem-ai/alta --draft --title "Alta OS <version> (alpha)"`, install
  the draft's DMG, play to the end the flows the version changes on the installed app (AGENTS.md §4, level 4), then
  publish it. That pass is the release tester: `node qa/tester/run.mjs --app <the DMG> --flows
  telegram,whatsapp,claude-renew` ([qa/tester/README.md](../../qa/tester/README.md)): another agent (Codex, signed in
  with ChatGPT) clicks through the installed app and writes a report in three parts; attach its `report.md` to the
  draft, and publish only when it exits 0. While Alta OS is
  in alpha, the title says so ("(alpha)"), but the release is never marked as a prerelease: the updater below skips
  prereleases. (The `publish` block lets electron-builder do the upload itself with `--publish always`
  and a `GH_TOKEN`, but only through `scripts/dist-mac.mjs`, which adds the signing: never from the bare config.)
  **The app updates itself from that release** (`server/lib/update.mjs`): it reads the published releases of the
  repository (never a draft or a prerelease) at start and every six hours, and keeps those tagged `v<x.y.z>` that
  carry `Alta-OS-<x.y.z>-arm64.dmg`. A newer one shows a card at the foot of the left bar; on a press it downloads the
  DMG, refuses it unless its size and sha256 are those GitHub announces for the asset, takes its `Alta OS.app` out,
  checks its bundle id, its version and its signature (the same Developer ID team as the running app, when the
  running app has one), then on a second press quits, puts the new app in place of the old one (the old one comes
  back if that fails) and opens again. So a release is ready for the updater when its tag is `v<version>`, the
  version in `package.json` is that version, and the DMG keeps its name. An app opened from the DMG or translocated by
  macOS cannot replace itself: the card links to the release instead.

## Versions and promises

Package versions follow semver, independently of the standards' schema strings (`alta.chart/0.2`). Before 1.0, a
breaking change is a minor bump and its changeset says so in the first words. The stability promise of each package
is in its README.
