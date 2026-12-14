# cto (team CTO)

A development team for one project, as an Agent Chart: six agents that work through files (briefs, reports,
decisions) in the project's repository, each thinking with the model chosen for it.

## Where it comes from

A port of the Alta architecture standard, version 4.2.1 (`altasystem-ai/alta-architecture`, `docs/alta-standard.md`):
its four core agents (`ceo`, `reviewer`, `reflector`, `advisor`), its common rules (`core/AGENTS.md`), the brief and
report contract (§13.4), the review loop (§14.3), the escalation to the advisor (§8.2) and its core skills, plus the two
trades a development team adds (an architect and a developer). The agents' files are written for any model and name
no tool. The standard's adapters, hooks, dashboard and test runner are not part of it: on Alta OS the engine renders
the agents, keeps their permissions and binds their minds.

## The agents

| Agent | From the standard | Does | Tier | Permissions |
|---|---|---|---|---|
| `cto` | `ceo` | talks with the owner on the channel, splits the work, writes the briefs, has every deliverable reviewed, reports back; never writes product code | strong | read, write, edit, send to agents, send on the channel |
| `architect` | a lead | scopes modules (`module-kickoff`) and records decisions (`adr`) | strong | read, write, edit, send to agents |
| `developer` | a worker | writes code and tests for one brief, runs the checks, hands in a diff and a report | mid | read, write, edit, run programs, send to agents |
| `reviewer` | `reviewer` | fresh-context review of every deliverable against its brief: accepted or rejected, with findings | strong | read only, no memory |
| `reflector` | `reflector` | proposes lessons from reports and the owner's feedback | strong | read, write (its proposals folder only, by its instructions) |
| `advisor` | `advisor` | advises a stuck agent; never decides for the owner | strongest | read only, no memory |

Skills: `project-onboarding`, `module-kickoff`, `adr`, `disagreement-check`, `maintain-team`, `evaluate-model`
(`ask-gemini` is left out: Gemini is a provider an agent can think with).

The team's files in the project follow the standard: `agents-structure/knowledge/shared/` (vision, preferences,
rules, references), `agents-structure/workspace/` (briefs, reports, decisions, backlog, feedback, proposals) and
`agents-structure/memory/`. The first launch runs the kickoff interview before any other work.

## The model of each agent

Each agent has its own mind need (`mind-cto`, `mind-architect`, `mind-developer`, `mind-reviewer`, `mind-reflector`,
`mind-advisor`) with the tier its role asks for (RFC 0028). At install, and later on the team's page, the owner
chooses the provider of each one (Claude, ChatGPT or Gemini); the agent is given that provider's model of the tier.
Two minds or more need a runtime that can give each agent its own model (`mind.choice`).

## The project folder

The value `project` is the folder of the project's repository. A value does not reach an agent's text (render marks
are a closed list), so the agents read it from the team's install record
(`~/.local/state/alta/charts/cto/release.json`, `values.project`).

## One team per project

A chart is installed once per machine, so today a machine holds one team, pointed at one project folder; changing
the value `project` moves it to another project. One team per project comes with chart instances per space
(RFC 0020).
