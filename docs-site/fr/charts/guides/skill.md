---
title: Empaqueter une compétence
type: guide
description: "Livrer une compétence avec un agent : écrire son SKILL.md dans un plugin du chart, la vérifier, l'installer, puis la changer dans une nouvelle version."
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
mkdir -p note-writer/plugins/meeting-notes/skills/meeting-notes
```

Un chart range ses compétences dans un [Agent Plugin](https://agent-plugins.org), un format ouvert que d'autres logiciels lisent aussi : un dossier de `plugins/`, avec un `skills/<compétence>/` dedans.

</Step>

<Step title="Écrire la compétence" id="write">

Créer `note-writer/plugins/meeting-notes/skills/meeting-notes/SKILL.md` :

<!-- example: examples/recipes/skill/meeting-notes/SKILL.md -->
```md [skills/meeting-notes/SKILL.md]
(drawn from the example)
```

- **`name`** est le nom de son dossier.
- **`description`** est ce que l'agent lit pour choisir la compétence : dire ce qu'elle fait, puis quand s'en servir.
- **Le corps** n'est lu qu'une fois la compétence choisie. Y écrire des étapes, et ce qu'il ne faut jamais faire.

Une compétence est copiée telle quelle. Les marques des instructions et des prompts, comme `{{owner}}`, n'y sont pas remplacées : `alta lint` en avertit (<ErrorRef id="chart.render-skill" />).

</Step>

<Step title="Décrire le plugin" id="declare">

À côté de `skills/`, écrire `note-writer/plugins/meeting-notes/plugin.json`. Trois lignes suffisent :

<!-- example: docs-site/.generated/skill/plugin.json -->
```json [plugins/meeting-notes/plugin.json]
(drawn from the CLI)
```

</Step>

<Step title="La vérifier" id="give">

```sh [Terminal]
alta lint note-writer
```

<!-- example: docs-site/.generated/skill/lint.txt -->
```text [Sortie]
(drawn from the CLI)
```

Il n'y a rien à écrire dans `chart.json` : un plugin est trouvé parce qu'il est là, et ses compétences vont à l'agent. Dans un chart qui a plusieurs `agents`, chacun reçoit tous les plugins, sauf s'il liste les siens : `"plugins": ["meeting-notes"]`.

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

L'agent est réécrit avec le nouveau texte. `alta rollback note-writer --yes` revient à la version d'avant, et la version quittée ne revient pas d'elle-même.

</Step>

</Steps>

## Ne donner une compétence que si elle est voulue {#when}

Un plugin peut porter un `when` : il n'est donné que pour cette réponse à une [question](/fr/charts/concepts/values). Sans cette réponse, il n'est ni donné ni signalé comme manquant, et changer la réponse l'ajoute ou le retire.

```json [chart.json : plugins]
"plugins": {
  "meeting-notes": { "when": { "reports": true } }
}
```

## Un chart fait seulement de compétences {#pinned}

Un chart avec des plugins et sans agent les donne à l'agent principal du propriétaire. Cela convient à une compétence pour un agent déjà là :

```sh [Terminal]
alta chart new meeting-notes --kind skill
```

Le squelette contient un plugin avec une compétence. Écrire son texte, puis `alta lint` et `alta install` comme plus haut.

## Partager une compétence avec d'autres logiciels {#plugin}

Une compétence dans un Agent Plugin s'installe dans Alta et dans les autres logiciels qui lisent ce format : [Publier un plugin](/fr/marketplace/publish-a-plugin). Pour en utiliser un fait par quelqu'un d'autre, copier son dossier dans `plugins/`, sans le changer : [Mettre un plugin dans un chart](/fr/marketplace/install-a-plugin#chart).

<NextSteps :items="[
  { title: 'Empaqueter un agent', text: 'Ses outils, un canal, des questions et un horaire.', link: '/fr/charts/guides/agent', kind: 'guide' },
  { title: 'Une compétence apprise dans les livres', text: 'Des notes de lecture changées en compétence, révision par révision.', link: '/fr/charts/guides/learn-from-books', kind: 'guide' },
  { title: 'Donner des outils MCP à un agent', text: 'L\'autre moitié d\'un plugin : ses serveurs MCP.', link: '/fr/charts/guides/mcp-servers', kind: 'guide' },
]" />
