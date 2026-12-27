---
title: "Valider en CI"
type: guide
split: true
aside: false
description: "Lance alta lint à chaque push et à chaque pull request, fais échouer la build au moindre problème, et garde le rapport en JSON."
---

# Valider en CI

Tu ajoutes un fichier de workflow à ton dépôt de contenu : chaque push et chaque pull request lance `alta lint`, la build échoue au premier problème, et le rapport complet est gardé en JSON pour tes outils. C'est la même vérification que sur ta machine : ce qui passe chez toi passe ici.

<Prereqs time="10 minutes">

- Un dépôt avec du contenu qui passe `alta lint`, par exemple le pack du [démarrage rapide](/fr/quickstart).
- GitHub Actions sur ce dépôt. Toute autre CI marche pareil : elle lance les mêmes commandes.

</Prereqs>

<Steps>

<Step title="Vérifie le dépôt comme la CI le fera" id="strict">

Lance la vérification depuis la racine de ton dépôt. `.` vérifie chaque fichier de contenu en dessous : chaque `.json` avec un `"schema"`, et chaque dossier d'univers. `--strict` fait aussi échouer un avertissement : rien n'entre à moitié fini dans la branche principale.

<template #code>

```sh [Terminal]
alta lint . --strict
```

```text [Sortie]
ok   my-pack/quests.json (quests)
1 checked, 0 errors, 0 warnings
```

</template>
</Step>

<Step title="Lis le rapport JSON" id="json">

`--json` affiche le rapport au format `alta.check/1` : `ok`, puis chaque fichier avec ses `problems` et ses `warnings`. Un problème donne le champ (`field`), la règle (`rule`, sa section sur la [page des erreurs](https://docs.altasystem.ai/fr/reference/errors)), le message (`message`), et où il se trouve dans `context`. Le code de sortie dit le verdict : `0` ok, `1` problèmes trouvés, `2` mauvais usage.

<template #code>

```sh [Terminal]
alta lint . --json
```

```text [Sortie (forme)]
{
  "schema": "alta.check/1",
  "ok": false,
  "files": [
    {
      "path": "my-pack/quests.json",
      "kind": "quests",
      "ok": false,
      "problems": [
        {
          "level": "error",
          "field": "quests[0].steps[0].kind",
          "rule": "step.kind",
          "message": "…",
          "guide": "https://docs.altasystem.ai/world/reference/specs/alta-game-0.3",
          "docs": "https://docs.altasystem.ai/reference/errors#step-kind",
          "context": { "where": "step read of core.my-pack.welcome", "hint": "the step kinds here: manual, choice, check, action, command, link, mission" }
        }
      ],
      "warnings": []
    }
  ],
  "skipped": []
}
```

</template>
</Step>

<Step title="Ajoute le workflow" id="workflow">

Enregistre ce fichier sous `.github/workflows/alta-check.yml`. Il installe la commande `alta` depuis npm et prend une copie du dépôt d'Alta, que `ALTA_ROOT` désigne : la vérification a besoin du jeu pour connaître ses branches, ses quêtes et ses mots. Sans elle, `alta lint` avertit `env.game`, et `--strict` échoue. La copie est dans `.alta`, un dossier caché : la vérification ne la lit pas comme ton contenu. Le job lance ensuite la vérification stricte (l'étape qui fait échouer la build), puis garde le rapport JSON comme artefact de build, même quand la vérification a échoué.

<template #code>

<!-- example: examples/ci/alta-check.yml -->
```yaml [.github/workflows/alta-check.yml]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Pousse, et lis le résultat" id="push">

Pousse le workflow. À chaque push et chaque pull request, le job tourne ; un job rouge affiche chaque problème avec son fichier, son champ, comment le réparer et le lien vers sa règle. L'artefact `alta-check` contient le rapport JSON.

<template #code>

```sh [Terminal]
git add .github/workflows/alta-check.yml
git commit -m "Check the content on every push"
git push
```

</template>
</Step>

</Steps>

## Pièges

| À faire | À éviter |
|---|---|
| Écrire le rapport JSON hors du dossier vérifié | `alta lint . --json > report.json` : le shell crée d'abord un `report.json` vide, et la vérification échoue dessus |
| `--strict` en CI, pour qu'un avertissement bloque la fusion | Laisser les avertissements s'empiler jusqu'à ce qu'ils comptent |
| Un seul `alta lint .` à la racine | Une liste de fichiers à tenir à jour à la main |
| La même version de Node que sur ta machine (22.18 ou plus) | Une version que ta machine n'a pas |

Limites connues, dites simplement : les fichiers sans `"schema"` sont ignorés et listés sous `skipped` : c'est ainsi qu'un `package.json` reste hors de la vérification.

## Aller plus loin

- [alta lint](https://docs.altasystem.ai/fr/reference/cli/lint) : chaque option et les codes de sortie.
- [Erreurs](https://docs.altasystem.ai/fr/reference/errors) : chaque règle que le rapport peut nommer.
- [Standards et versions](/fr/concepts/standards-and-versions) : ce qui change quand un standard évolue.

<NextSteps :items="[
  { title: 'Brancher le MCP auteur', text: 'Laisse ton agent écrire et vérifier du contenu aussi.', link: '/fr/guides/tools/connect-mcp', kind: 'guide' },
  { title: 'Publier un chart', text: 'Partage un chart depuis le même dépôt.', link: 'https://docs.altasystem.ai/fr/marketplace/publish', kind: 'guide' },
  { title: 'alta lint', text: 'Chaque option de la commande.', link: 'https://docs.altasystem.ai/fr/reference/cli/lint', kind: 'reference' },
]" />
