# @altasystem/cli

`alta` is the command for authors of [Agent Charts](https://docs.altasystem.ai/charts/): it creates a chart from a
skeleton, checks it with the engine's rules, shows what installing it would do, packages it into a deterministic
archive, and installs it on a machine that runs Alta OS.

An Agent Chart is one folder with a `chart.json` (`alta.chart/0.1`) that says what an agent needs. Creating, checking
and packaging one needs nothing but Node: those commands read and write the folder and change nothing else.

One file (`dist/alta.js`), the SDK and the standards bundled in, no runtime dependency.

## Install

```sh
npm install --global @altasystem/cli
```

Node 20 or later. This puts `alta` on the path; run the same line again to update it. Two other ways:

| Way | Install | Then write |
|---|---|---|
| In one project | `npm install --save-dev @altasystem/cli` | `npx alta <command>` |
| Without installing | nothing | `npx @altasystem/cli <command>` |

`npx alta` works only in a project that holds the package. Anywhere else, npm looks for a package named `alta`, which
is not this one: write `npx @altasystem/cli` there.

## Example

In a project that holds the package. With a global install, leave `npx` out.

<!-- This block is run as it is by the repository's tests, in an empty folder. -->
```sh
npx alta version
npx alta chart new my-chart
npx alta lint my-chart
npx alta template my-chart
npx alta package my-chart
```

What it prints, with some lines left out (the first line is the installed version):

```text
0.13.0
created my-chart/chart.json, my-chart/README.md, my-chart/agents/my-chart/SOUL.md, my-chart/agents/my-chart/AGENTS.md (chart, id my-chart)
ok   my-chart (chart)
     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]
1 checked, 0 errors, 1 warning
my-chart 0.1.0 (agent) on local: installable
parts:
  bind-need-mind       runtime.bind {"kind":"mind","provider":"claude"}   no undo
  agent                agent.create {"agent":"my-chart","chart":"my-chart"}   undo: agent.archive
proofs:
  model
  agent my-chart
  archive sha256: 618cb00d939a400641f70aec1c58d86ac074299fcb753eb481010d367040ade6
  tree digest (the source.sha256 of a chart): 395a064f1d8bc71f23eb4631ccdb2639d5a8c3175ed06f94ef723be93fc1aa2c
```

- `chart new` writes an agent chart that passes `lint`. The one warning is expected: `source` holds placeholders until
  the chart is published.
- `template` prints what an install would do: the parts, each with its undo, and the proofs. It installs nothing.
- `package` writes `my-chart.alta.tar`. The same files give the same two digests on any machine.

A problem found by `lint` prints a `fix:` line and a `docs:` link to its rule, and the command exits with 1.

## Commands

| Needs | Commands | What they do |
|---|---|---|
| Node only | `chart new`, `chart inspect`, `lint`, `template` (or `chart plan`), `package` | create a chart (kinds: agent, team, module, skill, content), read one, check it, read its install plan, write its archive |
| Node only | `attest`, `verify` | sign a statement about a chart's digest, and check one offline |
| Node only | `runtime list`, `runtime new`, `schemas --out <dir>` | list the runtimes and what each can do, start an adapter from a skeleton, write the JSON Schemas for an editor |
| Node and git | `publish` | a dry run that checks the folder is committed and pushed, prints the `source` block and sends nothing |
| The network, when you ask | `repo`, `search`, `pull` | add a charts repository and fetch its index, search the cached indexes offline, download one chart and check its digest |
| Alta OS running on the machine | `install`, `upgrade`, `rollback`, `uninstall`, `chart pin`, `status`, `repairs` | print the plan of a change, run it with `--yes`, keep a release at its version, read the state of every release, set what is repaired without asking |
| Alta OS running on the machine | `space`, `project`, `system`, `flow`, `knowledge`, `decisions`, `agreements` | the spaces and their projects, the default providers, the flows and their runs, what a space knows, what waits for a person, the standing agreements |

`alta help` lists every command; `alta help <command>` (or `alta <command> --help`) shows its arguments, options and examples. Exit codes: 0 ok, 1 problems, 2 usage, 3 not in this version.

The public store, [registry.altasystem.ai](https://registry.altasystem.ai), is a repository `alta` knows by default
under the name `alta`. Nothing is fetched from it before `alta repo update` or `alta pull`.

Without Alta OS, the commands of the last two rows answer `no server of this machine is running`: open the Alta OS app
first ([Install Alta OS](https://docs.altasystem.ai/start/alta-os)). `alta status --history <chart>` alone reads the machine's records,
without the server.

A few commands run only from the Alta OS repository and say so elsewhere: `alta lint --repo`, `alta mcp --author`,
`alta schemas` without `--out`, `alta runtime test`, and `alta world dev`.

Usage counts are anonymous and off until you answer the question `alta` asks once at a terminal. `alta telemetry
[on|off|status]` changes or shows the answer, and `DO_NOT_TRACK=1` wins.

## Links

- Reference of every command: https://docs.altasystem.ai/reference/cli/
- Quickstart, from a new chart to an installed one: https://docs.altasystem.ai/start/quickstart
- Every rule of `alta lint`, with its fix: https://docs.altasystem.ai/reference/errors
- The SDK the command is built on: `@altasystem/sdk`
- Source and issues: https://github.com/altasystem-ai/alta

## Status

Alpha, version 0.x, the same version as `@altasystem/sdk`. Commands and options may change between minor versions.
Published from the repository's CI, with a provenance statement.

Licence: Apache-2.0 (see `LICENSE`).
