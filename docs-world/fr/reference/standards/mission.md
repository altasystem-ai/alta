---
title: "Mission"
type: reference
outline: [2, 3]
description: "Les missions : une étape de quête qui envoie un des agents du joueur avec des instructions écrites ; chaque champ et chaque règle."
---

# Mission {#top}

Une mission envoie un des agents du joueur avec des instructions écrites, et l'étape est faite quand l'agent revient avec une réponse. Une mission est une étape de quête (`kind: "mission"`) : elle vit dans un pack de quêtes et suit le [standard des quêtes](/fr/reference/standards/quests).

`mission` est une sorte d'étape du jeu, pas du protocole : le jeu l'enregistre dans son propre code, avec son champ, ses règles et sa preuve (la vérification `mission`), et `alta lint` la connaît parce que `alta` embarque les commandes World ; un script importe `@altasystem/sdk/world`. Le plan d'installation d'un chart n'en construit jamais. La liste des [sortes d'étape du jeu](/fr/reference/standards/checks#step-kinds) la contient.

| | |
|---|---|
| **Standard** | une étape de `alta.quests/0.3` |
| **Fichier** | un pack de quêtes, par exemple `mission.json` |
| **La créer** | `alta world new mission my-mission` |
| **La vérifier** | `alta lint my-mission` |
| **Schéma JSON** | [alta.quests.schema.json](https://github.com/altasystem-ai/alta/blob/main/docs/standards/schemas/alta.quests.schema.json) |

## Exemple minimal

Une quête, une étape : l'opérateur liste les trois plus vieux mails non lus.

<!-- example: examples/minimal/mission.fragment.json -->
```json [my-mission/mission.json]
(tiré de l'exemple)
```

## Champs

<p class="alta-lang-note">Référence en anglais : les descriptions des champs sont celles du schéma JSON, que ton éditeur affiche aussi.</p>

### Mission {#mission}

Le champ `mission` d'une étape. Il est obligatoire sur une étape `mission`, et refusé sur toute autre.

<FieldTable schema="alta.quests" object="step" only="mission" />

Les agents sont les cinq de la [liste des sortes d'étape du jeu](/fr/reference/standards/checks#mission-agents). Les instructions sont envoyées à l'agent telles qu'elles sont écrites (après que le joueur les a modifiées, quand `editable` est vrai), et sa réponse revient dans le jeu. Les autres champs de l'étape (`id`, `kind`, `title`…) sont ceux d'une [étape](/fr/reference/standards/quests#step).

## Règles et erreurs

Chaque règle que `alta lint` applique à une mission, avec sa section sur la [page des erreurs](https://docs.altasystem.ai/fr/reference/errors#standard-mission). Une étape mission est aussi vérifiée comme une étape : <ErrorRef id="step.mission-brief" />, <ErrorRef id="step.mission-kind" />.

<StandardRules standard="mission" />

## Exemple complet

<details class="alta-full-example">
<summary>Une quête dont la mission est prouvée quand l'agent revient</summary>

<!-- example: examples/mission/quest.fragment.json -->
```json [mission.json]
(tiré de l'exemple)
```

</details>

## Versions

| Version | Ce qu'elle ajoute | Lue par le jeu |
|---|---|---|
| `alta.quests/0.2` | L'étape `mission` | oui, et en 0.3 |

## Guides qui l'utilisent

- [Envoyer un agent en mission](/fr/guides/missions/send-agent)
