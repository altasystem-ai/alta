---
name: module-kickoff
description: Scopes a part of the project (a module, a feature) before any code. Rewrites its spec with the owner (problem, user, what "it works" means, first deliverable, risks, open questions), lists the research to launch, and marks it scoped. Use when a module starts, "let's tackle module X", "scope the module", "where do I start on".
---

# Scoping a module

## Goal

A module is scoped when someone who has not followed the conversation can read its spec and know what to build first
and how to check that it works.

## Steps

### 1. Read

The roadmap, the module's current spec, the neighbouring modules that depend on it, and the decisions already taken.
Their places are in `agents-structure/knowledge/shared/rules.md` and `agents-structure/knowledge/architect/INDEX.md`.

### 2. Ask the questions, one at a time

Six at most, in this order, skipping those the spec already answers:

1. Who uses it, and at what moment of their day?
2. What do they do by hand today instead?
3. What is the smallest result that would save them time this week?
4. What would be serious if it went wrong (an account blocked, a wrong result published, a cost that explodes)?
5. What scope at the start (platforms, languages, volumes)?
6. The scoping questions specific to the project, when `rules.md` lists some.

Make up no answer: what the owner does not know yet goes in "Open questions".

### 3. Rewrite the spec

Keep the existing sections and fill them in: Goal, For whom, It works when (verifiable criteria, for example "the
result is obtained on three real cases in under five minutes without intervention"), First deliverable, Steps, Risks,
Open questions, Research to launch, Decisions.

### 4. Hand over what comes next

- Each "Research to launch" item, and each step of the first deliverable, is listed for the orchestrator to brief.
- Each structuring choice settled during the scoping becomes a decision record (skill `adr`).
- The module is marked "scoped" in the roadmap after the owner's agreement.
- End with the next action, only one.

## Output format

The module's rewritten spec, the list of briefs to write, and the decision records, in the report of the task.

## Traps to avoid

- Coding before "It works when" is verifiable.
- Filling in a section with an assumption instead of an open question.
- Asking the six questions all at once.
