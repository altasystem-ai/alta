---
title: "Une étape par système"
type: guide
split: true
aside: false
description: "Écrire une quête qui se joue sur macOS et Linux, sur la machine du joueur ou dans un monde hébergé."
---

# Une étape par système

Tu écris une quête qui se joue sur plus d'un système : elle dit où elle tourne, montre à chaque joueur les étapes de son propre système, et garde loin d'un monde hébergé ce qui a besoin du Mac du joueur.

<Prereqs time="10 minutes">

- Un pack de quêtes qui passe `alta lint` : le [démarrage rapide](/fr/quickstart) en crée un, `my-pack`.

</Prereqs>

<Steps>

<Step title="Dis où tourne la quête" id="where">

`support` liste les systèmes (`macos`, `linux`, `windows`), avec une version minimale quand elle compte. `hosted` dit comment la quête se joue dans un monde hébergé : `ok`, `limited` ou `no` ; `ok` demande `linux` dans la liste. `notes` explique une différence au joueur, système par système.

Sans `support`, une quête est pour tous les systèmes. Une branche peut aussi porter `support` ; ses quêtes en héritent.

<template #code>

<!-- example: examples/quest-pack/per-os.fragment.json#/quests/0/support -->
```json [my-pack/per-os.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Écris une étape par système" id="os">

`os` sur une étape ne la montre que sur ces systèmes. Quand une preuve change selon le système, comme un chemin, écris une étape pour chacun : le joueur ne voit que la sienne.

<template #code>

<!-- example: examples/quest-pack/per-os.fragment.json#/quests/0/steps/0 -->
```json [my-pack/per-os.json]
(tiré de l'exemple)
```

<!-- example: examples/quest-pack/per-os.fragment.json#/quests/0/steps/1 -->
```json [my-pack/per-os.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Ou une valeur par système" id="per-os">

`cmd`, `open` et `run` prennent une table au lieu d'une valeur : une entrée par système. La table nomme chaque système que la quête accepte, ni plus, ni moins. Une valeur simple vaut pour tous les systèmes.

<template #code>

<!-- example: examples/quest-pack/per-os.fragment.json#/quests/0/steps/2 -->
```json [my-pack/per-os.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Garde le Mac du joueur pour lui" id="host">

`host` ne montre une étape que dans un monde sur la machine du joueur (`local`) ou que dans un monde hébergé (`hosted`). Une étape qui ouvre une app du Mac reste `local`.

Sur un choix, `off` grise une option dans cet hôte et dit pourquoi ; le joueur la voit mais ne peut pas la prendre. `resources` fait de même là où la machine a moins que ce que l'option demande (`{ "memory": "8Gi" }`), et dit ce qui manque : voir [Ce qu'une étape demande à la machine](/fr/guides/quests/resources). Ne mets jamais « Recommandé » sur une option qui peut être grisée : <ErrorRef id="choice.recommended" />.

<template #code>

<!-- example: examples/quest-pack/per-os.fragment.json#/quests/0/steps/4 -->
```json [my-pack/per-os.json]
(tiré de l'exemple)
```

<!-- example: examples/quest-pack/per-os.fragment.json#/quests/0/steps/3 -->
```json [my-pack/per-os.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Vérifie le pack" id="check">

Enregistre l'exemple complet sous `my-pack/per-os.json` et vérifie le dossier. Une table qui oublie un système accepté, ou un exécuteur qui ne tourne pas sur les systèmes de l'étape, est refusé : <ErrorRef id="step.per-os" />, <ErrorRef id="step.run-os" />.

<template #code>

<!-- example: examples/quest-pack/per-os.fragment.json -->
```json [my-pack/per-os.json]
(tiré de l'exemple)
```

```sh [Terminal]
alta lint my-pack
```

```text [Sortie]
ok   my-pack/per-os.json (quests)
ok   my-pack/quests.json (quests)
2 checked, 0 errors, 0 warnings
```

</template>
</Step>

</Steps>

<TryIt cmd="alta world dev my-pack">

Ouvre l'adresse affichée, appuie sur <kbd>L</kbd> pour les quêtes, puis ouvre **Donne une maison à tes notes**. La démo joue le système de ta propre machine : sur un Mac, tu vois l'étape du dossier macOS et la commande macOS, pas celles de Linux. Ajoute `&host=local` à l'adresse pour jouer un Mac depuis n'importe quelle machine, ou `&host=hosted` pour jouer un monde hébergé.

</TryIt>

## Pièges

| À faire | À éviter |
|---|---|
| Deux étapes avec `os` quand une vérification change selon le système | Un `check` écrit comme une table par système |
| Une table qui couvre chaque système accepté | Une table pour macOS seul dans une quête qui accepte Linux |
| `host: "local"` sur une étape qui a besoin de l'écran ou du son du Mac | Montrer à un joueur hébergé un bouton qui ne peut pas marcher |
| Une note qui dit au joueur ce qui change | Une quête qui saute des étapes en silence |

Un `check` ne peut pas être une table par système : il est refusé comme une vérification sans type. La plupart des exécuteurs tournent sur macOS et Linux, quelques-uns sur macOS seulement ; la page des [exécuteurs](https://docs.altasystem.ai/fr/reference/standards/executors) dit où chacun tourne et s'il tourne dans un monde hébergé.

## Aller plus loin

- [Systèmes](/fr/concepts/platforms) : systèmes, mondes hébergés, ce qu'a un hôte.
- [Quêtes](/fr/reference/standards/quests) : `support`, `os`, `host`, champ par champ.
- [Exécuteurs](https://docs.altasystem.ai/fr/reference/standards/executors) : les systèmes de chaque action.

<NextSteps :items="[
  { title: 'Faire une étape qui le fait', text: 'Demander ce qu’il faut, le lancer, le prouver.', link: '/fr/guides/quests/do-it-step', kind: 'guide' },
  { title: 'Systèmes', text: 'Systèmes et mondes hébergés.', link: '/fr/concepts/platforms', kind: 'concept' },
  { title: 'Valider en CI', text: 'alta lint --json à chaque push.', link: '/fr/guides/tools/validate-ci', kind: 'guide' },
]" />
