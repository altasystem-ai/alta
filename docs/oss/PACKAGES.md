# The npm packages

Four packages leave this repository for the npm registry, under the scope `@altasystem`. They are ready to publish
and **not published**: every manifest keeps `"private": true` until the owner opens the repository.

| Package | Folder | What it is for | Version |
|---|---|---|---|
| `@altasystem/sdk` | `packages/sdk` | The standards as code: types and validators of every content file and of Agent Charts, JSON Schemas, skeletons, deterministic packing. For tools that write or check content. | 0.2.0 |
| `@altasystem/cli` | `tools/cli` | `alta`, the authors' command: chart new, lint, template, package, install, status, repairs. | 0.2.0 |
| `@altasystem/ui-core` | `packages/ui-core` | The headless half of the UI kit: the flows' state machines, the client of the owner's server, the words in English and French. | 0.1.0 |
| `@altasystem/ui` | `packages/ui` | The UI kit's Custom Elements and CSS (themes, Tailwind v3 and v4). Peer of `ui-core`. | 0.1.0 |

`tools/mcp/author` (the `alta-author` MCP server) is **not** proposed for the registry yet: it reads the
repository's guides, standards and examples at run time (`docs`, `genres`), so outside a checkout half of its tools
would have nothing to read. Two ways later: bundle the texts it reads into the package, or keep it reachable only as
`alta mcp --author` from a checkout (what it is today; the installed `alta` says so in one sentence).

## Public surface

| Package | Entry points | Also shipped |
|---|---|---|
| sdk | `@altasystem/sdk` (pure: no disk, no network), `@altasystem/sdk/node` (reads folders) | `@altasystem/sdk/schemas/<name>.schema.json` (written at pack time into `dist/schemas`) |
| cli | the `alta` bin | nothing importable but `package.json` |
| ui-core | `@altasystem/ui-core`, `@altasystem/ui-core/testing` (fake client, scenarios) | |
| ui | `@altasystem/ui` (classes, `configure`; defines nothing), `@altasystem/ui/register` (defines every element) | `styles.css`, `themes/*.css`, `tailwind.css`, `tailwind-preset.cjs` |

Every package: ES modules only, Node 20 or later, no runtime dependency (`core/` is bundled into each build), Apache-2.0
licence (the full text in each folder's `LICENSE`; `core/` is Apache-2.0 too, since every build bundles it; see
`docs/oss/LICENSING.md`), `publishConfig: { access: "public", provenance: true }`.

## Stability promise

- All four are 0.x. A minor version may change the API; a patch never does.
- `@altasystem/sdk` and `@altasystem/cli` share one version, the constant `SDK_VERSION` (`packages/sdk/src/index.ts`).
  A validator accepts documents written for its own minor version of a standard or an older one; a chart that uses
  a newer field sets `requires.alta`.
- `@altasystem/ui-core` and `@altasystem/ui` share one version, the constant `VERSION`
  (`packages/ui-core/src/index.ts`); `0.MINOR` follows the chart standard's `0.MINOR`, and `ui` asks for the same
  `0.MINOR` of `ui-core` as a peer.
- Element names and attributes, CLI verbs and options, and exported function names are the surface; anything under
  `dist/` that is not an entry point is not.

## How the packages are checked

```sh
node scripts/oss/pack-check.mjs        # --keep leaves the temp folder for a look
npx vitest run tests/packages-publish.test.ts
```

`pack-check` builds each package (its `prepack`), checks the dry-run file list (no sources, tests or maps, nothing
over 1 MB, README and LICENSE present, every `main`, `types`, `bin` and `exports` target present), packs into a temp
folder, reads every file of every tarball (no path outside `package/`, no home folder path, nothing `looksSecret`
flags), installs the four tarballs offline into an empty project with its own npm cache, imports every entry point,
and runs `alta version`, `alta chart new my-chart`, `alta lint my-chart`. It never publishes and sends nothing.

The test checks the manifests and replays each README's example on the sources.

## Workspaces

The root `package.json` declares `"workspaces": ["packages/*", "tools/cli"]`. Changesets finds packages through the
workspaces (without them it sees only the private root). After `npm install`, `node_modules/@altasystem/*` are links
to the folders and `node_modules/.bin/alta` is the CLI's bin. The build and the whole suite stay green with it.

## How a release happens

Versioning is by Changesets (`@changesets/cli`, `npm run changeset`). The release workflow and its gates are in
`docs/oss/RELEASE-PROCESS.md` (written with the contribution flow); in short:

1. A pull request that changes a published package adds a changeset (`npm run changeset`); when it bumps the SDK or
   the CLI it also bumps `SDK_VERSION`, when it bumps a UI package it also bumps `VERSION` in ui-core.
2. On `main`, the release workflow opens a "Version packages" pull request (`changeset version`: versions and
   `CHANGELOG.md` files).
3. Publishing is a separate job, started by hand, in an environment the owner approves, with npm trusted publishing
   and provenance (no long-lived npm token). It stays switched off until the owner opens the repository.
4. Before the first real release, the owner removes `"private": true` from the four manifests in one reviewed pull
   request, then runs `node scripts/oss/pack-check.mjs` once more.

Proposed `.changeset/config.json` (the contribution flow owns that folder; this is what was checked here with
`changeset status`):

```json
{
  "$schema": "../node_modules/@changesets/config/schema.json",
  "changelog": "@changesets/cli/changelog",
  "commit": false,
  "format": false,
  "fixed": [
    ["@altasystem/sdk", "@altasystem/cli"],
    ["@altasystem/ui-core", "@altasystem/ui"]
  ],
  "linked": [],
  "access": "public",
  "baseBranch": "main",
  "updateInternalDependencies": "patch",
  "ignore": [],
  "privatePackages": { "version": true, "tag": false }
}
```

`privatePackages.version: true` is needed while the manifests say `private`: without it Changesets skips them.

## What the owner does once

- Create the npm organisation `altasystem` (or confirm the scope is free and owned), with two-factor authentication
  required for every member.
- For each of the four packages, after its first publication or as a pending publisher: add a trusted publisher
  (GitHub Actions, this repository, the release workflow file, the `npm` environment). No automation token.
- Decide the licence (`docs/oss/LICENSING.md`); the switch rewrites the four `license` fields and `LICENSE` copies.
- Remove `"private": true` from the four manifests when the repository is public.

## Known limits

- `@altasystem/ui` ships its own copy of `ui-core`'s type declarations (`dist/types/packages/ui-core/…`), because its
  declarations are emitted from the sources with relative imports. Types from `@altasystem/ui` and from the peer
  `@altasystem/ui-core` are then two declarations of the same shapes. To fix in the UI build, after the rail work.
- `packages/ui/package.json` lists `registry.json` and `custom-elements.json` in `files`, but nothing generates them
  yet: npm skips them. When the UI build writes them, add them to `exports` and set `customElements`.
- Some CLI verbs need the repository: `alta lint --repo`, `alta world dev`, `alta mcp --author`, and `alta schemas` without
  `--out`. Outside a checkout each says so in one sentence (exit 1 or 2).
- The SDK writes its schemas at pack time, with the repository's own `alta` (`prepack`): packing works only from a
  checkout with `npm install` done.
