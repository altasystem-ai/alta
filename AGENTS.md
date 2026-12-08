# Rules for coding agents working in this repository

For contributors who use a coding agent (Claude Code, Codex, Cursor, ...). `CLAUDE.md` points here. Read
[CONTRIBUTING.md](CONTRIBUTING.md) too: everything it says applies to an agent's changes.

## 1. The standard comes first

Before you build anything a quest, a guide, a universe, a chart or a mission does, read the standard that covers it
(`docs/standards/README.md` lists one page per contract, with its code). Then:

- **If the standard can express it, use the standard's fields.** No one-off game code, no special case for one quest.
- **If it cannot, extend the standard first.** Add a check type, an executor, a field or a kind, documented on its
  page in `docs/standards/`, validated by `core/` and the SDK (`packages/sdk`: rule id in `rules.ts`, a fix, an
  errors-page anchor), in the JSON schemas, and in the docs reference (`npm run docs:ref`). A change to a format
  goes through an [RFC](rfcs/README.md).
- **What the game does, an author can do.** Every proof and every action of the built-in quests must be declarable by
  a quest author in a pack, and must pass `alta lint`. When you add one, add an author guide or an example.
- **A page never computes the machine's state.** World, Company and the CLI read the machine's document
  (`alta.system/1`, `GET /api/system`, [docs/standards/alta-system-1.md](docs/standards/alta-system-1.md)): its two
  axes, its todos, its words. A state or a word the page needs and the document lacks is added to the document and
  its standard first.
- Closed lists stay closed to downloads: executors, check types, routes and actions are added in code, never by a
  pack. Nothing from a file is run as code.

## 2. Real actions

- An action that changes the player's machine is an **executor**. It shows a plan card, runs only after the player
  agrees, uses a constant argv (never a shell string), and is gated by a capability the owner starts the server with.
- A proof is a **read-only check**. It never reads, logs or returns a secret.
- A secret typed in the game page goes only from the page to the player's own server (token and exact Host/Origin
  checks, HTTPS when hosted), then straight to the target program (stdin or the program's own secret store, never
  argv). It is never logged, never in a URL, the save, the run journal or any game file, and never echoed back to
  the page. The field is a password field, autocomplete off, cleared after submit.

## 3. Safety on your machine

- Tests and demos never touch your real setup: they use a temporary `HOME`, the fake programs in `tests/fakes` and
  `WORLD_SANDBOX=1`. Do not run a real installer, a login or a config-changing command while developing.
- `./play.sh --demo` reads nothing of yours. Without `--demo`, writes stay off unless the server is started with the
  matching `--allow-*` flag.

## 4. Done means checked

Before you say a change is done, run:

```sh
npm run build && npx tsc --noEmit && npx vitest run && npm run check:content && npm run docs:build
npx playwright test --trace off   # ports 8799/8798, or set WORLD_E2E_PORTS=<demo>,<write>
zsh engine/tests/run.sh           # when you touch engine/
```

While you work, and before each push, `npm run check:changed` runs the short loop: the same lanes as CI, narrowed to
the files you touched (types, the unit tests related to them, content, docs, workflows, the e2e specs that name them).
`-- --dry-run` prints the plan. It does not replace the full list above, which CI runs on every pull request.

For anything a person sees, look at it in a browser. For anything the docs tell a person to do, run it as they would.

## 5. Writing

- Game texts in English and French (French with "tu"), neutral words only outside a universe
  (`tests/purity.test.ts`).
- One change per pull request, with what changed and why; add a changeset when a published package changes.
- No internal names (milestones, plans) in anything a player or an author reads.
