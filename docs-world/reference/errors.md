---
title: "Errors"
type: "reference"
outline: [2,2]
pageClass: "alta-errors"
---


# Errors

Every problem `alta lint` can report on Alta World's files: quest packs, guides, scenes, universe packs, missions and the `alta.world` extension of a chart. Each line of its output ends with the rule id in brackets, `[quest.uid]`, and a link to its section here. The rules of the steps, the checks and the charts themselves are on the [errors page of the protocol](https://docs.altasystem.ai/reference/errors).

## How to read a problem

`alta lint` prints the file, the field, the validator's message and the rule, then how to fix it and the link to the page of the rule:

<!-- example: docs-site/.generated/quickstart/check-broken.txt -->
```text [Output]
(drawn from the quickstart)
```

When a step does something (`inputs`, `run`, `check`, `human`), three more lines say where, which case, and what you can write instead: `in` names the step and the quest, `detail` the exact case, `hint` the values this file can use (the step's inputs, the executor's arguments, a close name).

<!-- example: docs-site/.generated/do-it/check-broken.txt -->
```text [Output]
(drawn from the guide)
```

The guide [Make a step that does it](/guides/quests/do-it-step) breaks its example on purpose to show this.

## Files {#standard-file}

### `env.game` {#env-game}

The check needs the game to compare against, and none was found.

**Fix:** Run `alta lint` inside the Alta OS repository, or give `--game <file>`.

### `env.charts` {#env-charts}

A quest renders a chart (`from`), and no chart was given to check its ids against.

**Fix:** Run `alta lint` inside the Alta OS repository, or lint the quests with the chart folder they name.

### `env.neutral-words` {#env-neutral-words}

The list of neutral words was not given, so universe words cannot be checked.

**Fix:** Run `alta lint` inside the Alta OS repository.

## Quests {#standard-quests}

Standard: [Quests](/reference/standards/quests)

### `game.schema` {#game-schema}

A whole game file must say `alta.game/0.3` (0.2 and 0.1 are still read).

**Fix:** Write `"schema": "alta.game/0.3"` at the top of the file.

### `quests.schema` {#quests-schema}

A quest file must say `alta.quests/0.3` (0.2 is still read).

**Fix:** Write `"schema": "alta.quests/0.3"` at the top of the file.

### `game.v2-field` {#game-v2-field}

A step's `host` or `resources`, and a choice's `host`, `off` or `resources`, need version 0.2 of the standard.

**Fix:** Set `"schema": "alta.game/0.3"`.

### `game.v3-field` {#game-v3-field}

`inputs`, `human`, `provenBy`, a quest's `from` and references in `run.args` need version 0.3 of the standard.

**Fix:** Set `"schema": "alta.game/0.3"` (or `alta.quests/0.3`), and give every manual step its `human` reason.

### `game.branches` {#game-branches}

A game file needs a `branches` list.

**Fix:** Add `"branches": [ … ]` with at least one branch.

### `quests.branch` {#quests-branch}

The quests are added to a branch the game does not have.

**Fix:** Use an existing branch id, such as `core`, in `branch`.

### `branch.id` {#branch-id}

A branch id is missing or used twice.

**Fix:** Give each branch a unique, lower-case `id`.

### `branch.reserved-id` {#branch-reserved-id}

Ids that start with `_` are reserved for the game.

**Fix:** Remove the leading underscore.

### `branch.daily-xp-cap` {#branch-daily-xp-cap}

The daily quests of one branch give too much experience in total.

**Fix:** Lower the `reward.xp` of the daily quests of this branch.

### `quest.uid` {#quest-uid}

A quest `uid` is missing or used twice.

**Fix:** Give each quest a unique `uid` of the form `<branch>.<id>`.

### `quest.uid-prefix` {#quest-uid-prefix}

A quest `uid` must start with the id of its branch.

**Fix:** Write the uid as `<branch>.<name>`, e.g. `core.my-pack.welcome`.

### `quest.uid-taken` {#quest-uid-taken}

This quest `uid` is already used by the game.

**Fix:** Pick another uid; prefix it with your pack's id.

### `quest.requires` {#quest-requires}

A quest asks for another one, or for a skill, that the game does not have: it stays locked.

