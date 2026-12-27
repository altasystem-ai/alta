---
title: "Créer un univers"
type: guide
split: true
aside: false
description: "Renomme et redessine tout le jeu : mots, couleurs, textes et dessin, dans un dossier de données, sans toucher à une règle."
---

# Créer un univers

Tu crées un dossier qui renomme et redessine tout le jeu : le nom de chaque chose, ses couleurs, les répliques du narrateur et le dessin. Les quêtes, les preuves et les règles restent les mêmes sous tous les univers. Un univers n'est que des données : pas de code, pas de feuille de style, aucune adresse web.

<Prereqs time="30 minutes">

- La commande `alta`, [installée depuis le dépôt](https://docs.altasystem.ai/fr/start/install#depuis-le-depot) : elle vérifie et joue tes fichiers avec le jeu qui s'y trouve.
- Lis [Univers](/fr/concepts/universes) si l'idée d'un habillage sur un même monde est nouvelle.

</Prereqs>

<Steps>

<Step title="Crée le dossier" id="create">

`alta world new universe` écrit un univers complet qui passe déjà `alta lint` : un manifeste, un vocabulaire, une palette, les textes en anglais et en français, le dessin, un guide et ses scènes. Tu le changes fichier par fichier.

<template #code>

```sh [Terminal]
alta world new universe my-world
```

```text [Sortie]
created my-world/universe.json, my-world/vocabulary.json, my-world/palette.json, my-world/copy/en.json, my-world/art.json, my-world/onboarding.json, my-world/copy/fr.json, my-world/cinematics.json (universe, id my-world)
next: edit the texts, then `alta lint my-world`, then `alta world dev my-world`
```

</template>
</Step>

<Step title="Nomme-le" id="manifest">

`universe.json` donne l'id, le nom, la place dans le sélecteur de mondes (`order`) et les polices, un nom chacune parmi `grotesk`, `serif`, `mono` et `rounded`. `distinctive` liste au moins quatre mots qui n'appartiennent qu'à ton univers : le jeu les refuse partout ailleurs, pour qu'ils ne fuient jamais dans un autre monde. Un mot que le jeu emploie déjà partout, comme `module`, est refusé ici.

<template #code>

<!-- example: examples/universe/universe.json -->
```json [my-world/universe.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Donne un nom à chaque chose" id="vocabulary">

`vocabulary.json` nomme chaque sorte de chose sur la carte (le cœur, un agent, un module, une automatisation, un appareil…), chaque agent avec la créature qu'il est, et les mots de l'interface : l'avatar, le niveau, l'expérience, le bord du monde et le monde lui-même. Chaque sorte et chaque agent a besoin d'un `label` ; `gloss` est la petite ligne dessous.

<template #code>

<!-- example: examples/universe/vocabulary.json#/kinds/automation -->
```json [my-world/vocabulary.json]
(tiré de l'exemple)
```

<!-- example: examples/universe/vocabulary.json#/roles/operator -->
```json [my-world/vocabulary.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Choisis les couleurs" id="palette">

`palette.json` contient douze couleurs en `#rrggbb` : les fonds, l'encre, l'accent, les trois états (ok, attention, erreur), les panneaux et les lignes. Le dessin les nomme : changer une couleur ici la change partout.

<template #code>

<!-- example: examples/universe/palette.json -->
```json [my-world/palette.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Écris les textes" id="copy">

`copy/en.json` et `copy/fr.json` contiennent les textes : le titre, l'intro, et la réplique de chaque agent quand il donne une quête. Il faut un fichier par langue du manifeste. Le guide (`onboarding.json`) et les scènes (`cinematics.json`) reprennent les quêtes du jeu neutre : seuls leurs mots changent.

<template #code>

<!-- example: examples/universe/copy/en.json -->
```json [my-world/copy/en.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Dessine-le" id="art">

`art.json` décrit le dessin sans code : le sol, puis un glyphe pour le cœur, l'avatar, chaque agent et chaque sorte de chose, et le style des liens. Un glyphe est une forme (`orb`, `ring`, `star`, `leaf`, `flame`…), une taille de 8 à 120, un remplissage et un contour pris dans la palette, et jusqu'à trois couches.

<template #code>

<!-- example: examples/universe/art.json#/core -->
```json [my-world/art.json]
(tiré de l'exemple)
```

<!-- example: examples/universe/art.json#/ground -->
```json [my-world/art.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Vérifie-le" id="verify">

`alta lint` lit tout le dossier comme un seul univers. Chaque problème nomme le fichier, le champ et la règle, avec un lien vers la réparation.

<template #code>

```sh [Terminal]
alta lint my-world
```

```text [Sortie]
ok   my-world (universe)
1 checked, 0 errors, 0 warnings
```

</template>
</Step>

</Steps>

<TryIt cmd="alta world dev my-world">

Ouvre l'adresse affichée : ton univers s'ouvre en premier, avec ses mots, ses couleurs et ses répliques. Rien ne tourne sur ta machine.

</TryIt>

## Pièges

| À faire | À éviter |
|---|---|
| Des mots rares dans `distinctive`, qu'on ne trouve nulle part ailleurs | Un mot courant, refusé car le jeu l'emploie déjà |
| Un nom pour chaque sorte de chose et chaque agent, un glyphe pour chacun | En oublier un : la vérification nomme celui qui manque |
| Des phrases simples dans chaque texte | Une adresse web, `http`, `<` ou `url(` : refusés dans un univers |
| Les mêmes quêtes dans ton guide que dans le guide neutre | Un guide qui saute les étapes qui réveillent l'assistant |

Limites connues, dites simplement : `alta world dev` dessine ton univers avec un aperçu simple, pas encore le moteur complet. Le vocabulaire s'écrit une fois, en anglais ; les textes traduits sont dans `copy`. La vérification ne compare pas ton guide au guide neutre : relis-le avant de le partager.

## Aller plus loin

- [Univers](/fr/reference/standards/universe) : chaque fichier et chaque champ.
- [Univers](/fr/concepts/universes) : pourquoi un univers change les mots, jamais les règles.
- [Erreurs](/fr/reference/errors#standard-universe) : chaque règle de `alta lint` pour un univers.

<NextSteps :items="[
  { title: 'Créer une cinématique', text: 'Une scène pour ton monde, avec un récap en texte.', link: '/fr/guides/cinematics/scene', kind: 'guide' },
  { title: 'Créer une variante d’onboarding', text: 'La première session, avec tes mots.', link: '/fr/guides/onboarding/variant', kind: 'guide' },
  { title: 'Empaqueter un pack de quêtes', text: 'Partage ton univers comme un chart.', link: '/fr/guides/quest-pack', kind: 'guide' },
]" />
