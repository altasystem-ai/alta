# RFC 0046: The engine's rules in the main agent's instructions, checked and put back by themselves

| | |
|---|---|
| State | accepted |
| Format | the steps' check types (`instructions {}`), the repair kinds of `alta.chart/0.1` §13 (`instructions.restore`), the table of executors |
| Issue | none (from a Mac where the main agent ran without the engine's rules, and nothing said so) |
| Authors | the maintainers |

## Problem

The engine writes its rules into the main agent's instructions file: one managed block per template of
`engine/templates/main-workspace/` (memory, system base, task board) in the runtime's main workspace `AGENTS.md`,
between `<!-- alta-engine:<module> BEGIN ref=... -->` and `<!-- alta-engine:<module> END -->` (the install's step M1).

On a Mac, the three blocks were missing. The agents part had run before OpenClaw seeded the file, M1 found no file
and went on; the agent then worked for days without the engine's rules. The install's cause is fixed (M1 now makes
the file from OpenClaw's own template), but the kind of defect stays possible: a block cut by a hand edit, a file
replaced by the runtime, an engine upgrade whose templates changed. No proof read the file, so no repair could run.

## Proposal

### 1. A check type: `instructions {}`

No field. It passes when every block of the engine's templates is in the main agent's instructions file, between its
markers, as its template says (a placeholder such as `{{owner_name}}` matches any text on its line), and its `ref` is
the hash of its body. It fails on a block that is missing, that differs (`drift`), an older hand-written section with
the same heading (`unmarked`), broken markers (`malformed`), or no file. Before the agents part of the install is
applied it is `unverifiable`: nothing is owed yet.

It is read by the engine's own command, `alta-instructions check --json` (read only: the templates and one file),
so the check, the repair and the install's step M1 share one plan (`engine/lib/alta_instructions.py`). The answer
(`alta.instructions/1`) names modules and states, never a path or the file's text. It is cheap: it may be an `alive`
proof.

### 2. A repair kind: `instructions.restore`

| Kind | Does | Executor | Class | May be granted |
|---|---|---|---|---|
| `instructions.restore` | a missing block is appended, a block that differs is written again in place, the file is made from the runtime's own starter template when absent; the previous text is copied first to the archive of the day (mode 600) | `instructions.restore` (`alta-instructions repair --json`) | `safe` | yes; the system chart only (`repair.target`) |

It puts back only what the engine owns: the text outside the markers never changes; an older hand-written section or
broken markers are never written over, the repair ends failed with each module named, and the guard then asks a
person (the part `agents` is offered again). The owner's name comes from `system.toml` (`display_name`, else the owner's
slug); without one nothing is written.

### 3. Alta OS declares them

```json
{ "id": "agent-instructions", "when": { "value": "agent", "is": ["openclaw"] }, "check": { "type": "instructions" },
  "every": "15m", "repair": ["restore-instructions"], "part": "agents" }
```

with the repair `{ "id": "restore-instructions", "kind": "instructions.restore", "suggest": true }`. Under the policy
`auto` (the default), the guard puts the rules back by itself after two failed readings, then reports it.

## Rules

No new rule id. `check.type` accepts `instructions`; `chart.alive-cost` counts it cheap; `repair.kind` accepts
`instructions.restore`; `repair.target` refuses it outside a chart of kind `system`.

## Compatibility

Additive: a new entry in two closed lists and one executor. A chart that does not use them is unchanged. An older
reader refuses the new check type and repair kind (`check.type`, `repair.kind`); only the system chart uses them, and
it ships with the engine that knows them.

## Security and privacy

The check reads the templates and one file, and returns modules and states only. The repair writes one file, the
runtime's main instructions, between the engine's own markers; the previous text is kept, mode 600. No argument, no
secret, no network, no model. A community chart cannot declare the repair (`repair.target`).

## How it is shown

The proof's title: "Alta's rules in the agent's instructions" / « Les règles d'Alta dans les consignes de l'agent ».
The repair: "Put Alta's rules back in the agent's instructions" / « Remettre les règles d'Alta dans les consignes de
l'agent », listed under "Fixed without asking, and reported" in the consent step and in `alta template`. The check's
sentence: "Alta's rules are in the main agent's instructions" / « Les règles d'Alta sont dans les consignes de l'agent
principal ».

## Alternatives

- **`part.reapply` of the agents part.** It runs the whole owner phase (sign-ins, Telegram) and is always asked: too
  wide for a block of text, and nothing would run by itself.
- **A check written in the server.** It would repeat the engine's block rules in a second language; the engine's
  command keeps one plan for the install, the check and the repair.
- **The agents' rendered files and their addenda** (step 1 of each core agent) use the same markers, but are rendered
  whole from the owner's fillers; a chart's agent files are written whole by `agent.render`. Neither is a block of the
  main agent's file, and neither is covered here.
