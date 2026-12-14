# RFC 0025: A skill made on the machine, and the agent that gets it

| | |
|---|---|
| State | accepted |
| Format | `alta.skill/0.1` (new), `alta.flow/0.1` (`skills`), `alta.run/0.1` (`skills`), executors (`skill.give`). Optional. Later: `alta.chart/0.1` (`skills[].learned`), `alta.system/1` (`skills.learned`) |
| Issue | none (asked by the owner on 2026-12-14) |
| Authors | the maintainers |

## Problem

A flow can write a skill: `learn-topic` of the `library` module reads the reference books of a subject and writes a
`SKILL.md`, kept by revision in the library's folder. Nothing gives that skill to an agent.

- A skill comes to an agent two ways today: a hub reference (`skill.install`, `{ ref, version, sha256 }`) or a folder
  of the chart (`agents[].skills`, RFC 0027). A skill made on the machine is neither: it has no reference, and it is
  not in any chart.
- An adviser agent ships a first version of its skill in its chart (written by its author), and the owner wants the
  version learned from the books to take its place, then the next one. The chart cannot say "this skill is one the
  machine may write again".
- The engine does not know the skill exists: it is in a module's own folder, in no document a page reads, and a
  revision cannot be chosen or put back.

```json
"skills": [{ "slug": "qigong", "path": "skills/qigong", "learned": { "topic": "qigong" } }],
"agents": [{ "id": "guide", "skills": ["qigong"], "...": "..." }]
```

## Proposal

### 1. The store

```
<alta home>/skills/<slug>/
  skill.json                 alta.skill/0.1: { slug, topic?, current: <n>, revisions: [ { n, at, flow, run, sources } ] }
  revisions/<n>/SKILL.md     and the files beside it (text only, no link, 200 files, 2 MB)
```

- `slug` matches `^[a-z][a-z0-9-]{0,39}$`. `current` is the revision given to agents; a new revision becomes
  `current` unless the owner pinned one (`pinned: true`).
- `sources` is a count and a `basis` per source (`text` or `public`), never a book's text.
- Revisions are never deleted by the engine. Going back is choosing an earlier `current`.

### 2. A flow delivers a skill

```
outputs: ( <name> | { name: <name>, kind: "skill", slug: <input or constant> } )[]
```

When a run ends, the engine (not a step) takes the folder of an output of kind `skill`, checks it (a `SKILL.md` whose
front matter gives `name` and `description`, the limits above), and adds it to the store as a new revision. A folder
that fails the check ends the run as failed, with the reason; nothing is kept. `learn-topic` drops its own
`skills/<slug>/revisions` writing and declares the output.

### 3. Giving it to an agent: `skill.give`

```
skill.give   cap: install   args: { skill: <slug>, agent: <agent id>, revision?: <n> }   undo: skill.take
```

- An executor, so a plan card and the owner's agreement: "The skill Qigong (revision 3, made from 20 books, 6 of
  them read in full) goes into the agent Guide's own folder" / « Le skill Qigong (révision 3, tiré de 20 livres, dont
  6 lus en entier) va dans le dossier de l'agent Guide ».
- It sends the runtime verb `agent.render` with `skills: [{ id, dir }]` only, the same path as `skill.install`, with
  the owner label `learned`.
- The machine remembers who has which skill (`skill.json` → `given: [{ agent, revision }]`). A new `current` shows a
  todo in the machine's document, "a newer revision is ready for Guide"; one agreement gives it. It is never given
  again without the owner, unless the owner turned on "give new revisions" for that agent and skill.

### 4. A chart's skill that the machine may write again

```
skills: [ { slug, path, learned?: { topic: <text>, flow?: <flow id> } } ]
```

- The chart's folder is revision 0: what the agent has on install (RFC 0027).
- When the store holds a revision of the same slug, `agent.create` and a later `skill.give` use the store's `current`
  in its place. A new release of the chart never replaces a learned revision; it becomes a new revision 0 the owner
  can go back to.
- `flow` names the flow that learns it (`library/learn-topic` by default when that module is there); the chart's page
  can offer to start it with `topic`.

### 5. The machine's document

`alta.system/1` gains `skills.learned: [{ slug, topic?, current, revisions, given: [{ agent, revision }] }]`, read
from the store. A page shows them from there, never from the folder.

## Rules

