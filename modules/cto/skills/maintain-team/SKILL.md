---
name: maintain-team
description: Evolves the team without outside help. Lessons into memory, a new skill or knowledge file of the project, a change of an agent's model, a proposal to change the team itself, the periodic review. Use when agents-structure/memory/, agents-structure/knowledge/ or agents-structure/tests/ are touched, or when the owner says "this agent does its job badly", "change the model", "do the team review". Not for work on the product.
---

# Maintaining and evolving the team

## Goal

The team improves through small proven touches, never goes out of tune, and the owner sees everything that changed.

## What belongs to whom

- **The team itself** (the agents' instructions, the skills of this team, the tier of model each role asks for)
  comes with the team as it was added to the machine. It is never edited in the project: an improvement to it is
  written as a proposal in `agents-structure/workspace/proposals/changes/` and handed to the owner, who decides
  whether to ask for a new version of the team.
- **The model each agent thinks with** is the owner's choice of provider for that agent, on the team's page. A
  change follows the skill `evaluate-model`.
- **The project's own part** (memories, knowledge files, the project's tests, the rules) is the team's to improve,
  by the rules below.

## The rules that apply to every case

1. **One thing at a time.** Never a lesson and a model in the same trial.
2. **Propose, test, get it validated, then apply.** The proposal is written in
   `agents-structure/workspace/proposals/changes/`: what changes, why, the evidence, how to roll back.
3. **Test before adopting**: run the project's tests of the agents concerned (`agents-structure/tests/`) before and
   after. A test that passed and now fails: the change is not adopted.
4. **One commit per change**, with a clear message.
5. **The owner validates** any change to a memory, a knowledge file, a rule or the shared knowledge.

## Steps, depending on the case

### An agent does its job badly
1. Gather the evidence: reports, the owner's feedback (`agents-structure/workspace/feedback/`), proposed lessons.
2. Note what became of each proposed lesson in `agents-structure/workspace/proposals/lesson-outcomes.md`. A simple
   lesson goes in `agents-structure/memory/<agent>/MEMORY.md`. A way of doing things that comes back three times
   becomes a knowledge file of the agent (`agents-structure/knowledge/<agent>/`), or a proposal of a new skill.
3. Proposal, tests, agreement, change, tests, commit.

### A new trade seems needed
1. Check whether it needs different rights, an isolated context, parallel work or another model. Otherwise it is a
   skill or a knowledge file of an existing agent.
2. Write the proposal for the owner: the trade, its rights at the minimum, the files it would own (no file has two
   owners), and three tests.

### The periodic review (every week, or on request)
1. Handle what waits in `agents-structure/workspace/proposals/`: validate, reword or reject, with the owner.
2. Re-read the memories: merge duplicates, remove what is obsolete or contradicts the vision. Each memory stays under
   150 lines.
3. Look at the reports of the week: an agent whose deliverables are often rejected, or that consults the advisor
   often, is a candidate for a stronger model (skill `evaluate-model`).
4. Report to the owner: what changed, what waits for their decision.

## Output format

For each change: the proposal, the test results before and after, the commit, and one line in the report to the
owner.

## Traps to avoid

- Rewriting a memory or a knowledge file in full instead of changing the lines at fault.
- Fixing through instructions what a lesson or a knowledge file would solve.
- Adopting a change because it "looks better", without a test.
- Letting an agent change its own instructions, its skills or its memory.
- Widening an agent's rights as a precaution instead of checking what it needs.
