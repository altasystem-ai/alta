# RFC 0030: The skills of a chart reach an agent, and are proven

| | |
|---|---|
| State | accepted |
| Format | `alta.chart/0.1` (rule `chart.skill-unlisted`; the step check of `agent.create`), the check `skill` (`agent`), `alta.system/1` (`todo[].objects`), `alta.runtime/0.1` (`observe`: an agent's own skills). Optional |
| Issue | none (seen on a real machine on 2026-12-15) |
| Authors | the maintainers |

## Problem

A chart installed in a space reported every part proven, yet stayed "Not as wanted, Missing". Its skills were declared
at the chart's level (`skills: [{ slug, path }]`) and listed by no agent (`agents[].skills`, RFC 0027), so nothing put
them on the runtime; the state document wanted them anyway. The install's proofs did not read them, the todo list was
empty ("nothing to do"), and a page could only say "Missing" without saying what.

## Proposal

- **Lint.** In a chart with `agents`, a skill of its own that no agent lists and no part `workflow.install` installs is
  refused: `chart.skill-unlisted` (error), on `skills[i]`: "<slug> is given to no agent: list it in the skills of the
  agent that uses it (agents[].skills)".
- **The proof of `agent.create`.** The step of a part `agent.create` is proven by its first proof, the proofs that name
  a need, and `skill { name, agent }` for each skill its agent's entry lists that its proofs do not already check
  (`agentSkillChecks`). The check `skill` takes an optional `agent`: the skill is read among that agent's own skills
  (OpenClaw: `skills list --agent <agent>`); in a space, the agent's runtime name.
- **observe.** A skill an agent can use is listed with that `agent`; a skill with no `agent` is the main agent's.
- **The document.** A skill an agent's entry lists is compared among the skills of that agent. A missing one is a todo
  of the step that creates the agent. A todo carries `objects`: the ids of the objects that make it one, so a page and
  `alta status --todo` say what is missing in the objects' own words.
- An automation whose `when` does not hold, created off with its agent, is the release's while off: neither outside
  any chart nor an extra.

## Compatibility

A chart that declared skills no agent lists is refused until its agents list them; the charts of `modules/` are fixed
in the same change. `objects` is optional; `agent` on `skill` is optional.

## Security and privacy

Nothing new runs. The checks read the runtime's list of skills, read only; the document holds object ids only.

## Implementation and examples

`core/charts/chart.ts`, `core/charts/plan.ts`, `core/spaces/spaces.ts`, `core/system/{sync,todo,document}.ts`,
`server/system/document.mjs`, `runtimes/openclaw/{checks/skill.mjs,lib/owners.mjs}`, `tools/cli/src/release.ts`,
`modules/team-lead`, `modules/marketing-machine`. Tests: `tests/rfc-0027.test.ts`, `tests/space-team-e2e.test.ts`,
`tests/system-todo.test.ts`.
