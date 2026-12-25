---
title: Empaqueter une compétence
type: guide
description: "Livrer une compétence avec un agent : écrire son SKILL.md dans le chart, la donner à l'agent qui s'en sert, la vérifier, puis la changer."
---

# Empaqueter une compétence

À la fin de cette page, un chart d'agent porte une compétence à lui, `alta lint` l'accepte, et le chemin d'une nouvelle version jusqu'à l'agent est clair. Une compétence est un savoir-faire en texte : un `SKILL.md` que l'agent ouvre quand une tâche le demande.

<Prereqs time="10 minutes">

- Le [Démarrage rapide](/fr/start/quickstart) : `alta chart new`, `alta lint` et `alta template`.

</Prereqs>

<Steps>

<Step title="Créer l'agent" id="new">

```sh [Terminal]
alta chart new note-writer --kind agent
mkdir -p note-writer/skills/meeting-notes
```

Une compétence livrée par le chart est un dossier, `skills/<slug>/`, avec un `SKILL.md` dedans. Le slug est le nom que le chart utilise pour elle.

</Step>

<Step title="Écrire la compétence" id="write">

Créer `note-writer/skills/meeting-notes/SKILL.md` :

<!-- example: examples/recipes/skill/meeting-notes/SKILL.md -->
```md [skills/meeting-notes/SKILL.md]
(drawn from the example)
```

- **`name`** est le slug.
- **`description`** est ce que l'agent lit pour choisir la compétence : dire ce qu'elle fait, puis quand s'en servir.
- **Le corps** n'est lu qu'une fois la compétence choisie. Y écrire des étapes, et ce qu'il ne faut jamais faire.

Une compétence est copiée telle quelle. Les marques que peuvent contenir les fichiers d'un agent, comme `{{owner_display}}`, n'y sont pas remplacées : `alta lint` en avertit (<ErrorRef id="chart.render-skill" />).

</Step>

<Step title="La déclarer" id="declare">

Ajouter `skills` à `chart.json` :

<!-- example: docs-site/.generated/skill/chart.json#/skills -->
```json [chart.json : skills]
(drawn from the CLI)
```

`title` est le nom que lit une personne, en anglais et en français. Vérifier ensuite le chart :

```sh [Terminal]
alta lint note-writer
```

<!-- example: docs-site/.generated/skill/lint-unlisted.txt -->
```text [Sortie]
(drawn from the CLI)
```

L'erreur est attendue : le chart livre une compétence, et aucun agent ne la reçoit.

</Step>

<Step title="La donner à l'agent" id="give">

Dans l'entrée de l'agent, lister le slug :

<!-- example: docs-site/.generated/skill/chart.json#/agents/0 -->
```json [chart.json : agents[0]]
(drawn from the CLI)
```

Relancer `alta lint note-writer` :

<!-- example: docs-site/.generated/skill/lint.txt -->
```text [Sortie]
(drawn from the CLI)
```

Dans une équipe, chaque agent liste les siennes : une compétence ne va qu'aux agents qui la nomment. Elle ne demande aucune partie : la partie `agent.create` qui crée l'agent copie ses compétences dans son espace de travail, et n'est faite que quand l'agent a chacune d'elles.

</Step>

<Step title="L'installer" id="install">

Sur une machine où tourne Alta OS :

```sh [Terminal]
alta install ./note-writer --yes
alta status note-writer
```

`alta status` a une ligne de sorte `skill`, `Meeting notes`, à côté de celle de l'agent. `As wanted` dit que l'agent l'a.

</Step>

<Step title="La changer" id="change">

Modifier `SKILL.md`, monter `version` dans `chart.json`, puis :

```sh [Terminal]
alta upgrade ./note-writer --yes
```

L'agent est réécrit avec le nouveau texte. `alta rollback note-writer --yes` revient à la version d'avant.

</Step>

</Steps>

## Ne donner une compétence que si elle est voulue {#when}

Une compétence du chart peut porter un `when` : elle n'est donnée que tant qu'une [valeur](/fr/charts/concepts/values) tient. Une compétence dont la valeur est coupée n'est ni donnée ni signalée comme manquante, et changer la valeur l'ajoute ou la retire.

```json [chart.json]
"skills": [
  { "slug": "meeting-notes", "path": "skills/meeting-notes", "when": { "value": "reports", "is": [true] } }
]
```

## Désigner une compétence déjà publiée {#pinned}

Un chart de sorte `skill` ne contient aucun `SKILL.md` : il désigne une compétence d'un hub public, à une version et une empreinte, et une partie `skill.install` l'installe pour l'agent principal de la machine.

```sh [Terminal]
alta chart new meeting-notes --kind skill
```

Dans le nouveau `chart.json`, remplacer `ref`, `version` et `sha256` par ceux de la compétence publiée. Une compétence écrite soi-même se livre avec son agent, comme plus haut.

## Partager une compétence avec d'autres logiciels {#plugin}

Une compétence dans un Agent Plugin s'installe dans Alta et dans les autres logiciels qui lisent ce format : [Publier un plugin](/fr/marketplace/publish-a-plugin). Un chart reprend les compétences d'un plugin avec son champ `plugins` : [Mettre un plugin dans un chart](/fr/marketplace/install-a-plugin#chart).

<NextSteps :items="[
  { title: 'Empaqueter un agent', text: 'Une connexion, un horaire, une preuve et une réparation.', link: '/fr/charts/guides/agent', kind: 'guide' },
  { title: 'Une compétence apprise dans les livres', text: 'Des notes de lecture changées en compétence, révision par révision.', link: '/fr/charts/guides/learn-from-books', kind: 'guide' },
  { title: 'Champs des compétences', text: 'Chaque champ de skills, et ses règles.', link: '/fr/reference/standards/chart', kind: 'reference' },
]" />
