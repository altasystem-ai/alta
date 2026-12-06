# Licensing

**Decided on 2026-12-06** ([DECISIONS.md](DECISIONS.md#d3-licence)), and applied:

| Licence | Folders | Why |
|---|---|---|
| **Apache-2.0** | `docs/standards/` (format texts and JSON Schemas), `core/`, `packages/sdk/`, `packages/ui-core/`, `packages/ui/`, `tools/cli/`, `modules/local-tts/`, `modules/remarkable-tools/`, `runtimes/conformance/` (the conformance charts, added on 2026-12-06), `examples/` (an example chart keeps the licence its `chart.json` declares) | anyone may implement the standard, embed the SDK and the UI kit, and redistribute the CLI; explicit patent grant. `core/` is bundled into the SDK and the CLI, so it must be Apache-2.0 too |
| **FSL-1.1-ALv2** (Functional Source License 1.1, Apache 2.0 Future License) | `engine/`, `modules/`, `agents/`, `server/`, `client/`, `content/`, `universes/`, `shell/`, and anything not listed above | free to use, modify and redistribute for any purpose but a competing use (offering it as a commercial product or service that substitutes for it); hosting the service as a product stays Alta's; each version becomes Apache-2.0 two years after it is made available |
| private, not in the public snapshot | `cloud/`, `marketing/` | decision D2 |

- Full texts: [`LICENSES/Apache-2.0.txt`](../../LICENSES/Apache-2.0.txt) (identical to
  https://www.apache.org/licenses/LICENSE-2.0.txt, sha256 `cfc7749b…bc523d30`) and
  [`LICENSES/FSL-1.1-ALv2.md`](../../LICENSES/FSL-1.1-ALv2.md) (the template of https://fsl.software, identical to
  the one in the `getsentry/fsl.software` repository, filled with "Copyright 2026 Cervantes Technology (Alta System)"); a copy in each
  folder's `LICENSE`. The root [`LICENSE`](../../LICENSE) is the map.
- `"license"` fields: the four packages say `Apache-2.0`; `shell/package.json` says `FSL-1.1-ALv2`; the root
  `package.json` says `SEE LICENSE IN LICENSE`. Alta's charts: `engine/chart.json`, `agents/chart.json` and
  `modules/*/chart.json` say `FSL-1.1-ALv2`, except `local-tts` and `remarkable-tools` (`Apache-2.0`).
- FSL is source-available, not open source by the OSI definition: the public copy says so plainly.
- Not decided here: a separate licence for art and universe texts (they follow the game's FSL for now), and the
  docs site's own pages (they follow the root, FSL, for now; CC-BY-4.0 was the earlier recommendation).
- Contributions: a CLA ([CLA.md](../../CLA.md)), needed because the FSL parts are relicensed (to Apache-2.0 after
  two years) and the hosted service stays Alta's.

The rest of this page is the analysis that led to the decision, kept as it was written.

## Before the decision

- Root [`LICENSE`](../../LICENSE) and [`engine/LICENSE`](../../engine/LICENSE): MIT, copyright Alta System.
- Every `package.json` of the repository (root, `packages/sdk`, `packages/ui-core`, `packages/ui`, `tools/cli`) says
  `"license": "MIT"`.
- Every chart of Alta's own (`modules/*/chart.json`, `engine/chart.json`, `agents/chart.json`, and the examples) says
  `"MIT"`, except two examples that show a private team chart (`"Proprietary"`, on purpose).
- **Inconsistency to settle**: `modules/local-tts/` and `modules/remarkable-tools/` carry an Apache-2.0 `LICENSE` and
  `NOTICE`, while their `chart.json` says `"MIT"`. Whatever the decision, the two must agree.
- Alta System is the only copyright holder so far: changing the licence costs nothing until the first outside
  contribution is merged. After that, every contributor's code is under the licence it was contributed under.

## Options

| Option | What it gives | What it costs |
|---|---|---|
| MIT everywhere (status quo) | simplest, most permissive, known by everyone | no patent grant; anyone can host a closed fork of the engine and the catalogue |
| **Apache-2.0** for code | explicit patent grant with a retaliation clause, the norm in the ecosystem this project compares itself to (Helm, Kubernetes), a NOTICE file for attribution | slightly heavier (NOTICE, change notices); incompatible with GPLv2-only code, which this repository does not use |
| MPL-2.0 | file-level copyleft: changes to our files come back, new files may stay closed | less familiar to JavaScript contributors; friction for embedding the UI kit |
| AGPL-3.0 for server, engine, game | a hosted fork must publish its changes | many companies ban AGPL outright; would discourage integrators if applied to the UI kit or the SDK |
| BSL 1.1 or FSL-1.1-ALv2 for the hosted control plane | source visible, no competing hosted service for two years, then Apache-2.0 | not open source by the OSI definition, and must be said plainly; only makes sense for the cloud part |
| Split: format text vs code | the format pages under CC-BY-4.0 (anyone may implement them, with attribution); schemas and conformance examples under Apache-2.0 | two licences to explain |
| Content (art, universe texts, story) | CC-BY-4.0, or CC-BY-NC-4.0 if commercial reuse should be excluded | NC is not "open" for some distributors |

## Recommendation

- The format pages (`docs/standards/*.md`): **CC-BY-4.0**.
- Schemas, SDK, CLI, author MCP, UI kit, core, server, game client, engine, modules and core agents:
  **Apache-2.0**.
- The cloud control plane: private (or FSL-1.1-ALv2 if the owner wants it visible); see
  [OPEN-PRIVATE-SPLIT.md](OPEN-PRIVATE-SPLIT.md).
- Art and universe texts: a separate content licence, chosen with the owner.
- The names and logos: not licensed by any of these, see [TRADEMARKS.md](../../TRADEMARKS.md).

## DCO or CLA

**Decided on 2026-12-06: a CLA** ([CLA.md](../../CLA.md), checked by `.github/workflows/cla.yml`), since the FSL
parts are relicensed. The analysis below is the one that preceded the decision.

**Recommendation at the time: the DCO** (a `Signed-off-by` line on every commit, checked in CI), described in
[CONTRIBUTING.md](../../CONTRIBUTING.md#sign-the-cla). It states where the code comes from without
transferring any right.

A **CLA** (contributor licence agreement, for example through CLA Assistant) is only needed if Alta wants the right
to relicense outside contributions: a dual licence, or moving open code into a closed hosted product. If any part
that accepts outside pull requests ends under FSL or a commercial licence, that part switches to a CLA **before the
first outside merge**. The two can coexist: DCO for the open parts, CLA for that one part.

## Switching: one command

[`scripts/oss/set-license.mjs`](../../scripts/oss/set-license.mjs) rewrites the `"license"` fields of the
repository's own `package.json` files and of Alta's own charts. It only changes fields whose value is the old
licence (`--from`, default `MIT`), so the `"Proprietary"` examples and the test fixtures stay as they are. It is a
dry run unless `--write` is given, and it never touches `LICENSE` or `NOTICE` files: those are replaced by hand from
the official text of the chosen licence.

```sh
node scripts/oss/set-license.mjs --to Apache-2.0            # prints what would change, writes nothing
node scripts/oss/set-license.mjs --to Apache-2.0 --write    # rewrites the fields
node scripts/oss/set-license.mjs --to Apache-2.0 --only packages,tools   # the root package.json and these folders
```

The root `package.json` is always part of the run. The script does not touch the default that
`alta chart new` writes into a new author's chart (`license: "MIT"` in `packages/sdk/src/chart-scaffold.ts`):
an author's chart is under the author's choice, and that default is a separate decision.

After switching (owner):

1. Replace the root `LICENSE`, `engine/LICENSE` and each package's `LICENSE` with the official text.
2. Finish the [`NOTICE`](../../NOTICE) draft (required by Apache-2.0).
3. Add a `LICENSE` with CC-BY-4.0 to `docs/standards/` if the format text is split out.
4. Run `npm run check:content` (a chart's `license` is linted) and the full checks.
5. Say it in `CHANGELOG.md`: the change applies from that commit on; earlier commits stay under MIT.

The script was written, and run only in dry-run mode by its test; it has not been run with `--write`.
