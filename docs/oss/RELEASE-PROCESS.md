# Release process

Four packages are published to npm: `@altasystem/sdk`, `@altasystem/cli`, `@altasystem/ui-core`, `@altasystem/ui`.
They are versioned with [Changesets](https://github.com/changesets/changesets) and published with
[npm provenance](https://docs.npmjs.com/generating-provenance-statements) through trusted publishing. The game, the
desktop app and the docs site keep their own version and `CHANGELOG.md` and are not part of this process.

Today nothing is published: every package has `"private": true`, the version job is off, and the publish job is
unreachable. This page says how it works once the owner switches it on, and what to switch.

**The CLI first, by hand.** npm lets a package name its trusted publisher only once the package exists, so the first
version of `@altasystem/cli` (the one `registry`'s CI installs) is published by the owner from their own Terminal:
`bash scripts/publish-cli.sh` (try `--dry-run` first). It runs from an up-to-date, clean `main`, builds, runs the
CLI's tests, shows the package, logs in to npm only if needed, asks, then publishes; npm asks for the 2FA code itself
and no token goes through the script. Without CI there is no provenance statement for that version. The next
versions go through `release.yml` once the CLI's trusted publisher is set (step 3 below).

## How a change becomes a release

1. **In the pull request**: the contributor adds a changeset (`npm run changeset`, see `.changeset/README.md`). CI's
   `changeset` lane reminds them when a package changed without one; it never blocks.
2. **On `main`**: `release.yml`, job `version`, collects the changeset files into version bumps and changelog
   entries, in one pull request titled "Version packages". It is reviewed and merged like any other pull request
   (CI, code owner, merge queue).
3. **Publish**: a maintainer starts `release.yml` by hand (Actions, "Run workflow"). The job `publish` runs in the
   environment `npm`, which waits for the owner's approval, then runs `npx changeset publish`: each package whose
   version is not on npm yet is published with a provenance statement, and its git tag is created.

No npm token exists anywhere: the publish job proves its identity to npm with a short-lived OIDC token
(`id-token: write`), and npm accepts it because each package names this repository and this workflow as its trusted
publisher.

## What the owner switches on, in order

1. Decide the licence and the package names; remove `"private": true` from the four `package.json` files.
2. `.changeset/config.json` already versions private packages (`privatePackages.version: true`) so that the
   "Version packages" pull request works before the opening; it moves `@altasystem/sdk` with `@altasystem/cli`, and
   `@altasystem/ui-core` with `@altasystem/ui`, as two fixed pairs. Make `@changesets/cli` a dev dependency of the root
   package, with the script `changeset`, so that `npm run changeset` uses the pinned version, and check that
   `npx changeset status` lists the four packages (Changesets finds packages through npm workspaces).
3. Create the npm organisation `altasystem`, turn on two-factor authentication for every member, and for each
   package add a trusted publisher: this repository, workflow `release.yml`, environment `npm`.
4. In GitHub: create the environment `npm` with the owner as required reviewer and `main` as the only deployment
   branch; set the repository variable `RELEASE_ENABLED` to `true`.
5. In `.github/workflows/release.yml`, replace `if: false` on the `publish` job with
   `if: ${{ github.event_name == 'workflow_dispatch' && github.ref == 'refs/heads/main' }}`, and update
   `scripts/ci/check-workflows.mjs` (rule R6) and `tests/ci-workflows.test.ts` in the same pull request. That pull
   request is security-sensitive (it touches `.github/**`) and needs two maintainers.
6. Optionally, give the version job a GitHub App token instead of `GITHUB_TOKEN`: pull requests opened with
   `GITHUB_TOKEN` do not start other workflows, so CI on the "Version packages" pull request must be started by
   closing and reopening it (or by an empty commit from a maintainer).

## Docs, catalogue and Mac app (prepared, not run)

Hosts: docs at https://docs.altasystem.ai, the charts catalogue at https://registry.altasystem.ai (its
`index.json` is the default repository `alta` of `alta repo`), the game's site at https://world.altasystem.ai
(os.altasystem.ai redirects there), the worlds on `*.altaworlds.com`. DNS is the owner's.

- **Docs** (`.github/workflows/docs-deploy.yml`, `docs-site/wrangler.toml`): create the Cloudflare Pages project
  `alta-docs` and its custom domain `docs.altasystem.ai`; in `altasystem-ai/alta`, create the environment
  `docs-deploy` (deployment branch `main` only) with the secrets `CLOUDFLARE_API_TOKEN` (a token limited to
  "Cloudflare Pages: Edit" on that account) and `CLOUDFLARE_ACCOUNT_ID`; then set the repository variable
  `DOCS_DEPLOY_ENABLED` to `true`. The job runs only on a push to `main` of the public repository.
- **Catalogue** (`registry/.github/workflows/index.yml`, in `altasystem-ai/registry`): create the Pages project
  `alta-charts` and its domain `registry.altasystem.ai`; in the environment `index-signing` (branch `main` only), add
  `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` next to `CHARTS_INDEX_SIGNING_KEY`; set the variables
  `CHARTS_INDEX_URL=https://registry.altasystem.ai/index.json`, `CHARTS_ARCHIVES_URL=https://registry.altasystem.ai/archives`,
  `CHARTS_INDEX_KEY_ID`, then `CHARTS_INDEX_ENABLED=true`. The official key (D7) exists since 2026-12-06: the
  private half is `CHARTS_INDEX_SIGNING_KEY`, the public half `index-key.pub` in the registry, pinned in `DEFAULT_REPO`
  (`core/charts/repos.ts`).
- **Mac app** (`electron-builder.yml`, `publish`: GitHub Releases of `altasystem-ai/alta`, as a draft): a local
  `npm run dist` never publishes (`--publish never`). To publish a release, on the owner's Mac with the Developer ID
  identity: `npm run dist` (signed and notarized), then
  `gh release create v<version> "dist-app/Alta-World-<version>-arm64.dmg" --repo altasystem-ai/alta --draft`,
  check the draft, publish it. (The `publish` block lets electron-builder do the upload itself with `--publish always`
  and a `GH_TOKEN`, but only through `scripts/dist-mac.mjs`, which adds the signing: never from the bare config.)
  There is no in-app updater yet: an update is a new DMG from the Releases page (an updater needs the `zip` target
  and `electron-updater`, not added).

## Versions and promises

Package versions follow semver, independently of the standards' schema strings (`alta.chart/0.1`). Before 1.0, a
breaking change is a minor bump and its changeset says so in the first words. The stability promise of each package
is in its README.
