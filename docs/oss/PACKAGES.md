# The npm packages

Four packages of this repository are made for the npm registry, under the scope `@altasystem`. `@altasystem/sdk` and
`@altasystem/cli` are **published**; `@altasystem/ui-core` and `@altasystem/ui` are ready and keep `"private": true`, so
nothing publishes them.

| Package | Folder | What it is for | On npm |
|---|---|---|---|
| `@altasystem/sdk` | `packages/sdk` | The standards as code: types and validators of every content file and of Agent Charts, JSON Schemas, skeletons, deterministic packing. For tools that write or check content. | yes |
| `@altasystem/cli` | `tools/cli` | `alta`, the authors' command: chart new, lint, template, package, install, status, repairs. | yes |
| `@altasystem/ui-core` | `packages/ui-core` | The headless half of the UI kit: the flows' state machines, the client of the owner's server, the words in English and French. | no |
| `@altasystem/ui` | `packages/ui` | The UI kit's Custom Elements and CSS (themes, Tailwind v3 and v4). Peer of `ui-core`. | no |

`tools/mcp/author` (the `alta-author` MCP server) is **not** proposed for the registry yet: it reads the
repository's guides, standards and examples at run time (`docs`, `genres`), so outside a checkout half of its tools
would have nothing to read. Two ways later: bundle the texts it reads into the package, or keep it reachable only as
`alta mcp --author` from a checkout (what it is today; the installed `alta` says so in one sentence).

## Public surface

| Package | Entry points | Also shipped |
|---|---|---|
| sdk | `@altasystem/sdk` (pure: no disk, no network), `@altasystem/sdk/world` (Alta World's formats), `@altasystem/sdk/node` (reads folders) | `@altasystem/sdk/schemas/<name>.schema.json` (written at pack time into `dist/schemas`) |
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
`docs/oss/RELEASE-PROCESS.md`; in short:

1. A pull request that changes a published package adds a changeset (`npm run changeset`).
2. On `main`, the release workflow opens a "Version packages" pull request (`scripts/oss/version-packages.mjs`:
   versions, `CHANGELOG.md` files, the constants `SDK_VERSION` and `VERSION`).
3. Once that pull request is merged, the same workflow publishes each public package whose version is not on npm yet,
   with npm trusted publishing and provenance (no npm token).

`.changeset/config.json`:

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

`privatePackages.version: true` is needed while the two UI manifests say `private`: without it Changesets skips them.

## Opening one more package

To publish one of the two UI packages: the steps of [RELEASE-PROCESS.md](RELEASE-PROCESS.md#a-new-package), which start by
removing its `"private": true`.

## Known limits

- `@altasystem/ui` ships its own copy of `ui-core`'s type declarations (`dist/types/packages/ui-core/…`), because its
  declarations are emitted from the sources with relative imports. Types from `@altasystem/ui` and from the peer
  `@altasystem/ui-core` are then two declarations of the same shapes. To fix in the UI build, after the rail work.
- Some CLI verbs need the repository: `alta lint --repo`, `alta world dev`, `alta mcp --author`, and `alta schemas` without
  `--out`. Outside a checkout each says so in one sentence (exit 1 or 2).
- The SDK writes its schemas at pack time, with the repository's own `alta` (`prepack`): packing works only from a
  checkout with `npm install` done.
