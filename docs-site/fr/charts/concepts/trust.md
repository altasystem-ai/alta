---
title: Confiance
type: concept
description: "Ce qu'un chart peut demander à une machine et ce qu'il ne peut jamais : listes fermées, source épinglée, niveau de risque calculé, élargissement redemandé."
---

# Confiance

La confiance dans un chart repose sur ce que le format ne peut pas exprimer, pas sur la personne qui l'a écrit. Un chart est fait de données : il ne peut nommer que des actions, des vérifications et des outils qu'Alta OS connaît déjà, et tout ce qu'il demande est montré à la première étape d'une installation, avant que quoi que ce soit change.

<!-- example: examples/chart-agent/morning-brief/chart.json#/agents/0/permissions -->
```json [chart.json : ce que l'agent peut faire]
(drawn from the example)
```

`allow` est la liste entière des outils que cet agent peut utiliser, et `deny` gagne toujours.

## Origine et source

- `origin: "alta"` marque les charts d'Alta. Les charts `origin: "community"` viennent de n'importe quel dépôt git et ne se disent jamais `verified` eux-mêmes (<ErrorRef id="chart.community-verified" />).
- Un chart de la communauté doit porter une `source` (<ErrorRef id="chart.community-source" />) : le dépôt, un commit complet de 40 caractères hexadécimaux, et l'empreinte de l'arbre qu'affiche `alta package`. Jamais une branche.
- La release enregistre l'empreinte du chart : un fichier changé, c'est un autre chart.

## Personnel ou partageable

Un chart est personnel tant qu'il ne dit pas `"privacy": "shareable"` : il reste dans un dépôt privé, et `alta package --public` le refuse. Un chart partageable est lu en entier et refusé quand il contient un secret, un jeton, un chemin dans un dossier personnel, une adresse e-mail ou un mot de la liste privée de son auteur. Voir [Partager un agent](/fr/charts/guides/share).

## Capacités et permissions

- **Les capacités** sont ce que le serveur du propriétaire doit permettre : `install`, `setup`, `ask`. La liste doit être égale à ce que demandent les actions nommées par le chart, sans rien de moins ni rien de plus (<ErrorRef id="chart.capabilities" />). Un serveur lancé sans l'une d'elles montre le chart `Blocked`, avec la raison `CapabilityOff`.
- **Les permissions** sont ce que chaque agent peut faire : les outils qu'il peut ou ne peut jamais utiliser, les canaux où il peut écrire. Les outils ont un seul nom sur tous les runtimes (`fs.read`, `channel.send`, `mcp.<serveur>.<outil>`) ; le nom d'outil propre à un runtime est refusé (<ErrorRef id="chart.tool" />).
- **Un chart de la communauté ne lance aucun programme à lui.** `exec.mode` vaut `deny` sauf pour un chart d'Alta (<ErrorRef id="chart.exec-alta" />), et huit outils ne sont jamais dans son `allow` : `shell.session`, `agent.spawn`, `runtime.admin`, `devices.use`, `secrets.use`, `computer.use`, `phone.see` et `phone.act` (<ErrorRef id="chart.tools-floor" />).

## Le niveau de risque

Le niveau de risque est calculé d'après ce que le chart nomme, jamais déclaré : `low`, `medium` ou `high`, avec chaque raison en mots. La première étape d'une installation le montre, l'index d'un dépôt le porte et `alta verify` l'affiche. Ce n'est jamais le mot « sûr » : un chart au niveau `low` fait quand même tourner un agent.

| Niveau | Ce qui le donne, par exemple |
|---|---|
| `high` | une partie qui change les réglages de la machine, une réparation qui tourne sans demander, un serveur MCP installé depuis un registre de paquets, une automatisation qui appelle seule un modèle en ligne et envoie plus que des demandes |
| `medium` | installer des programmes, une connexion, un agent qui écrit sur un canal ou peut aller sur le réseau où il veut, un service en ligne utilisé en tournant |
| `low` | rien de ce qui précède : le chart ne demande rien d'autre que ses propres fichiers |

## Une nouvelle version qui demande plus

Une mise à jour qui ajoute une capacité, un outil, un canal, une connexion, une réparation, un service en ligne, un serveur MCP ou un besoin est un **élargissement**. Une réparation est comparée par son id, sa sorte et sa cible : un deuxième redémarrage, d'un autre service, est aussi un élargissement. Un élargissement montre toujours de nouveau la première étape, et n'est jamais appliqué par une réparation ni par une mise à jour en arrière-plan.

## Ce qu'un chart ne peut jamais faire

- Lancer une commande à lui, ou ajouter une action aux listes fermées.
- Contenir un secret, ou en relire un.
- Cocher une case de réparation à la place du propriétaire, ou tout permettre d'un coup.
- Faire un changement que son plan ne liste pas.

La liste complète des règles est sur [la page des erreurs](/fr/reference/errors) ; chacune renvoie à sa correction.

<NextSteps :items="[
  { title: 'Localité et services en ligne', text: 'Ce qui sort de la machine, et ce que lint peut prouver.', link: '/fr/charts/concepts/locality', kind: 'concept' },
  { title: 'Publier un chart', text: 'Épingler un commit et le lister dans un dépôt.', link: '/fr/marketplace/publish', kind: 'guide' },
  { title: 'Chaque champ de chart.json', text: 'origin, source, capabilities, permissions.', link: '/fr/reference/standards/chart', kind: 'reference' },
]" />
