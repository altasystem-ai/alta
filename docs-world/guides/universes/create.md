---
title: "Create a universe"
type: guide
split: true
aside: false
description: "Rename and redraw the whole game: words, colours, texts and art, as a folder of data, without touching a rule."
---

# Create a universe

You make a folder that renames and redraws the whole game: what each thing is called, its colours, the narrator's lines and the art. The quests, the proofs and the rules stay the same under every universe. A universe is only data: no code, no style sheet, no web address.

<Prereqs time="30 minutes">

- The `alta` command, [installed from the repository](https://docs.altasystem.ai/start/install#from-the-repository): it checks and plays your files with the game that is there.
- Read [Universes](/concepts/universes) if the idea of a skin over one world is new.

</Prereqs>

<Steps>

<Step title="Create the folder" id="create">

`alta world new universe` writes a complete universe that already passes `alta lint`: a manifest, a vocabulary, a palette, the texts in English and French, the art, a guide and its scenes. You change it file by file.

<template #code>

```sh [Terminal]
alta world new universe my-world
```

```text [Output]
created my-world/universe.json, my-world/vocabulary.json, my-world/palette.json, my-world/copy/en.json, my-world/art.json, my-world/onboarding.json, my-world/copy/fr.json, my-world/cinematics.json (universe, id my-world)
next: edit the texts, then `alta lint my-world`, then `alta world dev my-world`
```

</template>
</Step>

<Step title="Name it" id="manifest">

`universe.json` gives the id, the name, the place in the world picker (`order`) and the fonts, as one name each among `grotesk`, `serif`, `mono` and `rounded`. `distinctive` lists at least four words that belong to your universe only: the game refuses them anywhere outside it, so they never leak into another world. A word the game already uses everywhere, such as `module`, is refused here.

<template #code>

<!-- example: examples/universe/universe.json -->
```json [my-world/universe.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Give every thing its name" id="vocabulary">

`vocabulary.json` names every kind of thing on the map (the core, an agent, a module, an automation, a device…), each agent with the creature it is, and the words of the interface: the avatar, the level, the experience, the edge of the world and the world itself. Every kind and every agent needs a `label`; `gloss` is the short line under it.

<template #code>

<!-- example: examples/universe/vocabulary.json#/kinds/automation -->
```json [my-world/vocabulary.json]
(drawn from the example)
```

<!-- example: examples/universe/vocabulary.json#/roles/operator -->
```json [my-world/vocabulary.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Choose the colours" id="palette">

`palette.json` holds twelve colours in `#rrggbb`: the backgrounds, the ink, the accent, the three states (ok, warn, bad), the panels and the lines. The art refers to them by name, so changing one colour here changes it everywhere.

<template #code>

<!-- example: examples/universe/palette.json -->
```json [my-world/palette.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Write the texts" id="copy">

`copy/en.json` and `copy/fr.json` hold the texts: the title, the intro, and the line each agent says when it gives a quest. There is one file per language of the manifest. The guide (`onboarding.json`) and the scenes (`cinematics.json`) take the same quests as the neutral game: only their words change.

<template #code>

<!-- example: examples/universe/copy/en.json -->
```json [my-world/copy/en.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Draw it" id="art">

`art.json` describes the drawing without code: the ground, then one glyph for the core, the avatar, each agent and each kind of thing, and the style of the links. A glyph is a shape (`orb`, `ring`, `star`, `leaf`, `flame`…), a size from 8 to 120, a fill and a stroke taken from the palette, and up to three layers.

<template #code>

<!-- example: examples/universe/art.json#/core -->
```json [my-world/art.json]
(drawn from the example)
```

<!-- example: examples/universe/art.json#/ground -->
```json [my-world/art.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Check it" id="verify">

`alta lint` reads the whole folder as one universe. Each problem names the file, the field and the rule, with a link to its fix.

<template #code>

```sh [Terminal]
alta lint my-world
```

```text [Output]
ok   my-world (universe)
1 checked, 0 errors, 0 warnings
```

</template>
</Step>

</Steps>

<TryIt cmd="alta world dev my-world">

Open the address it prints: your universe opens first, with its words, colours and lines. Nothing runs on your machine.

</TryIt>

## Pitfalls

| Do | Avoid |
|---|---|
| Rare words in `distinctive`, found nowhere else | A common word, refused as a word the game already uses |
| A name for every kind of thing and every agent, a glyph for each | Leaving one out: the check names the missing one |
| Plain sentences in every text | A web address, `http`, `<` or `url(` anywhere: refused in a universe |
| The same quests in your guide as in the neutral one | A guide that skips the steps that wake the assistant |

Known limits, said plainly: `alta world dev` draws your universe with a simple preview, not the full engine yet. The vocabulary is written once, in English; translated texts live in `copy`. The check does not compare your guide with the neutral one: read it again before you share it.

## Go further

- [Universe](/reference/standards/universe): every file and field.
- [Universes](/concepts/universes): why a universe changes words, never rules.
- [Errors](/reference/errors#standard-universe): each rule of `alta lint` for a universe.

<NextSteps :items="[
  { title: 'Create a cinematic', text: 'A scene for your world, with a text recap.', link: '/guides/cinematics/scene', kind: 'guide' },
  { title: 'Create an onboarding variant', text: 'The first session, in your words.', link: '/guides/onboarding/variant', kind: 'guide' },
  { title: 'Package a quest pack', text: 'Share your universe as a chart.', link: '/guides/quest-pack', kind: 'guide' },
]" />
