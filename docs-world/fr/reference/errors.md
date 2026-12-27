---
title: "Erreurs"
type: "reference"
outline: [2,2]
pageClass: "alta-errors"
---


# Erreurs

Chaque problème que `alta lint` peut signaler sur les fichiers d'Alta World : packs de quêtes, guides, scènes, packs d'univers, missions et l'extension `alta.world` d'un chart. Chaque ligne de sa sortie finit par l'identifiant de la règle entre crochets, `[quest.uid]`, et un lien vers sa section ici. Les règles des étapes, des vérifications et des charts eux-mêmes sont sur la [page des erreurs du protocole](https://docs.altasystem.ai/fr/reference/errors).

<p class="alta-lang-note">Les descriptions des règles sont en anglais, comme les messages de la CLI.</p>

## Lire un problème

`alta lint` affiche le fichier, le champ, le message du validateur et la règle, puis comment réparer et le lien vers la page de la règle :

<!-- example: docs-site/.generated/quickstart/check-broken.txt -->
```text [Output]
(drawn from the quickstart)
```

Quand une étape fait quelque chose (`inputs`, `run`, `check`, `human`), trois lignes de plus disent où, quel cas, et quoi écrire à la place : `in` nomme l'étape et la quête, `detail` le cas exact, `hint` les valeurs que ce fichier peut utiliser (les champs de l'étape, les arguments de l'exécuteur, un nom proche).

<!-- example: docs-site/.generated/do-it/check-broken.txt -->
```text [Output]
(tiré du guide)
```

Le guide [Faire une étape qui le fait](/fr/guides/quests/do-it-step) casse son exemple exprès pour le montrer.

## Fichiers {#standard-file}

### `env.game` {#env-game}

The check needs the game to compare against, and none was found.

**Réparer :** Run `alta lint` inside the Alta OS repository, or give `--game <file>`.

### `env.charts` {#env-charts}

A quest renders a chart (`from`), and no chart was given to check its ids against.

**Réparer :** Run `alta lint` inside the Alta OS repository, or lint the quests with the chart folder they name.

### `env.neutral-words` {#env-neutral-words}

The list of neutral words was not given, so universe words cannot be checked.

**Réparer :** Run `alta lint` inside the Alta OS repository.

## Quêtes {#standard-quests}

Standard : [Quêtes](/fr/reference/standards/quests)

### `game.schema` {#game-schema}

A whole game file must say `alta.game/0.3` (0.2 and 0.1 are still read).

**Réparer :** Write `"schema": "alta.game/0.3"` at the top of the file.

### `quests.schema` {#quests-schema}

A quest file must say `alta.quests/0.3` (0.2 is still read).

**Réparer :** Write `"schema": "alta.quests/0.3"` at the top of the file.

### `game.v2-field` {#game-v2-field}

A step's `host` or `resources`, and a choice's `host`, `off` or `resources`, need version 0.2 of the standard.

**Réparer :** Set `"schema": "alta.game/0.3"`.

### `game.v3-field` {#game-v3-field}

`inputs`, `human`, `provenBy`, a quest's `from` and references in `run.args` need version 0.3 of the standard.

**Réparer :** Set `"schema": "alta.game/0.3"` (or `alta.quests/0.3`), and give every manual step its `human` reason.

### `game.branches` {#game-branches}

A game file needs a `branches` list.

**Réparer :** Add `"branches": [ … ]` with at least one branch.

### `quests.branch` {#quests-branch}

The quests are added to a branch the game does not have.

**Réparer :** Use an existing branch id, such as `core`, in `branch`.

### `branch.id` {#branch-id}

A branch id is missing or used twice.

**Réparer :** Give each branch a unique, lower-case `id`.

### `branch.reserved-id` {#branch-reserved-id}

Ids that start with `_` are reserved for the game.

**Réparer :** Remove the leading underscore.

### `branch.daily-xp-cap` {#branch-daily-xp-cap}

The daily quests of one branch give too much experience in total.

**Réparer :** Lower the `reward.xp` of the daily quests of this branch.

### `quest.uid` {#quest-uid}

A quest `uid` is missing or used twice.

**Réparer :** Give each quest a unique `uid` of the form `<branch>.<id>`.

### `quest.uid-prefix` {#quest-uid-prefix}

A quest `uid` must start with the id of its branch.

**Réparer :** Write the uid as `<branch>.<name>`, e.g. `core.my-pack.welcome`.

