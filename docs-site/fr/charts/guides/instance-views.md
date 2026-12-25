---
title: Donner des onglets à la page d'un agent
type: guide
description: "Déclarer les onglets de la page qu'a l'instance d'un chart dans Alta OS : des sections tirées de ce qu'écrivent ses agents, de ses flows et de ses réponses."
---

# Donner des onglets à la page d'un agent

À la fin de cette page, le chart déclare ses propres onglets pour la page que son instance a dans Alta OS, et `alta lint` les vérifie.

Chaque agent installé dans un espace a une page : ce qui attend de lui, ses flows, ce qu'il a écrit, ses échanges, ses réglages. Cette page est la même pour tous les charts. Un chart peut ajouter des **onglets** à côté, pour regrouper le travail de ses agents à la façon de son auteur : les contenus, le référencement, la publicité d'un agent de marketing.

<Prereqs time="10 minutes">

- La commande `alta` : [Installer la CLI](/fr/start/install).
- Un chart qui déclare ce que nomment les onglets : des sortes de documents ([Partager ce que sait un espace](/fr/charts/guides/space-knowledge)), des flows ([Livrer des flows et des déclencheurs](/fr/charts/guides/ship-flows)) ou des questions.
- Pour voir les onglets : un Mac avec Alta OS et le chart installé dans un espace ([Installer un chart sur un Mac](/fr/start/first-install)). Les écrire et les vérifier n'en demande pas.

</Prereqs>

<Steps>

<Step title="Déclarer les onglets" id="declare">

Un onglet est une donnée du `chart.json`, sous `extensions["alta.os"]`. Il ne tient que des titres et des identifiants : pas de texte à lui, pas d'adresse, pas de script. La page tire chaque section de ce que la machine sert déjà.

```json [chart.json]
"extensions": {
  "alta.os": {
    "views": [
      {
        "id": "campaigns",
        "title": { "en": "Campaigns", "fr": "Campagnes" },
        "lead": { "en": "The campaign plans of the space and the flow that writes them.", "fr": "Les plans de campagne de l'espace et le flow qui les écrit." },
        "sections": [
          { "kind": "documents", "title": { "en": "Campaign plans", "fr": "Plans de campagne" }, "kinds": ["campaign-plan"] },
          { "kind": "decisions", "title": { "en": "To decide", "fr": "À décider" }, "flows": ["campaign"] },
          { "kind": "flows", "title": { "en": "Work", "fr": "Travail" }, "flows": ["campaign"] }
        ]
      }
    ]
  }
}
```

- 1 à 6 onglets, chacun de 1 à 6 sections, chaque section de 1 à 12 identifiants.
- `id` est un mot en minuscules : la page de l'onglet est `#spaces/<space>/agents/<chart>/<id>`.
- Chaque titre et chaque phrase d'introduction est en anglais et en français. Le titre d'un onglet tient en 32 caractères au plus, celui d'une section en 60, une introduction en 240.

</Step>

<Step title="Choisir ce que montre chaque section" id="sections">

Un onglet est une liste de sections. Chaque section est d'une des quatre sortes, et liste des identifiants que le chart déclare :

| Sorte | Liste | Montre |
|---|---|---|
| `documents` | `kinds` : des sortes de `knowledge.writes` | les documents que l'agent a écrits dans l'espace, de ces sortes, du plus récent au plus ancien |
| `flows` | `flows` : des identifiants de `flows` (`flows/<id>`) | chaque flow, son dernier run, les runs qui attendent une personne |
| `decisions` | `flows` : des identifiants de `flows` | ce qui attend le propriétaire de ces flows |
| `values` | `values` : des identifiants de `questions` | chaque réponse telle que la release la garde, avec un lien pour la changer |

</Step>

<Step title="Vérifier" id="check">

```sh [Terminal]
alta lint my-chart
```

La ligne du chart commence par `ok` et la dernière ligne compte `0 errors`. Sinon, l'erreur nomme le champ et l'une de ces règles :

| Règle | Ce qui ne va pas |
|---|---|
| <ErrorRef id="os.kind" />, <ErrorRef id="os.flow" />, <ErrorRef id="os.value" /> | une section nomme une sorte de document, un flow ou une valeur que le chart ne déclare pas |
| <ErrorRef id="os.section" /> | une section n'est pas d'une des quatre sortes, ou sa liste est vide, trop longue ou nomme deux fois un identifiant |
| <ErrorRef id="os.text" /> | un titre ou une introduction est trop long, ou il lui manque une langue |
| <ErrorRef id="os.view" /> | un onglet a un champ inconnu, un id utilisé deux fois, ou n'a pas de 1 à 6 sections |
| <ErrorRef id="os.extension" /> | `extensions["alta.os"]` a une autre clé que `views`, ou n'a pas de 1 à 6 onglets |

Un chart dont les onglets enfreignent une règle ne s'installe pas : `alta install` s'arrête et affiche la même erreur.

</Step>

<Step title="Voir les onglets" id="see">

Installer le chart dans un espace et ouvrir la page de son instance dans Alta OS. La barre d'onglets montre d'abord l'onglet commun, **Vue d'ensemble**, puis un onglet par entrée de `views`, dans l'ordre.

</Step>

</Steps>

L'exemple entier est le chart [`examples/space/marketing`](https://github.com/altasystem-ai/alta/tree/main/examples/space/marketing) du dépôt.

<NextSteps :items="[
  { title: 'Partager ce que sait un espace', text: 'Les documents qu\'un agent écrit dans un espace.', link: '/fr/charts/guides/space-knowledge', kind: 'guide' },
  { title: 'Livrer des flows et des déclencheurs', text: 'Les flows que liste un onglet.', link: '/fr/charts/guides/ship-flows', kind: 'guide' },
  { title: 'alta-os-extension-0.1', text: 'La spécification des onglets (en anglais).', link: '/reference/advanced/specs/alta-os-extension-0.1', kind: 'reference' },
]" />
