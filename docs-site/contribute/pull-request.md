---
title: Open a first pull request
type: guide
description: "Get the repository, make one change, run the checks CI runs, sign the contributor licence agreement once, and open a pull request a maintainer can merge."
---

# Open a first pull request

By the end of this page, one small change of yours is a pull request a maintainer can merge: a branch, the checks CI runs, a signed contributor licence agreement, and a description a reviewer can trust. Small fixes come straight here; a feature or a change to a standard starts with an issue (see [Ways to contribute](/contribute/)).

<Prereqs time="20 minutes, most of it the checks">

- Node 22.18 or later, and git.
- Google Chrome, for the browser tests.
- zsh, for the engine's tests (already on a Mac).
- A fork of the repository on GitHub.

</Prereqs>

<Steps>

<Step title="Get the code" id="clone">

Clone your fork and install the dependencies. `<you>` is your GitHub handle. Nothing here signs in or changes your machine outside the folder.

```sh [Terminal]
git clone https://github.com/<you>/alta.git
cd alta
npm ci
git checkout -b fix-the-thing
```

</Step>

<Step title="Make the change" id="change">

Keep it to one concern. Three rules catch most first pull requests:

- **The standard comes first.** If your change is about what a chart, an index or a runtime adapter can say, read its page under [Reference › Standards](/reference/standards/). A new field or rule is a [change to a standard](/contribute/standards).
- **Tests use fakes.** Tests run with a temporary home folder, the fake programs of the repository and `ALTA_SANDBOX=1`. Never write to a real `~/.openclaw` or `~/.config/alta`, and never weaken a fake to make a test pass.
- **Two languages.** A text an owner or an author reads exists in English and in French; interface words address nobody (no "tu", no "vous", no "you").

Generated files (the reference pages of these docs, the JSON schemas) are regenerated, never edited by hand: `npm run docs:gen` and `npm run alta -- schemas`. Do not edit `CHANGELOG.md`: it is written at release time.

</Step>

<Step title="Run the short loop while you work" id="short-loop">

`check:changed` runs the lanes of CI narrowed to the files you touched: types, the unit tests related to them, content, docs, workflows, and the browser tests that name them.

```sh [Terminal]
npm run check:changed
```

It first prints the number of changed files and the lanes it chose, then runs each one. To see that plan and run nothing, add `-- --dry-run`. The short loop does not replace the full checks below.

</Step>

<Step title="Run the full checks" id="checks">

These are the checks CI runs on every pull request. Run them before you push: a reviewer asks for their output.

```sh [Terminal]
npm run build
npm run typecheck              # tsc: the page, core/, the packages, and the server (tsconfig.server.json)
npm run lint                   # ESLint: server/ and runtimes/
npx vitest run
npm run check:content
npm run docs:build
npx playwright test --trace off
zsh engine/tests/run.sh
```

| Command | What to know |
|---|---|
| `npm run check:content` | Runs `alta lint` on all the content of the repository. |
| `npm run docs:build` | Fails on a dead link or a stale generated page. |
| `npx playwright test --trace off` | Starts local servers on ports 8799 and below. If they are taken, choose two free ones: `ALTA_E2E_PORTS=8841,8842 npx playwright test --trace off`. |
| `zsh engine/tests/run.sh` | The engine's own tests: needed when the change touches the engine. |

For anything a person sees, look at it in a browser. For anything the docs tell a person to do, run it as they would.

</Step>

<Step title="Sign the contributor licence agreement, once" id="sign-off">

Before your first pull request is merged, read the [contributor licence agreement](https://github.com/altasystem-ai/alta/blob/main/CLA.md) and sign it: you keep your copyright and give Alta System the rights to ship your change under the repository's licences. Signing is one entry in `.github/cla/signatures.json`, added in your pull request. Only a digest of your commit e-mail is stored, never the address:

```sh [Terminal]
node scripts/ci/check-cla.mjs --hash "$(git config user.email)"
```

The command prints one line of 64 characters. Write it as `email_sha256` in your entry, with `login` (your GitHub handle), `"kind": "individual"`, `"version": "1.0"` and `date` (the day, as `YYYY-MM-DD`).

The `cla` check refuses a pull request with a commit whose author has not signed; it is switched off today, and the entry is still part of a first pull request. Contributing for a company? It signs the corporate agreement once for its employees.

</Step>

<Step title="Open the pull request" id="open">

Push the branch to your fork and open the pull request against `main`. The template asks for five things:

1. **What problem this solves**, and the issue it closes (`Closes #123`).
2. **What changed**, in a few lines.
3. **Evidence**: the commands you ran and the end of what they printed; a screenshot for anything a person sees; the level the change was tried at (coded, tried on the fakes, opened on a real machine, played to the end on a real machine) and what was not tried. Only the last level lets a pull request say "works" or "verified".
4. **The standard** you read, and whether you changed one.
5. **Contributor licence agreement**: the box that says you signed it.

If you changed a published package (the SDK, the UI components, the CLI), add a changeset with `npm run changeset`; CI reminds you when one is missing.

</Step>

</Steps>

## What happens next

A maintainer of the area reviews it (see [How decisions are made](/contribute/governance)). Changes to security-sensitive code (the executors, the sign-ins, the server's HTTP and secrets code, the engine installer and hooks, the CI files, the lock file, the fakes) need a second maintainer. An automated reviewer may comment when a maintainer asks for it: it gives advice, it never approves or merges. Pull requests are squash-merged.

Written with an AI assistant? Welcome, under the same bar: you are the author, you read every line, and the evidence shows the checks you ran yourself. The rules a coding agent follows in the repository are in [AGENTS.md](https://github.com/altasystem-ai/alta/blob/main/AGENTS.md).

<NextSteps :items="[
  { title: 'Improve the docs', text: 'How this site is built, and the checks a docs change runs.', link: '/contribute/docs', kind: 'guide' },
  { title: 'Propose a change to a standard', text: 'A new field or rule starts as an RFC.', link: '/contribute/standards', kind: 'guide' },
  { title: 'Errors of alta lint', text: 'Every rule, with its fix.', link: '/reference/errors', kind: 'reference' },
]" />
