# cto (agent CTO)

The technical lead of an activity, as an Agent Chart: one agent that keeps the picture of the activity's software
projects, records the technical decisions that cross them, and writes the requests each project's development team
works on. It writes no code and never writes in a project's repository.

## Where the teams are

Each project keeps its own development team in its repository, following the Alta architecture standard
(`altasystem-ai/alta-architecture`, `docs/alta-standard.md`): an orchestrator, a reviewer, a reflector, an advisor
and the project's own agents, their skills, their memory and a model catalogue by tier, in `agents-structure/`. The
team runs in a coding tool (Claude Code, Codex, Gemini CLI) and keeps each agent's model in its own files, moving an
agent up or down a tier on its own. That team is not made of agents of the runtime: it is installed into a project by
a project chart (RFC 0029, `rfcs/0029-projects.md`).

## The agent

| Agent | Does | Mind | Permissions |
|---|---|---|---|
| `cto` | answers the space's lead through threads (tasks `tech-question`, `team-request`), keeps `projects.md`, records decisions across projects (skill `tech-decision`), writes requests for a project's team (skill `team-request`) | the need `mind`, tier `strong` (RFC 0028): Claude, ChatGPT or Gemini, chosen at install | read, write and edit in its workspace, read the space's knowledge, read the space's projects (`project.list`, `project.read`), threads with the lead; no channel, no shell, no browser, no secrets |

Its two skills are the plugin `plugins/tech-lead/`, an [Agent Plugin](https://agent-plugins.org) that can be installed
alone.

## Spaces and projects

- **One CTO per space** (RFC 0020): the chart is installed once per space, holds the role `cto` and needs the
  space's lead (`space.requires: ["lead"]`, the chart `team-lead`).
- **Reading the projects** (RFC 0029, since 0.2.0). The CTO has the Alta tools `project.list` and `project.read`:
  read only, the projects of its own space only, bounded to the team's files (backlog, decisions, reports, questions,
  model catalogue, git), 64 KB a call, never a path and never a file that looks like a secret. It never writes in a
  project. A project's team is installed by the project chart `alta-architecture`
  (`alta install alta-architecture --space <id> --project <id>`).
