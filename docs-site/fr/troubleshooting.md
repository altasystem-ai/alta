---
title: "Dépannage"
type: reference
outline: [2, 2]
description: "Trouver un symptôme ou un message d'erreur, et comment réparer : les erreurs les plus courantes dans un chart, avant et après."
---

# Dépannage

Deux entrées. **Par message** : chercher la règle affichée entre crochets, `[chart.kind]` ; chaque règle a sa section sur la [page des erreurs](/fr/reference/errors), et les plus courantes sont ci-dessous, avant et après. **Par symptôme** : quelque chose ne se passe pas et rien ne dit pourquoi. Un problème avec les fichiers propres à une app est sur la page de dépannage de cette app.

## Par symptôme

### `alta: command not found` {#command-not-found}

`alta` n'est pas dans le chemin du terminal. L'installer à nouveau, `npm install --global @altasystem/cli` ([Installer la CLI](/fr/start/install)), ou lancer chaque commande par npm depuis le dossier du dépôt : `npm run alta -- lint my-agent`.

### Mon fichier n'est pas vérifié {#skipped}

`alta lint` vérifie un dossier de chart, et un fichier `.json` qui a un champ `schema` (ou un dossier qu'une app reconnaît). Un fichier sans ce champ, ou avec un nom mal écrit, est ignoré :

```text [Sortie]
no content file found (a content file is a .json with a `schema` field, or a folder an app recognises)
0 checked, 0 errors, 0 warnings, 1 skipped (no schema)
```

Écrire le schéma comme `alta chart new`, par exemple `"schema": "alta.chart/0.1"`. Les [standards](/fr/reference/standards/) donnent le nom de schéma de chaque fichier.

### `alta template` dit que le chart n'est pas installable {#not-installable}

`alta template` planifie l'installation sur une machine, en lecture seule, et dit pourquoi une étape ne peut pas y tourner : un système que ses parties laissent de côté, un runtime à qui manque ce qu'il demande, un besoin qu'aucun fournisseur de cette machine ne remplit. Essayer une autre machine avec `--host` ou un autre runtime avec `--runtime` ([alta template](/fr/reference/cli/template)), ou changer le `support` et les `needs` du chart.

### `alta publish` dit que le dossier n'est pas dans un dépôt git {#publish-not-git}

`alta publish` lit le commit, le dépôt distant et les fichiers d'un dépôt git ; il n'envoie rien.

```text [Sortie]
not ready (dry run: nothing sent)
  problem: my-chart is not in a git repository
  1. Nothing was sent. Fix the problems above, then run `alta publish` again.
```

Mettre le dossier dans un dépôt git avec un dépôt distant en https, faire un commit, pousser, et relancer. Voir [Épingler un commit et remplir source](/fr/recipes/pin-commit).

## Par message : les plus courants {#by-message}

Chaque cas part du chart de `alta chart new my-agent`, casse une chose, et montre ce qu'affiche `alta lint my-agent`. Passer de **avant** à **après** et la vérification passe (l'avertissement sur `source` reste jusqu'à la publication).

### Une virgule de trop {#file-json}

Règle <ErrorRef id="file.json" />. La position affichée montre la deuxième virgule.

<BeforeAfter>
<template #before>

```json [chart.json]
"version": "0.1.0",,
```

</template>
<template #after>

```json [chart.json]
"version": "0.1.0",
```

</template>
</BeforeAfter>

```text [Sortie]
FAIL my-agent/chart.json
     error: The file is not valid JSON. [file.json]
       detail: not JSON: Expected double-quoted property name in JSON at position 73 (line 4 column 22)
       fix: Look for a missing comma, a trailing comma or an unclosed quote near the position printed.
       docs: https://docs.altasystem.ai/reference/errors#file-json
1 checked, 1 error, 0 warnings
```

### Un nom de champ mal écrit {#chart-unknown-key}

Règle <ErrorRef id="chart.unknown-key" />. Un chart a une liste fermée de champs : un nom inconnu est refusé, jamais ignoré.

<BeforeAfter>
<template #before>

```json [chart.json]
"sumary": {
```

</template>
<template #after>

```json [chart.json]
"summary": {
```

</template>
</BeforeAfter>

```text [Sortie]
FAIL my-agent (chart)
     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])
     error: sumary: A key the object does not have (a typo is never ignored). [chart.unknown-key]
       fix: Check the spelling against the list the message gives, or move a note to "$comment".
       docs: https://docs.altasystem.ai/reference/errors#chart-unknown-key
     error: summary: A text is missing its English or its French (the chart's title, summary or why; a name; a title; an agent's summary). [chart.texts]
       fix: Write { "en": "…", "fr": "…" }, or remove an optional text (a skill's or a proof's title, an agent's summary).
       docs: https://docs.altasystem.ai/reference/errors#chart-texts
     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]
       fix: Replace them with the commit git prints and the digest alta package prints.
       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder
1 checked, 2 errors, 1 warning
```

### Une sorte qui n'existe pas {#chart-kind}

Règle <ErrorRef id="chart.kind" />. Le message liste les sortes ; chacune demande ses propres sections.

<BeforeAfter>
<template #before>

```json [chart.json]
"kind": "agnet",
```

</template>
<template #after>

```json [chart.json]
"kind": "agent",
```

</template>
</BeforeAfter>

```text [Sortie]
FAIL my-agent (chart)
     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])
     error: kind: The kind is unknown, or the chart lacks a section its kind must have (or has one it must not). [chart.kind]
       fix: Use agent, team, module, package, skill, system, runtime, content or bundle, with the sections the message names (a content chart carries one extension at least).
       docs: https://docs.altasystem.ai/reference/errors#chart-kind
     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]
       fix: Replace them with the commit git prints and the digest alta package prints.
       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder
1 checked, 1 error, 1 warning
```

### Une version qui n'est pas semver {#chart-version}

Règle <ErrorRef id="chart.version" />. Trois nombres : une mise à jour et un retour arrière comparent les versions.

<BeforeAfter>
<template #before>

```json [chart.json]
"version": "1.0",
```

</template>
<template #after>

```json [chart.json]
"version": "1.0.0",
```

</template>
</BeforeAfter>

```text [Sortie]
FAIL my-agent (chart)
     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])
     error: version: The version is not semver. [chart.version]
       detail: version: a semver version such as 0.1.0 (chart.version)
       fix: Write a version such as "0.1.0".
       docs: https://docs.altasystem.ai/reference/errors#chart-version
     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]
       fix: Replace them with the commit git prints and the digest alta package prints.
       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder
1 checked, 1 error, 1 warning
```

### Un texte sans ses langues {#chart-texts}

Règle <ErrorRef id="chart.texts" />. Chaque texte que lit le propriétaire est un objet avec une entrée par langue.

<BeforeAfter>
<template #before>

```json [chart.json]
"title": "My Agent",
```

</template>
<template #after>

```json [chart.json]
"title": { "en": "My Agent", "fr": "My Agent" },
```

</template>
</BeforeAfter>

```text [Sortie]
FAIL my-agent (chart)
     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])
     error: title: A text is missing its English or its French (the chart's title, summary or why; a name; a title; an agent's summary). [chart.texts]
       fix: Write { "en": "…", "fr": "…" }, or remove an optional text (a skill's or a proof's title, an agent's summary).
       docs: https://docs.altasystem.ai/reference/errors#chart-texts
     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]
       fix: Replace them with the commit git prints and the digest alta package prints.
       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder
1 checked, 1 error, 1 warning
```

### Un exécuteur hors de la liste {#chart-part-executor}

Règle <ErrorRef id="chart.part-executor" />. Un chart ne contient jamais de commande : chaque partie nomme un exécuteur de la liste fermée.

<BeforeAfter>
<template #before>

```json [chart.json]
"do": "shell.run",
```

</template>
<template #after>

```json [chart.json]
"do": "agent.create",
```

</template>
</BeforeAfter>

```text [Sortie]
FAIL my-agent (chart)
     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])
     error: parts[0].do: A part runs an executor that is not in the closed list. [chart.part-executor]
       detail: parts[0].do: shell.run is not in the closed list of executors (chart.part-executor)
       fix: Use an executor of the closed list in do.
       docs: https://docs.altasystem.ai/reference/errors#chart-part-executor
     error: capabilities: capabilities differs from what the named executors need, or holds forge or pay. [chart.capabilities]
       fix: List exactly the capabilities the message gives.
       docs: https://docs.altasystem.ai/reference/errors#chart-capabilities
     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]
       fix: Replace them with the commit git prints and the digest alta package prints.
       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder
1 checked, 2 errors, 1 warning
```

### Une partie sans ses arguments {#chart-part-args}

Règle <ErrorRef id="chart.part-args" />. Le message dit ce que l'exécuteur prend.

<BeforeAfter>
<template #before>

```json [chart.json]
"args": {}
```

</template>
<template #after>

```json [chart.json]
"args": { "agent": "helper" }
```

</template>
</BeforeAfter>

```text [Sortie]
FAIL my-agent (chart)
     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])
     error: parts[0].args: Arguments the executor refuses. [chart.part-args]
       detail: parts[0].args: agent.create: agent is required (chart.part-args)
       fix: Give the arguments the executor takes, of the right kind.
       docs: https://docs.altasystem.ai/reference/errors#chart-part-args
     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]
       fix: Replace them with the commit git prints and the digest alta package prints.
       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder
1 checked, 1 error, 1 warning
```

### Une partie qui attend un besoin absent du chart {#chart-part-requires}

Règle <ErrorRef id="chart.part-requires" />. Déclarer le besoin dans `needs`, ou en attendre un que le chart a.

<BeforeAfter>
<template #before>

```json [chart.json]
"requires": ["need:voice"]
```

</template>
<template #after>

```json [chart.json]
"requires": ["need:mind"]
```

</template>
</BeforeAfter>

```text [Sortie]
FAIL my-agent (chart)
     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])
     error: parts[0].requires: requires names an unknown part or sign-in. [chart.part-requires]
       detail: parts[0].requires: need:voice: no such need (chart.part-requires)
       fix: Name parts of this chart, and sign-ins as "signin:<id>".
       docs: https://docs.altasystem.ai/reference/errors#chart-part-requires
     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]
       fix: Replace them with the commit git prints and the digest alta package prints.
       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder
1 checked, 1 error, 1 warning
```

### Une référence vers rien {#chart-ref-unknown}

Règle <ErrorRef id="chart.ref-unknown" />. `need:<id>`, `value:<id>` et `signin:<id>` nomment une entrée de ce chart.

<BeforeAfter>
<template #before>

```json [chart.json]
"model": "need:brain",
```

</template>
<template #after>

```json [chart.json]
"model": "need:mind",
```

</template>
</BeforeAfter>

```text [Sortie]
FAIL my-agent (chart)
     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])
     error: agents[0].model: $name is not a value of the chart, or need:<id> is not one of its needs. [chart.ref-unknown]
       detail: agents[0].model: need:brain is not a need of this chart (chart.ref-unknown)
       fix: Declare the value in values or the need in needs, or fix the name.
       docs: https://docs.altasystem.ai/reference/errors#chart-ref-unknown
     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]
       fix: Replace them with the commit git prints and the digest alta package prints.
       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder
1 checked, 1 error, 1 warning
```

### Un chart requis sans intervalle de versions {#chart-range}

Règle <ErrorRef id="chart.range" />. Un intervalle de versions semver, pour qu'une installation en choisisse une qui va.

<BeforeAfter>
<template #before>

```json [chart.json]
"version": "latest"
```

</template>
<template #after>

```json [chart.json]
"version": ">=0.1.0 <1.0.0"
```

</template>
</BeforeAfter>

```text [Sortie]
FAIL my-agent (chart)
     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])
     error: requires.charts[0].version: A version range is not in the grammar. [chart.range]
       detail: requires.charts[0].version: latest: a range such as ">=0.1.0" or "^1.2.0" (chart.range)
       fix: Write ">=0.1.0 <1.0.0", "^1.2.0" or "~1.2.0" (no ||, * or x).
       docs: https://docs.altasystem.ai/reference/errors#chart-range
     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]
       fix: Replace them with the commit git prints and the digest alta package prints.
       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder
1 checked, 1 error, 1 warning
```

### Une preuve avec un type de vérification inconnu {#chart-proof-check}

Règle <ErrorRef id="chart.proof-check" />. Sans un type de vérification connu, le chart ne pourrait jamais être prouvé prêt.

<BeforeAfter>
<template #before>

```json [chart.json]
{ "type": "process", "name": "helper" }
```

</template>
<template #after>

```json [chart.json]
{ "type": "agent", "id": "helper" }
```

</template>
</BeforeAfter>

```text [Sortie]
FAIL my-agent (chart)
     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])
     error: proofs.ready[0]: A proof is not a check of the closed list, or a check that reads an app instead of the machine. [chart.proof-check]
       detail: proofs.ready[0]: unknown check type process (chart.proof-check)
       fix: Use a read-only check type, e.g. { "type": "bin", "name": "ffmpeg" }; several that must all hold go in all { of }.
       docs: https://docs.altasystem.ai/reference/errors#chart-proof-check
     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]
       fix: Replace them with the commit git prints and the digest alta package prints.
       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder
1 checked, 1 error, 1 warning
```

### Une preuve de vie sans sa période {#chart-alive-every}

Règle <ErrorRef id="chart.alive-every" />. La fréquence à laquelle la machine le vérifie : un nombre et une unité, cinq minutes au moins.

<BeforeAfter>
<template #before>

```json [chart.json]
"every": "soon"
```

</template>
<template #after>

```json [chart.json]
"every": "1h"
```

</template>
</BeforeAfter>

```text [Sortie]
FAIL my-agent (chart)
     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])
     error: proofs.alive[0].every: An alive period under 5 minutes, a bad duration, or a bad grace. [chart.alive-every]
       detail: proofs.alive[0].every: a duration of 5m or more (default 15m) (chart.alive-every)
       fix: Write "every": "15m" (5m at least) and a grace from 1 to 20.
       docs: https://docs.altasystem.ai/reference/errors#chart-alive-every
     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]
       fix: Replace them with the commit git prints and the digest alta package prints.
       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder
1 checked, 1 error, 1 warning
```

Toujours bloqué ? Chaque règle est sur la [page des erreurs](/fr/reference/errors), et chaque recette dans [Recettes](/fr/recipes/).
