# RFC 0029: Projects: the folders a space works on, and charts installed once per project

| | |
|---|---|
| State | accepted |
| Format | `alta.spaces/0.1` (`projects` on a space, new); `alta.chart/0.1` (`space.scope: "project"`, render marks `project`, `project_title`, `project_path`, new); executors `project.kit` and `project.run`, checks `project` and `project-kit` (new); Alta tools `project.list` and `project.read` (new); `alta.system/1` (`spaces[].projects`, `releases[].project`, `todo[].project`, object ids); `alta.decisions/0.1` (`project`, new); routes `/api/spaces/<space>/projects`, new |
| Issue | none (asked by the owner on 2026-12-14) |
| Authors | the maintainers |

## Problem

RFC 0020 (draft) gives an owner several spaces on one machine, each with a lead and members, each member its own
chart installed once in the space. This RFC takes from it the space, its id, its folder, its instances, its roles and
Alta's own MCP server per instance (RFC 0020 §1 to §6), and the words of RFCs 0021 to 0023.

The owner wants a space's software to be built by a team of agents that keeps the code clean: an orchestrator that
splits the work, a reviewer with fresh eyes, a reflector that learns from each task, an advisor on the strongest
model, and the project's own agents, each on the model and the tool chosen for it (Claude, OpenAI, Gemini). One space
holds several pieces of software (a site, an app, an API), and one member of the space, a technical lead, keeps an eye
on all of them. Such a team already has a written standard, outside this repository: it installs the team **into the
software's own git repository** (one folder, `agents-structure/`, with the agents, their skills, a model catalogue
by tier, adapters that generate each coding tool's files, a pre-commit guardrail), and its rules say that nothing of
the team lives anywhere but in readable files and the repository's history, that each file has one writer, and that
the team runs in a coding tool (Claude Code today; Codex, Gemini CLI and others through adapters).

None of this can be said today:

- **A space has no notion of the folders it works on.** A chart is installed once per space (RFC 0020 §3), and its
  objects are agents, automations, MCP servers and flows of the runtime. Nothing says "this repository belongs to this
  space", and nothing lets one chart be installed once per repository.
- **Installing the same chart several times in a space** is "Not proposed" in RFC 0020 (§3): it would break the
  holders of roles (`RoleTaken`), the runtime names `<space>--<id>` (§5) and the addressing `<chart>/<agent>` of
  RFC 0023 §1.
- **Re-creating the team as agents of the runtime** would make a second source of truth beside the repository: the
  team's standard rewrites an agent's model on its own (automatic tier switching), proposes and adds agents, and keeps
  its memory in the repository. A chart's agents are fixed at install and kept by the engine.
- **An agent of a space cannot read a repository.** `fs.*` stays inside its workspace (alta-runtime §6, RFC 0020 §6);
  only `shell.run` would reach a repository, and then every space's files (`risk.space-shell`).

The files the owner wanted to write: a space `atelier-nord` with two repositories, the team installed in each, and a
technical lead that reads both.

## Proposal

### 1. Words

| Word | Meaning |
|---|---|
| project | a folder of the owner's, under git, that one space works on; registered in the space by the owner |
| project chart | a chart of scope `project`: installed once per project, its parts act inside the project's folder |
| project instance | one install of a project chart in one project of one space |
| kit | a set of files and tools installed into a project's folder by the executor `project.kit`, from a closed list in code |

The protocol never says what a project is for: "dev project", "repository" or "app" are the owner's words, never a
field or a value. The words of RFC 0020 keep their meaning; "workspace" is still the runtime's folder of an agent.

### 2. A project, and where it is written

A space gains its projects in the spaces file (RFC 0020 §2):

```
Space { …, projects?: Project[] }          0 to 32
Project {
  id: ProjectId                 the grammar of SpaceId (RFC 0020 §2), same reserved words; unique in its space
  title: string                 the owner's own name: one line, 1 to 60 characters, shown as written
  path: string                  absolute, real (no link), inside the owner's home, a git work tree (holds .git)
  createdAt: ISO date
}
```

```json
{ "id": "atelier-nord", "title": "Atelier Nord", "createdAt": "2026-12-14T10:12:00Z",
  "projects": [
    { "id": "site", "title": "Site", "path": "/Users/me/code/atelier-site", "createdAt": "2026-12-14T11:00:00Z" },
    { "id": "app", "title": "App", "path": "/Users/me/code/atelier-app", "createdAt": "2026-12-14T11:02:00Z" }
  ] }
```

