# Contributing

Thank you for wanting to help. This page says how a change gets in, what we check, and what we cannot accept here.
It is short on purpose; the formats themselves are in [`docs/standards/`](docs/standards/README.md).

## Before you start

- **A small fix** (a typo, a broken link, a failing test, a clear bug with a test that shows it): open a pull request
  directly.
- **A feature, a new executor, a new check type, or anything a person will see**: open an issue first and say what
  problem it solves. We would rather agree on the shape before you spend an evening on it.
- **A change to a format** (a field, a kind, a rule of `alta lint`, a schema string): write an RFC first, see
  [`rfcs/README.md`](rfcs/README.md).
- **A chart for the catalogue** (an agent, a module, a skill, content you want others to install): it does not go
  into this repository. Charts are submitted to the separate charts repository (not open yet; see
  [ROADMAP.md](ROADMAP.md)).

One concern per pull request. Please keep at most 5 pull requests open at a time.

## The rule that matters most: the standard comes first

The repository has three layers: the protocol (Agent Charts), the engine (Alta OS) and the apps built on the engine.
A file knows only its own layer and the ones below it (`tests/layers.test.ts`). Everything the engine, the CLI, the
server or an app does with a chart, a step or a content file is written down in a format page under
`docs/standards/`, and checked by code in `core/` and the SDK (`packages/sdk`). So:

1. If the format can already say what you need, use its fields. No special case for one chart, one step or one piece
   of an app's content.
2. If it cannot, change the format first: the field on its page in `docs/standards/`, the validator in `core/`, the
   rule in `packages/sdk/src/rules.ts` with a fix and an anchor on the errors page, the JSON schema
   (`npm run alta -- schemas`), the generated reference (`npm run docs:gen`), and an example under `examples/`.
3. The protocol knows no app: a chart, a step, a check or an executor never names one. An app registers what is its
   own (its formats and their validators, its routes, its commands) in code, and what it shows of a chart is an
   extension it specifies.
4. What the engine does, an author can do: a proof or an action that the engine or an app ships built in must be
   something an author can declare in a chart or a content file, and that passes `alta lint`.
5. Closed lists stay closed: executors, check types, routes and actions are added in code, reviewed, never by a
   downloaded file. Nothing read from a file is run as code. A pull request that adds a new executor without the
   format change and its tests will be asked to add them.

## Safety rules for code and tests: real actions run after the owner agrees

- An action that changes the owner's machine is an **executor**: it shows a plan, runs only after the owner agrees,
  uses a fixed argument list (never a shell string), and is gated by a capability the server is started with.
- A proof is a **read-only check**. It never reads, logs or returns a secret.
- A secret goes from the page to the owner's own server and straight to the target program (stdin or its own
  secret store). It is never logged, never put in a URL, an app's file, a journal or an argument list.
- **Tests use fakes only.** Never write to a real `~/.openclaw` or `~/.config/alta`, never run a real installer or a
  real login. Tests run with a temporary home, the fake programs of [`tests/fakes`](tests/fakes) and
  `ALTA_SANDBOX=1` (the server then refuses to run a program that is not a fake). Do not weaken a fake to make a
  test pass: a weakened fake hides a real write.

## Texts

Every text an owner or an author reads exists in English and in French, with the same structure in both; the French
of the documentation says "tu", except in a space whose tone says otherwise (`tone` in `docs-site/scripts/sites.mjs`). The
documentation of the protocol and of the engine (`docs-site/`, `README.md`, the exported standard) names no app and
never calls an owner's machine "a world": `tests/docs-no-game.test.ts` checks it, and an app's documentation lives in
its own space.

The words of an interface (a page, a plan card, a run, a message of the server) address nobody, in both languages: no
"tu", no "vous", no "you", French instructions in the infinitive (`register: "impersonal"`, see "Languages" in `docs/ui/DESIGN.md`).

### In Alta World

The game's own texts say "tu": it is the game's voice, and the only exception to the rule above. Outside a universe folder, use neutral words (`entity`, never a word that belongs to one
universe): `tests/purity.test.ts` checks it.

## Run the checks

```sh
npm install
npm run build
npm run typecheck              # tsc: the page, core/, the packages, and the server (tsconfig.server.json)
npm run lint                   # ESLint: server/ and runtimes/
npx vitest run
npm run check:content          # alta lint on all the content of the repository
npm run docs:build             # fails on a dead link or a stale generated page
zsh engine/tests/run.sh        # the engine's own tests
npx playwright test --trace off
```

The browser tests start local servers (8799, 8798, and 8797 for the Flows console's server). If the default ports are
taken (for example by another checkout), pick free ones: `ALTA_E2E_PORTS=8841,8842 npx playwright test --trace off`
(the flows server then takes the port just below, 8840, or a third value). The `ui` project also reads
`ALTA_UI_PORT`.

## The pull request

The template asks for:

- **What problem this solves**, in a sentence or two.
- **What changed.**
- **Evidence**: the commands you ran and what they printed; a screenshot for anything a person sees.
- **Which format page** you read or changed.
- **The CLA**, signed once (see below).

Do not edit `CHANGELOG.md`: it is written at release time. If you change a published package (`packages/*`,
`tools/cli`), add a changeset when the repository has the release tooling for it; CI will remind you.

### Sign the CLA

Before your first pull request is merged, read the [Contributor Licence Agreement](CLA.md) and sign it once: you keep
your copyright and give Alta System the rights to ship your change under this repository's licences ([LICENSE](LICENSE)),
including the parts under the Functional Source License. To sign, add your entry to
[`.github/cla/signatures.json`](.github/cla/signatures.json) in your pull request; only the digest of your commit
e-mail is stored:

```sh
node scripts/ci/check-cla.mjs --hash "$(git config user.email)"
```

The `cla` check refuses a pull request with a commit whose author has not signed (switched off until the owner turns
it on). A company signs the corporate agreement once for its employees.

### Written with an AI assistant

Welcome, under the same bar as any other change: you are the author, you read every line, and the evidence section
shows the checks you ran yourself. You do not have to say which tool you used.

## Review

A maintainer of the area reviews (see [MAINTAINERS.md](MAINTAINERS.md) and [GOVERNANCE.md](GOVERNANCE.md)). Changes
to security-sensitive paths (the executors, sign-ins, the server's HTTP and secrets code, the engine installer and
hooks, the CI files, the lock file, the fakes) need a second maintainer. An automated reviewer may leave a comment
when a maintainer asks for it; it gives advice, it never approves or merges. Pull requests are squash-merged.

## Security issues

Never in a public issue or pull request. See [SECURITY.md](SECURITY.md).

## Conduct

Everyone taking part follows the [Code of Conduct](CODE_OF_CONDUCT.md).
