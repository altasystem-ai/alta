---
title: En venant de Kubernetes
type: concept
description: "Alta OS dans les mots de Kubernetes : à quoi correspond chaque pièce, où la comparaison s'arrête (une seule machine par défaut), et par où commencer."
---

# En venant de Kubernetes

Qui connaît Kubernetes connaît déjà la forme d'Alta OS : un paquet décrit ce qui doit tourner, un runtime le fait tourner, des sondes disent si ça marche, et une ligne de commande pilote le tout. Ce qui tourne ici est un agent, sur la machine d'une personne.

Kubernetes et Helm sont des projets de la Cloud Native Computing Foundation ; Alta OS n'y est pas affilié.

## Les pièces, côte à côte

| Dans Kubernetes | Dans Alta OS |
|---|---|
| Kubernetes | Alta OS |
| containerd et la CRI | un [runtime](/fr/runtimes/) (OpenClaw, Hermes) et son adaptateur, derrière le contrat [`alta.runtime/0.1`](/fr/runtimes/reference) |
| une image de conteneur | un [Agent Plugin](/fr/marketplace/install-a-plugin) : des skills et des serveurs MCP dans un format ouvert, faits une fois, lus par plusieurs logiciels, et nommés par un chart |
| un chart Helm | un [Agent Chart](/fr/charts/) |
| `values.yaml` | les [questions](/fr/charts/concepts/values) du chart (demandées une fois, à l'installation) et ses [besoins](/fr/charts/concepts/needs) (un modèle, un canal, un navigateur, liés une fois pour tous les charts) |
| les sondes readiness et liveness | les [preuves](/fr/charts/concepts/proofs) : `installed`, `ready`, `alive`, des vérifications en lecture seule |
| un opérateur qui répare | les [réparations](/fr/charts/concepts/repairs) : des corrections nommées d'une liste fermée, tentées par la boucle de garde quand une preuve échoue |
| Artifact Hub | le [store](/fr/marketplace/) : la liste publique des charts sur `registry.altasystem.ai` (alpha), un dépôt de charts parmi d'autres, chacun avec son index |
| `kubectl` et `helm` | la [CLI `alta`](/fr/reference/cli/) |
| un nœud | une machine : l'ordinateur de la personne, ou une machine hébergée sur un serveur Linux (alpha) |
| un cluster | plusieurs machines pour une équipe : **pas construit**. Aujourd'hui une release tourne sur une seule machine. |

Commande par commande, Helm face à `alta` : [Venir de Helm](/fr/charts/guides/from-helm).

## Là où la comparaison s'arrête

- **Une seule machine par défaut.** Chaque personne a une machine, et chaque release y est installée. Le contrat des runtimes nomme déjà la machine sur laquelle un verbe agit (une cible, `local` aujourd'hui), pour qu'une release puisse plus tard s'étendre sur plusieurs machines sans changer aucun chart. Tourner sur plusieurs machines n'est pas construit : aujourd'hui toute cible autre que `local` est refusée.
- **Ce qui s'installe est un agent, pas un conteneur.** Il a besoin d'un modèle pour penser, d'un canal pour écrire à son propriétaire, et de connexions à des comptes. Un chart le dit sous forme de besoins ; le propriétaire lie chacun une fois.
- **Le propriétaire ne code pas.** Il répond à quelques questions, dans la page d'une app ou avec `alta install`, et le moteur fait le reste.
- **Le moteur répare tout seul.** Avec la politique par défaut, une réparation de la classe `safe` se lance et est signalée ; toute autre réparation est demandée. Le plan d'installation liste les deux.

## Ce qui marche aujourd'hui

Chaque format ici est en alpha : il marche, et il peut encore changer avant sa 1.0.

- **Marche :** les Agent Charts et leurs vérifications (`alta lint`, `alta template`, `alta package`) ; installer, mettre à jour, ramener en arrière et désinstaller un chart sur un Mac par l'app Alta OS, avec ses preuves en lecture seule ; le contrat des runtimes avec ses deux adaptateurs ; le store et ses commandes (`alta repo`, `alta search`, `alta pull`, `alta publish`).
- **Derrière une capacité :** les étapes qui écrivent sur une machine ne tournent que sur un serveur lancé avec la capacité correspondante. L'app Mac lance son serveur avec elles ; un serveur lancé depuis une copie du dépôt, non. Chaque étape montre encore son plan d'abord.
- **Alpha :** Alta OS comme serveur sur Linux.
- **Pas encore là :** les charts payants, plusieurs machines, Alta OS dans le cloud.

<NextSteps :items="[
  { title: 'Démarrage rapide', text: 'Un premier chart en 5 minutes, sur n’importe quelle machine.', link: '/fr/start/quickstart', kind: 'tutorial' },
  { title: 'Venir de Helm', text: 'Chaque commande Helm et son équivalent alta.', link: '/fr/charts/guides/from-helm', kind: 'guide' },
  { title: 'Runtimes', text: 'Le programme qui garde les agents en vie, derrière son adaptateur.', link: '/fr/runtimes/', kind: 'concept' },
]" />
