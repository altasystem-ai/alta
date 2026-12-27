---
name: tech-decision
description: Writes a decision record for a technical choice that crosses several projects (a shared stack, a provider, a convention, a hosting), in a numbered file with context, options, choice and consequences. Use when such a decision is taken or to be taken, "let's go with", "we choose", "record the decision", "why did we choose". Not for a decision of one project only (that one is its team's).
---

# A decision that crosses projects

One decision, one file in the workspace: `decisions/NNNN-<short-title>.md`. The number follows the highest existing
one.

## Template

```markdown
# NNNN: <Title>

- Status: proposed | accepted | superseded by NNNN
- Date: YYYY-MM-DD
- Projects: ...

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
- Each project it concerns gets a request (skill `team-request`) naming the record in "Already decided": the team
  records it in its own decisions.
- `projects.md` names the record in the section of each project it concerns.
