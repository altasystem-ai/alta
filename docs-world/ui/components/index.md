---
title: "The game's components"
type: "reference"
description: "The elements of @altasystem/ui that draw the game's own parts: the guide's line, the quest panel, the journey, what a quest unlocks. Generated from the library's manifest, like the other components of the library."
---

# The game's components

The elements of `@altasystem/ui` that draw the game's own parts: the guide's line, the quest panel, the journey, what a quest unlocks. Generated from the library's manifest, like the other components of the library.

| Component | Tag | What it is |
|---|---|---|
| [narrator-line](/ui/components/narrator-line) | `<alta-narrator-line>` | One line said by the guide, typed out, with a tone. |
| [unlock-tags](/ui/components/unlock-tags) | `<alta-unlock-tags>` | What finishing a quest opens: skills, agents, automations, charts, quests. |
| [achievement-toast](/ui/components/achievement-toast) | `<alta-achievement-toast>` | A short message when something is proved or finished. |
| [quest-rail](/ui/components/quest-rail) | `<alta-quest-rail>` | The panel that holds a quest beside the page: normal, wide, full screen or folded; a bottom sheet on a phone; on demand, it opens only when a step needs the person. |
| [journey](/ui/components/journey) | `<alta-journey>` | The steps of a guide outside the game, in order: done, now, to do, or not needed here; with `play`, the step to do now is played under the list (`line="plain"` passes to its chain). |