- **A path belongs to one project of one space.** A second registration of the same real path, or of a folder inside
  or around a registered one, is refused (409 `ProjectPathTaken`). The home folder itself, Alta's own folders
  (`~/.config/alta`, `~/.local/state/alta`, `~/.local/share/alta`), a runtime's folders and an agent's workspace are
  refused (400 `ProjectPathRefused`).
- **The folder stays the owner's.** Registering reads it (exists, is a directory, holds `.git`) and writes nothing in
  it. Removing a project never moves or deletes the folder (section 7).
- **Files of a project kept by Alta**, only under:

```
~/.local/state/alta/spaces/<space>/projects/<project>/charts/<chart>/release.json        a project instance's release
~/.local/state/alta/spaces/<space>/projects/<project>/charts/<chart>/releases/<n>.json   its history
~/.local/share/alta/kits/<kit>/<commit>/                                                 a kit's pinned files, shared
```

**Routes and commands**, behind the token and the exact Host and Origin checks; a demo server refuses them (403):

```
GET  /api/spaces/<space>/projects                          200 { projects }          with path, for the owner's page
POST /api/spaces/<space>/projects        { id, title, path } 201 { project }         capability install
POST /api/spaces/<space>/projects/<project>/title { title } 200 { project }
POST /api/spaces/<space>/projects/<project>/remove/plan {}  200 { plan }            read only (section 7)
POST /api/spaces/<space>/projects/<project>/remove { digest } 200 { removed }       capability install; 409 Stale
alta project add <id> --space <space> --title "<title>" --path <dir> | alta project list --space <space>
alta project rename <id> --space <space> "<title>" | alta project remove <id> --space <space>
```

### 3. The scope `project`

`space.scope` (RFC 0020 §3) gains a third value:

```
space?: { scope?: "space" | "machine" | "project", requires?: <role>[], … }
```

- **Kinds.** `module` and `content` may say `project`; every other kind is refused (`chart.space`).
- **What a project chart may hold in this version** (RFC 0047 adds `automations`): values, needs, sign-ins, `external`, `parts` whose executors
  act inside the project's folder (`project.kit`, section 4), `proofs`, `requires.charts`. It may not declare
  `agents`, `automations`, `mcp`, `flows`, `services`, `hooks` or `space.roles` (`chart.project-scope`): it owns no
  object of the runtime, so no runtime name is needed (RFC 0020 §5 is unchanged) and RFC 0023's addressing stays
  `<chart>/<agent>` inside a space.
- **Identity.** A project instance is written `<space>/<chart>@<project>` (`atelier-nord/alta-architecture@site`),
  in routes, the command line and the machine's document. `@` is in no id's grammar, so the form is unambiguous. A
  project holds one instance of a chart id at most; the same chart may be installed in every project of a space.
- **Requires.** `space.requires: ["<role>"]` is resolved in the project's space: a project chart may ask for a lead
  or a technical lead before it installs (`Blocked`, reason `RoleMissing`, RFC 0020 §4). `requires.charts` is
  resolved in the scope of the chart required, as in RFC 0020 §3.
- **Every `/api/charts/*` route** that takes `{ id, space }` takes `project` too; `alta install <chart> --space <id>
  --project <id>`. With a project chart and no `project`, 400 `ProjectMissing`.
- **Render marks.** Three are added to the closed list (alta-chart §9): `project` (the id), `project_title` and
  `project_path` (the real path, given to executors only; a chart's text that shows the path to the owner is refused,
  `chart.privacy-home-path` keeps applying to what a chart ships).

### 4. Kits: what a project chart installs

A project chart installs one thing into the folder: a **kit**, a pinned set of files and tools whose installer is
known to the engine. The kits are a closed list in code (`PROJECT_KITS`, `core/projects/kits.ts`), like the runtimes:
a chart names a kit, it never ships a script that is run (alta-chart §10a, "A community chart never ships a script").

```
PROJECT_KITS: {
  "<kit id>": {
    source: { git: "https://…", commit: "<40 hex>" }   pinned; kept at ~/.local/share/alta/kits/<kit>/<commit>/
    install: argv[]          constant, run with the project's folder as working directory
    generate?: argv[]        constant: what makes the coding tools' files from the kit's sources
    check: argv[]            constant, read only, exit 0 when the kit is in place and consistent
    marker: string           a file the kit writes in the folder, read by the check `project-kit` (its version)
    tools: { <need provider>: <tool word> }   which coding tool each mind provider runs on
  }
}
```

