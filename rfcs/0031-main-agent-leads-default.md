# RFC 0031: The machine's main agent leads the space `default`, and its directing is an option

| | |
|---|---|
| State | accepted |
| Format | `alta.chart/0.1` (`main.roles` of a system chart; `space.main` of a chart of space scope; rule `chart.main-role`), `alta.spaces/0.1` §4 (the holder of a role outside the space; `MainChanged`), `alta.system/1` (`spaces[].roles.<role>.through`, `spaces[].idle`), `alta.runtime/0.1` §3 (`RenderInput.main`, `RemoveInput.main`), `alta.thread/0.1` (refusal `LeadIdle`) |
| Issue | none (asked by the owner after the first real trial, 2026-12-15) |
| Authors | the maintainers |

## Problem

A machine has the space `default` ("This machine") and the runtime's own main agent, named by the owner at the install
of the machine chart (`main`, executor `agent.render-main`, machine scope). The main agent already speaks for the
machine. Yet a member chart that `requires` a lead (RFC 0020 §4) waited on `default` until the owner added a second
lead, the chart `team-lead` and its agent `director`, beside the main agent: two voices for one machine. The owner
wants one: the main agent is the lead of `default`; what makes a lead direct (the interview of the profile, the
handover to members, the weekly report, the decisions followed) is an option the owner turns on for it, off by
default, and turned off without touching the main agent.

## Proposal

**1. A machine chart says which role its main agent holds in `default`.** A system chart's `main` takes
`roles: { "default": "<role>" }` (one entry; the key is `default`, the only space every machine has and whose runtime
names are bare like the main agent's; the value a role, `isRole`). `alta lint` checks it (`chart.main-role`). The
machine chart of Alta (`alta-os`) says `{ "default": "lead" }`. An author's own machine chart may say it too; the
code names no chart: it reads the field of the installed system chart that describes a main agent.

**2. The holder of a role outside the space.** In the checks of a space (alta-spaces §4: `rolesTaken`, `rolesMissing`,
`rolesNeeded`), the instances of `default` include the installed machine chart's main agent as the holder of its role
(`mainHolder`: `{ chart: <machine chart>, agent: "main" }`). So on `default`:

- a member chart that requires `lead` is satisfied by the main agent (no `RoleMissing`);
- a chart that gives the role `lead` to an agent of its own is refused at its consent, `RoleTaken`, with words: "the
  role lead of This machine is held by the main agent of <machine chart>"; its catalog row is greyed with the same
  reason (`blocked: { reason: "RoleTaken" }`), never hidden;
- the machine chart is never removed while a member requires its role (it is the base of the machine anyway).

**3. Directing is a chart installed "on the main agent".** A chart of space scope may say `space.main: "<role>"`, a role
of its own `space.roles`: where the machine's main agent holds that role, the agent of that role **is the main agent**.
Such an instance is not refused (`RoleTaken`); it lends its agent's work to the main agent. `team-lead` says
`"main": "lead"`, and stays the one source of the directing skills, flows, automations and profile blocks: on a space
the owner adds it creates `director` as before; on `default` it is the option "Directing of the main agent". Turning
it on is the install of `team-lead` on `default`; turning it off is its removal: the usual plan card, after the owner
agrees. We weighed a part of the machine chart that would reuse team-lead's skills by reference: it would need a new
cross-chart reference and a second copy of the flows, automations and blocks in the machine chart; the chosen way
adds one field and keeps one source.

On such an instance (its release records `main: ["<agent id>"]` at the consent; later plans read the record):

- the part `agent.create` of that agent runs with `main: true`: the runtime gives the **main agent** the agent's own
  skills and creates its automations for the main agent. It writes no file of the agent, no model, no identity, no
  tool policy and no channel: the main agent keeps all its own (the owner gives it full powers on the machine). Its
  undo (`agent.archive` with `main: true`) puts exactly those skills in the archive and removes those automations;
  the main agent stays, and the rest of its config is byte for byte as before;
- the proofs that name the agent (`agent { id }`, `skill { agent }`) read `main`;
- the part `alta` registers the instance's own server for the main agent (`McpInput.agents: ["main"]`); the main agent,
  with no tool policy written by Alta, reaches its Alta tools (knowledge, threads, events, decisions) of `default`;
- its flows' agent steps, its automations and the threads to its agent go to the runtime's `main`. The needs of the
  chart (a mind, a channel) are answered as for any instance; nothing of them is written on the main agent.

**4. When directing is off.** The main agent still holds `lead`: members are added. A thread a member opens to
`role:lead` is refused, `LeadIdle`: "the lead of this space is the machine's main agent, and its directing is off: the
owner turns it on". Nothing is delivered to the main agent. The weekly report is not written.

**5. The machine's document.** `spaces[]` of `default` says `roles.lead: { chart: <machine chart>, agent: "main" }`, and
`through: "<chart>"` when an instance lends its work to it (directing on). `idle: [{ chart, role }]` lists each member
of the space that requires a role held by the main agent with no `through` (directing off while a member needs it).
A page reads both: the card of the space shows the main agent as its lead; the Team tab says directing is off and
offers to turn it on. A holder may name a release of the machine scope only when its agent is `main`.

**6. Threads, decisions, knowledge of `default`.** The lead for `talkFor` (alta-spaces §3) is the instance holding the
role, the directing instance when on. The weekly report and the decisions are written by that instance's agent, as its
chart says (`team-lead/director`), delivered to and run by the main agent; `by` of a decision and the author of a
document name that instance's agent. A thread's words from another agent still grant no permission (RFC 0023): the
main agent's full powers do not change that rule.

**7. A machine that already has `team-lead` on `default`.** Its release has no `main` record: it keeps its `director`,
which keeps answering threads to `role:lead`; the document names the main agent as the holder. An upgrade that would
move the instance onto the main agent is refused, 409 `MainChanged`: "remove it, then add it again: its agent is put
in the archive, then its work goes to the main agent". No migration runs.

## Compatibility

No backward compatibility is needed. `main.roles`, `space.main`, `through`, `idle`, `RenderInput.main` and
`RemoveInput.main` are optional. A chart that gives `lead` without `space.main` can no longer be added on `default`.

## Security and privacy

Nothing new runs: the parts are the chart's own, each after the owner agrees. On the main agent the adapter only adds
skill folders and automations, then takes back exactly those; it never writes the main agent's config. The Alta server
of the instance keeps its own token and holds every call to `default`.

## Implementation and examples

`core/spaces/spaces.ts` (`mainRoles`, `mainHolder`, `chartMainRole`, `onMainAgents`), `core/charts/chart.ts`,
`core/charts/plan.ts`, `core/system/document.ts`, `core/threads`, `server/lib/releases.mjs`, `server/spaces/main-lead.mjs`,
`server/threads/`, `server/flows/doers.mjs`, `runtimes/openclaw/exec/agent-chart.mjs`, `tests/fakes`, `engine/chart.json`,
`modules/team-lead`, `desktop/src/spaces/`. Tests: `tests/rfc-0031.test.ts`, `tests/space-team-e2e.test.ts`,
`tests/e2e/spaces-lead.spec.ts`.
