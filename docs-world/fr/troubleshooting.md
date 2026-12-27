---
title: "Dépannage"
type: reference
outline: [2, 2]
description: "Trouve ton symptôme ou ton message d'erreur, et comment réparer : les vingt erreurs les plus courantes dans un pack de quêtes, avant et après."
---

# Dépannage

Deux entrées. **Par message** : cherche la règle affichée entre crochets, `[quest.uid]` ; chaque règle a sa section sur la [page des erreurs](/fr/reference/errors) (les règles des étapes et des vérifications sur [celle du protocole](https://docs.altasystem.ai/fr/reference/errors)), et les plus courantes sont ci-dessous, avant et après. **Par symptôme** : quelque chose ne se passe pas et rien ne dit pourquoi.

## Par symptôme

### Mon fichier n'est pas vérifié {#skipped}

`alta lint` ne vérifie qu'un fichier `.json` qui a un champ `schema` (ou un dossier d'univers). Un fichier sans ce champ, ou avec un nom mal écrit, est ignoré :

```text [Sortie]
no content file found (a content file is a .json with a `schema` field, or a folder an app recognises)
0 checked, 0 errors, 0 warnings, 1 skipped (no schema)
```

Écris le schéma comme `alta world new`, par exemple `"schema": "alta.quests/0.3"`. Les [formats](/fr/reference/) donnent chaque nom de schéma.

### `alta world dev` ne démarre pas {#dev-does-not-start}

`alta world dev` vérifie d'abord ton contenu et s'arrête sur un problème : il affiche `the content does not pass alta lint:` puis le même rapport que `alta lint`. Répare ce qu'il dit, puis relance `alta world dev`. S'il dit qu'il `runs from the Alta OS repository`, ton `alta` vient de npm : cette commande demande celui installé depuis le dépôt, vois [Installer la CLI, Depuis le dépôt](https://docs.altasystem.ai/fr/start/install#depuis-le-depot).

### Ma quête n'apparaît pas dans le jeu {#quest-not-shown}

- Elle a un `requires` : elle apparaît une fois cette quête faite.
- Elle n'est pas pour ton système : son `support.platforms` ne le liste pas, ou chaque étape a un `os` qui l'exclut.
- Son fichier n'est pas vérifié (vois [Mon fichier n'est pas vérifié](#skipped)), donc `alta world dev` ne l'a pas ajoutée.

### Ma quête reste verrouillée {#quest-locked}

Une quête s'ouvre quand chaque quête de son `requires` est faite. `alta lint` ne vérifie pas encore que ces uid existent : un uid mal écrit, `"core.my-pack.welcom"`, passe la vérification et garde la quête verrouillée pour toujours. Copie chaque uid depuis la quête qu'il nomme.

### Un champ mal écrit ne change rien {#ignored-field}

Un champ que le standard ne connaît pas est ignoré, pas signalé : `"titel"` à côté de `"title"` passe la vérification et n'est jamais affiché. Utilise [l'autocomplétion dans ton éditeur](https://docs.altasystem.ai/fr/recipes/editor-schemas) : les schémas JSON soulignent les noms qu'ils ne connaissent pas.

### Mon univers a l'air plus simple dans `alta world dev` {#universe-preview}

`alta world dev` dessine un pack d'univers avec un rendu d'aperçu, à partir de son `art.json` (formes, couleurs, lumière) : il peut avoir l'air plus simple qu'un univers livré avec le jeu. S'il manque quelque chose dans l'aperçu, vérifie d'abord `art.json` avec `alta lint`.

## Par message : les vingt plus courants {#by-message}

Chaque cas part du pack de `alta world new quest-pack my-pack`, casse une chose, et montre ce qu'affiche `alta lint my-pack`. Passe de **avant** à **après** et la vérification passe.

### Une virgule de trop {#file-json}

Règle <ErrorRef id="file.json" />. La position affichée (ligne 8, colonne 16) montre la deuxième virgule.

<BeforeAfter>
<template #before>

```json [quests.json]
"act": 1,,
```

</template>
<template #after>

```json [quests.json]
"act": 1,
```

</template>
</BeforeAfter>

```text [Sortie]
FAIL my-pack/quests.json
     error: The file is not valid JSON. [file.json]
       detail: not JSON: Expected double-quoted property name in JSON at position 156 (line 8 column 16)
       fix: Look for a missing comma, a trailing comma or an unclosed quote near the position printed.
       docs: https://docs.altasystem.ai/reference/errors#file-json
1 checked, 1 error, 0 warnings
```

### Un nom de champ mal écrit {#step-kind}

Règle <ErrorRef id="step.kind" />. Sans `kind`, l'étape n'est rien que le jeu connaisse ; la réparation liste les sortes.

<BeforeAfter>
<template #before>

```json [quests.json]
"knd": "manual",
```

</template>
<template #after>

```json [quests.json]
"kind": "manual",
```

</template>
</BeforeAfter>

```text [Sortie]
FAIL my-pack/quests.json (quests)
     error: quests[0].steps[0].kind: The step's kind is missing or misspelled, or is a kind of an app that is not registered here. [step.kind]
       in: step read of core.my-pack.welcome
       hint: the step kinds here: manual, choice, check, action, command, link, mission
       fix: Write "kind" with one of: manual, choice, check, action, command, link, or a kind the app that reads the file registers (the hint lists them).
       docs: https://docs.altasystem.ai/reference/errors#step-kind
     warning: quests[0].steps[0].knd: A quest or a step has a field the format does not know: it is ignored. [quest.unknown-field]
       in: step read of core.my-pack.welcome
       detail: unknown field knd: it is ignored
       fix: Check the spelling against the format, or move a note to $comment.
       docs: https://docs.altasystem.ai/world/reference/errors#quest-unknown-field
1 checked, 1 error, 1 warning
```

### Une branche que le jeu n'a pas {#quests-branch}

Règle <ErrorRef id="quests.branch" />. Un fichier de quêtes ajoute des quêtes à une branche qui existe. Une branche à toi vient avec un chart.

<BeforeAfter>
<template #before>

```json [quests.json]
"branch": "mine",
```

</template>
<template #after>

```json [quests.json]
"branch": "core",
```

</template>
</BeforeAfter>

```text [Sortie]
FAIL my-pack/quests.json (quests)
     error: branch: The quests are added to a branch the game does not have. [quests.branch]
       fix: Use an existing branch id, such as core, in branch.
       docs: https://docs.altasystem.ai/world/reference/errors#quests-branch
1 checked, 1 error, 0 warnings
```

### Un uid sans sa branche {#quest-uid-prefix}

Règle <ErrorRef id="quest.uid-prefix" />. Chaque uid commence par la branche, puis l'id de ton pack : deux packs ne se croisent jamais.

<BeforeAfter>
<template #before>

```json [quests.json]
"uid": "my-pack.welcome",
```

</template>
<template #after>

```json [quests.json]
"uid": "core.my-pack.welcome",
```

</template>
</BeforeAfter>

```text [Sortie]
FAIL my-pack/quests.json (quests)
     error: quests[0].uid: A quest uid must start with the id of its branch. [quest.uid-prefix]
       detail: my-pack.welcome: uid must start with the branch id core.
       fix: Write the uid as <branch>.<name>, e.g. core.my-pack.welcome.
       docs: https://docs.altasystem.ai/world/reference/errors#quest-uid-prefix
     warning: quests[1].requires: A quest asks for another one, or for a skill, that the game does not have: it stays locked. [quest.requires]
       detail: core.my-pack.round: requires core.my-pack.welcome: no quest and no skill of the game has this id, so the quest stays locked
       fix: Copy in requires the uid of a quest, or the id of a skill, that exists.
       docs: https://docs.altasystem.ai/world/reference/errors#quest-requires
1 checked, 1 error, 1 warning
```

### Un uid déjà pris par le jeu {#quest-uid-taken}

Règle <ErrorRef id="quest.uid-taken" />. Les quêtes du jeu gardent leurs uid ; préfixe les tiens par l'id de ton pack.

<BeforeAfter>
<template #before>

```json [quests.json]
"uid": "core.daily-hello",
```

</template>
<template #after>

```json [quests.json]
"uid": "core.my-pack.instant",
```

</template>
</BeforeAfter>

```text [Sortie]
FAIL my-pack/quests.json (quests)
     error: quests[2].uid: This quest uid is already used by the game. [quest.uid-taken]
       detail: core.daily-hello: already in the game
       fix: Pick another uid; prefix it with your pack's id.
       docs: https://docs.altasystem.ai/world/reference/errors#quest-uid-taken
1 checked, 1 error, 0 warnings
```

### Un type de quête qui n'existe pas {#quest-type}

Règle <ErrorRef id="quest.type" />. Une quête hebdomadaire est une quête `daily` avec `"reset": { "every": "week" }`.

<BeforeAfter>
<template #before>

```json [quests.json]
"type": "weekly",
```

</template>
<template #after>

```json [quests.json]
"type": "instant",
```

</template>
</BeforeAfter>

```text [Sortie]
FAIL my-pack/quests.json (quests)
     error: quests[2].type: The quest type is not one the game knows. [quest.type]
       detail: core.my-pack.instant: unknown type weekly
       fix: Use campaign, instant, daily, repeatable, repair, system or personal, or leave type out for a campaign quest.
       docs: https://docs.altasystem.ai/world/reference/errors#quest-type
1 checked, 1 error, 0 warnings
```

### Une quête répétable qui donne trop {#quest-repeatable-xp}

Règle <ErrorRef id="quest.repeatable-xp" />. Une quête que le joueur peut refaire donne peu à chaque fois, pour que l'expérience garde un sens.

<BeforeAfter>
<template #before>

```json [quests.json]
"reward": { "xp": 100 }
```

</template>
<template #after>

```json [quests.json]
"reward": { "xp": 20 }
```

</template>
</BeforeAfter>

```text [Sortie]
FAIL my-pack/quests.json (quests)
     error: quests[1].reward.xp: A repeatable quest gives too much experience. [quest.repeatable-xp]
       detail: core.my-pack.round: a repeatable quest gives at most 30 xp
       fix: Lower reward.xp.
       docs: https://docs.altasystem.ai/world/reference/errors#quest-repeatable-xp
1 checked, 1 error, 0 warnings
```

### `repeat` sur une quête qui ne se répète pas {#quest-repeat}

Règle <ErrorRef id="quest.repeat" />. Seule une quête `repeatable` a `repeat`.

<BeforeAfter>
<template #before>

```json [quests.json]
"type": "instant",
"repeat": { "cooldownS": 60 },
```

</template>
<template #after>

```json [quests.json]
"type": "instant",
```

</template>
</BeforeAfter>

```text [Sortie]
FAIL my-pack/quests.json (quests)
     error: quests[2].repeat: repeat only belongs on a repeatable quest. [quest.repeat]
       detail: core.my-pack.instant: repeat only on repeatable quests
       fix: Set "type": "repeatable", or remove repeat.
       docs: https://docs.altasystem.ai/world/reference/errors#quest-repeat
1 checked, 1 error, 0 warnings
```

### Une quête instantanée qui donne trop {#quest-instant}

Règle <ErrorRef id="quest.instant" />. Une quête instantanée, c'est une étape et 10 à 30 xp.

<BeforeAfter>
<template #before>

```json [quests.json]
"reward": { "xp": 100 }
```

</template>
<template #after>

```json [quests.json]
"reward": { "xp": 15 }
```

</template>
</BeforeAfter>

```text [Sortie]
FAIL my-pack/quests.json (quests)
     error: quests[2].reward.xp: An instant quest has exactly one step and a small reward. [quest.instant]
       detail: core.my-pack.instant: an instant quest has one step and 10 to 30 xp
       fix: Keep one step and lower reward.xp.
       docs: https://docs.altasystem.ai/world/reference/errors#quest-instant
1 checked, 1 error, 0 warnings
```

### Une quête répétable prouvée par un clic {#quest-machine-proof}

Règle <ErrorRef id="quest.machine-proof" />. Une quête qui revient doit être prouvée par la machine à chaque fois.

<BeforeAfter>
<template #before>

```json [quests.json]
{
  "id": "look",
  "kind": "manual",
  "human": "judge"
}
```

</template>
<template #after>

```json [quests.json]
{
  "id": "look",
  "kind": "check",
  "check": {
    "type": "world",
    "kind": "automation",
    "state": ["running"],
    "min": 1
  }
}
```

</template>
</BeforeAfter>

```text [Sortie]
FAIL my-pack/quests.json (quests)
     error: quests[1].steps: This kind of quest must be proven by the machine, not only declared. [quest.machine-proof]
       detail: core.my-pack.round: a repeatable quest needs at least one step proven by the machine
       fix: Add a step with a check (or a mission step).
       docs: https://docs.altasystem.ai/world/reference/errors#quest-machine-proof
1 checked, 1 error, 0 warnings
```

### Une étape manuelle sans sa raison {#step-manual-reason}

Règle <ErrorRef id="step.manual-reason" />. Dis pourquoi seul le joueur peut le faire, ou donne à l'étape un `run` et un `check`.

<BeforeAfter>
<template #before>

```json [quests.json]
{
  "id": "read",
  "kind": "manual"
}
```

</template>
<template #after>

```json [quests.json]
{
  "id": "read",
  "kind": "manual",
  "human": "judge"
}
```

</template>
</BeforeAfter>

```text [Sortie]
FAIL my-pack/quests.json (quests)
     error: quests[0].steps[0].human: In 0.3 a manual step says why only the owner can do it, so "I did it" never stays on a step the machine could do. [step.manual-reason]
       in: step read of core.my-pack.welcome
       detail: a manual step says why only the owner can do it (human)
       fix: Add "human": speak, approve, device, external, judge or before; or give the step a run and a check.
       docs: https://docs.altasystem.ai/reference/errors#step-manual-reason
1 checked, 1 error, 0 warnings
```

### Un lien qui n'est pas en https {#step-open-https}

Règle <ErrorRef id="step.open-https" />. Une étape lien n'ouvre que des adresses https complètes.

<BeforeAfter>
<template #before>

```json [quests.json]
"open": "http://example.org/help"
```

</template>
<template #after>

```json [quests.json]
"open": "https://example.org/help"
```

</template>
</BeforeAfter>

```text [Sortie]
FAIL my-pack/quests.json (quests)
     error: quests[2].steps[0].open: A link step opens something other than an https address. [step.open-https]
       in: step done of core.my-pack.instant
       fix: Write a full https:// address in open.
       docs: https://docs.altasystem.ai/reference/errors#step-open-https
1 checked, 1 error, 0 warnings
```

### `provenBy` nomme une étape absente {#step-proven-by}

Règle <ErrorRef id="step.proven-by" />. L'indice liste les étapes de cette quête qui ont une preuve.

<BeforeAfter>
<template #before>

```json [quests.json]
"provenBy": "nmae"
```

</template>
<template #after>

```json [quests.json]
"provenBy": "name"
```

</template>
</BeforeAfter>

```text [Sortie]
FAIL my-pack/quests.json (quests)
     error: quests[0].steps[0].provenBy: provenBy names a step that is not in this list of steps, makes a loop, ends on a step without a proof, or sits on a step that has its own check. [step.proven-by]
       in: step read of core.my-pack.welcome
       detail: provenBy nmae is not a step of this list
       hint: steps beside it with a proof: name
       fix: Name a step of the same list that has a check (or whose kind comes with its proof, a kind an app registers), and remove the step's own check.
       docs: https://docs.altasystem.ai/reference/errors#step-proven-by
1 checked, 1 error, 0 warnings
```

### Un exécuteur hors de la liste {#step-run-executor}

Règle <ErrorRef id="step.run-executor" />. Un pack ne contient jamais de commande : il nomme un exécuteur que le jeu connaît.

<BeforeAfter>
<template #before>

```json [quests.json]
"do": "shell.run"
```

</template>
<template #after>

```json [quests.json]
"do": "agent.render-main"
```

</template>
</BeforeAfter>

```text [Sortie]
FAIL my-pack/quests.json (quests)
     error: quests[0].steps[2].run.do: The step runs an executor that is not in the closed list. [step.run-executor]
       in: step name of core.my-pack.welcome
       detail: run.do shell.run is not an executor
       hint: the closed list: https://docs.altasystem.ai/reference/standards/executors
       fix: Use an executor of the closed list in run.do.
       docs: https://docs.altasystem.ai/reference/errors#step-run-executor
1 checked, 1 error, 0 warnings
```

### Un argument manquant {#step-run-args}

Règle <ErrorRef id="step.run-args" />. L'indice dit ce que l'exécuteur prend, avec sa sorte et ses bornes.

<BeforeAfter>
<template #before>

```json [quests.json]
"args": {}
```

</template>
<template #after>

```json [quests.json]
"args": { "name": { "input": "name" } }
```

</template>
</BeforeAfter>

```text [Sortie]
FAIL my-pack/quests.json (quests)
     error: quests[0].steps[2].run.args: The step gives its executor an argument it does not take, or a value outside its list. [step.run-args]
       in: step name of core.my-pack.welcome
       detail: run.args of agent.render-main: name is required
       hint: agent.render-main takes name (text, at most 40 characters)
       fix: Give only the arguments the executor takes, e.g. "run": { "do": "llm.signin", "args": { "mind": "claude" } }.
       docs: https://docs.altasystem.ai/reference/errors#step-run-args
1 checked, 1 error, 0 warnings
```

### Un argument tiré d'un champ absent {#step-input-ref}

Règle <ErrorRef id="step.input-ref" />. L'indice liste les champs de cette étape.

<BeforeAfter>
<template #before>

```json [quests.json]
"name": { "input": "nmae" }
```

</template>
<template #after>

```json [quests.json]
"name": { "input": "name" }
```

</template>
</BeforeAfter>

```text [Sortie]
FAIL my-pack/quests.json (quests)
     error: quests[0].steps[2].run.args.name: A reference in run.args names an input the step does not have, an answer is not written answers.<key>, or an input is neither used nor saved. [step.input-ref]
       in: step name of core.my-pack.welcome
       detail: run.args.name: unknown input nmae
       hint: this step's inputs: name (text)
       fix: Write { "input": "<id of an input of this step>" } or { "answer": "answers.<key>" }, and feed every input to an argument (or saves it).
       docs: https://docs.altasystem.ai/reference/errors#step-input-ref
1 checked, 1 error, 0 warnings
```

### Un secret avec une valeur dans le fichier {#step-input-secret}

Règle <ErrorRef id="step.input-secret" />. Le joueur tape un secret à chaque fois ; il n'est jamais dans un fichier.

<BeforeAfter>
<template #before>

```json [quests.json]
{
  "id": "token",
  "kind": "secret",
  "default": "123:abc"
}
```

</template>
<template #after>

```json [quests.json]
{
  "id": "token",
  "kind": "secret"
}
```

</template>
</BeforeAfter>

```text [Sortie]
FAIL my-pack/quests.json (quests)
     error: quests[0].steps[2].inputs[0]: A secret stays between the owner and their machine: never prefilled, kept, shown or written in a file, and it only feeds an argument the executor declares secret. [step.input-secret]
       in: step connect of core.my-pack.welcome
       detail: input token: a secret has no default (it is never prefilled, kept or shown)
       hint: remove "default" from this input: the owner types a secret each time, and the program keeps it in its own store
       fix: Remove default, from, saves and pattern from a secret input, bind it to the executor's secret argument, and never write a key or a token in the file.
       docs: https://docs.altasystem.ai/reference/errors#step-input-secret
1 checked, 1 error, 0 warnings
```

### Un type de vérification qui n'existe pas {#check-type}

Règle <ErrorRef id="check.type" />. Sans un type connu, l'étape ne pourrait jamais être prouvée.

<BeforeAfter>
<template #before>

```json [quests.json]
"check": { "type": "process", "name": "codex" }
```

</template>
<template #after>

```json [quests.json]
"check": { "type": "bin", "name": "codex" }
```

</template>
</BeforeAfter>

```text [Sortie]
FAIL my-pack/quests.json (quests)
     error: quests[0].steps[2].check.type: The check names a type neither the protocol nor a registered app knows, so the step could never be proven. A check type an app adds is known only where that app registered it. [check.type]
       in: step name of core.my-pack.welcome
       detail: unknown check type process
       hint: the check types: https://docs.altasystem.ai/reference/standards/checks
       fix: Use a check type of the closed list, e.g. "check": { "type": "bin", "name": "codex" }; for an app's check type, import the entry the message names before checking (or check the file with that app's own command).
       docs: https://docs.altasystem.ai/reference/errors#check-type
1 checked, 1 error, 0 warnings
```

### Une vérification sans ce qu'elle vérifie {#check-bin}

Règle <ErrorRef id="check.bin" />. Chaque type de vérification a ses champs ; l'indice donne un exemple.

<BeforeAfter>
<template #before>

```json [quests.json]
"check": { "type": "bin" }
```

</template>
<template #after>

```json [quests.json]
"check": { "type": "bin", "name": "codex" }
```

</template>
</BeforeAfter>

```text [Sortie]
FAIL my-pack/quests.json (quests)
     error: quests[0].steps[2].check: A bin check must name a program. [check.bin]
       in: step name of core.my-pack.welcome
       detail: bin check needs a program name
       hint: e.g. "check": {"type": "bin", "name": "codex"}
       fix: Write "check": { "type": "bin", "name": "codex" }.
       docs: https://docs.altasystem.ai/reference/errors#check-bin
1 checked, 1 error, 0 warnings
```

### Un exécuteur sur un système où il ne tourne pas {#step-run-os}

Règle <ErrorRef id="step.run-os" />. Limite l'étape aux systèmes où son exécuteur tourne.

<BeforeAfter>
<template #before>

```json [quests.json]
"run": {
  "macos": {
    "do": "mac.open-pane",
    "args": { "pane": "microphone" }
  },
  "linux": {
    "do": "mac.open-pane",
    "args": { "pane": "microphone" }
  }
}
```

</template>
<template #after>

```json [quests.json]
"os": ["macos"],
"run": {
  "do": "mac.open-pane",
  "args": { "pane": "microphone" }
}
```

</template>
</BeforeAfter>

```text [Sortie]
FAIL my-pack/quests.json (quests)
     error: quests[0].steps[2].run.linux: The executor does not run on one of the systems of the step. [step.run-os]
       in: step name of core.my-pack.welcome
       detail: executor mac.open-pane does not run on linux
       fix: Restrict the step with os, or use an executor that runs there.
       docs: https://docs.altasystem.ai/reference/errors#step-run-os
1 checked, 1 error, 0 warnings
```

Toujours bloqué ? Chaque règle est sur la [page des erreurs](/fr/reference/errors), chaque recette dans [Recettes](/fr/recipes/), et la commande elle-même sur le [dépannage du protocole](https://docs.altasystem.ai/fr/troubleshooting).