The first entry is `alta-architecture`, the team standard of the problem section: `install` is its installer with
`--apply` (it never replaces a file the project has changed and deletes nothing), `generate` its adapter, `check`
the adapter's check, `marker` `agents-structure/.alta.json`; `tools` maps `claude` to `claude-code`, `codex` to
`codex`, and `gemini` (RFC 0028) to `gemini-cli`.

**The executor `project.kit { kit, minds? }`** (capability `install`, `undo: keep`):

1. fetches the kit's pinned source once per commit (net: the source's host only);
2. runs `install`, then sets the folder's git hooks path to the kit's own when the kit has one
   (`git -C <path> config core.hooksPath <dir>`: constant argv, a local setting of that repository only);
3. **seeds the tools and providers**, once: when the kit's tool list and model catalogue are still the files the kit
   installed (unchanged), it writes into them the tools of the minds the chart's needs are bound to (`minds`: a list
   of `need:<id>` words, each resolved to its provider, then to `tools`). After that the files are the project's own:
   the team's orchestrator and the owner change them, never Alta (section 5);
4. runs `generate`, then `check`.

Its plan card names the folder by the project's title, the kit and its version, the files it adds, and says that
nothing the project changed is replaced. Its proof is the check `project-kit { kit }`: the marker exists, names the
kit and a version, and `check` exits 0. The check `project { }` says the folder still exists and is a git work tree;
every project instance gets it first, generated, as `bind-need-<id>` is.

**Updates.** A newer engine pins a newer commit of a kit; the instance shows an update (alta-chart §7), and the part
`project.kit` runs again under its plan card. A chart's own auto-update rules apply.

**The example chart**, `alta-architecture/chart.json`, shortened:

```json
{ "schema": "alta.chart/0.1", "id": "alta-architecture", "version": "0.1.0", "kind": "module",
  "title": { "en": "Development team", "fr": "Équipe de développement" },
  "summary": { "en": "An orchestrator, a reviewer, a reflector and an advisor, installed in the repository.",
               "fr": "Un orchestrateur, un relecteur, un réflecteur et un conseiller, installés dans le dépôt." },
  "space": { "scope": "project", "requires": ["cto"] },
  "needs": { "mind": { "accept": ["claude", "codex", "gemini"] },
             "mind-second": { "accept": ["claude", "codex", "gemini"], "optional": true } },
  "parts": [{ "id": "kit", "do": "project.kit",
              "args": { "kit": "alta-architecture", "minds": ["need:mind", "need:mind-second"] },
              "undo": "keep", "proof": [{ "type": "project-kit", "kit": "alta-architecture" }] }],
  "proofs": { "ready": [{ "type": "project-kit", "kit": "alta-architecture" }] },
  "capabilities": ["install"] }
```

### 5. Who owns what

| What | Its one writer | Alta |
|---|---|---|
| the project's folder, its code | the owner and the team the kit installed | never writes in it, except `project.kit` under its plan card |
| the team's files (agents, skills, model catalogue, memory, workspace) | the kit's own rules (for `alta-architecture`: the orchestrator, by its `maintain-team` skill) | seeds them once (section 4), then reads them |
| which model each agent of the team runs on | the team's model catalogue, in the folder | reads it and shows it; never a chart value |
| the project's registration, its instances | the server | the spaces file, the release records |

- **The model of each agent of the team lives in the folder.** The team's standard moves an agent up or down a tier
  on its own and records it with a commit; a chart value would be a second writer, wrong at the first switch. The
  chart's needs say which providers the owner has connected; the kit's catalogue says which agent runs on which.
- **The team is not made of agents of the runtime.** It runs in the coding tool the kit generates files for, signed
  in with the owner's own account (`signin.cli`, alta-chart §4a). RFC 0020's runtime names, workspaces and Alta
  server are not involved.

### 6. Reading projects, and starting a team

**Two Alta tools**, served by the instance's own Alta server (RFC 0020 §6), so that the token says the space:

