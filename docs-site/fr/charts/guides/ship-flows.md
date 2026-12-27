---
title: Livrer des flows et des déclencheurs
type: guide
description: "Mettre un flow dans le dossier du chart, le lister et l'ajouter avec une partie : l'installation l'ajoute et l'approuve, et il réagit aux événements du chart."
---

# Livrer des flows et des déclencheurs

À la fin de cette page, le chart livre un flow : `alta lint` vérifie le flow avec le chart, l'installation l'ajoute à la machine du propriétaire, et le flow démarre sur un événement que dit le chart.

Un **flow** est un travail qui passe par des étapes faites par des agents, des scripts et des personnes. Quand un flow va avec un chart (il utilise ses agents, il réagit à ses événements), le livrer dans le chart : le propriétaire installe une seule chose, et donne son accord une fois.

<Prereqs time="20 minutes">

- La commande `alta` : [Installer la CLI](/fr/start/install).
- Un chart avec un agent, comme celui du [Démarrage rapide](/fr/start/quickstart). Ici, c'est `studio`, et son agent est `editor`.
- Pour lancer le flow : un Mac avec Alta OS et son installation faite jusqu'à **Le moteur des flows** ([Installer Alta OS](/fr/start/alta-os)). L'écrire et le vérifier n'en demande pas.

</Prereqs>

<Steps>

<Step title="Mettre le flow dans le dossier du chart" id="folder">

```text [studio/]
chart.json
agents/…
flows/review-draft/flow.json
flows/review-draft/briefs/notes.md
```

Le nom du dossier est l'id du flow. Dans `flow.json`, `chart` est l'id du chart (ou absent), chaque étape d'agent nomme un agent du chart, et ses `tools` sont des outils auxquels cet agent a droit. Le brief est l'instruction de l'étape d'agent, en Markdown.

<!-- example: examples/chart-team/studio/flows/review-draft/flow.json -->
```json [flows/review-draft/flow.json]
(tiré de l'exemple)
```

</Step>

<Step title="Le lister et l'ajouter avec une partie" id="part">

```json [chart.json : extensions → ai.altasystem.engine]
"flows": ["flows/review-draft"],
"parts": [
  { "id": "review-flow", "do": "flow.add", "args": { "flow": "review-draft" }, "requires": ["agent-editor"], "last": true, "undo": "auto",
    "proof": [{ "type": "flow", "id": "review-draft" }] }
]
```

Seul Alta OS fait tourner un flow : les deux vont donc dans l'extension du moteur, avec `"requires": ["ai.altasystem.engine"]` à la racine de `chart.json`. `"last": true` place la partie après les étapes que le moteur déduit, et `agent-editor` est celle qui crée l'agent. À l'installation, sa carte de plan liste chaque fichier du flow avec son empreinte et dit ce qui démarre le flow. Accepter approuve ces fichiers : un flow avec des scripts, ou qui démarre tout seul, tourne ensuite sans seconde question. Si un fichier change plus tard, la preuve échoue et l'étape redemande l'accord.

</Step>

<Step title="Déclarer les événements que nomme le flow" id="events">

Le flow ci-dessus démarre sur un événement du chart, dans `on`, et en dit un autre quand son travail est fait, dans le `emits` de sa dernière étape. Leurs noms sont `chart.<id du chart>.<nom>` : `chart.studio.draft.ready` et `chart.studio.review.done`. Les deux sont déclarés dans `events`, à côté de `flows` :

```json [chart.json : extensions → ai.altasystem.engine → events]
"events": [
  { "name": "draft.ready", "title": { "en": "A draft is ready to review", "fr": "Un brouillon est prêt à relire" }, "needs": ["draft"], "may": ["file", "words"] },
  { "name": "review.done", "title": { "en": "The evening review is done", "fr": "La relecture du soir est faite" }, "may": ["drafts", "file"] }
]
```

Un flow que seule une personne démarre n'a pas de `on` : laisser `on` et `emits` de côté, et sauter cette étape. Un flow qui démarre tout seul a besoin du moteur de flows qui écoute les événements sur la machine du propriétaire. [Émettre des événements](/fr/charts/guides/emit-events) montre comment le chart dit `draft.ready`.

</Step>

<Step title="Vérifier" id="check">

```sh [Terminal]
alta lint studio
```

`alta lint` lit le flow avec le chart : une ligne `ok   studio (chart)`, une ligne `ok   studio/flows/review-draft/flow.json (flow)`, puis `2 checked, 0 errors`. Ce qui ne va pas entre le chart et son flow est signalé par <ErrorRef id="chart.flows" />, avec un message qui dit quoi changer :

| Message | Correction |
|---|---|
| `no part adds this flow` | Ajouter la partie `flow.add` de la deuxième étape. |
| `the step notes needs fs.write, which the agent editor may not use` | Autoriser l'outil dans les permissions de l'agent, ou le retirer des `tools` de l'étape. |
| `the flow names the event chart.studio.draft.ready, which this chart does not declare in events` | Déclarer l'événement, comme à la troisième étape. |

</Step>

<Step title="Le lancer" id="run">

Sur une machine avec Alta OS, installer le chart (`alta install ./studio --yes`). Le flow est alors sur la machine :

