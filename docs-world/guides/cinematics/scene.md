---
title: "Create a cinematic"
type: guide
split: true
aside: false
description: "A short scene played when a world opens, around a quest or when an item arrives; the player can always skip it and read its recap."
---

# Create a cinematic

You write a short scene: the trailer of a world, the start or the end of a quest, the end of every daily quest, or the arrival of a store item. The player can always skip it; skipping shows its recap in text, so they still know what just happened. A scene already seen does not play again by itself.

<Prereqs time="15 minutes">

- The `alta` command, [installed from the repository](https://docs.altasystem.ai/start/install#from-the-repository): it checks and plays your files with the game that is there.
- A quest to attach a scene to: one of the game, or one of your [quest pack](/quickstart).

</Prereqs>

<Steps>

<Step title="Create the file" id="create">

`alta world new cinematics` writes a file of scenes that already passes `alta lint`: a trailer, a scene at the end of a quest, and one at the end of every daily quest.

<template #code>

```sh [Terminal]
alta world new cinematics my-scenes
```

```text [Output]
created my-scenes/cinematics.json (cinematics, id my-scenes)
next: edit the texts, then `alta lint my-scenes`, then `alta world dev my-scenes`
```

</template>
</Step>

<Step title="Write a scene" id="scene">

A scene has a `title` and a `recap`, the lines read when it is skipped. It then plays, by preference, its `video`, else its `page`, else its `shots`, else the recap as a narrated card. Shots are played by the game itself, each with a duration `dur` of 0 to 30 seconds, 120 seconds at most for a scene:

| `kind` | What it does |
|---|---|
| `card` | a title card (`title`, `text`) |
| `pan` | moves the camera `to` a thing of the map, `centre`, `edge` or `wide`, with a `zoom` |
| `line` | a line said by an agent (`who`, `text`) |
| `fx` | an effect: `burst`, `flash`, `rings`, `letterbox` |
| `reveal` | a thing of the map appears (`entity`) |

<template #code>

<!-- example: examples/cinematics/cinematics.json#/scenes/tidy-intro -->
```json [my-scenes/cinematics.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Attach it to a quest" id="quest">

Under `quests`, give the `uid` of a quest and the scene that opens it (`intro`), closes it (`outro`), or both. The quest must exist: in the game, or in a file of the same folder. The two quests named here come from the quest pack examples: save [`core.fragment.json`](https://github.com/altasystem-ai/alta/blob/main/examples/quest-pack/core.fragment.json) and [`focus.game.json`](https://github.com/altasystem-ai/alta/blob/main/examples/quest-pack/focus.game.json) in `my-scenes` too, or put the `uid` of a quest of your own.

<template #code>

<!-- example: examples/cinematics/cinematics.json#/quests -->
```json [my-scenes/cinematics.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Play it for a type of quest or an item" id="types">

`types` gives the closing scene of every quest of one type (`repair`, `daily`…), used when the quest has no `outro` of its own. `items` gives the scene played when a store item appears, by the item's id. `trailer` names the scene that opens the world.

<template #code>

<!-- example: examples/cinematics/cinematics.json#/types -->
```json [my-scenes/cinematics.json]
(drawn from the example)
```

<!-- example: examples/cinematics/cinematics.json#/scenes/pack-arrives -->
```json [my-scenes/cinematics.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Check it" id="verify">

`alta lint` makes sure every name points at a scene, every `uid` at a quest it knows, every type at a type of quest, and that every scene has its recap.

<template #code>

```sh [Terminal]
alta lint my-scenes
```

```text [Output]
ok   my-scenes/cinematics.json (cinematics)
ok   my-scenes/core.fragment.json (quests)
ok   my-scenes/focus.game.json (game)
3 checked, 0 errors, 0 warnings
```

</template>
</Step>

</Steps>

<TryIt cmd="alta world dev my-scenes">

Open the address it prints: your trailer plays when the world opens, in every world. Skip it to read its recap.

</TryIt>

## Pitfalls

| Do | Avoid |
|---|---|
| A recap that says what happened, in one or two lines | A recap that repeats the title |
| A `uid` of a quest of the game or of the same folder | A quest the check cannot see: refused |
| A video on a path the game serves, or `https://` | Any other address: refused |
| Short shots: a scene the player watches to the end | A scene over 120 seconds: refused |

Known limits, said plainly: a `pan` towards a thing that does not exist on the map is not seen by the check. A store item can name its scene in two places (the item and the scenes of a universe): keep it in one.

## Go further

- [Cinematics](/reference/standards/cinematics): every field of a scene and a shot.
- [Universes](/concepts/universes): a universe brings its own scenes.
- [Errors](/reference/errors#standard-cinematics): each rule of `alta lint` for scenes.

<NextSteps :items="[
  { title: 'Send an agent on a mission', text: 'A step that sends an agent away and proves its answer.', link: '/guides/missions/send-agent', kind: 'guide' },
  { title: 'Create a universe', text: 'Scenes, words and art for your own world.', link: '/guides/universes/create', kind: 'guide' },
  { title: 'Cinematics', text: 'Every field of a scene.', link: '/reference/standards/cinematics', kind: 'reference' },
]" />
