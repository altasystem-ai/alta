# Rules for coding agents working in this repository

For contributors who use a coding agent (Claude Code, Codex, Cursor, ...). `CLAUDE.md` points here. Read
[CONTRIBUTING.md](CONTRIBUTING.md) too: everything it says applies to an agent's changes.

The repository has three layers: the protocol (Agent Charts), the engine (Alta OS) and the apps built on the engine
(Alta World, Alta Company). A file knows only its own layer and the ones below it (`tests/layers.test.ts`).

## 1. The standard comes first

Before you build anything a chart, a step, a check, a runtime adapter or an app's content does, read the standard
that covers it (`docs/standards/README.md` lists one page per contract, with its code). Then:

- **If the standard can express it, use the standard's fields.** No one-off code for one chart, one step or one
  piece of an app's content.
- **If it cannot, extend the standard first.** Add a check type, an executor, a field or a kind, documented on its
  page in `docs/standards/`, validated by `core/` and the SDK (`packages/sdk`: rule id in `rules.ts`, a fix, an
  errors-page anchor), in the JSON schemas, and in the docs reference (`npm run docs:ref`). A change to a format
  goes through an [RFC](rfcs/README.md).
- **The protocol knows no app.** A chart, a step, a check or an executor never names an app; what an app shows of a
  chart is an extension the app specifies and validates (`alta-chart-extensions-0.2` §3a). An app registers what is its own
  (its formats, its validators, its routes, its commands) in code, at a composition point.
- **What the engine does, an author can do.** Every proof and every action the engine or an app ships built in must
  be declarable by an author in a chart or a content file, and must pass `alta lint`. When you add one, add an author
  guide or an example.
- **A page never computes the machine's state.** Every app and the CLI read the machine's document (`alta.system/1`,
  `GET /api/system`, [docs/standards/alta-system-1.md](docs/standards/alta-system-1.md)): its two axes, its todos,
  its words. A state or a word the page needs and the document lacks is added to the document and its standard first.
- Closed lists stay closed to downloads: executors, check types, routes and actions are added in code, never by a
  chart or a content file. Nothing from a file is run as code.

## 2. Real actions run after the owner agrees

- An action that changes the owner's machine is an **executor**. It shows a plan card, runs only after the owner
  agrees, uses a constant argv (never a shell string), and is gated by a capability the owner starts the server with.
- A proof is a **read-only check**. It never reads, logs or returns a secret.
- A secret typed in a page goes only from the page to the owner's own server (token and exact Host/Origin checks,
  HTTPS when hosted), then straight to the target program (stdin or the program's own secret store, never argv). It
  is never logged, never in a URL, a save, the run journal or any file of an app, and never echoed back to the page.
  The field is a password field, autocomplete off, cleared after submit.

## 3. Safety on your machine

- Tests and demos never touch your real setup: they use a temporary `HOME`, the fake programs in `tests/fakes` and
  `ALTA_SANDBOX=1`. Do not run a real installer, a login or a config-changing command while developing.
- `./play.sh --demo` reads nothing of yours. Without `--demo`, writes stay off unless the server is started with the
  matching `--allow-*` flag.

## 4. Done means checked

Before you say a change is done, run:

```sh
npm run build && npm run lint && npx vitest run && npm run check:content && npm run docs:build
npx playwright test --trace off   # ports 8799/8798, or set ALTA_E2E_PORTS=<demo>,<write>
zsh engine/tests/run.sh           # when you touch engine/
```

While you work, and before each push, `npm run check:changed` runs the short loop: the same lanes as CI, narrowed to
the files you touched (types, the unit tests related to them, content, docs, workflows, the e2e specs that name them).
`-- --dry-run` prints the plan. It does not replace the full list above, which CI runs on every pull request.

For anything a person sees, look at it in a browser. For anything the docs tell a person to do, run it as they would.

### What "checked" means: four levels, each named for what was done

The tests of this repository meet the fake programs of `tests/fakes`, never the real ones: a green run says the change
agrees with what the fakes do, not that it works on a machine. So a change is reported at the level it reached, and
never above it:

1. **Coded**: the commands above pass.
2. **Tried on the fakes**: the flow was played in a sandbox (a temporary home, the fakes), by a test or by hand.
3. **Opened on a real machine**: the screen shows, with the machine's real data. Nothing was run.
4. **Played to the end on a real machine**: the flow was run to its last step with the real programs, and its effect
   was seen afterwards (a channel connected: a message sent through it got its answer).

- Only level 4 lets a pull request, a release note or a message say "works", "verified" or "fixed". Below it, say the
  level: "coded, tried on the fakes, not tried on a real machine".
- Opening a page, a drawer or a card and closing it is level 3, whatever was clicked to open it.
- A report has three parts, always: **played to the end** (with its proof: the end of what the flow printed, a
  screenshot of the last state), **not tried**, and **what is asked of the owner**. A report with no "not tried" part
  is not finished. Nothing is asked of the owner that the installed version cannot do.
- A release of the app is announced only after the flows it changes reached level 4 on the installed version.
- A defect a person reports is fixed as its kind, with a test that keeps the kind away, not as the one line they saw.

### The real tests have their accounts

Each developer connects their test accounts once (`npm run test:accounts`: Claude, the reMarkable, Telegram, Google).
Before a real test, `npm run test:accounts -- --check` says which ones answer; `--vm <vm>` signs a test VM in.

A test on a real machine never stops at Claude's sign-in, and never reports "no Claude account": the account of the tests
is kept on the owner's Mac. `zsh scripts/vm-test/claude-test-token.sh` checks that Claude answers with it, and makes it
again when Claude refuses it; `--vm <vm>` signs a test VM in, `--home <dir>` a temporary home on the Mac.
`npm run test:vm -- <dmg>` does all of it, from a blank Mac to the app used step by step. Read its last lines only (one per
step, then `RESULT:`), and a screenshot only when a step says FAIL; a step SKIPPED is reported as not tried. One step again,
on a VM kept with `--keep`: `node scripts/vm-test/play-app.mjs --vm <vm> --only <step>`. A local model never replaces Claude
in silence. When the token is refused: [scripts/vm-test/README.md](scripts/vm-test/README.md#the-claude-account-of-the-tests).

## 5. Writing

- Every text an owner or an author reads exists in English and in French, the same structure in both.
- The documentation of the protocol and of the engine (`docs-site/`, `README.md`, the exported standard) names no
  app: `tests/docs-no-game.test.ts` checks it. An app's documentation lives in its own space.
- One change per pull request, with what changed and why; add a changeset when a published package changes.
- No internal names (milestones, plans) in anything an owner or an author reads.
- The words of an interface address nobody: no "tu", no "vous", no "you", French instructions in the infinitive
  (the `impersonal` register of `packages/ui-core/src/strings/variants.ts`). The only exception is the game below.

### In Alta World

- Game texts in English and French (French with "tu": the game's own voice), neutral words only outside a universe
  (`tests/purity.test.ts`). What the engine, the shared UI elements or another app shows stays impersonal.
