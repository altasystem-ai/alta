# The shape of the `alta` command: a proposal

Status: proposal of 2026-12-06, not adopted. Nothing is renamed by this document. "Today" below is that day: the command has
more verbs since (`alta help` lists them).

## Today

`alta` has 19 verbs at the top level (`tools/cli/src/main.ts`, `VERBS`), plus `help` and `version`:

| Group | Verbs |
|---|---|
| Write content | `new` (quest packs, universes, missions…), `chart new`, `dev`, `schemas` |
| Read a chart | `chart inspect` |
| Check and pack | `lint` (alias `check`), `package` (alias `pack`), `template`, `verify`, `attest` |
| Run on a machine | `install`, `upgrade`, `rollback`, `uninstall`, `status`, `repairs`, `chart pin`, `chart unpin` |
| Marketplace | `repo` (`add`, `list`, `update`, `remove`, `index`, `sign`, `search`), `search`, `pull`, `publish` |
| Reserved (exit 3) | `mcp --world` (`mcp --author` works) |

What a reader meets: `chart` has subcommands (`new`, `inspect`, `pin`, `unpin`), yet most chart verbs sit at the
top level. `new` and `chart new` are two ways to start, for two kinds of content. `search` and `repo search` are the
same command. A person who learns charts first finds no `alta chart …` family to explore with `--help`.

## Proposal

Group the chart verbs under `alta chart …`, keep the verbs a person types every day as top-level shortcuts, and keep
every current spelling working.

| Proposed | Today | Kept as a shortcut |
|---|---|---|
| `alta chart new <dir>` | `alta chart new` | (unchanged) |
| `alta chart lint [path…]` | `alta lint` | `alta lint`, `alta check` |
| `alta chart package <dir>` | `alta package` | `alta package`, `alta pack` |
| `alta chart template <dir>` | `alta template` | `alta template` |
| `alta chart verify <dir\|archive>` | `alta verify` | `alta verify` |
| `alta chart attest <dir>` | `alta attest` | none (maintainers only) |
| `alta chart install <id>` | `alta install` | `alta install` |
| `alta chart upgrade <id>` | `alta upgrade` | `alta upgrade` |
| `alta chart rollback <id>` | `alta rollback` | `alta rollback` |
| `alta chart inspect`, `pin`, `unpin` | (unchanged) | |
| `alta chart uninstall <id>` | `alta uninstall` | `alta uninstall` |
| `alta chart status [id]` | `alta status` | `alta status` |
| `alta chart repairs …` | `alta repairs` | none |
| `alta chart search [words]` | `alta search`, `alta repo search` | `alta search` |
| `alta chart pull <id>` | `alta pull` | `alta pull` |
| `alta chart publish <dir>` | `alta publish` | `alta publish` |
| `alta repo …` | `alta repo …` | (unchanged: repositories are their own noun) |
| `alta new <genre>`, `alta dev`, `alta schemas` | (unchanged) | content of the game, not charts |

Rules that keep it safe:

- **No spelling disappears.** Each shortcut is an alias in `ALIASES` (the mechanism `check` and `pack` already use);
  `alta help` lists the grouped form first and names the shortcut. Exit codes do not change.
- **One page per command**, at the grouped address (`/reference/cli/chart-install`); the current addresses
  (`/reference/cli/install`) get a 301 in `docs-site/public/_redirects` and stay valid anchors for the anchors lock.
- **Pages keep teaching the short form** (`alta install`): it is what people type. The grouped form appears in the
  reference and in `alta chart --help`.
- `alta help --json` gains an `aliases` entry per shortcut, so agents and the MCP server see both.

What it costs a person: nothing to relearn. What it gives: `alta chart --help` lists everything a chart can go
through, in the order of its life (new, lint, package, verify, publish, pull, inspect, install, upgrade, rollback,
pin, status, repairs, uninstall).

## What a rename would touch

Counted on `oss/wp-08-docs` after merging `oss/integration` (pages that write `alta <verb>`; English and French
counted separately; tests that name the verb as a string or in a command).

| Verb | English pages | French pages | Test files | Standards, examples, READMEs |
|---|---|---|---|---|
| `lint` | 83 | 76 | 8 | 16 |
| `dev` | 26 | 26 | 2 | 1 |
| `new` | 23 | 22 | 7 | 1 |
| `package` | 21 | 17 | 8 | 7 |
| `install` | 20 | 18 | 23 | 3 |
| `repo` | 18 | 12 | 4 | 5 |
| `chart new` | 16 | 15 | 2 | 2 |
| `template` | 16 | 13 | 2 | 3 |
| `publish` | 12 | 12 | 4 | 0 |
| `search` | 12 | 11 | 5 | 1 |
| `pull` | 11 | 10 | 4 | 2 |
| `status` | 10 | 9 | 19 | 1 |
| `uninstall` | 8 | 7 | 4 | 1 |
| `upgrade` | 7 | 6 | 2 | 1 |
| `repairs` | 6 | 5 | 3 | 1 |
| `verify` | 6 | 3 | 2 | 3 |
| `attest` | 6 | 3 | 2 | 2 |
| `schemas` | 5 | 5 | 2 | 0 |

With shortcuts kept, none of those pages has to change. The files that do change:

- `tools/cli/src/main.ts`: `VERBS`, `ALIASES`, the `CommandSpec` of each grouped verb, the dispatch of `chart`.
- `docs-site/scripts/gen-cli.mjs` and `docs-site/.vitepress/nav.ts` (`CLI_VERBS`): one page per grouped command, the
  redirects of the old addresses.
- `docs-site/anchors.lock.json` (checked by `docs-site/scripts/anchors.mjs`): the new anchors.
- `tests/cli.test.ts` (the list of verbs), `tests/cli-polish.test.ts` (help text), `tests/docs-site.test.ts` (no
  orphan, redirects), `tests/docs-snippets.test.ts` (examples replayed from `alta help --json`).
- `docs/standards/alta-chart-extensions-0.2.md` §20 (the commands), `tools/mcp` where its tool descriptions name a
  verb, `CHANGELOG.md` (a minor version: new spellings, nothing removed).
- The game's quests that print an `alta` command (`content/`, checked by `tests/purity.test.ts`): none need to change
  if the short forms stay.

## Not proposed

- Moving `repo` under `chart`: a repository holds charts but is its own thing; `alta repo add` reads well.
- Renaming `new` to `create`: `alta new` is in every quickstart and matches `npm init`-style habits.
- Removing `alta search` in favour of `alta repo search`: searching is what people do; repositories are a detail.