### `quest.uid-taken` {#quest-uid-taken}

This quest `uid` is already used by the game.

**Réparer :** Pick another uid; prefix it with your pack's id.

### `quest.requires` {#quest-requires}

A quest asks for another one, or for a skill, that the game does not have: it stays locked.

**Réparer :** Copy in `requires` the `uid` of a quest, or the `id` of a skill, that exists.

### `quest.unknown-name` {#quest-unknown-name}

A quest names a giver, an act or a skill that does not exist.

**Réparer :** Give in `giver` an agent of the game (daemon, architect, operator, reviewer, guardian), in `act` the `id` of an act of the branch, in `reward.skills` the `id` of a skill.

### `quest.unknown-field` {#quest-unknown-field}

A quest or a step has a field the format does not know: it is ignored.

**Réparer :** Check the spelling against the format, or move a note to `$comment`.

### `quest.type` {#quest-type}

The quest `type` is not one the game knows.

**Réparer :** Use campaign, instant, daily, repeatable, repair, system or personal, or leave `type` out for a campaign quest.

### `quest.steps` {#quest-steps}

A quest needs at least one step.

**Réparer :** Add a `steps` list with one step or more.

### `quest.reward` {#quest-reward}

A quest needs a reward in experience.

**Réparer :** Add `"reward": { "xp": 20 }`.

### `quest.daily-reset` {#quest-daily-reset}

A daily quest must say when it resets, and only a daily quest has a `reset`.

**Réparer :** Add `"reset": { "every": "day", "at": "04:00" }` (a local time, hours and minutes), or remove `reset` from a quest that is not daily.

### `quest.reset` {#quest-reset}

The `reset` is malformed: `every` is `day` or `week`, `at` is written `HH:MM`, and `weekday` (1 to 7) goes only with `week`.

**Réparer :** Write `"reset": { "every": "day", "at": "04:00" }`, or `{ "every": "week", "weekday": 1, "at": "04:00" }`.

### `quest.repeat` {#quest-repeat}

`repeat` only belongs on a repeatable quest.

**Réparer :** Set `"type": "repeatable"`, or remove `repeat`.

### `quest.machine-proof` {#quest-machine-proof}

This kind of quest must be proven by the machine, not only declared.

**Réparer :** Add a step with a `check` (or a `mission` step).

### `quest.repeatable-xp` {#quest-repeatable-xp}

A repeatable quest gives too much experience.

**Réparer :** Lower `reward.xp`.

### `quest.instant` {#quest-instant}

An instant quest has exactly one step and a small reward.

**Réparer :** Keep one step and lower `reward.xp`.

### `quest.origin` {#quest-origin}

A repair or personal quest must say where it comes from.

**Réparer :** Add `origin`.

### `quest.repair-proof` {#quest-repair-proof}

A repair quest is proven by a check of the entity it repairs.

**Réparer :** Add a step with an `entity` check on the target.

### `quest.from` {#quest-from}

`from` names what a quest renders of a chart: an object with `chart` (a chart the game knows) and the ids of its `parts`, `signins`, `needs` and `values`, or `ready: true`; each id once, and at least one.

**Réparer :** Write `"from": { "chart": "<chart id>", "parts": ["<part id>"] }` with ids of the chart, as in its `chart.json`.

### `quest.from-step` {#quest-from-step}

In a quest with `from`, an own step acts on nothing (no `run`, `inputs`, `choices` or `saves`), and an entry whose id is a generated step id gives words only (`title`, `hint`, `ask`, the `label` and `hint` of a choice or an input of that step), for a step the quest renders; the consent keeps its hint.

**Réparer :** Keep the words, and move an action into the chart (a part, a sign-in, a value).

### `quest.from-cover` {#quest-from-cover}

Once a quest names a chart in `from`, the quests of the game install all of it once: each part, sign-in, need and value of the chart, and `ready`, is named by exactly one of them.

**Réparer :** Name the missing id in one quest's `from`, or remove it from the second one.

### `quest.from-order` {#quest-from-order}

The `from` quests of a chart play in the chart's order: one of them requires no other (it carries the consent), and a quest whose steps come after another's requires it.

**Réparer :** Add the other quest to `requires`, or move the id to the quest that comes first.

### `quest.personal-xp` {#quest-personal-xp}

A personal quest gives too much experience.

**Réparer :** Lower `reward.xp`.

