---
title: Donner des onglets à la page de ton agent
type: guide
description: "Déclare dans ton chart les onglets que montre la page de son instance : chaque onglet liste des sections tirées de ce que ton agent écrit, de ses flows, de ce qui attend le propriétaire et de ses valeurs."
---

# Donner des onglets à la page de ton agent

Chaque agent installé dans un espace a une page : ce qui attend de lui, ses flows, ce qu'il a écrit, ses échanges, ses réglages. Cette page est la même pour tous les charts. Ton chart peut ajouter des **onglets** à côté, pour regrouper le travail de ses agents comme tu le penses : les contenus, le référencement, la publicité d'un agent de marketing.

Un onglet est une donnée de ton `chart.json`, sous `extensions["alta.os"]`. Il ne tient que des titres et des identifiants : pas de texte à lui, pas d'adresse, pas de script. La page tire chaque section de ce que la machine sert déjà.

## 1. Sache ce que les sections peuvent nommer

Un onglet est une liste de sections. Chaque section est d'un des quatre types, et liste des identifiants que ton chart déclare :

| Type | Liste | Montre |
|---|---|---|
| `documents` | `kinds` : des types de `knowledge.writes` | les documents que ton agent a écrits dans l'espace, de ces types, du plus récent au plus ancien |
| `flows` | `flows` : des identifiants de `flows` (`flows/<id>`) | chaque flow, sa dernière exécution, les exécutions qui attendent une personne |
| `decisions` | `flows` : des identifiants de `flows` | ce qui attend le propriétaire de ces flows |
| `values` | `values` : des clés de `values` | chaque valeur telle que la version installée la garde, avec un lien pour la changer |

## 2. Déclare les onglets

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

L'exemple entier : `examples/space/marketing/chart.json`.

## 3. Vérifie-le

```sh
alta lint ./my-chart
```

Un type, un flow ou une valeur que ton chart ne déclare pas est une erreur (`os.kind`, `os.flow`, `os.value`), comme un type de section inconnu (`os.section`). Un chart dont les onglets enfreignent une règle s'installe, mais sa page ne montre que son onglet commun.

## Ensuite

- La spécification : [alta-os-extension-0.1](/reference/advanced/specs/alta-os-extension-0.1).
- Ce que ton agent écrit dans un espace : [Partager ce que sait un espace](/fr/charts/guides/space-knowledge).
- Les flows de ton chart : [Livrer des flows et des déclencheurs](/fr/charts/guides/ship-flows).
