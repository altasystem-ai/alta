---
title: "Every component"
type: "reference"
description: "The elements of @altasystem/ui, generated from the library's manifest. Each one is a Custom Element in the light DOM: style it with data-aui, data-state and data-part."
---

# Every component

The elements of `@altasystem/ui`, generated from the library's manifest. Each one is a Custom Element in the light DOM: style it with `data-aui`, `data-state` and `data-part`.

| Component | Tag | What it is |
|---|---|---|
| [provider](/ui/components/provider) | `<alta-provider>` | Gives everything inside it a client, a language, a theme, a colour scheme and motion. Has no look. |
| [plan-card](/ui/components/plan-card) | `<alta-plan-card>` | What a run would do, before anything is written: the title, what gets installed or changed, the cost, the details folded away. |
| [agreement](/ui/components/agreement) | `<alta-agreement>` | The owner's yes to a plan, with what it asks for (a capability, a permission, a sign-in). Nothing runs before it. |
| [run-progress](/ui/components/run-progress) | `<alta-run-progress>` | A run going, then how it ended: a progress line, the last activity in words, stop, the log folded, the failure lines. |
| [proof-badge](/ui/components/proof-badge) | `<alta-proof-badge>` | What the machine proves about a step: checking, passed, failed, or taken on your word. |
| [condition](/ui/components/condition) | `<alta-condition>` | The state of an installed chart (ready, drifted, repairing, failed…), as a dot, a tag or a line. |
| [secret-field](/ui/components/secret-field) | `<alta-secret-field>` | A password field the page cannot read: the value goes only to the owner's server, once, and is cleared. |
| [choice-group](/ui/components/choice-group) | `<alta-choice-group>` | One answer among a few, each with what it needs of the machine; an option the machine cannot take is greyed with its reason. |
| [resource-gate](/ui/components/resource-gate) | `<alta-resource-gate>` | What a step needs of the machine (memory, disk, chip), as a sentence or chips. |
| [values-form](/ui/components/values-form) | `<alta-values-form>` | The values a run needs (a name, a time zone, a key), checked as they are typed. |
| [signin](/ui/components/signin) | `<alta-signin>` | A sign-in with a tool: a link, a device code, an e-mail, a secret, or the tool's own window. |
| [step-chain](/ui/components/step-chain) | `<alta-step-chain>` | The steps of a quest in order: the one to do now open, those done folded, those to come shown but closed. The step's line is the guide's, with its name and avatar; `line="plain"` says it as a plain sentence. |
| [narrator-line](/ui/components/narrator-line) | `<alta-narrator-line>` | One line said by the guide, typed out, with a tone. |
| [unlock-tags](/ui/components/unlock-tags) | `<alta-unlock-tags>` | What finishing a quest opens: skills, agents, automations, charts, quests. |
| [achievement-toast](/ui/components/achievement-toast) | `<alta-achievement-toast>` | A short message when something is proved or finished. |
| [quest-rail](/ui/components/quest-rail) | `<alta-quest-rail>` | The panel that holds a quest beside the page: normal, wide, full screen or folded; a bottom sheet on a phone; on demand, it opens only when a step needs the person. |
| [journey](/ui/components/journey) | `<alta-journey>` | The steps of a guide outside the game, in order: done, now, to do, or not needed here; with `play`, the step to do now is played under the list (`line="plain"` passes to its chain). |
| [terminal](/ui/components/terminal) | `<alta-terminal>` | What a run does, as a terminal shows it: the exact command with Copy, then its output as it arrives, secrets masked. Folded by default. |
| [system-list](/ui/components/system-list) | `<alta-system-list>` | What runs on this machine (provisional): tabs by kind with their counts, rows grouped to do, installed, available and outside any chart, each with its sync and health; one drawer on a click. |
| [system-drawer](/ui/components/system-drawer) | `<alta-system-drawer>` | The one drawer of the System view (provisional): a chart or an object, its sync and health with the reason, its last repair, its action, and links to where it comes from and what it holds. |