## Les types de vérification du jeu {#standard-checks}

Standard : [Les types de vérification du jeu](/fr/reference/standards/checks)

### `check.entity` {#check-entity}

An entity check is malformed.

**Réparer :** Give the entity id in `check.id` and the states it accepts.

### `check.world` {#check-world}

A world check names an unknown kind of entity.

**Réparer :** Use an entity kind of the world model in `check.kind`.

### `check.seen` {#check-seen}

A `seen` check must name a scene key.

**Réparer :** Write `"key": "trailer"`, or a key such as `"intro:core.wake"`.

## Missions {#standard-mission}

Standard : [Missions](/fr/reference/standards/mission)

### `step.mission-brief` {#step-mission-brief}

A mission step needs written instructions.

**Réparer :** Add `"mission": { "agent": "operator", "brief": { "en": "…" } }`.

### `step.mission-kind` {#step-mission-kind}

`mission` only belongs on a step of kind `mission`.

**Réparer :** Set `"kind": "mission"`, or remove `mission`.

### `mission.agent` {#mission-agent}

The mission is sent to an agent that does not exist.

**Réparer :** Use daemon, architect, operator, reviewer or guardian.

### `mission.text` {#mission-text}

The mission's instructions are empty or too long.

**Réparer :** Write instructions between 1 and 4000 characters.

## Onboarding {#standard-onboarding}

Standard : [Onboarding](/fr/reference/standards/onboarding)

### `onboarding.schema` {#onboarding-schema}

An onboarding file must say `alta.onboarding/0.3` (0.2 and 0.1 are still read).

**Réparer :** Write `"schema": "alta.onboarding/0.3"`.

### `onboarding.beats` {#onboarding-beats}

The onboarding needs a `beats` list.

**Réparer :** Add `"beats": [ … ]`.

### `onboarding.v2-field` {#onboarding-v2-field}

This field needs version 0.2 of the standard.

**Réparer :** Set `"schema": "alta.onboarding/0.2"` or later.

### `onboarding.v3-field` {#onboarding-v3-field}

This field needs version 0.3 of the standard.

**Réparer :** Set `"schema": "alta.onboarding/0.3"`.

### `onboarding.variant-name` {#onboarding-variant-name}

A variant of the guide is named after a host mode.

**Réparer :** Name the variant after its axis, and put `"host": "local"` (or `hosted`, `hosted-free`, `hosted-paid`) on the beats that need it.

### `onboarding.host-empty` {#onboarding-host-empty}

On one of the hosts, no beat of the guide is played.

**Réparer :** Leave out the `host` of at least one beat, or add a beat for that host.

### `onboarding.cutscene-quest` {#onboarding-cutscene-quest}

A cutscene is attached to a quest that does not exist.

**Réparer :** Use the uid of a quest of the game or of your folder.

### `onboarding.cutscene-recap` {#onboarding-cutscene-recap}

A cutscene needs a title and a text recap.

**Réparer :** Add `title` and `recap`.

### `onboarding.cutscene-video` {#onboarding-cutscene-video}

The cutscene's video is not a served path or an https address.

**Réparer :** Write a path served by the game or an `https://` address.

### `beat.id` {#beat-id}

A beat id is missing or used twice.

**Réparer :** Give each beat a unique id.

### `beat.kind` {#beat-kind}

The beat's `kind` is not one the guide knows.

**Réparer :** Use a beat kind of the onboarding standard.

### `beat.quest` {#beat-quest}

The beat names a quest that does not exist.

**Réparer :** Use the uid of a quest of the game or of your folder.

### `beat.track` {#beat-track}

The beat tracks a quest that does not exist.

**Réparer :** Use the uid of a quest of the game or of your folder.

### `beat.auto` {#beat-auto}

The beat waits for a proof the game does not know.

**Réparer :** Use a proof of the onboarding standard.

### `beat.tour-stops` {#beat-tour-stops}

A tour beat needs stops.

**Réparer :** Add `stops` with the entities to visit.

### `stop.host` {#stop-host}

A stop's `host` is not one the game knows.

**Réparer :** Use `local`, `hosted`, `hosted-free` or `hosted-paid`, or leave `host` out.

### `beat.host` {#beat-host}

The beat's `host` is not one the game knows, or it contradicts the beat's `auto`.

