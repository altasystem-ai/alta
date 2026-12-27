# What is open and what stays private

**Decided on 2026-12-06**: `cloud/` and `marketing/` stay private; the rest is open, as proposed below. The public snapshot (D1) leaves the private folders out, with the list in
[DECISIONS.md](DECISIONS.md#d1-how-the-repository-becomes-public). The table "What breaks if `cloud/` is cut out"
below is what the snapshot had to fix: the private files it names are not in this repository. The decision is recorded in
[DECISIONS.md](DECISIONS.md#d2-what-is-open-and-what-stays-private).

## The proposal

| Part | Paths | Proposal | Why |
|---|---|---|---|
| The formats | `docs/standards/**` (except `GAPS.md`), `docs/standards/schemas/**` | open | the point of a standard is that others implement it |
| SDK, CLI, author MCP | `packages/sdk`, `tools/cli`, `tools/mcp` | open, published on npm | what authors install |
| UI kit | `packages/ui-core`, `packages/ui` | open, published on npm | lets others render charts and quests |
| Core, local server, game, universes, content | `core`, `server`, `client`, `universes`, `content` | open | the reference reader of the formats |
| Engine, modules, core agents | `engine`, `modules`, `agents` | open | it is what makes a chart real; a closed engine makes the standard a brochure |
| Desktop app | `shell`, `electron-builder.yml`, `scripts/signing-*` | open code | signing material is already ignored by git and stays out |
| Docs site, examples | `docs-site`, `examples` | open | |
| World forge | `tools/forge` | open | it calls a model API only with the key the person sets (`ANTHROPIC_API_KEY`) and the server flag `--allow-forge` |
| Cloud control plane, billing, VM image, gateway, marketing site | `cloud/**`, `service/`, `.dockerignore` | **private**, moved to its own repository before opening | runs Alta's hosted business; alternative: visible under a source-available licence ([LICENSING.md](LICENSING.md)) |
| Marketing | `marketing/**` | private | branded copy and assets |
| Internal planning | `HANDOFF.md`, `docs/PLAN.md`, `docs/PLAN-V2.md`, `docs/PLAN-V3.md`, `docs/PLAN-V4.md`, `docs/PLAN-DMG.md`, `docs/CLOUD-NIGHT.md`, `docs/DO-IT.md`, `docs/DOCS-V2.md`, `docs/ONBOARDING-V2.md`, `docs/STATUS.md`, `docs/TEST-CLEAN-INSTALL.md`, `docs/REAL-OPENCLAW.md`, `docs/ui/PLAN.md`, `docs/standards/GAPS.md`, `docs/oss/handoff/`, `docs/archive/` | private archive | written for the team, never reviewed for an outside reader; [ROADMAP.md](../../ROADMAP.md) replaces them |
| Agent instructions | `AGENTS.md`, `CLAUDE.md` | open after review | useful to contributors who use coding agents; today they name private paths and should be rewritten for outsiders first |
| Marketplace index and review tooling | a new public charts repository | open | |
| Marketplace accounts, purchases, licences, payouts | new code in the private cloud | private | see [MARKETPLACE-PAID.md](MARKETPLACE-PAID.md) |

## Files to review before opening, whatever the choice

- `docs/shots/*.png`: screenshots of a real machine; at least one shows a personal account name. Replace them with
  demo-state captures (`./play.sh --demo`) or keep them private.
- `docs/guides/**`: internal French author guides; check they say nothing the docs site does not already say.
- `docs/SIGNING.md`: names the signing setup of the desktop app; check it holds no identifier that should stay
  private.
- Every `README.md` under `modules/`, `engine/` and `agents/`: written for the team.

The secrets audit of the tree and of the history is a separate step, run and read by the owner.

## What breaks if `cloud/` is cut out

Found by searching the tracked files for `cloud/` outside the folder.

| Where | What it uses | What to do |
|---|---|---|
| root `package.json` scripts `cloud:dev`, `cloud:e2e`, `cloud:check` | `cloud/dev/up.ts`, `cloud/playwright.config.ts`, `cloud/scripts/gen-catalog.mjs`, Deno | remove the three scripts in the open tree; they move with `cloud/` |
| root `package.json` dev dependency `postgres` | only used by `tests/helpers/pg.ts` for the control plane's tests | remove it with them |
| `tsconfig.json` `exclude` | five `cloud/…` paths | drop the entries (harmless if left) |
| `tests/cloud-*.test.ts` (10 files), `tests/e2e-cloud/`, `tests/fakes/fly-api.ts`, `tests/helpers/pg.ts` | the control plane, billing, gateway, image, LLM proxy, site | move with `cloud/` |
| `tests/site-spec.test.ts` | imports `cloud/site/spec/build-content.mjs` and reads `marketing/` | move with `cloud/` |
| `tests/marketing.test.ts` | reads `marketing/` | move with `marketing/` |
| `tests/purity.test.ts` | a comment and an exclusion for `cloud/site/` | update the comment; the test keeps working |
| `docs/standards/alta-control-0.1.md` and its generated page `docs-site/reference/advanced/specs/alta-control-0.1.md`, plus links from `specs/index.md`, `hosted-mode.md`, `runs-routes-checks.md`, `internals.md` (en and fr) | the control plane's contract | keep a short public page saying what the open server expects from a host (the signed header of hosted mode), drop the billing parts, regenerate |
| `docs-site/public/_redirects` | two redirects of the old `alta-control-0.1` reference URL | keep them pointing to the internals page, or drop them with the page |
| `docs-site/scripts/lib.mjs` | turns `cloud/…` and `marketing/…` paths into links to the repository | drop the two words from the pattern so no dead link is produced |
| `server/lib/mode.mjs`, `server/routes/host.mjs` | comments naming the gateway and the VM agent | reword; the code does not import them. Hosted mode itself stays in the open server: it is the contract a host must meet |
| `engine/lib/alta_platform.py` | comments naming the image's Dockerfile and supervisord file | reword; the container platform code stays |
| `.dockerignore` | belongs to the image build | moves with `cloud/` |
| `HANDOFF.md` and the internal planning files | many references | private anyway |

Nothing in `core/`, `client/`, `packages/` or `tools/` imports `cloud/`.

## How to do it (owner)

1. Decide this table and the way the repository becomes public ([DECISIONS.md](DECISIONS.md#d1-how-the-repository-becomes-public)).
2. Create the private repository for `cloud/` and `marketing/`, copy them with their tests.
3. In the tree that will be public, make the edits of the table above in one pull request, run the full checks.
4. Run the secrets audit on that tree; rotate anything it finds even if the file is removed.