- `chart.skill-learned` (error): `learned` on a hub skill; `learned.flow` that is not `<chart id>/<flow id>`.
- `flow.output-skill` (error): `kind: "skill"` whose `name` no step writes, or whose `slug` is neither an input nor a
  valid slug.
- `run.executor-args` covers `skill.give` (unknown agent, slug or revision are refused when the plan is built).

## Compatibility

Additive. A chart without `learned` and a flow without an output of kind `skill` are unchanged. An older reader
refuses the unknown keys. No migration: the revisions the `library` module kept in its own folder before this RFC
are read once by its install script and added to the store (the module has no release yet).

## Security and privacy

- A learned skill is text an agent wrote from books and public pages, which are not trusted. It is given as text,
  never run. The flow's own check step and the engine's check (front matter, sizes, no link, no file but text) come
  before the store; the owner's agreement comes before any agent.
- An instruction hidden in a book can still reach a skill. Mitigations: the reader and the reviewer have no web and
  no tool but files; the plan card names the sources; `skill.give` shows the diff with the revision the agent has.
- The store holds no text of a book: notes stay in the library.

## How it is shown

- Plan card of `skill.give` (above), in English and French.
- The Charts page of a chart with a `learned` skill shows the revision in use and "Learn again".
- `alta skills list` and `alta skills give <slug> <agent>`: the same executor from the CLI.

## Alternatives

- **Do nothing**: the owner copies the folder by hand into the agent's workspace. Works on one runtime, is lost at
  the next write of the agent.
- **A chart built on the machine** (wrap the skill in a local chart and install it): reuses everything, but a chart
  per revision of a skill is heavy, and a chart's skill of another chart cannot be replaced.
- **The module gives the skill itself** (a script step that writes into the agent's folder): a script would change
  the machine without a plan card, which rule 2 refuses.

## Implementation and examples

- `core/skills/store.ts` (pure rules: revision, check of a folder's listing), `server/skills/` (the store),
  `core/runs/executors.ts` + the two copies of the list, `server/exec/skill-give.mjs`, `core/flows/flow.ts`
  (outputs), `server/flows/` (taking the output when a run ends), `core/charts/chart.ts`, the SDK rules and schemas,
  `docs/standards/` pages (chart §9, flow §2, executors, system).
- Depends on RFC 0027 (`RenderInput.skills` reaching the adapters).
- Example: `examples/flow/reading-list` gains a skill output; `modules/library` uses it.
- Tests with fake agents and a temporary home: a run adds revision 1 then 2; a bad folder is refused; `skill.give`
  writes the agent through the fake runtime; pinning; going back.

## Open questions

- Is the store per machine, or per space (RFC 0020) once spaces exist? Proposed: per machine, with an optional
  `space` on the entry.
- Should a new revision be given without asking when the owner said so once? Proposed: yes, per agent and skill, off
  by default.
- A skill learned for one agent and useful to another (two advisers on the same subject): one store entry, given
  twice. Is a per-agent variant needed?

## Changes during comment

What was built, and where it differs from the proposal above (the format page is
[alta-skill-0.1](../docs/standards/alta-skill-0.1.md)):

- **The store** is `~/.local/share/alta/skills/<name>/` (`skill.json`, `revisions/<n>/`), as in §1. The skill's name is
  the `name` of its `SKILL.md`: the flow gives no slug. A revision records `{ n, at, flow, run }`; the count of sources
  is the flow's own business (a file of the skill folder), not the store's. Text files only.
- **A flow delivers a skill** with a field of its own, `skills: <name>[]`, beside `outputs`, which stays a list of
  names (§2 proposed an output of kind `skill`). The engine keeps the folder when the run ends `done`; a folder that
  cannot be kept ends the run `failed`. Rule `flow.skills`.
- **`skill.give`** is as in §3, with no undo: giving an earlier revision puts it back, and the folder replaced goes to
  the archive. The plan card names the skill, the revision and the agent's folder. `given` is noted in `skill.json`.
- `GET /api/skills` reads the store.
- **Not built yet**: `skills[].learned` on a chart (§4: the learned revision in place of the chart's own on
  `agent.create`, and "learn again" from the chart's page), `skills.learned` and the "newer revision" todo in the
  machine's document (§5), the automatic giving of a new revision, and a page. Until then a skill is given through
  `/api/runs` (plan, agreement, run), like any step.