| Tool | Says |
|---|---|
| `project.list {}` | the projects of the token's space: `id`, `title`, the project instances (`chart`, kit, version, sync, health); never the path |
| `project.read { project, what }` | read only, bounded: `what` is one of a closed list the kit declares (`backlog`, `decisions`, `reports` (the last 20 titles and the text of one), `questions` (what the team wrote it is waiting for), `models` (each agent's tier and provider), `git` (branch, last 20 commit titles, whether the tree is clean)); files are read only under the kit's declared folders, at most 64 KB a call; a file whose name or text looks like a secret (the test of `chart.value-secret`) is never returned |

A project of another space is "not found". An agent that allows `project.read` gets no `fs.*` on the folder and no
way to write in it: there is no `project.write`.

**Starting the team on a request.** The executor `project.run { project, request }` runs the kit's coding tool once
in the project's folder, headless, with a constant argv and the request in a file it passes by path (never on the
argv), then records the run (`alta.run/0.1`, with `space` and `project`). It needs the capability `projects`, a new
flag the owner starts the server with (`--allow-projects`), always shows a plan card, spends the bound mind
(`spends: "model"`) and takes `risk.project-run` (high). An agent never calls it: a request an agent writes becomes a
decision of RFC 0022 (`project` set), and the owner's yes, or a standing agreement of RFC 0022 bounded by count and
date, runs it. In this version only the kits whose `tools` entry for that provider is marked verified may run
(`alta-architecture` with `claude-code`); the others answer `unsupported`.

### 7. Removal

- **A project instance**: its removal plan (alta-chart §15) with `project`. `project.kit` undoes as `keep`: the
  team's files stay in the folder, they are the project's history.
- **A project**: the plan removes each of its instances, then takes the project out of the spaces file. The folder is
  never moved, archived or deleted. **A space's removal** (RFC 0020 §10) does the same for each of its projects.

### 8. The machine's document, the queue, and the other RFCs

`alta.system/1` gains:

```
spaces[].projects: [ { id, title, sync, health } ]    the worst of its instances'; no path
releases[].project?: ProjectId                         set on a project instance
todo[].project?:     ProjectId
object id of a project instance's object: <target>/<space>/<chart>@<project>/<kind>/<local id>
```

What the other drafts take from here:

- **RFC 0020**: `projects` on a space (§2), the scope `project` (§3), the paths and the document above. A space's
  removal unregisters its projects and never touches their folders (§10).
- **RFC 0021**: a project's own knowledge stays in its folder (the team's vision, preferences and rules). The space's
  profile is not copied into it and it is not copied into the profile. A member that needs both reads the profile with
  `knowledge.read` and the project with `project.read`.
- **RFC 0022**: an item of the queue gains `project?`; a request to start a team is an item, and a standing agreement
  may name a project.
- **RFC 0023**: unchanged. A technical lead takes requests from the lead as tasks of its own chart
  (`threads.tasks`), and answers with what `project.read` says.
- **RFC 0028** (per agent model of the runtime): concerns the agents of a chart, never a kit's team.

### Not proposed

- A project shared by two spaces; a project that is not a git work tree; creating a repository (`git init`, a clone)
  from Alta (later, as an executor `project.create`).
- Agents of the runtime in a project chart; a technical lead per project (one per space is a role, RFC 0020 §4).
- Writing into a project from an agent, other than through a team started by `project.run`.

## Rules

| Id | Level | Says | Fix |
|---|---|---|---|
| `chart.space` | error | (widened) `"scope": "project"` on a kind other than `module` or `content` | Use a module chart, or the scope `space` |
| `chart.project-scope` | error | a project chart declares `agents`, `automations`, `mcp`, `flows`, `services`, `hooks` or `space.roles`, or a part whose executor does not act in a project (`project.kit`); or a space or machine chart names `project.kit` | Put the agents in a chart of space scope; a project chart only installs a kit |
| `chart.project-kit` | error | `project.kit` names a kit that is not in `PROJECT_KITS`, or `minds` names a need that is not a mind | Name a kit of the list; `minds` lists `need:<id>` of kind mind |
| `chart.project-mark` | error | `{{project_path}}` used in a text the owner reads, or outside an executor's argument | Show `{{project_title}}` |
| `spaces.projects` | error | a project: its id (grammar, reserved, twice in a space), title, path (not absolute, a link, outside the home, refused, taken), more than 32 | Let the server write the file; `alta project` changes it |
| `system.project` | error | `spaces[].projects` malformed, `releases[].project` naming no project of its space, a path in the document | Rebuild the document |

## Compatibility