**Fix:** Copy in `requires` the `uid` of a quest, or the `id` of a skill, that exists.

### `quest.unknown-name` {#quest-unknown-name}

A quest names a giver, an act or a skill that does not exist.

**Fix:** Give in `giver` an agent of the game (daemon, architect, operator, reviewer, guardian), in `act` the `id` of an act of the branch, in `reward.skills` the `id` of a skill.

### `quest.unknown-field` {#quest-unknown-field}

A quest or a step has a field the format does not know: it is ignored.

**Fix:** Check the spelling against the format, or move a note to `$comment`.

### `quest.type` {#quest-type}

The quest `type` is not one the game knows.

**Fix:** Use campaign, instant, daily, repeatable, repair, system or personal, or leave `type` out for a campaign quest.

### `quest.steps` {#quest-steps}

A quest needs at least one step.

**Fix:** Add a `steps` list with one step or more.

### `quest.reward` {#quest-reward}

A quest needs a reward in experience.

**Fix:** Add `"reward": { "xp": 20 }`.

### `quest.daily-reset` {#quest-daily-reset}

A daily quest must say when it resets, and only a daily quest has a `reset`.

**Fix:** Add `"reset": { "every": "day", "at": "04:00" }` (a local time, hours and minutes), or remove `reset` from a quest that is not daily.

### `quest.reset` {#quest-reset}

The `reset` is malformed: `every` is `day` or `week`, `at` is written `HH:MM`, and `weekday` (1 to 7) goes only with `week`.

**Fix:** Write `"reset": { "every": "day", "at": "04:00" }`, or `{ "every": "week", "weekday": 1, "at": "04:00" }`.

### `quest.repeat` {#quest-repeat}

`repeat` only belongs on a repeatable quest.

**Fix:** Set `"type": "repeatable"`, or remove `repeat`.

### `quest.machine-proof` {#quest-machine-proof}

This kind of quest must be proven by the machine, not only declared.

**Fix:** Add a step with a `check` (or a `mission` step).

### `quest.repeatable-xp` {#quest-repeatable-xp}

A repeatable quest gives too much experience.

**Fix:** Lower `reward.xp`.

### `quest.instant` {#quest-instant}

An instant quest has exactly one step and a small reward.

**Fix:** Keep one step and lower `reward.xp`.

### `quest.origin` {#quest-origin}

A repair or personal quest must say where it comes from.

**Fix:** Add `origin`.

### `quest.repair-proof` {#quest-repair-proof}

A repair quest is proven by a check of the entity it repairs.

**Fix:** Add a step with an `entity` check on the target.

### `quest.from` {#quest-from}

`from` names what a quest renders of a chart: an object with `chart` (a chart the game knows) and the ids of its `parts`, `signins`, `needs` and `values`, or `ready: true`; each id once, and at least one.

**Fix:** Write `"from": { "chart": "<chart id>", "parts": ["<part id>"] }` with ids of the chart, as in its `chart.json`.

### `quest.from-step` {#quest-from-step}

In a quest with `from`, an own step acts on nothing (no `run`, `inputs`, `choices` or `saves`), and an entry whose id is a generated step id gives words only (`title`, `hint`, `ask`, the `label` and `hint` of a choice or an input of that step), for a step the quest renders; the consent keeps its hint.

**Fix:** Keep the words, and move an action into the chart (a part, a sign-in, a value).

### `quest.from-cover` {#quest-from-cover}

Once a quest names a chart in `from`, the quests of the game install all of it once: each part, sign-in, need and value of the chart, and `ready`, is named by exactly one of them.

**Fix:** Name the missing id in one quest's `from`, or remove it from the second one.

### `quest.from-order` {#quest-from-order}

The `from` quests of a chart play in the chart's order: one of them requires no other (it carries the consent), and a quest whose steps come after another's requires it.

**Fix:** Add the other quest to `requires`, or move the id to the quest that comes first.

### `quest.personal-xp` {#quest-personal-xp}

A personal quest gives too much experience.

**Fix:** Lower `reward.xp`.

## The game's check types {#standard-checks}

