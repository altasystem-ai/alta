# alta-architecture (Development team)

A project chart (RFC 0029, `rfcs/0029-projects.md`): it installs the Alta architecture standard's development team
(`altasystem-ai/alta-architecture`) into the repository of one project of a space. The team is an orchestrator, a
reviewer, a reflector and an advisor, their skills, a model catalogue by tier and a check before each commit, all in
the project's `agents-structure/` folder. It runs in a coding tool (Claude Code, Codex, Gemini CLI) signed in with the
owner's own account; it is not made of agents of the runtime.

## Installing it

```sh
alta project add site --space atelier-nord --title "Site" --path ~/code/atelier-site
alta install alta-architecture --space atelier-nord --project site --yes
```

The chart is installed once per project (`space.scope: "project"`) and needs the space's technical lead
(`space.requires: ["cto"]`, the chart `cto`). Without `--project` the server refuses it (`ProjectMissing`).

## What it does

| Part | Executor | What it does |
|---|---|---|
| `kit` | `project.kit { kit: "alta-architecture", minds }` | fetches the kit at its pinned commit once (`~/.local/share/alta/kits/alta-architecture/<commit>/`), runs its installer with `--apply` in the project's folder (it never replaces a file the project changed and deletes nothing), sets the repository's `core.hooksPath` to the kit's hooks, writes the tools of the bound minds into the kit's tool list while it is still the kit's template, then runs the kit's adapter and its check |

The plan card names the folder by the project's title, never by its path. No script of the chart is run: the kit is
in the engine's closed list (`core/projects/kits.ts`).

## Needs

| Need | Providers | Why |
|---|---|---|
| `mind` | claude, codex, gemini | the coding tool the team runs in (Claude Code, Codex, Gemini CLI) |
| `mind-second` (optional) | claude, codex, gemini | a second coding tool, for the agents the team moves to another provider |

## Proofs

`project-kit { kit: "alta-architecture" }`: the kit's marker (`agents-structure/.alta.json`) names a version and the
kit's own check (`python3 agents-structure/adapters/generate.py --check`) exits 0. Every project instance also gets the
generated step `project` (the folder is still a git work tree).

## Removal

`alta uninstall alta-architecture --space atelier-nord --project site --yes`: nothing is undone (`undo: none`). The
team's files stay in the folder; they are the project's history.

## Who owns what

After the first install the team's files are the project's: the orchestrator changes the model catalogue and the
tool list, never Alta. The CTO of the space reads them with `project.list` and `project.read`.

## Support

macOS, tested; Linux not tried. Needs Python 3.9 or later and git on the machine.
