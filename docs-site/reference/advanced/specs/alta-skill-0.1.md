---
title: "alta.skill/0.1: the skills made on a machine"
type: "reference"
---

# alta.skill/0.1: the skills made on a machine

<p class="generated-note">Generated from <a href="https://github.com/altasystem-ai/alta/blob/main/docs/standards/alta-skill-0.1.md"><code>docs/standards/alta-skill-0.1.md</code></a> · <code>npm run docs:gen</code></p>

Status: **alpha**. Code: [`core/skills/store.ts`](/reference/advanced/core-api/skills-store) (the pure rules), [`core/skills/view.ts`](/reference/advanced/core-api/skills-view) (what a space
sees), [`server/skills/store.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/skills/store.mjs) (the store on disk), [`server/skills/learned.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/skills/learned.mjs) (what the runtime's agents learn),
[`server/exec/skill-give.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/exec/skill-give.mjs) (the executor), [`server/routes/skills.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/routes/skills.mjs) (the read routes). RFC 0025, RFC 0049.

A skill reaches an agent three ways: a reference of the runtime's hub (a part `skill.install`), a folder of the
agent's chart (`agents[].skills`, [alta-chart-extensions-0.2](alta-chart-extensions-0.2) §9), or a skill **made on the machine**: a folder
a flow wrote (a subject learned from books, a procedure learned from past work), or one an agent wrote for itself while it
worked. This page is the third one: where
such a skill is kept, what it must be, how its revisions work and how an agent gets it.

## 1. The store

```
~/.local/share/alta/skills/<name>/
  skill.json                 alta.skill/0.1 (below)
  revisions/<n>/             the skill folder of revision n: SKILL.md and its text files
```

```
Skill {
  schema: "alta.skill/0.1"
  slug: ^[a-z0-9][a-z0-9-]{0,62}$        the skill's name: the `name` of its SKILL.md
  description: string                    the `description` of the current SKILL.md
  current: <n>                           the revision an agent gets when none is named
  pinned?: true                          the owner chose `current`: a new revision does not take its place
  revisions: { n, at, flow?, run?, runtime?, agent?, space? }[]
                                         n from 1; the flow and the run that made it, or the runtime, the agent (its
                                         runtime name) that learned it and that agent's space
  given?: { agent, revision, at }[]      the agents that have it, one line each, and which revision
}
```

A revision is never changed or deleted by the engine. Going back is giving an earlier revision.

## 2. What a skill folder must be

Checked before anything is kept (`skillFolderProblems`):

- a `SKILL.md` that starts with a front matter giving `name` (the pattern above) and `description` (1,024 characters
  at most);
- files and folders only: no link, no hidden file;
- made by a flow, text only: `.md`, `.txt`, `.json`, `.yaml`, `.yml`, `.csv`; learned by an agent, any file (it may have put
  a script or an image beside its text, which the runtime checked when it was written);
- 200 files and 2 MB at most.

A skill is text an agent reads. The engine runs nothing of it. A script of a learned skill is run by an agent only, under
the permissions the runtime gives that agent; the plan card of `skill.give` names the scripts.

## 3. How a skill gets there

A flow names in `skills` the folders its steps write ([alta-flow-0.1](alta-flow-0.1) §3). When a run ends `done`,
the engine keeps each one as the next revision of the skill its `SKILL.md` names; that revision becomes `current`
unless the owner pinned one. No step, script or agent writes the store. The files are kept as the flow wrote them, but for
one thing: a plain `description` that holds a colon and a space, which a strict YAML reader refuses with the whole front
matter, is kept between double quotes, its words unchanged.

**What an agent learns on its own.** Some runtimes let an agent write skills for itself while it works. The runtime says
that one changed (the fact `skill.changed`, [alta-runtime-0.1](alta-runtime-0.1) §3.7) and where it is (the verb
`skill.learned`, §3.8 there). The engine then keeps the folder as the next revision, with `runtime`, `agent` and `space`,
notes in `given` that the agent has it, and says the event `skill.learned`. The same files are never kept twice: when the
agent goes back to an earlier text, that revision is `current` again. A skill the agent takes away leaves `given`; its
revisions stay. The skills learned before the engine listened are read once. A folder that is not a skill (§2) stays where
it is, and the server's log says why.

The store holds one skill per name: two agents that learn a skill of the same name add revisions to the same one, each
with its agent.

## 4. Giving it to an agent: `skill.give`

```
skill.give { skill: <name>, agent: <runtime name>, revision?: <n> }      capability: install
```

An executor like any other ([runs-routes-checks](runs-routes-checks)): a plan card, the owner's agreement, then the
bound runtime's verb `agent.render` with `skills: [{ id, dir }]` only ([alta-runtime-0.1](alta-runtime-0.1) §4).
The adapter copies the revision's folder into the agent's own skills; a folder of that name already there goes to the
archive first. An agent that learned the skill itself has it where the runtime keeps what it learns: the revision takes
the place of that copy, so that it goes on learning from it. The store then notes the agent and the revision in `given`. Without `revision`, the skill's `current`.

A new revision is never given by itself: an agent keeps the revision it has until the owner gives another.

## 5. Reading the store

Read only, no capability:

- `GET /api/skills`: `{ skills: Skill[] }`, the store as it is;
- `GET /api/skills?space=<space>`: `{ skills: SkillRow[], agents }`, as that space sees it (`skillsIn`): a revision learned
  by an agent of another space is left out, with the skill when nothing else is left; a flow's belongs to every space.
  Each row says who learned each revision, who has which (`newer`: `current` is later), and `agents` the agents of the
  space, whose `name` is the one `skill.give` takes;
- `GET /api/skills/<slug>/<n>?space=<space>`: `{ slug, revision, text }`, the `SKILL.md` of a revision that space sees.

The desktop app shows them in the tab Skills of a workspace, where one is read and given. Two agents with the same title
are told apart by their chart, or by the runtime's name when the chart is the same too (`agentLabel`).

## 6. Safety

A skill made from books or pages carries what an untrusted text may have slipped in. The flow that makes it is where
that is handled (agents that read untrusted text have no tool but files, a checking step), the store refuses anything
that is not text, and no agent gets a skill before the owner agreed to its plan card.
