---
title: "Standards and versions"
type: concept
description: "Every content file names its standard and version; old files keep working, and a new field is only refused where the file's version does not have it."
---

# Standards and versions

Every content file says which standard it follows and in which version, in its `schema` field. The game reads every version it has ever published, so a file that passed `alta lint` once keeps working.

<svg class="alta-diagram" viewBox="0 0 480 268" role="img" aria-labelledby="sv-title-en">
  <title id="sv-title-en">Versions of the quest standard: a 0.1 file is read as 0.2, a 0.2 file plays as is, a 0.3 file may use the new fields. All three play in the same game.</title>
  <defs><marker id="sv-arrow-en" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path class="arrow" d="M0 0L10 5L0 10z"/></marker></defs>
  <rect class="box" x="20" y="8" width="134" height="92" rx="10"/>
  <text x="34" y="36">0.1</text><text class="dim" x="34" y="60">read as 0.2,</text><text class="dim" x="34" y="80">unchanged</text>
  <rect class="box" x="173" y="8" width="134" height="92" rx="10"/>
  <text x="187" y="36">0.2</text><text class="dim" x="187" y="60">types and</text><text class="dim" x="187" y="80">cycles</text>
  <rect class="box player" x="326" y="8" width="134" height="92" rx="10"/>
  <text x="340" y="36">0.3 (current)</text><text class="dim" x="340" y="60">inputs, human,</text><text class="dim" x="340" y="80">new checks</text>
  <path class="line" d="M87 100V160" marker-end="url(#sv-arrow-en)"/>
  <path class="line" d="M240 100V160" marker-end="url(#sv-arrow-en)"/>
  <path class="line" d="M393 100V160" marker-end="url(#sv-arrow-en)"/>
  <rect class="box" x="20" y="164" width="440" height="92" rx="10"/>
  <text x="40" y="194">The same game</text><text class="dim" x="40" y="218">each file checked by its own version;</text><text class="dim" x="40" y="238">a field newer than its version is refused</text>
</svg>

## One standard per kind of file

Quests, onboarding, cinematics, universes and the charts of the store each have their own standard: `alta.quests`, `alta.onboarding`, `alta.cinematics`, `alta.universe`, `alta.chart`. A file starts with its name and version, for example `"schema": "alta.quests/0.3"`. That line is how `alta lint` knows which rules to apply, and how your editor finds the JSON Schema for completion.

## Old files keep working

When a standard grows, the new version only adds. A file in an older version is read as it is, and plays the same as before: a 0.1 game file is read as 0.2, and every field that 0.3 adds is optional. Nothing you published needs rewriting when Alta moves on.

## New fields need the new version

A file is checked by the version it declares. If a quest pack says `alta.quests/0.2` and uses `inputs`, which arrived in 0.3, `alta lint` refuses it and tells you to declare 0.3. This keeps an old game from meeting a field it cannot understand, and keeps the version line honest. A fragment is checked by its own version, whatever the version of the game it joins.

## Closed lists grow with the standard

Step kinds, check types, executors and input kinds are closed lists. They grow in code, never from a file: the protocol's in a new version of its standard, the game's own (the step kind `mission`, the check types `entity`, `world`, `mission`, `seen` and `item`) registered by the game in its code. A pack cannot add an executor, a check type or a step kind of its own. When you need one that does not exist, the standard is what changes, documented and validated for everyone.

## What it means for you

- Start every file with its `schema` line; `alta world new` writes it for you, in the current version.
- Move a file to the new version only when you need a new field.
- Read `alta help --json` (`standards`) or `alta schemas` to see every version this `alta` knows.

<NextSteps :items="[
  { title: 'The standards', text: 'Which file for what, and every field.', link: 'https://docs.altasystem.ai/reference/standards/', kind: 'reference' },
  { title: 'alta schemas', text: 'Every option of the command.', link: 'https://docs.altasystem.ai/reference/cli/schemas', kind: 'reference' },
  { title: 'Errors', text: 'Every problem alta lint reports, with its fix.', link: 'https://docs.altasystem.ai/reference/errors', kind: 'reference' },
]" />
