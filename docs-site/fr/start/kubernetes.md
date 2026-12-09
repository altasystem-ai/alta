---
title: Si tu connais Kubernetes
type: concept
description: "Alta OS dans les mots de Kubernetes : à quoi correspond chaque pièce, où la comparaison s'arrête (une seule machine par défaut), et par où commencer."
---

# Si tu connais Kubernetes

Kubernetes et Helm sont des projets de la Cloud Native Computing Foundation ; Alta OS n'y est pas affilié.

Si tu connais Kubernetes, tu connais déjà la forme d'Alta OS : un paquet décrit ce qui doit tourner, un runtime le fait tourner, des sondes disent si ça marche, et une ligne de commande pilote le tout. Ce qui tourne ici est un agent, sur la machine d'une personne.

## Les pièces, côte à côte

| Si tu connais | Dans Alta OS |
|---|---|
| Kubernetes | Alta OS |
| containerd et la CRI | un [runtime](/fr/runtimes/) (OpenClaw, Hermes) et son adaptateur, derrière le contrat [`alta.runtime/0.1`](/fr/runtimes/reference) |
| un chart Helm | un [Agent Chart](/fr/charts/) |
| `values.yaml` | les [valeurs](/fr/charts/concepts/values) du chart (demandées une fois, à l'installation) et ses [besoins](/fr/charts/concepts/needs) (un esprit, un canal, un navigateur, liés une fois pour tous les charts) |
| les sondes readiness et liveness | les [preuves](/fr/charts/concepts/proofs) : `installed`, `ready`, `alive`, des vérifications en lecture seule |
| un opérateur qui répare | les [réparations](/fr/charts/concepts/repairs) que la personne a autorisées à l'avance, tentées par la boucle de garde |
| Artifact Hub | le [registre](/fr/marketplace/) : des dépôts de charts avec un index, dont le catalogue d'Alta à `registry.altasystem.ai` (alpha) |
| `kubectl` et `helm` | la [CLI `alta`](/fr/reference/cli/) |
| un nœud | une machine : l'ordinateur de la personne, ou une machine hébergée sur un serveur Linux (alpha) |
| un cluster | plusieurs machines pour une équipe : une option prévue pour Alta Company, **pas construite**. Aujourd'hui une release tourne sur une seule machine. |

Commande par commande, Helm face à `alta` : [Si tu viens de Helm](/fr/charts/guides/from-helm).

## Là où la comparaison s'arrête

- **Une seule machine par défaut.** Chaque personne a une machine, et chaque release y est installée. Le contrat des runtimes nomme déjà la machine sur laquelle un verbe agit (une cible, `local` aujourd'hui), pour qu'une release puisse plus tard s'étendre sur plusieurs machines sans changer aucun chart. Tourner sur plusieurs machines n'est pas construit : aujourd'hui toute cible autre que `local` est refusée.
- **Ce qu'on installe est un agent, pas un conteneur.** Il a besoin d'un esprit pour penser, d'un canal pour écrire à la personne, et de connexions à des comptes. Un chart le dit sous forme de besoins ; la personne lie chacun une fois.
- **La personne ne code pas.** Elle choisit les valeurs et dit oui à chaque plan, dans la page d'une app ou avec `alta install`. Rien ne change avant ce oui.
- **Une réparation ne se lance seule que si une personne l'a autorisée avant.** Sans cet accord permanent, une preuve qui échoue demande à la personne.

## Ce qui marche aujourd'hui

Chaque format ici est en alpha : il marche, et il peut encore changer avant sa 1.0.

- **Marche :** les Agent Charts et leurs vérifications (`alta lint`, `alta package`), `alta install` qui affiche son plan, les preuves en lecture seule, le contrat des runtimes avec ses deux adaptateurs, et les commandes du registre (`alta repo`, `alta search`, `alta pull`, `alta publish`).
- **Coupé par défaut :** les étapes qui écrivent sur la machine. Chacune s'allume au démarrage du serveur, et demande encore avant de s'exécuter.
- **Pas encore là :** le dépôt public de charts, les charts payants, plusieurs machines.

<NextSteps :items="[
  { title: 'Ton premier chart en 5 minutes', text: 'Créer, vérifier, empaqueter, installer.', link: '/fr/charts/quickstart', kind: 'tutorial' },
  { title: 'Si tu viens de Helm', text: 'Chaque commande Helm et son équivalent alta.', link: '/fr/charts/guides/from-helm', kind: 'guide' },
  { title: 'Runtimes', text: 'Le programme qui garde les agents en vie, derrière son adaptateur.', link: '/fr/runtimes/', kind: 'concept' },
]" />