Additive on top of RFC 0020: a chart without `"scope": "project"` keeps its meaning; a spaces file without
`projects` is valid. An engine that does not know the scope refuses such a chart (`chart.space`): the author sets the
`requires.alta` of the first engine that reads it. `project.run` widens what can run on the machine: it is a new
capability, off unless the server is started with `--allow-projects`, and every run is a plan card or a standing
agreement the owner made.

## Security and privacy

- **No path leaves the owner's page.** The machine's document, events, decisions and Alta tools carry the project's
  id and title, never its path; only `GET /api/spaces/<space>/projects` returns it, to the owner's own page.
- **A kit is code from a pinned commit**, run by the engine like a runtime's installer: it is listed in code,
  reviewed with the engine, never named by a download. A chart cannot change what runs.
- **Reading is bounded**: one space's projects (the token), one closed list of what, the kit's folders only, a size
  cap, no file that looks like a secret. An agent cannot write in a project.
- **The coding tool runs as the owner** with the owner's sign-in, in the project's folder: a team started by
  `project.run` can change the project's code and run its commands. It is shown so (`risk.project-run`), and the kit's
  guardrails (its pre-commit check, its review loop) are the project's, not a lock of Alta.
- **Secrets**: a kit's model catalogue names environment variables, never values; the providers' sign-ins stay in
  their tools (`signin.cli`), never in the folder.

## How it is shown

- **The space's page** lists its projects (title, the state of each instance, the team's tools) from the machine's
  document; "Add a project" / « Ajouter un projet » asks a title and a folder.
