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
| `cto` | answers the owner on the channel about the projects, keeps `projects.md`, records decisions across projects (skill `tech-decision`), writes requests for a project's team (skill `team-request`) | the need `mind`, tier `strong` (RFC 0028): Claude, ChatGPT or Gemini, chosen at install | read, write and edit in its workspace, send on the channel; no shell, no browser, no secrets, no other agent |

## What comes with the RFCs in progress

- **One CTO per activity.** With spaces (RFC 0020), the chart is installed once per space and holds the role `cto`.
  Until then a machine holds one CTO.
- **Reading the projects.** With RFC 0029 the CTO gets the Alta tools `project.list` and `project.read` (read only,
  bounded to the team's files) and the owner starts a team on a request through a plan card. Until then the CTO
  works from what the owner tells it and keeps it in `projects.md`.