**Réparer :** Use `local`, `hosted`, `hosted-free` or `hosted-paid`; `"auto": "app-open"` goes with `local`, `"auto": "hosted"` with a hosted one.

### `beat.quest-twice` {#beat-quest-twice}

Two beats play the same quest on the same host.

**Réparer :** Keep one of them, or give each a `host` that never meets the other's.

### `beat.quest-host` {#beat-quest-host}

The beat's quest cannot be played on a host where the beat is.

**Réparer :** Put a `host` on the beat that leaves this host out, or give the quest a step that works there.

### `beat.track-host` {#beat-track-host}

The beat tracks a quest that cannot be played on a host where the beat is.

**Réparer :** Track a quest of that host, or put a `host` on the beat.

### `beat.step` {#beat-step}

The beat gives words to a step its quest does not have.

**Réparer :** Use the id of a step of the quest as the key in `steps`.

### `beat.tick` {#beat-tick}

A stop ticks a step its quest does not have.

**Réparer :** Use the id of a step of the beat's quest in `tick`.

### `beat.wait` {#beat-wait}

The beat's `wait` is neither `done` nor `started`.

**Réparer :** Write `"wait": "done"` (the quest is over) or `"wait": "started"` (it has begun), or remove `wait`.

### `beat.setup-id` {#beat-setup-id}

A setup id is malformed.

**Réparer :** Use a short lower-case id.

### `beat.scene` {#beat-scene}

The beat plays a scene that does not exist.

**Réparer :** Use the id of a scene of your cinematics file.

### `onboarding.screens` {#onboarding-screens}

The guide's `screens` are malformed: every step is written `<quest beat>/<step>` and is one the beat shows, each question is asked once, each line of `install` has an id, a title and at least one step.

**Réparer :** Name steps as `"assistant/need-mind"` (the beat's id, then the step's), give each screen and each line its own id.

### `beat.only` {#beat-only}

`only` must list steps of the beat's quest, once each, in the quest's order, on a quest beat; a step with a line in `steps` must be in it. A selector (`part:<id>`, `need:<id>`, `value:<id>`, `signin:<id>`, `ready`) is only for a quest with `from`, naming something its `from` names; a required value with neither `from` nor `default` cannot be left out.

**Réparer :** List step ids of the quest in its order, or name what its `from` renders, e.g. `"only": ["part:machine", "need:mind", "value:name"]`.

### `beat.step-title` {#beat-step-title}

A step's `title` or `lead` in the guide is empty or not a text.

**Réparer :** Write `{ "en": "…", "fr": "…" }`.

### `beat.step-choice` {#beat-step-choice}

