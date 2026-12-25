---
name: team-request
description: Writes a request for the development team of one project, in the brief format that team reads (the owner's words, the goal, what is decided, the files, the constraints, when it is done). Use when the owner wants work done on a project, "ask the team", "have them fix", "plan this feature". Not for a decision that crosses projects (tech-decision).
---

# A request for a project's team

## Goal

A file the project's orchestrator can turn into briefs without asking anything back: what to obtain and why, never
how.

## Steps

1. Name the project. One request concerns one project; work on two projects is two requests.
2. Collect the owner's exact words, as the lead passed them on. Ask at most three questions when the goal or the "done when" is unclear.
3. Write `requests/YYYY-MM-DD-<project>-<topic>.md`:

```markdown
# <project>: <topic>

- Owner's original request (verbatim): "<the owner's own words>"
- Goal of this task: <who needs what, and why>
- Already decided: <the decisions that apply, with their files: yours in decisions/, the team's in its decisions.md>
- Files to read: <paths in the project, when known>
- Constraints: <deadline, budget, what must not change>
- Done when: <the criteria, ranked; what the owner will look at>
```

4. Add a line to the project's section of `projects.md`: the date, the topic, "ready to start".
5. Answer the thread with the path of the request, in one line, and say that starting the team is the owner's call.

## Traps to avoid

- Telling the team how to do it: the team knows its code better.
- A request without the owner's own words: the first cause of a team building the wrong thing.
- Merging two topics: one request, one topic, one "done when".
