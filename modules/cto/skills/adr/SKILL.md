---
name: adr
description: Writes an architecture decision record for a structuring technical or product decision (a technology, a library, a data format, a service, a provider) in a numbered file, with context, options, choice and consequences. Use when a decision is taken or to be taken, "let's go with", "we choose", "record the decision", "ADR", "why did we choose".
---

# Architecture decision record

One decision, one file: `docs/decisions/NNNN-<short-title>.md`, unless `agents-structure/knowledge/shared/rules.md`
names another folder. The number follows the highest existing one.

## Template

```markdown
# NNNN: <Title>

- Status: proposed | accepted | superseded by NNNN
- Date: YYYY-MM-DD
- Modules: ...

## Context
The problem in three to five lines, and what forces a decision now.

## Options
1. **Option A**: for ...; against ...
2. **Option B**: ...

## Decision
We choose A, because <the reason that weighed most>.

## Consequences
What it makes easy, what it makes hard, what will have to be revisited and when.

## Sources
Links to the comparison, the test, the official documentation.
```

## Rules

- Status "proposed" as long as the owner has not said yes; "accepted" afterwards.
- An accepted record is never rewritten: a new one supersedes it, and the old one is set to "superseded by NNNN".
- The README or the spec of the module concerned cites the record in its "Decisions" section.
- The orchestrator adds one line to `agents-structure/workspace/decisions.md` pointing to the record.
