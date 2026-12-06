---
title: Empaqueter un agent
type: guide
description: "Un chart d'agent de bout en bout : un esprit et un canal dont il a besoin, l'agent et ce qu'il peut faire, un horaire quotidien, les preuves et une réparation."
---

# Empaqueter un agent

Ce guide parcourt un vrai chart d'agent : un brief du matin qui écrit à son propriétaire sur Telegram chaque jour, à l'heure qu'il choisit. Le dossier entier est dans les exemples du dépôt.

```text
morning-brief/
  chart.json                              ce qu'est le chart et ce dont il a besoin (l'horaire aussi)
  README.md                               ce que le propriétaire lit en premier
  agents/brief/SOUL.md                    qui est l'agent
  agents/brief/IDENTITY.md                son nom et sa voix
  agents/brief/AGENTS.md                  ce qu'il fait
  automations/morning-brief.message.md    ce qu'on lui demande chaque matin
```

## 1. Pars du squelette

```sh [Terminal]
alta chart new morning-brief --kind agent
```

## 2. Ce dont il a besoin

Un esprit pour penser, et un canal qui peut écrire en premier (`push`). Tu ne nommes ni Claude ni Telegram : les choix du propriétaire sont repris, et le jeu ajoute les comptes à connecter. Vois [Besoins](/fr/charts/concepts/needs).

<!-- example: examples/chart-agent/morning-brief/chart.json#/needs -->
```json [chart.json: needs]
(drawn from the example)
```

## 3. Les choix

Le propriétaire choisit une heure. Une valeur sert à ce qui est propre au chart, jamais à choisir un fournisseur.

<!-- example: examples/chart-agent/morning-brief/chart.json#/values -->
```json [chart.json: values]
(drawn from the example)
```

## 4. L'agent et ce qu'il peut faire

<!-- example: examples/chart-agent/morning-brief/chart.json#/agents -->
```json [chart.json: agents]
(drawn from the example)
```

`"need:mind"` donne à l'agent l'esprit lié à ce besoin, `"need:channel"` son canal. Ses outils sont listés : tout le reste est refusé.

## 5. L'horaire

<!-- example: examples/chart-agent/morning-brief/chart.json#/automations -->
```json [chart.json: automations]
(drawn from the example)
```

Une automatisation est créée éteinte. Une partie l'allume, après le oui du propriétaire.

## 6. Les parties, dans l'ordre

<!-- example: examples/chart-agent/morning-brief/chart.json#/parts -->
```json [chart.json: parts]
(drawn from the example)
```

## 7. Les preuves et une réparation

`ready` dit que le canal marche (`{ "type": "need", "id": "channel" }`, la preuve du fournisseur lié, quel qu'il soit) et que l'horaire est allumé ; `alive` vérifie toutes les heures que le brief a tourné dans les 26 dernières heures, et propose une réparation. Vois [laisser le propriétaire autoriser une réparation](/fr/charts/guides/repairs).

<!-- example: examples/chart-agent/morning-brief/chart.json#/proofs -->
```json [chart.json: proofs]
(drawn from the example)
```

## 8. Vérifier, regarder, installer

```sh [Terminal]
alta lint morning-brief
alta template morning-brief --values values.json --bind mind=local
alta install morning-brief --values values.json
```

`values.json` contient les réponses du propriétaire, par exemple `{ "hour": "06:45" }` ; `--bind` choisit un fournisseur pour un besoin, comme le « changer » du propriétaire. `alta install` affiche le plan ; ajoute `--yes` pour le lancer.

<NextSteps :items="[
  { title: 'Publier un chart', text: 'Épingler un commit et le lister dans un dépôt.', link: '/fr/marketplace/publish', kind: 'guide' },
  { title: 'Anatomie d’un chart', text: 'Chaque section, sur une page.', link: '/fr/charts/concepts/anatomy', kind: 'concept' },
]" />
