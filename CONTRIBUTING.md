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
- **A chart for the catalogue** (an agent, a module, a quest pack you want others to install): it does not go into
  this repository. Charts are submitted to the separate charts repository (not open yet; see
  [ROADMAP.md](ROADMAP.md)).

One concern per pull request. Please keep at most 5 pull requests open at a time.

## The rule that matters most: the format comes first

Everything the game, the CLI or the server does with a chart, a quest or a universe is written down in a format
page under `docs/standards/`, and checked by code in `core/` and the SDK (`packages/sdk`). So:

1. If the format can already say what you need, use its fields. No special case in the game for one quest or one
   chart.
2. If it cannot, change the format first: the field on its page in `docs/standards/`, the validator in `core/`, the
   rule in `packages/sdk/src/rules.ts` with a fix and an anchor on the errors page, the JSON schema
   (`npm run alta -- schemas`), the generated reference (`npm run docs:gen`), and an example under `examples/`.
3. What the game does, an author can do: a proof or an action used by a built-in quest must be something a pack
   author can declare and that passes `alta lint`.
4. Closed lists stay closed: executors, check types, routes and actions are added in code, reviewed, never by a
   downloaded file. Nothing read from a file is run as code. A pull request that adds a new executor without the
   format change and its tests will be asked to add them.

## Safety rules for code and tests

- An action that changes a person's machine is an **executor**: it shows a plan, runs only after the person agrees,
  uses a fixed argument list (never a shell string), and is gated by a capability the server is started with.
- A proof is a **read-only check**. It never reads, logs or returns a secret.
- A secret goes from the page to the person's own server and straight to the target program (stdin or its own
  secret store). It is never logged, never put in a URL, a save file, a journal or an argument list.
- **Tests use fakes only.** Never write to a real `~/.openclaw` or `~/.config/alta`, never run a real installer or a
  real login. Tests run with a temporary home, the fake programs of [`tests/fakes`](tests/fakes) and
  `WORLD_SANDBOX=1` (the server then refuses to run a program that is not a fake). Do not weaken a fake to make a
  test pass: a weakened fake hides a real write.

## Texts

Every text a player or an author reads exists in English and in French. French uses "tu". Outside a universe
folder, use neutral words (`entity`, never a word that belongs to one universe): `tests/purity.test.ts` checks it.

## Run the checks

```sh
npm install
npm run build
npx tsc --noEmit
npx vitest run
npm run check:content          # alta lint on all the content of the repository
npm run docs:build             # fails on a dead link or a stale generated page
zsh engine/tests/run.sh        # the engine's own tests
npx playwright test --trace off
```

The browser tests start two local servers. If the default ports are taken (for example by another checkout), pick
two free ones: `WORLD_E2E_PORTS=8841,8842 npx playwright test --trace off`. The `ui` project also reads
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
