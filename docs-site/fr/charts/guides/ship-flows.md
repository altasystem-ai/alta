---
title: Livrer un flow avec ton chart
type: guide
description: "Mets un flow dans le dossier de ton chart, liste-le et ajoute-le avec une partie : l'installation l'ajoute et l'approuve, et le flow réagit aux événements que ton chart dit."
---

# Livrer un flow avec ton chart

Un **flow** est un travail qui passe par des étapes faites par des agents, des scripts et des personnes. Quand un flow va avec ton chart (il utilise tes agents, il réagit à tes événements), livre-le dans le chart : le propriétaire installe une seule chose, et donne son accord une fois.

## 1. Mets le flow dans le dossier du chart

```text [studio/]
chart.json
agents/…
flows/review-draft/flow.json
flows/review-draft/briefs/notes.md
```

Le nom du dossier est l'id du flow. Dans `flow.json`, `chart` est l'id de ton chart (ou absent), et les étapes d'agent nomment des agents de ton chart.

## 2. Liste-le et ajoute-le avec une partie

```json [chart.json]
"flows": ["flows/review-draft"],
"parts": [
  { "id": "editor", "do": "agent.create", "args": { "agent": "editor" }, "undo": "archive", "proof": [{ "type": "agent", "id": "editor" }] },
  { "id": "review-flow", "do": "flow.add", "args": { "flow": "review-draft" }, "requires": ["editor"], "undo": "auto",
    "proof": [{ "type": "flow", "id": "review-draft" }] }
]
```

La partie vient après celles qui créent les agents que le flow utilise. À l'installation, sa carte liste chaque fichier du flow avec son empreinte et dit ce qui démarre le flow. Accepter approuve ces fichiers : un flow avec des scripts, ou qui démarre tout seul, tourne ensuite sans seconde question. Si un fichier change plus tard, la preuve échoue et l'étape redemande l'accord.

## 3. Réagis aux événements de ton chart

Le flow démarre sur un événement que ton chart déclare, et en dit un autre quand son travail est fait :

```json [flows/review-draft/flow.json]
"on": [
  { "event": "chart.studio.draft.ready", "quiet": "10m", "key": "draft", "inputs": { "draft": { "from": "file" } } }
],
"steps": [
  { "id": "notes", "by": "agent", "agent": "editor", "brief": "briefs/notes.md", "reads": ["draft"], "writes": ["notes"] },
  { "id": "approve", "by": "human", "ask": "review", "after": ["notes"], "reads": ["notes"], "verdict": { "back": "notes" },
    "emits": [{ "event": "chart.studio.review.done", "data": { "drafts": 1 } }] }
]
```

Les deux événements sont dans le `events` du chart. Un flow qui démarre tout seul a besoin du moteur de flows qui écoute les événements sur la machine du propriétaire.

## 4. Vérifie

```sh [Terminal]
alta lint ./studio
```

`alta lint` lit aussi le flow (`chart.flows`) : le flow est valide, chaque flow listé a sa partie, et chaque événement de ton chart que le flow nomme est déclaré.

## 5. Lance-le

Une fois le chart installé (`alta install ./studio --yes`), le flow est sur la machine :

```sh [Terminal]
alta flow list                               # les flows, et ce qui attend une personne
alta flow start review-draft draft=./post.md # une entrée fichier prend un chemin
alta flow status <run> --watch               # étape par étape, jusqu'à la fin ou jusqu'à une personne
alta flow answer <run> approve yes           # ou : no "<ce qu'il faut changer>"
```

La page **Flows** d'Alta OS montre les mêmes runs. Un portage complet, d'agents enchaînés par un script à un flow avec des scripts, des boucles et des personnes, est dans [Porter un flow fait avec des agents Claude](/fr/charts/guides/flow-from-claude-agents).

## 6. Laisser le propriétaire garder une partie, et offrir un oui permanent

