---
name: evaluate-model
description: Evaluates whether an agent of the team would work better with another provider's mind, by comparing both on the agent's tests, blind. Use when a new model is released, when an agent's quality drops, when the owner asks "would it be better on another model", or during the monthly review. Not for choosing a model for a feature of the product.
---

# Evaluating a model for an agent

## Goal

To know, with evidence, whether an agent would do its job better with another provider, and to recommend a change
only in that case. The owner makes the change, on the team's page: each agent has its own mind, and the tier of model
it asks for is the team's.

## Steps

1. Choose the agents concerned: those whose trade matches the candidate's announced strengths, plus the orchestrator
   for any top-rank model.
2. For each agent, run its tests (`agents-structure/tests/agents/<name>/`) with its current mind and with the
   candidate: the same instructions, the same briefs, three passes per test. When the candidate is not bound to any
   agent yet, ask the owner to bind it, for the trial, to the agent being evaluated, and to note which one it was.
3. Have it judged blind: the reviewer, thinking with a provider different from the two compared, scores the outputs
   without knowing where they come from. The criteria a script can check are checked by script.
4. For an agent whose work is judged by taste, show the owner a sample as an anonymous A/B. Their choice prevails.
5. Write `agents-structure/tests/results/models/YYYY-MM-DD-<model>.md`.
6. If the candidate clearly wins for an agent: a proposal in `agents-structure/workspace/proposals/changes/`, then
   the owner changes that agent's provider on the team's page.
7. Rerun the tests that go through this agent.

## Output format

One table per agent: quality, success rate, typical failures, duration, cost, for the current mind and for the
candidate. Then the recommendation in one line per agent.

## Traps to avoid

- Changing the model and a lesson in the same trial.
- Having one of the two compared models do the judging.
- Adopting on a single pass per test.
- Changing provider without saying so: it changes where the project's data goes, and the proposal says it.
