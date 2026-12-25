# RFC 0073: A program that comes from npm (`pkg.install`, kind `npm`), and the sign-in tool `plaud`

| | |
|---|---|
| State | accepted |
| Format | the closed table of executors (`pkg.install`, its `pkg` values and its hosts), the closed table of sign-in tools (`SIGNIN_TOOLS`), [runs-routes-checks](../docs/standards/runs-routes-checks.md) |
| Issue | none |
| Authors | the maintainers |

## Problem

Plaud publishes its own command line, `plaud`, as the npm package `@plaud-ai/cli`, and nowhere else: no Homebrew
package, no installer script, no release file. `plaud login` opens a page of Plaud in the browser, where the owner
allows the program; `plaud logout` ends it; the program keeps the session itself, in `~/.plaud`.

A chart that reads the transcripts of a Plaud account cannot offer that connection as a step:

- `pkg.install` installs a program with Homebrew, with its maker's installer script or from its maker's release file.
  None of the three reaches a package of the npm registry.
- `signin.cli` runs only a tool of `SIGNIN_TOOLS`, and `plaud` is not one of them.

So the chart can only write the two commands in a text, and its proof can only say "the program is there", never "the
account is connected".

## Proposal

### 1. A package kind `npm` in `pkg.install`

A row of the table of packages (`server/exec/pkg-install.mjs`) may have the kind `npm`:

```
<pkg>: { kind: "npm", bin, os, npm: { name, version, maker } }
```

- `name` is the package's name on the npm registry, `version` one exact version (`x.y.z`), both written in the table.
- The run is one constant argv, by the `npm` found on the server's search path, without a shell:
  `npm install -g --ignore-scripts --no-audit --no-fund <name>@<version>`.
- `--ignore-scripts`: no script of the package or of what it depends on runs during the install.
- The plan card shows that command, the registry's host and the undo `npm uninstall -g <name>` (shown, not run, as
  for the other kinds). On a machine without `npm` the card is blocked and says Node.js is needed first.
- The proof is the same as for every kind: the program is found on the search path afterwards.
- The executor's hosts gain `registry.npmjs.org`. Capability `install`, lock `programs` and the plan card do not
  change.

First row: `plaud` (`@plaud-ai/cli` 0.3.21, program `plaud`, macOS).

### 2. The sign-in tool `plaud`

| Field | Value |
|---|---|
| `program` | `plaud` |
| `pkg` | `plaud` (the card's "Install it first") |
| `ways` | `tool-browser`: `plaud login`, in a Terminal window on the owner's Mac |
| `status` | `plaud recordings list --limit 1 --json`, read as `exit-0` |
| `live` | the same call, held when it prints JSON |
| `kept` | an account a person connected: shown and confirmed before it is used |
| `replace` | `leave`: `plaud logout` before another account |

The program has no flow that prints a link or takes a code, so it has no flow in the page: the sign-in needs a
machine with a screen (`terminal`, `gui`).

## What does not change

- The lists stay closed: a chart names `pkg: "plaud"` or `tool: "plaud"`; it never gives a package name, a version,
  an argument or a host.
- No format string, no field of a chart, no rule of `alta lint`. A chart written before stays valid. The JSON
  schemas gain the value `plaud` where they list the tools and the packages.
- A chart that names the new tool is refused by an older reader ("not a sign-in tool of this version"), as for every
  tool added to the table.

## Security and privacy

- npm checks each file it downloads against the integrity the registry gives. Only the version of the package itself
  is pinned: the versions of what it depends on are chosen by npm within the ranges the package declares. No script
  runs at install; the code runs when the program is used.
- The install goes into npm's own global folder, with the owner's rights. No administrator password is asked by the
  executor.
- The sign-in happens between the owner, Plaud's page and Plaud's program. Nothing typed passes through the engine,
  which keeps no session and no key of Plaud.
- The status is a call to Plaud's servers: the program has no known command that reads its session without the
  network. It reads one recording's row and its output is not read. A machine that is offline reads as not signed in.

## Alternatives

- **A status that looks for a file in `~/.plaud`** (as `rmapi`): nothing run, no network. Not chosen: which file holds
  the session, and whether `plaud logout` removes it, is not documented by the program.
- **Homebrew's Node, then npm, in one run.** Not chosen: one executor would install two programs; the card says
  Node.js is needed instead.
- **Do nothing**: the chart keeps two commands in a text and a proof that says only "installed".

## Implementation and examples

`core/runs/signin.ts` (the row), `core/runs/executors.ts` (`PKGS`, the hosts), `server/exec/pkg-install.mjs` (the
kind), `server/runs/registry.mjs`; the fakes `tests/fakes/npm/npm` and `tests/fakes/bin/plaud`
([test-fakes](../docs/standards/test-fakes.md)); `tests/plaud-signin.test.ts`.

## Open questions

- A local status command of the program, when it has one, replaces the call to Plaud's servers.
- Linux: `npm` is the same there; the row says macOS until it is tried.
- Not tried with the real programs yet: the install by a real npm, the real `plaud login` in a Terminal window, and
  what the real `plaud recordings list` exits with when signed out or offline.