Une étape qui propose plusieurs choses (des idées, des titres, des brouillons) les liste dans `items.json` dans le dossier qu'elle écrit ; l'étape humaine suivante demande `pick`, et le propriétaire en garde certaines :

```json [flows/weekly-posts/flow.json]
{ "id": "choose", "by": "human", "ask": "pick", "items": "ideas", "pick": { "min": 1, "max": 5 },
  "after": ["ideas"], "writes": ["kept"] },
{ "id": "review-drafts", "by": "human", "ask": "review", "agreeable": true,
  "after": ["drafts"], "reads": ["posts"], "verdict": { "back": "drafts" } }
```

`items.json` contient de 1 à 50 éléments, `{ "id", "title", "file"? }` ; le choix écrit `picked.json` (les éléments gardés, les ids laissés de côté, le commentaire) pour les étapes suivantes. La file du propriétaire montre seulement combien d'éléments attendent, jamais les éléments.

`agreeable: true` sur une relecture permet au propriétaire d'y répondre oui désormais, dans les limites qu'il fixe (un nombre par jour, semaine ou mois, et une date de fin à 90 jours au plus). Un chart ne donne jamais ce oui : il permet seulement au propriétaire de l'offrir. `alta lint` refuse `agreeable` sur une étape qui n'est pas une relecture, et sur une relecture suivie, avant la personne suivante, d'une étape qui dépense sur un service payant (`flow.agreeable`). Une nouvelle version du flow met fin à chacun de ces oui. L'exemple complet est `examples/flow/weekly-posts` ; le format est [alta.decisions/0.1](/reference/advanced/specs/alta-decisions-0.1) (en anglais).

## 7. Laisser un agent piloter un téléphone

Une étape d'agent peut piloter un téléphone appairé au runtime de la machine, seulement à travers les garde-fous du moteur. L'étape nomme le téléphone, les apps où l'agent peut agir, combien d'actes il a, et les textes que le propriétaire a acceptés ; ses `tools` nomment `phone.see` et `phone.act`, que le chart de l'agent autorise (les deux sont réservés aux charts d'Alta pour l'instant) :

```json [flows/post-video/flow.json]
{ "id": "approve", "by": "human", "ask": "review", "after": ["caption"], "reads": ["caption"],
  "verdict": { "back": "caption" } },
{ "id": "post", "by": "agent", "agent": "social", "brief": "briefs/post.md", "after": ["approve"],
  "reads": ["caption"], "tools": ["phone.see", "phone.act"], "timeout": "20m",
  "phone": { "node": { "from": "phone" }, "apps": ["com.example.video"], "acts": 40, "covers": "caption" } }
```

L'étape `caption` écrit `covers.json` dans son dossier, `{ "texts": ["Lumière du matin sur la baie"] }`, et la relecture du propriétaire vient après : l'agent ne peut taper que ces textes, mot pour mot, jamais dans un champ de mot de passe ou de code. Pendant l'étape, le moteur prête le téléphone à l'agent ; à la fin, il le reprend. Chaque acte demande un regard neuf (`phone.see`), compte dans `acts` et va dans le journal du run. Depuis l'écran d'accueil du téléphone, l'agent peut seulement ouvrir une des apps de l'étape ; un écran hors de ces apps arrête l'étape, et le run dit pourquoi. `alta lint` vérifie le champ (`flow.phone`) ; le format est [alta.flow/0.1](/reference/advanced/specs/alta-flow-0.1) §4.1 (en anglais).

<NextSteps :items="[
  { title: 'Dire ce qui se passe avec des événements', text: 'Déclarer des événements, les dire depuis du code, un flow ou un terminal, et régler le rythme des démarrages.', link: '/fr/charts/guides/emit-events', kind: 'guide' },
  { title: 'alta.flow/0.1', text: 'Le format d\'un flow : étapes, verdicts, déclencheurs (en anglais).', link: '/reference/advanced/specs/alta-flow-0.1', kind: 'reference' },
]" />
