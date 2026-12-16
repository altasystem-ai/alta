# Contributing

Thank you for wanting to help. By the end of this page you know which path your change takes, how to run the checks
CI runs, and what a pull request must hold to be merged. The formats themselves are in
[`docs/standards/`](docs/standards/README.md).

## Before you start

| Your change | How it starts |
|---|---|
| **A small fix**: a typo, a broken link, a failing test, a clear bug with a test that shows it | Open a pull request directly. |
| **A feature, a new executor, a new check type, or anything a person will see** | Open an issue first and say what problem it solves. We would rather agree on the shape before you spend an evening on it. |
| **A change to a format**: a field, a kind, a rule of `alta lint`, a schema string | Write an RFC first: [`rfcs/README.md`](rfcs/README.md). |
| **A chart for the store**: an agent, a team, a skill, a module you want others to install | It does not go into this repository. Open a pull request in the community registry, [altasystem-ai/registry](https://github.com/altasystem-ai/registry): see [Publish a chart](https://docs.altasystem.ai/marketplace/publish). |
| **A security problem** | Never in a public issue or pull request: [SECURITY.md](SECURITY.md). |

One concern per pull request. Please keep at most 5 pull requests open at a time.

## Your first contribution

### 1. Set up

You need Node 22.18 or later and git. The browser tests also need Google Chrome, and the engine's tests need zsh.

```sh
git clone https://github.com/<you>/alta.git
cd alta
npm ci
git checkout -b <branch>
```

`<you>` is your GitHub handle, once you have forked the repository. `<branch>` is a short name for your change.
`npm ci` installs the dependencies the lock file names; nothing here signs in anywhere.

To see the product while you work, `npm run app -- --demo` builds the app and opens it on a demo machine: it reads
nothing of your Mac.

### 2. Make the change

Read [the rule that matters most](#the-rule-that-matters-most-the-standard-comes-first) and the
[safety rules](#safety-rules-for-code-and-tests-real-actions-run-after-the-owner-agrees) below before you write code.
Three of them catch most first pull requests: the standard comes first, tests use fakes only, and every text exists
in English and in French.

Generated files (the reference pages of the docs, the JSON Schemas) are regenerated, never edited by hand:
`npm run docs:gen` and `npm run alta -- schemas`.

### 3. Run the short loop while you work

```sh
npm run check:changed
```

It runs the lanes of CI narrowed to the files you touched: types, the unit tests related to them, content, docs,
workflows, and the browser tests that name them. `npm run check:changed -- --dry-run` prints the plan and runs
nothing. With a few pages of the docs and one file of their theme changed, it prints:

```text
Changed since HEAD: 5 file(s). Lanes: code, docs.
  - types: npm run typecheck
  - unit (related): npx vitest related --run --passWithNoTests docs-site/.vitepress/nav.ts
  - docs: npm run docs:build
  - docs vocabulary: npx vitest run tests/docs-no-game.test.ts
```

The short loop does not replace the full checks: CI runs all of them on every pull request.

### 4. Run the full checks before you open the pull request

```sh
npm run build
npm run typecheck              # tsc: the page, core/, the packages, and the server (tsconfig.server.json)
npm run lint                   # ESLint: server/ and runtimes/
npx vitest run
npm run check:content          # alta lint on all the content of the repository
npm run docs:build             # fails on a dead link or a stale generated page
npx playwright test --trace off
zsh engine/tests/run.sh        # the engine's own tests, when you touch engine/
```

The browser tests start local servers on the ports 8799, 8798, 8797 and 8795. If they are taken (by another checkout,
for example), choose two free ones: `ALTA_E2E_PORTS=8841,8842 npx playwright test --trace off`. The other servers
then take the ports just below, or a third and a fourth value of the list. The `ui` project reads `ALTA_UI_PORT`
(default 8796).

For anything a person sees, look at it in a browser. For anything the docs tell a person to do, run it as they would.

These tests meet the fake programs of `tests/fakes`, never the real ones. So say how far a change was tried, with one
of four levels: **coded** (the commands above pass), **tried on the fakes** (played in a sandbox), **opened on a real
machine** (the screen shows with real data, nothing was run), **played to the end on a real machine** (the flow ran to
its last step with the real programs and its effect was seen afterwards). Only the last one lets a pull request say
"works" or "verified". [AGENTS.md](AGENTS.md#4-done-means-checked) has the whole rule.

### 5. Open the pull request

Push your branch to your fork and open a pull request against `main`. [The pull request](#the-pull-request) says
what its description must hold; the first one also carries [your signature of the CLA](#sign-the-cla).

### 6. Review and merge

A maintainer reviews, CI runs, and the pull request is squash-merged: see [Review](#review).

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
  real sign-in. Tests run with a temporary home, the fake programs of [`tests/fakes`](tests/fakes) and
  `ALTA_SANDBOX=1` (the server then refuses to run a program that is not a fake). Do not weaken a fake to make a
  test pass: a weakened fake hides a real write.

## Texts

Every text an owner or an author reads exists in English and in French, with the same structure in both.

- **The documentation** of the protocol and of the engine (`docs-site/`, `README.md`, the exported standard) says
  "you" in English. Its French addresses nobody: no "tu", no "vous", instructions in the infinitive.
- **The same documentation names no app** and never calls an owner's machine "a world":
  `tests/docs-no-game.test.ts` checks it. An app's documentation lives in its own space, with its own tone (`tone` in
  `docs-site/scripts/sites.mjs`).
- **The words of an interface** (a page, a plan card, a run, a message of the server) address nobody, in both
  languages: no "tu", no "vous", no "you", French instructions in the infinitive (`register: "impersonal"`, see
  "Languages" in `docs/ui/DESIGN.md`).

### In Alta World

The game's own texts say "tu": it is the game's voice, and the only exception to the rule above. Outside a universe
folder, use neutral words (`entity`, never a word that belongs to one universe): `tests/purity.test.ts` checks it.

## The pull request

The template asks for:

- **What problem this solves**, in a sentence or two.
- **What changed.**
- **Evidence**: the commands you ran and what they printed (the end of the output is enough); a screenshot for
  anything a person sees; the level the change was tried at, and what was not tried.
- **Which format page** you read or changed.
- **The CLA**, signed once (see below).

Do not edit `CHANGELOG.md`: it is written at release time. If you change a published package (`packages/*`,
`tools/cli`), add a changeset with `npm run changeset` ([`.changeset/README.md`](.changeset/README.md) says how).
CI reminds you when one is missing; a change that is invisible to the users of the package needs none.

### Sign the CLA

Before your first pull request is merged, read the [Contributor Licence Agreement](CLA.md) and sign it once: you keep
your copyright and give Alta System the rights to ship your change under this repository's licences ([LICENSE](LICENSE)),
including the parts under the Functional Source License. To sign, add your entry to
[`.github/cla/signatures.json`](.github/cla/signatures.json) in your pull request; only the digest of your commit
e-mail is stored:

```sh
node scripts/ci/check-cla.mjs --hash "$(git config user.email)"
```

The command prints one line of 64 characters. Write it as `email_sha256` in your entry:

```json
{ "login": "<you>", "email_sha256": "<the line printed>", "kind": "individual", "version": "1.0", "date": "<YYYY-MM-DD>" }
```

`<you>` is your GitHub handle and `<YYYY-MM-DD>` the date of the day.

The `cla` check refuses a pull request with a commit whose author has not signed (switched off until the owner turns
it on). A company signs the corporate agreement once for its employees.

### Written with an AI assistant

Welcome, under the same bar as any other change: you are the author, you read every line, and the evidence section
shows the checks you ran yourself. You do not have to say which tool you used. [AGENTS.md](AGENTS.md) holds the rules
a coding agent follows in this repository.

## Review

A maintainer of the area reviews (see [MAINTAINERS.md](MAINTAINERS.md) and [GOVERNANCE.md](GOVERNANCE.md)). Changes
to security-sensitive paths (the executors, sign-ins, the server's HTTP and secrets code, the engine installer and
hooks, the CI files, the lock file, the fakes) need a second maintainer. An automated reviewer may leave a comment
when a maintainer asks for it; it gives advice, it never approves or merges. Pull requests are squash-merged.

## Security issues

Never in a public issue or pull request. See [SECURITY.md](SECURITY.md).

## Conduct

Everyone taking part follows the [Code of Conduct](CODE_OF_CONDUCT.md).