Standard: [The game's check types](/reference/standards/checks)

### `check.entity` {#check-entity}

An entity check is malformed.

**Fix:** Give the entity id in `check.id` and the states it accepts.

### `check.world` {#check-world}

A world check names an unknown kind of entity.

**Fix:** Use an entity kind of the world model in `check.kind`.

### `check.seen` {#check-seen}

A `seen` check must name a scene key.

**Fix:** Write `"key": "trailer"`, or a key such as `"intro:core.wake"`.

## Missions {#standard-mission}

Standard: [Missions](/reference/standards/mission)

### `step.mission-brief` {#step-mission-brief}

A mission step needs written instructions.

**Fix:** Add `"mission": { "agent": "operator", "brief": { "en": "…" } }`.

### `step.mission-kind` {#step-mission-kind}

`mission` only belongs on a step of kind `mission`.

**Fix:** Set `"kind": "mission"`, or remove `mission`.

### `mission.agent` {#mission-agent}

The mission is sent to an agent that does not exist.

**Fix:** Use daemon, architect, operator, reviewer or guardian.

### `mission.text` {#mission-text}

The mission's instructions are empty or too long.

**Fix:** Write instructions between 1 and 4000 characters.

## Onboarding {#standard-onboarding}

Standard: [Onboarding](/reference/standards/onboarding)

### `onboarding.schema` {#onboarding-schema}

An onboarding file must say `alta.onboarding/0.3` (0.2 and 0.1 are still read).

**Fix:** Write `"schema": "alta.onboarding/0.3"`.

### `onboarding.beats` {#onboarding-beats}

The onboarding needs a `beats` list.

**Fix:** Add `"beats": [ … ]`.

### `onboarding.v2-field` {#onboarding-v2-field}

This field needs version 0.2 of the standard.

**Fix:** Set `"schema": "alta.onboarding/0.2"` or later.

### `onboarding.v3-field` {#onboarding-v3-field}

This field needs version 0.3 of the standard.

**Fix:** Set `"schema": "alta.onboarding/0.3"`.

### `onboarding.variant-name` {#onboarding-variant-name}

A variant of the guide is named after a host mode.

**Fix:** Name the variant after its axis, and put `"host": "local"` (or `hosted`, `hosted-free`, `hosted-paid`) on the beats that need it.

### `onboarding.host-empty` {#onboarding-host-empty}

On one of the hosts, no beat of the guide is played.

**Fix:** Leave out the `host` of at least one beat, or add a beat for that host.

### `onboarding.cutscene-quest` {#onboarding-cutscene-quest}

A cutscene is attached to a quest that does not exist.

**Fix:** Use the uid of a quest of the game or of your folder.

### `onboarding.cutscene-recap` {#onboarding-cutscene-recap}

A cutscene needs a title and a text recap.

**Fix:** Add `title` and `recap`.

### `onboarding.cutscene-video` {#onboarding-cutscene-video}

The cutscene's video is not a served path or an https address.

**Fix:** Write a path served by the game or an `https://` address.

### `beat.id` {#beat-id}

A beat id is missing or used twice.

**Fix:** Give each beat a unique id.

### `beat.kind` {#beat-kind}

The beat's `kind` is not one the guide knows.

**Fix:** Use a beat kind of the onboarding standard.

### `beat.quest` {#beat-quest}

The beat names a quest that does not exist.

**Fix:** Use the uid of a quest of the game or of your folder.

### `beat.track` {#beat-track}

The beat tracks a quest that does not exist.

**Fix:** Use the uid of a quest of the game or of your folder.

### `beat.auto` {#beat-auto}

The beat waits for a proof the game does not know.

**Fix:** Use a proof of the onboarding standard.

### `beat.tour-stops` {#beat-tour-stops}

A tour beat needs stops.

**Fix:** Add `stops` with the entities to visit.

### `stop.host` {#stop-host}

A stop's `host` is not one the game knows.

**Fix:** Use `local`, `hosted`, `hosted-free` or `hosted-paid`, or leave `host` out.

### `beat.host` {#beat-host}

The beat's `host` is not one the game knows, or it contradicts the beat's `auto`.

**Fix:** Use `local`, `hosted`, `hosted-free` or `hosted-paid`; `"auto": "app-open"` goes with `local`, `"auto": "hosted"` with a hosted one.

### `beat.quest-twice` {#beat-quest-twice}

Two beats play the same quest on the same host.

**Fix:** Keep one of them, or give each a `host` that never meets the other's.

### `beat.quest-host` {#beat-quest-host}

The beat's quest cannot be played on a host where the beat is.

**Fix:** Put a `host` on the beat that leaves this host out, or give the quest a step that works there.

### `beat.track-host` {#beat-track-host}

The beat tracks a quest that cannot be played on a host where the beat is.

**Fix:** Track a quest of that host, or put a `host` on the beat.

### `beat.step` {#beat-step}

The beat gives words to a step its quest does not have.

**Fix:** Use the id of a step of the quest as the key in `steps`.

### `beat.tick` {#beat-tick}

A stop ticks a step its quest does not have.

**Fix:** Use the id of a step of the beat's quest in `tick`.

### `beat.wait` {#beat-wait}

The beat's `wait` is neither `done` nor `started`.

**Fix:** Write `"wait": "done"` (the quest is over) or `"wait": "started"` (it has begun), or remove `wait`.

### `beat.setup-id` {#beat-setup-id}

A setup id is malformed.

**Fix:** Use a short lower-case id.

### `beat.scene` {#beat-scene}

The beat plays a scene that does not exist.

**Fix:** Use the id of a scene of your cinematics file.

### `onboarding.screens` {#onboarding-screens}

The guide's `screens` are malformed: every step is written `<quest beat>/<step>` and is one the beat shows, each question is asked once, each line of `install` has an id, a title and at least one step.

**Fix:** Name steps as `"assistant/need-mind"` (the beat's id, then the step's), give each screen and each line its own id.

### `beat.only` {#beat-only}

`only` must list steps of the beat's quest, once each, in the quest's order, on a quest beat; a step with a line in `steps` must be in it. A selector (`part:<id>`, `need:<id>`, `value:<id>`, `signin:<id>`, `ready`) is only for a quest with `from`, naming something its `from` names; a required value with neither `from` nor `default` cannot be left out.

**Fix:** List step ids of the quest in its order, or name what its `from` renders, e.g. `"only": ["part:machine", "need:mind", "value:name"]`.

### `beat.step-title` {#beat-step-title}

A step's `title` or `lead` in the guide is empty or not a text.

**Fix:** Write `{ "en": "…", "fr": "…" }`.

### `beat.step-choice` {#beat-step-choice}

A step's `choices` in the guide names a choice the quest's step does not have (on a need step, a provider that is not of the need's kind inside its `accept`), or gives it no `label` or `hint` text.

**Fix:** Use the id of a choice of that step (a provider id on a need step), with `label` and/or `hint` as `{ "en": "…", "fr": "…" }`.

### `beat.step-input` {#beat-step-input}

A step's `inputs` in the guide names a field the quest's step does not ask, or gives it no `label` or `hint` text.

**Fix:** Use the id of an input of that step, with `label` and/or `hint` as `{ "en": "…", "fr": "…" }`.

### `beat.consent-hint` {#beat-consent-hint}

The guide gives the chart's `consent` a `hint`: the consent keeps its own, the list of what the chart asks for.

**Fix:** Remove `hint` from `steps.consent`; give it a `title` only.

### `beat.input-saves` {#beat-input-saves}

The place an input is saved to is malformed.

**Fix:** Write `<pack>.<name>` in lower case.

## Cinematics {#standard-cinematics}

Standard: [Cinematics](/reference/standards/cinematics)

### `cinematics.schema` {#cinematics-schema}

A cinematics file must say `alta.cinematics/0.1`.

**Fix:** Write `"schema": "alta.cinematics/0.1"`.

### `cinematics.scenes` {#cinematics-scenes}

The file needs a `scenes` object.

**Fix:** Add `"scenes": { … }`.

### `cinematics.scene-ref` {#cinematics-scene-ref}

A trailer, quest or type points at a scene that does not exist.

**Fix:** Use the id of a scene of this file.

### `cinematics.quest-ref` {#cinematics-quest-ref}

A scene is attached to a quest that does not exist.

**Fix:** Use the uid of a quest of the game or of your folder.

### `cinematics.type` {#cinematics-type}

A scene is attached to an unknown quest type.

**Fix:** Use a quest type: campaign, instant, daily, repeatable, repair, system, personal.

### `cinematics.item-id` {#cinematics-item-id}

A scene is attached to a malformed chart id.

**Fix:** Use the id of a chart.

### `scene.id` {#scene-id}

A scene id is malformed.

**Fix:** Use a short lower-case id.

### `scene.title` {#scene-title}

A scene needs a title.

**Fix:** Add `title`.

### `scene.recap` {#scene-recap}

A scene needs a text recap, shown when the player skips it.

**Fix:** Add `recap` with one line or more.

### `scene.video` {#scene-video}

The scene's video is not a served path or an https address.

**Fix:** Write a path served by the game or an `https://` address.

### `scene.page` {#scene-page}

The scene's page is malformed.

**Fix:** Write a served path or an `https://` address.

### `scene.shots` {#scene-shots}

The scene's `shots` are malformed.

**Fix:** Write a list of shots.

### `scene.length` {#scene-length}

The scene is too long.

**Fix:** Remove shots or shorten their `dur`.

### `scene.shape` {#scene-shape}

The scene is malformed.

**Fix:** Compare it with the skeleton of `alta world new cinematics`.

### `shot.kind` {#shot-kind}

A shot's `kind` is unknown.

**Fix:** Use card, pan, line, fx or reveal.

### `shot.dur` {#shot-dur}

A shot's duration is out of bounds.

**Fix:** Give `dur` in seconds, within the bounds of the standard.

### `shot.text` {#shot-text}

A line shot needs its text.

**Fix:** Add `text`.

### `shot.name` {#shot-name}

An effect shot names an unknown effect.

**Fix:** Use burst, flash, rings or letterbox.

### `shot.to` {#shot-to}

A pan shot needs where to go.

**Fix:** Add `to` with an entity id.

### `shot.zoom` {#shot-zoom}

A shot's zoom is out of bounds.

**Fix:** Use a zoom within the bounds of the standard.

### `shot.entity` {#shot-entity}

A reveal shot needs the entity it reveals.

**Fix:** Add `entity`.

### `shot.title` {#shot-title}

A card shot needs a title.

**Fix:** Add `title`.

### `shot.shape` {#shot-shape}

A shot is malformed.

**Fix:** Compare it with the skeleton of `alta world new cinematics`.

## Universe {#standard-universe}

Standard: [Universe](/reference/standards/universe)

### `universe.schema` {#universe-schema}

A universe pack must say `alta.universe/0.1`.

**Fix:** Write `"schema": "alta.universe/0.1"`.

### `universe.size` {#universe-size}

The pack is too large.

**Fix:** Remove unused texts or shorten them.

### `universe.no-address` {#universe-no-address}

A universe holds data only: no address, markup or `url()`.

**Fix:** Remove the address or markup from the text.

### `universe.manifest` {#universe-manifest}

The pack has no manifest.

**Fix:** Add `universe.json` with id, name, tagline and fonts.

### `universe.purity` {#universe-purity}

A distinctive word of the universe is a neutral word of the game.

**Fix:** Pick distinctive words that only your universe uses.

### `universe.distinctive` {#universe-distinctive}

A universe needs at least four distinctive words.

**Fix:** List four words or more in `distinctive`.

### `universe.fonts` {#universe-fonts}

A font is not one of the four families.

**Fix:** Use grotesk, serif, mono or rounded.

### `universe.name-taken` {#universe-name-taken}

Another universe already uses this id or name.

**Fix:** Pick another id and name.

### `universe.denylist` {#universe-denylist}

The name is refused.

**Fix:** Pick another name.

### `universe.skin` {#universe-skin}

The skin is malformed.

**Fix:** Remove the skin, or compare with the skeleton.

### `universe.copy` {#universe-copy}

A translation of the texts is missing.

**Fix:** Add `copy/<lang>.json` for every language of the manifest.

### `universe.renderer` {#universe-renderer}

A hand-written universe folder needs its renderer.

**Fix:** Use a pack folder with `art.json`, which needs no code.

### `universe.vocabulary` {#universe-vocabulary}

The vocabulary misses a word or has a malformed one.

**Fix:** Give a label for every kind, role and word of the skeleton.

### `universe.palette` {#universe-palette}

A colour of the palette is missing or malformed.

**Fix:** Write every colour of the skeleton as `#rrggbb`.

### `art.schema` {#art-schema}

The art file must say `alta.art/0.1`.

**Fix:** Write `"schema": "alta.art/0.1"`.

### `art.ground` {#art-ground}

The ground is malformed.

**Fix:** Use a ground style: void, gradient, bands, grid or noise.

### `art.core` {#art-core}

The glyph of the core is malformed.

**Fix:** Give a shape, a size and a fill.

### `art.avatar` {#art-avatar}

The glyph of the avatar is malformed.

**Fix:** Give a shape, a size and a fill.

### `art.agents` {#art-agents}

A glyph of an agent is missing or malformed.

**Fix:** Give a glyph for architect, operator, reviewer and guardian.

### `art.kinds` {#art-kinds}

A glyph of an entity kind is missing or malformed.

**Fix:** Give a glyph for every kind of the skeleton.

### `art.links` {#art-links}

A link style is missing or malformed.

**Fix:** Give flow, cycle and control with a style, a width and a colour.

### `art.light` {#art-light}

The light is out of bounds.

**Fix:** Give `vignette` and `fog` between 0 and 1.

### `art.shape` {#art-shape}

A glyph's shape is unknown.

**Fix:** Use orb, ring, poly, star, crystal, blob, spire, shell, leaf, flame, drop or gear.

### `art.size` {#art-size}

A glyph's size is out of bounds.

**Fix:** Use a size within the bounds of the standard.

### `art.fill` {#art-fill}

A fill colour is malformed.

**Fix:** Write `#rrggbb`.

### `art.stroke` {#art-stroke}

A stroke colour is malformed.

**Fix:** Write `#rrggbb`.

### `art.sides` {#art-sides}

A polygon's number of sides is out of bounds.

**Fix:** Use 3 to 12 sides.

### `art.glow` {#art-glow}

A glow is out of bounds.

**Fix:** Use a value between 0 and 1.

### `art.spin` {#art-spin}

A spin is out of bounds.

**Fix:** Use a value within the bounds of the standard.

### `art.wobble` {#art-wobble}

A wobble is out of bounds.

**Fix:** Use a value between 0 and 1.

### `art.layers` {#art-layers}

A glyph has too many layers or a malformed one.

**Fix:** Keep the layers within the bounds of the standard.

### `art.style` {#art-style}

A style is unknown.

**Fix:** Use a style of the closed list.

### `art.colors` {#art-colors}

A list of colours is malformed.

**Fix:** Write each colour as `#rrggbb`.

### `art.particles` {#art-particles}

The particles are malformed.

**Fix:** Use a particle shape and a count up to 1500.

## The extension `alta.world` {#standard-world}

Standard: [The extension `alta.world`](/reference/standards/chart-extension)

### `world.extension` {#world-extension}

`extensions["alta.world"]` has a key it does not take.

**Fix:** Keep spawn, quests, universe, scene, requires and words.

### `world.spawn` {#world-spawn}

The entity the chart adds to the world is malformed.

**Fix:** Give `spawn.entity` an id, a neutral kind (not core or agent) and a name.

### `world.quest-uid` {#world-quest-uid}

A quest of the chart does not carry the chart id in its uid, or is already in the game.

**Fix:** Write uids such as `core.<chart id>.<name>`.

### `world.quests` {#world-quests}

The chart's quests do not fit the game: the quest standard refuses them.

**Fix:** Fix the quest the message names, as in a quest pack.

### `world.universe` {#world-universe}

The chart's universe pack does not pass the universe standard.

**Fix:** Fix the pack the message names, as `alta lint` reports it on a universe folder.

### `world.scene` {#world-scene}

The chart's cutscene does not pass the cinematics standard.

**Fix:** Give the scene a title, a recap and valid shots.

### `world.requires` {#world-requires}

`requires.skills` is not a list of quest skills.

**Fix:** Write `"requires": { "skills": ["core.mind"] }`.

### `world.words` {#world-words}

A step of `words` is not a step the chart's install plan generates, or gives something other than words (title, hint, ask, the label and hint of its choices and inputs).

**Fix:** Name a generated step id (`consent`, `need-<id>`, `value-<id>`, `signin-<id>`, `part-<id>`, `ready-<n>`) and give it texts with English only.
