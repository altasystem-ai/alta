---
title: Confiance
type: concept
description: "Pourquoi un chart d'un inconnu est sûr à installer : des listes fermées, une source épinglée, tout demandé sur le premier écran, et une nouvelle version qui demande plus redemande."
---

# Confiance

Un chart, ce sont des données. Il ne peut nommer que ce qu'Alta OS connaît déjà, et le propriétaire voit tout avant que quoi que ce soit tourne.

<!-- example: examples/chart-agent/morning-brief/chart.json#/agents/0/permissions -->
```json [chart.json : ce que l'agent peut faire]
(drawn from the example)
```

## Origine et source

- Les charts `origin: "alta"` sont livrés avec Alta OS. Les charts `origin: "community"` viennent de n'importe quel dépôt git, ne sont jamais `verified` et doivent porter une `source` : le dépôt, un commit complet, et l'empreinte de l'arbre qu'affiche `alta package`. Jamais une branche.
- La release enregistre l'empreinte du chart : un fichier changé, c'est un autre chart.

## Personnel ou partageable

Un chart est personnel tant qu'il ne dit pas `"privacy": "shareable"` : il reste dans un dépôt privé et n'est jamais empaqueté pour un dépôt public. Un chart partageable est vérifié : pas de secret, de jeton, de chemin dans un dossier personnel, d'adresse e-mail ni de mot de la liste privée de son auteur. Vois [Partage un agent](/fr/charts/guides/share).

## Capacités et permissions

- **Les capacités** sont ce que le serveur du propriétaire doit permettre : `install`, `setup`, `ask`. Un serveur lancé sans l'une d'elles refuse les parties qui en ont besoin.
- **Les permissions** sont ce que chaque agent peut faire : les outils qu'il peut ou ne peut jamais utiliser, les commandes qu'il peut lancer. Elles sont montrées avant l'installation, à la première étape.

## Une nouvelle version qui demande plus

Une mise à jour qui ajoute une capacité, un outil, une commande, un canal, une connexion ou une sorte de réparation est un **élargissement**. Elle remontre toujours le premier écran et n'est jamais appliquée toute seule.

## Ce qu'un chart ne peut jamais faire

- Lancer une commande à lui, ou ajouter une action aux listes fermées.
- Contenir un secret, ou en relire un.
- Cocher une case de réparation à la place du propriétaire, ou tout autoriser d'un coup.
- Changer la machine avant le oui du propriétaire.

La liste complète des règles est sur [la page des erreurs](/fr/reference/errors) ; chacune renvoie à sa correction.

<NextSteps :items="[
  { title: 'Publier un chart', text: 'Épingler un commit et le lister dans un dépôt.', link: '/fr/marketplace/publish', kind: 'guide' },
  { title: 'Chaque champ de chart.json', text: 'origin, source, capabilities, permissions.', link: '/fr/reference/standards/chart', kind: 'reference' },
]" />
