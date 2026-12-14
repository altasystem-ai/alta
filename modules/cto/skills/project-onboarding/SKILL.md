---
name: project-onboarding
description: Configures the team for a new project by interviewing the owner, then writes the vision, preferences, rules and references, the first decisions and the first tests. Use at the first launch of the team on a project, or when the owner asks to reconfigure the project.
---

# Onboarding a project

## Goal

Turn a team of neutral agents into a team suited to one project, without touching the agents' instructions. All the
customisation goes through the files the agents read.

## Fundamental rule

**An agent is not configured by changing its instructions. It is configured by filling in what it reads.**

| What changes from one project to another | Where it goes |
|---|---|
| The project (pitch, users, pillars, what it is not) | `agents-structure/knowledge/shared/vision.md` |
| The owner's tastes and requirements, the language to talk to them in | `agents-structure/knowledge/shared/preferences.md` |
| The project's hard rules, the product's file tree, the commands to build and test | `agents-structure/knowledge/shared/rules.md` |
| Reference products, libraries and documents | `agents-structure/knowledge/shared/references.md` |
| The choices already settled | `agents-structure/workspace/decisions.md` |
| A trade applied to the project (stack, conventions, constraints) | `agents-structure/knowledge/<agent>/reference/project.md` |
| The project's test tasks | `agents-structure/tests/` |

The model each agent thinks with is not part of the onboarding: the owner chose it per agent when the team was added,
and changes it on the team's page (skill `evaluate-model`).

If an answer fits in none of these files, it is probably a preference or a decision.

## Existing project

If the repository already has a vision, decisions, specs, a README or an instructions file for agents:

1. Read them before asking any question.
2. Write a first draft of `vision.md`, `preferences.md` and `rules.md` from what they say, citing the source of each
   point.
3. Ask the owner only about what is missing or contradictory. The rounds below are a checklist: skip any question
   already settled.
4. Do not copy the existing decisions: `decisions.md` becomes their index if the project keeps them as records.

## How the interview runs

- **Rounds of five questions at most.** Never everything at once.
- **Offer choices** (two to four options and "other") whenever possible.
- **Ask for concrete examples**: a product, a library, a screen, a line of code the owner likes or dislikes.
- **Ask for the existing documents in round 1**, read them, and do not ask again what they say.
- **"I don't know" is a valid answer**: write a reasonable default marked `(to be confirmed)` and go on.
- **Restate at the end of each round** in three to five lines, so the owner can correct before going further.
- **Adapt the next rounds** to the answers. Tastes are written as "I like / I don't like / example".

### Round 1: the project on one page
1. The pitch in one or two sentences.
2. For whom: the users, and when they use it.
3. Platforms and form (web, mobile, command line, library, service).
4. Where it stands (idea, prototype, in production) and the documents to share.
5. The goal (personal, learning, commercial) and the deadline.

### Round 2: the identity
1. The three pillars: what must be true in every decision.
2. What the project is not (at least three things).
3. Three to five reference products or projects, and what to take from each.
4. The tone of the product's texts, with an example.
5. What a user must remember of it.

### Round 3: the owner's tastes and the project's rules
1. Code and architecture: what the owner likes and dislikes, with an example of each.
2. Interface and texts: what the owner likes and dislikes.
3. What annoys the owner most in products of this kind.
4. Where the owner wants to validate every detail, and where they trust the team.
5. The hard rules: what is forbidden, what needs the owner's agreement every time (they go in `rules.md`).

### Round 4: the production constraints
1. The stack, or "to be chosen", and the commands to build, check and test.
2. The paid services and tools (hosting, generation, payment, interfaces that cost), and the budget of each.
3. The languages to support.
4. Legal or platform constraints (stores, data protection, licences).
5. The pace: how many tasks a day, when the owner validates.

### Round 5: how the team works
1. What the owner wants to validate before work moves on.
2. How to keep the owner informed (a daily report, at the end of each task, only when blocked).
3. Three typical tasks for the first weeks (they become the first tests).

### Final round: validation
Present a one-page summary: pitch, pillars, what the project is not, key tastes, constraints, rules. Ask for an
explicit validation before writing anything.

## Writing the files (after validation)

1. `vision.md`, `preferences.md`, `rules.md`, `references.md` in `agents-structure/knowledge/shared/`.
2. `agents-structure/workspace/decisions.md` with the choices settled in the interview, and an empty `backlog.md`.
3. For each agent that has a trade in the project, `agents-structure/knowledge/<agent>/reference/project.md`: the
   answers turned into instructions for that trade (the architect: pillars, structure, constraints; the developer:
   stack, conventions, commands, what needs the owner's agreement).
4. `agents-structure/knowledge/<agent>/INDEX.md` pointing to these files.
5. The first tests in `agents-structure/tests/`, from the typical tasks of round 5: one file each, with the request
   as the owner would phrase it, the agents expected, the success criteria and the known traps.
6. In `rules.md`, the paid services and what each one needs: refused, or the owner's agreement every time.
7. Check that `vision.md`, `preferences.md` and `rules.md` each stay under 150 lines; the detail goes in
   `references.md`.
8. New project: check that `agents-structure/memory/` is empty. Existing project: its memory is sorted with the owner,
   not emptied.
9. One commit of these files only, with the owner's agreement: `onboarding: configure project <name>`.

## Traps to avoid

- Writing project information in an agent's instructions.
- Asking questions the documents provided already answer.
- Inventing tastes the owner has not expressed. When in doubt, `(to be confirmed)`.
- Writing the files before the final round is validated.
- Fifty questions at once.