```sh [Terminal]
alta flow list                               # the flows, and what waits for a person
alta flow start review-draft draft=./post.md # a file input takes a path
alta flow status <run> --watch               # step by step, until it ends or asks a person
alta flow answer <run> approve yes           # or: no "<what to change>"
```

`alta flow start` affiche l'id du run, à écrire à la place de `<run>`. La page **Flows** d'Alta OS montre les mêmes runs.

</Step>

</Steps>

Un portage complet, d'agents enchaînés par un script à un flow avec des scripts, des boucles et des personnes, est dans [Porter un flow fait avec des agents Claude](/fr/charts/guides/flow-from-claude-agents). Le chart de cette page est [`examples/chart-team/studio`](https://github.com/altasystem-ai/alta/tree/main/examples/chart-team/studio) dans le dépôt.

## Laisser le propriétaire garder une partie, et offrir un oui permanent

Une étape qui propose plusieurs choses (des idées, des titres, des brouillons) les liste dans `items.json` dans le dossier qu'elle écrit. L'étape humaine suivante demande `pick`, et le propriétaire en garde certaines :

```json [flows/weekly-posts/flow.json]
{ "id": "choose", "by": "human", "ask": "pick", "items": "ideas", "pick": { "min": 1, "max": 5 },
  "after": ["ideas"], "writes": ["kept"] },
{ "id": "review-drafts", "by": "human", "ask": "review", "agreeable": true,
  "after": ["drafts"], "reads": ["posts"], "verdict": { "back": "drafts" } }
```

`items.json` contient de 1 à 50 éléments, `{ "id", "title", "file"? }`. Le choix écrit `picked.json` (les éléments gardés, les ids laissés de côté, le commentaire) pour les étapes suivantes. La file du propriétaire montre seulement combien d'éléments attendent, jamais les éléments. Un choix mal formé donne <ErrorRef id="flow.pick" />.

`agreeable: true` sur une relecture permet au propriétaire d'y répondre oui désormais, dans les limites qu'il fixe : un nombre par jour, semaine ou mois, et une date de fin à 90 jours au plus. Un chart ne donne jamais ce oui : il permet seulement au propriétaire de l'offrir. Une nouvelle version du flow met fin à chacun de ces oui.

`alta lint` refuse `agreeable` sur une étape qui n'est pas une relecture, et sur une relecture suivie, avant la personne suivante, d'une étape qui dépense sur un service payant : <ErrorRef id="flow.agreeable" />. L'exemple complet est [`examples/flow/weekly-posts`](https://github.com/altasystem-ai/alta/tree/main/examples/flow/weekly-posts) ; le format est [alta.decisions/0.1](/reference/advanced/specs/alta-decisions-0.1) (en anglais).

## Laisser un agent piloter un téléphone

Une étape d'agent peut piloter un téléphone appairé au runtime de la machine, seulement à travers les garde-fous du moteur. L'étape nomme le téléphone, les apps où l'agent peut agir, combien d'actes il a, et les textes que le propriétaire a acceptés. Ses `tools` nomment `phone.see` et `phone.act`, que le chart de l'agent autorise. Les deux outils sont réservés aux charts d'Alta pour l'instant : dans un chart de la communauté, `alta lint` les refuse (<ErrorRef id="chart.tools-floor" />).

```json [flows/post-video/flow.json]
{ "id": "approve", "by": "human", "ask": "review", "after": ["caption"], "reads": ["caption"],
  "verdict": { "back": "caption" } },
{ "id": "post", "by": "agent", "agent": "social", "brief": "briefs/post.md", "after": ["approve"],
  "reads": ["caption"], "tools": ["phone.see", "phone.act"], "timeout": "20m",
  "phone": { "node": { "from": "phone" }, "apps": ["com.example.video"], "acts": 40, "covers": "caption" } }
```

L'étape `caption` écrit `covers.json` dans son dossier, `{ "texts": ["Morning light over the bay"] }`, et la relecture du propriétaire vient après. L'agent ne peut taper que ces textes, mot pour mot, jamais dans un champ de mot de passe ou de code.

Pendant l'étape, le moteur prête le téléphone à l'agent ; à la fin, il le reprend. Chaque acte demande un regard neuf (`phone.see`), compte dans `acts` et va dans le journal du run. Depuis l'écran d'accueil du téléphone, l'agent peut seulement ouvrir une des apps de l'étape ; un écran hors de ces apps arrête l'étape, et le run dit pourquoi.

`alta lint` vérifie le champ (<ErrorRef id="flow.phone" />) ; le format est [alta.flow/0.1](/reference/advanced/specs/alta-flow-0.1) §4.1 (en anglais).

<NextSteps :items="[
  { title: 'Émettre des événements', text: 'Déclarer des événements, les dire depuis du code, un flow ou un terminal, et régler le rythme des démarrages.', link: '/fr/charts/guides/emit-events', kind: 'guide' },
  { title: 'Porter un flow fait avec des agents Claude', text: 'Des scripts, des boucles et des personnes dans un seul flow.', link: '/fr/charts/guides/flow-from-claude-agents', kind: 'guide' },
  { title: 'alta.flow/0.1', text: 'Le format d\'un flow : étapes, verdicts, déclencheurs (en anglais).', link: '/reference/advanced/specs/alta-flow-0.1', kind: 'reference' },
]" />