A step's `choices` in the guide names a choice the quest's step does not have (on a need step, a provider that is not of the need's kind inside its `accept`), or gives it no `label` or `hint` text.

**Réparer :** Use the id of a choice of that step (a provider id on a need step), with `label` and/or `hint` as `{ "en": "…", "fr": "…" }`.

### `beat.step-input` {#beat-step-input}

A step's `inputs` in the guide names a field the quest's step does not ask, or gives it no `label` or `hint` text.

**Réparer :** Use the id of an input of that step, with `label` and/or `hint` as `{ "en": "…", "fr": "…" }`.

### `beat.consent-hint` {#beat-consent-hint}

The guide gives the chart's `consent` a `hint`: the consent keeps its own, the list of what the chart asks for.

**Réparer :** Remove `hint` from `steps.consent`; give it a `title` only.

### `beat.input-saves` {#beat-input-saves}

The place an input is saved to is malformed.

**Réparer :** Write `<pack>.<name>` in lower case.

## Cinématiques {#standard-cinematics}

Standard : [Cinématiques](/fr/reference/standards/cinematics)

### `cinematics.schema` {#cinematics-schema}

A cinematics file must say `alta.cinematics/0.1`.

**Réparer :** Write `"schema": "alta.cinematics/0.1"`.

### `cinematics.scenes` {#cinematics-scenes}

The file needs a `scenes` object.

**Réparer :** Add `"scenes": { … }`.

### `cinematics.scene-ref` {#cinematics-scene-ref}

A trailer, quest or type points at a scene that does not exist.

**Réparer :** Use the id of a scene of this file.

### `cinematics.quest-ref` {#cinematics-quest-ref}

A scene is attached to a quest that does not exist.

**Réparer :** Use the uid of a quest of the game or of your folder.

### `cinematics.type` {#cinematics-type}

A scene is attached to an unknown quest type.

**Réparer :** Use a quest type: campaign, instant, daily, repeatable, repair, system, personal.

### `cinematics.item-id` {#cinematics-item-id}

A scene is attached to a malformed chart id.

**Réparer :** Use the id of a chart.

### `scene.id` {#scene-id}

A scene id is malformed.

**Réparer :** Use a short lower-case id.

### `scene.title` {#scene-title}

A scene needs a title.

**Réparer :** Add `title`.

### `scene.recap` {#scene-recap}

A scene needs a text recap, shown when the player skips it.

**Réparer :** Add `recap` with one line or more.

### `scene.video` {#scene-video}

The scene's video is not a served path or an https address.

**Réparer :** Write a path served by the game or an `https://` address.

### `scene.page` {#scene-page}

The scene's page is malformed.

**Réparer :** Write a served path or an `https://` address.

### `scene.shots` {#scene-shots}

The scene's `shots` are malformed.

**Réparer :** Write a list of shots.

### `scene.length` {#scene-length}

The scene is too long.

**Réparer :** Remove shots or shorten their `dur`.

### `scene.shape` {#scene-shape}

The scene is malformed.

**Réparer :** Compare it with the skeleton of `alta world new cinematics`.

### `shot.kind` {#shot-kind}

A shot's `kind` is unknown.

**Réparer :** Use card, pan, line, fx or reveal.

### `shot.dur` {#shot-dur}

A shot's duration is out of bounds.

**Réparer :** Give `dur` in seconds, within the bounds of the standard.

### `shot.text` {#shot-text}

A line shot needs its text.

**Réparer :** Add `text`.

### `shot.name` {#shot-name}

An effect shot names an unknown effect.

**Réparer :** Use burst, flash, rings or letterbox.

### `shot.to` {#shot-to}

A pan shot needs where to go.

**Réparer :** Add `to` with an entity id.

### `shot.zoom` {#shot-zoom}

A shot's zoom is out of bounds.

**Réparer :** Use a zoom within the bounds of the standard.

### `shot.entity` {#shot-entity}

A reveal shot needs the entity it reveals.

**Réparer :** Add `entity`.

### `shot.title` {#shot-title}

A card shot needs a title.

**Réparer :** Add `title`.

### `shot.shape` {#shot-shape}

A shot is malformed.

**Réparer :** Compare it with the skeleton of `alta world new cinematics`.

## Univers {#standard-universe}

Standard : [Univers](/fr/reference/standards/universe)

### `universe.schema` {#universe-schema}

A universe pack must say `alta.universe/0.1`.

**Réparer :** Write `"schema": "alta.universe/0.1"`.

### `universe.size` {#universe-size}

The pack is too large.

**Réparer :** Remove unused texts or shorten them.

### `universe.no-address` {#universe-no-address}

A universe holds data only: no address, markup or `url()`.

**Réparer :** Remove the address or markup from the text.

### `universe.manifest` {#universe-manifest}

The pack has no manifest.

**Réparer :** Add `universe.json` with id, name, tagline and fonts.

### `universe.purity` {#universe-purity}

A distinctive word of the universe is a neutral word of the game.

**Réparer :** Pick distinctive words that only your universe uses.

### `universe.distinctive` {#universe-distinctive}

A universe needs at least four distinctive words.

**Réparer :** List four words or more in `distinctive`.

### `universe.fonts` {#universe-fonts}

A font is not one of the four families.

**Réparer :** Use grotesk, serif, mono or rounded.

### `universe.name-taken` {#universe-name-taken}

Another universe already uses this id or name.

**Réparer :** Pick another id and name.

### `universe.denylist` {#universe-denylist}

The name is refused.

**Réparer :** Pick another name.

### `universe.skin` {#universe-skin}

The skin is malformed.

**Réparer :** Remove the skin, or compare with the skeleton.

### `universe.copy` {#universe-copy}

A translation of the texts is missing.

**Réparer :** Add `copy/<lang>.json` for every language of the manifest.

### `universe.renderer` {#universe-renderer}

A hand-written universe folder needs its renderer.

**Réparer :** Use a pack folder with `art.json`, which needs no code.

### `universe.vocabulary` {#universe-vocabulary}

The vocabulary misses a word or has a malformed one.

**Réparer :** Give a label for every kind, role and word of the skeleton.

### `universe.palette` {#universe-palette}

A colour of the palette is missing or malformed.

**Réparer :** Write every colour of the skeleton as `#rrggbb`.

### `art.schema` {#art-schema}

The art file must say `alta.art/0.1`.

**Réparer :** Write `"schema": "alta.art/0.1"`.

### `art.ground` {#art-ground}

The ground is malformed.

**Réparer :** Use a ground style: void, gradient, bands, grid or noise.

### `art.core` {#art-core}

The glyph of the core is malformed.

**Réparer :** Give a shape, a size and a fill.

### `art.avatar` {#art-avatar}

The glyph of the avatar is malformed.

**Réparer :** Give a shape, a size and a fill.

### `art.agents` {#art-agents}

A glyph of an agent is missing or malformed.

**Réparer :** Give a glyph for architect, operator, reviewer and guardian.

### `art.kinds` {#art-kinds}

A glyph of an entity kind is missing or malformed.

**Réparer :** Give a glyph for every kind of the skeleton.

### `art.links` {#art-links}

A link style is missing or malformed.

**Réparer :** Give flow, cycle and control with a style, a width and a colour.

### `art.light` {#art-light}

The light is out of bounds.

**Réparer :** Give `vignette` and `fog` between 0 and 1.

### `art.shape` {#art-shape}

A glyph's shape is unknown.

**Réparer :** Use orb, ring, poly, star, crystal, blob, spire, shell, leaf, flame, drop or gear.

### `art.size` {#art-size}

A glyph's size is out of bounds.

**Réparer :** Use a size within the bounds of the standard.

### `art.fill` {#art-fill}

A fill colour is malformed.

**Réparer :** Write `#rrggbb`.

### `art.stroke` {#art-stroke}

A stroke colour is malformed.

**Réparer :** Write `#rrggbb`.

### `art.sides` {#art-sides}

A polygon's number of sides is out of bounds.

**Réparer :** Use 3 to 12 sides.

### `art.glow` {#art-glow}

A glow is out of bounds.

**Réparer :** Use a value between 0 and 1.

### `art.spin` {#art-spin}

A spin is out of bounds.

**Réparer :** Use a value within the bounds of the standard.

### `art.wobble` {#art-wobble}

A wobble is out of bounds.

**Réparer :** Use a value between 0 and 1.

### `art.layers` {#art-layers}

A glyph has too many layers or a malformed one.

**Réparer :** Keep the layers within the bounds of the standard.

### `art.style` {#art-style}

A style is unknown.

**Réparer :** Use a style of the closed list.

### `art.colors` {#art-colors}

A list of colours is malformed.

**Réparer :** Write each colour as `#rrggbb`.

### `art.particles` {#art-particles}

The particles are malformed.

**Réparer :** Use a particle shape and a count up to 1500.

## L'extension `alta.world` {#standard-world}

Standard : [L'extension `alta.world`](/fr/reference/standards/chart-extension)

### `world.extension` {#world-extension}

`extensions["alta.world"]` has a key it does not take.

**Réparer :** Keep spawn, quests, universe, scene, requires and words.

### `world.spawn` {#world-spawn}

The entity the chart adds to the world is malformed.

**Réparer :** Give `spawn.entity` an id, a neutral kind (not core or agent) and a name.

### `world.quest-uid` {#world-quest-uid}

A quest of the chart does not carry the chart id in its uid, or is already in the game.

**Réparer :** Write uids such as `core.<chart id>.<name>`.

### `world.quests` {#world-quests}

The chart's quests do not fit the game: the quest standard refuses them.

**Réparer :** Fix the quest the message names, as in a quest pack.

### `world.universe` {#world-universe}

The chart's universe pack does not pass the universe standard.

**Réparer :** Fix the pack the message names, as `alta lint` reports it on a universe folder.

### `world.scene` {#world-scene}

The chart's cutscene does not pass the cinematics standard.

**Réparer :** Give the scene a title, a recap and valid shots.

### `world.requires` {#world-requires}

`requires.skills` is not a list of quest skills.

**Réparer :** Write `"requires": { "skills": ["core.mind"] }`.

### `world.words` {#world-words}

A step of `words` is not a step the chart's install plan generates, or gives something other than words (title, hint, ask, the label and hint of its choices and inputs).

**Réparer :** Name a generated step id (`consent`, `need-<id>`, `value-<id>`, `signin-<id>`, `part-<id>`, `ready-<n>`) and give it texts with English only.