- **A project's page** shows what `project.read` would: each agent of the team with its tier and provider (read from
  the folder), the last reports, the questions the team is waiting on. Changing an agent's model is a request to the
  team ("Ask the team to change the model" / « Demander à l'équipe de changer le modèle »), not a field.
- **The plan card of `project.kit`**: "Installs the development team in Site: 4 agents, their skills, a check before
  each commit. Nothing already changed in the folder is replaced." / « Installe l'équipe de développement dans Site :
  4 agents, leurs compétences, une vérification avant chaque commit. Rien de ce qui a déjà été modifié dans le dossier
  n'est remplacé. »
- **The team's orchestrator is shown as "orchestrator"** / « orchestrateur », never as the space's lead, whatever the
  kit names its file: the space has one lead (RFC 0020 §4).

## Alternatives

- **A project as a space inside the space.** A space has its lead, its place to talk and its walled knowledge: each
  repository would get a second lead, and the technical lead would lose the space's profile. Spaces partition the
  machine; projects are folders one space works on.
- **A chart installed several times per space** (one instance per repository). "Not proposed" in RFC 0020 (§3): roles,
  runtime names and RFC 0023's addressing all assume one instance of a chart per space, to install agents that should
  not be in the runtime at all.
- **The repositories as a value of the technical lead's chart.** RFC 0020 already refused a value `space` for the same
  reasons: adding a repository would be a new revision of another chart, the install in a repository would have no
  plan card and no proof of its own, and the repository would belong to one chart while other members may need it.
- **The team as agents of the runtime**, one chart of several agents per repository. A second source of truth beside
  the repository; the team's tier switching and its own new agents could not be followed; four agents per repository
  in the runtime for work a coding tool already runs.
- **The word.** "repository" is taken by the chart repositories (`alta repo`); "workspace" by the runtime;
  "workstream" says a piece of work, not a place. "project" is the team standard's own word for this object.
- **Do nothing**: the owner installs the team by hand in each repository. Nothing in the space knows it exists, the
  technical lead cannot read it, and nothing keeps the kit up to date.

## Implementation and examples

- `core/projects/` (pure): `Project`, the spaces file's `projects` validator, `projectInstanceId`, `PROJECT_KITS`,
  `chartProjectScope`; the rules in `packages/sdk/src/rules.ts` with fixes and errors anchors; the JSON schemas
  (`alta.spaces`, `alta.chart`, `alta.system`); `docs/standards/alta-spaces-0.1.md` and `alta-chart-0.1.md`.
- `examples/chart-module/alta-architecture/` (the chart above), refused examples under `examples/spaces/_refused/`.
- Server (after RFC 0020's wave 2): the routes, the executors `project.kit` and `project.run`, the checks, the Alta
  tools in `server/alta-mcp/`, the document's projects.
- Tests: the validators, the path rules (link, inside another, outside the home), `project.read` refusing another
  space and a secret-looking file, `project.kit` against a fake kit in `tests/fakes` with a temporary `HOME`.

## Open questions

1. **Who answers the team's questions outside a coding session.** The team's standard has its orchestrator talk to
   the owner. Recommended: in a session the owner opens, it does; outside, its questions are read by the technical
   lead (`project.read { what: "questions" }`) and reach the owner through the queue (RFC 0022), counted in its
   budget.
2. **A headless run of a coding tool** stops on permissions the tool asks for. Recommended: `project.run` uses only
   the permissions the kit generated for the project, and a run that stops on a question becomes a decision; verify
   on a machine before `accepted`.
3. **Several tools in one team** (an agent on Codex inside a Claude Code session). The team's standard calls another
   provider through an "external agent" tool; recommended: the kit's business, not Alta's.
4. **More than one kit per project.** Recommended: allowed (one instance per chart id), refused when two kits write
   the same folder (`ProjectKitClash`).
5. **Gemini as a mind provider** is RFC 0028's; until it lands, `gemini` is not accepted in a need.

## Changes during comment

While this RFC was in comment, RFC 0020's wave 3 brought a chart of space scope that works on a git folder of the
space (`marketing-machine`: its flows `seo-audit` and `blog-daily` write on a branch of the site's repository).
Where the two say the same thing, there is one definition:

- **A git folder a space works on is a project's `path`.** The site's folder that `marketing-machine` reads from its
  block `marketing-machine/site` is checked by the rules of section 2 already: absolute, real, inside the owner's
  home, not in a hidden folder of the home (which covers Alta's own folders and a runtime's), the top of its git work
  tree. Until projects are implemented the block names the path; once they are, the block names a project of the
  space (its id) and the flow reads its path from the project (`project.read`), so that a path stays registered in
  one place. Writing on the folder stays the flow's own steps (a branch in a worktree of its own, never pushed): a
  project chart's kit and `project.run` are not needed for it.
- **The routes of a space's parts follow one pattern.** `POST /api/spaces/<space>/talk` (a channel group, RFC 0020 §8)
  and section 2's `/api/spaces/<space>/projects` are both written by the server alone, checked by `checkSpaces`, with
  capability `install`; the refusals of a project (`ProjectPathTaken`, `ProjectPathRefused`) join `SPACE_REFUSALS`
  after `TalkExists`, `TalkFull` and `TalkUnsupported`.
- **A flow of a space** is named `<space>--<id>` in the flows library (RFC 0020, wave 3): a project chart declares no
  `flows` (`chart.project-scope`), so a project adds no third level to that name.

## Implementation

What this version implements, and what it does not yet.

**Done.**

- **The format** (`core/projects/`): `Project`, `projectsProblems` (rule `spaces.projects`), `projectPathProblem`,
  `projectInstanceId`, `parseProjectInstanceId`; `PROJECT_KITS` with `alta-architecture` at commit
  `db6ee958a2adf3ed27e29d21e10f9626334e45ed` (4.2.1); `chartProjectProblems` and `projectMarkProblems` (rules
  `chart.project-scope`, `chart.project-kit`, `chart.project-mark`); `chart.space` widened to the scope `project`
  (kinds `module` and `content` only); the render marks `project`, `project_title`, `project_path`; the check types
  `project` and `project-kit`; rule `system.project` (`spaces[].projects`, `releases[].project`, `todo[].project`, the
  object id `<target>/<space>/<chart>@<project>/…`, never a path). The SDK's rules with their fixes and errors anchors,
  the JSON schemas, `docs/standards/alta-spaces-0.1.md` §9, `alta-chart-0.1.md` §3b and §9, `alta-system-1.md`,
  `alta-runtime-0.1.md` §6, `runs-routes-checks.md`; `examples/chart-module/alta-architecture` and one refused example
  per rule in `examples/spaces/_refused/`.
- **The server**: the projects in the spaces file with the path rules of section 2 read on the disk (a real folder, no
  link on the way, inside the home, not the home, not in a hidden folder of it, holding `.git`, not inside or around
  another project in any space); the routes of section 2; a project instance's records under
  `~/.local/state/alta/spaces/<space>/projects/<project>/charts/<chart>/`; `project` on every `/api/charts/*` route
  (400 `ProjectMissing`, 404 for a project the space lacks); the install plan's generated step `project`; the guard and
  the machine's document; the executor `project.kit`, the checks `project` and `project-kit`, the Alta tools
  `project.list` and `project.read`; the command `alta project add|list|rename|remove` and `--project` on `alta
  install` and `alta uninstall`. A space's removal plan lists the instances of its projects first.
- **The charts**: `modules/alta-architecture` (title "Development team" / « Équipe de développement »), and `cto`
  0.2.0, whose agent allows `project.list` and `project.read`.
- **Tests**: `tests/projects.test.ts` (the validators, the path rules, `project.kit` against a fake kit in
  `tests/fakes/kits` with a temporary `HOME`, the checks, `project.read` refusing another space and a secret-looking
  file, the routes, a demo server's refusal).
- **Starting the team** (section 6): the executor `project.run { space, project, request, tool? }`, the capability
  `projects` (`--allow-projects`, off by default), the table field `spends: "model"`, the risk rule `risk.project-run`
  (high, the capability `projects`), the kit's `run` table (only `claude-code` verified: `claude -p --output-format json
  --permission-mode acceptEdits --append-system-prompt <note>`, run in the project's folder), `alta project ask <id>
  --space <space> "<request>" | --file <path> [--yes]`, and its tests against a fake `claude` (`tests/fakes/bin`): refused
  without the flag, blocked while the team is not installed or not generated, the request never on the argv, the
  journal's `space` and `project`, the git state after and no home path in the result, `codex` and `gemini-cli`
  unsupported.

**Changed from the text above.**

- `project.kit` undoes as `none`, not `keep`: the undo values of a part are `auto`, `command`, `archive` and `none`, and
  `none` says the same thing (the team's files stay in the folder). No new undo value was added.
- The model catalogue is not seeded: only the kit's tool list is, while it is still the kit's template byte for byte
  (the kit's installer records no fingerprint for the files it writes only when missing, so the template is the
  reference). The catalogue stays as the kit installs it; the team's orchestrator changes it.
- The kit's marker (`agents-structure/.alta.json`) does not name its kit: the check `project-kit` reads its `version`
  and runs the kit's own check.
- In the test sandbox only (`ALTA_SANDBOX=1`), `ALTA_KIT_SOURCE_<KIT>` names a local folder to fetch instead of the
  kit's address.
- Gemini as a mind provider landed with RFC 0028: `gemini` is accepted (open question 5 is closed).
- `project.run` passes the request on the coding tool's standard input, not in a file passed by path: Claude Code's
  `-p` reads its prompt there when it is given no argument, so nothing of the request is on the argv and no file of it
  is left on the disk. The kit's `verified` list became its `run` table (per tool: the argv, `verified`, how its output
  reads).
- The run is recorded in the run journal (`runs.jsonl`, with `space` and `project`) and in a record of its own,
  `~/.local/state/alta/spaces/<space>/projects/<project>/runs/<run>.json` (what came back, never the request), not as
  an `alta.run/0.1` run, which is the run of a flow.
- A headless run cannot ask for a permission (open question 2): `acceptEdits` lets the tool change the folder's files,
  and a command runs only when the team's own `.claude/settings.json` allows it; anything else is refused by the tool,
  never skipped. A run that ends on a question for the owner is a normal end (`question: true`), reported, not a
  failure.
- The request is free text (`prose`, up to 4000 characters, lines allowed): only a value shaped like a credential is
  refused there, not a word about one ("Add a password reset page" is a request).
- One run at a time: while the team works (60 minutes at most), the engine's other actions wait. Changed by
  [RFC 0033](0033-a-lock-per-target.md): the run holds only its project; the machine and other projects go on.

**Not done yet.**

- `project.run` from a decision or a standing agreement of RFC 0022 (a request an agent writes): only the owner starts
  it today, from its plan card or `alta project ask`. Its run with the real Claude Code and the real kit is to verify on a
  machine (open question 2): the argv, the permission mode and the JSON it reads come from Claude Code's documentation.
- `alta.decisions/0.1` `project` (a decision or a standing agreement that names a project, RFC 0022).
- The block `marketing-machine/site` still names a path; naming a project of the space instead is a later change of
  that chart.
- The pages of Alta OS (a space's projects, a project's page): they read `GET /api/spaces/<space>/projects` and the
  machine's document as specified here.
- `ProjectKitClash` (two kits writing the same folder, open question 4): one kit exists.

