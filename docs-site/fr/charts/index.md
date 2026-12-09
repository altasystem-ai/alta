---
title: Agent Charts
type: index
description: "Le format de paquet des agents personnels. Un dossier dit ce dont un agent a besoin ; son propriétaire l'installe pas à pas, et accepte chaque étape."
---

# Agent Charts

**Empaquette un agent une fois. N'importe qui l'installe, avec un oui.**

Un Agent Chart est un dossier qui dit ce dont ton agent a besoin : un modèle, des comptes, une mémoire, une machine assez grande. Alta OS en fait des étapes que le propriétaire suit. Rien n'est écrit avant son accord, et chaque étape est prouvée par la machine.

```sh [Terminal]
alta chart new morning-brief --kind agent
alta lint morning-brief
alta install morning-brief
```

## Un paquet, tes valeurs, un agent qui tourne

Un paquet plus tes valeurs donne un système qui tourne : les gestionnaires de paquets ont rendu ça banal. Les Agent Charts l'apportent aux agents qui vivent sur la machine d'une personne, et changent deux choses.

| | |
|---|---|
| **Pas de templates** | Un chart est fait de données typées. Une valeur est référencée par son nom (`"$hour"`), jamais collée dans un texte. Pas de boucle ni de condition à déboguer. |
| **Rien ne tourne tout seul** | Chaque changement montre d'abord un plan. Le propriétaire dit oui, sinon rien ne se passe. |
| **Des preuves, pas des promesses** | Une étape est faite quand une vérification en lecture seule passe. « Installé », « prêt » et « toujours en vie » sont trois preuves différentes. |

## Un seul fichier à lire

Voici un chart entier, tel que `alta chart new` l'écrit. Il demande un choix, connecte un compte et crée un agent.

<!-- example: docs-site/.generated/chart-quickstart/chart.json -->
```json [morning-brief/chart.json]
(drawn from the CLI)
```

[Chaque section, expliquée →](/fr/charts/concepts/anatomy)

## Ce qu'un chart déclare

| Section | Ce que c'est |
|---|---|
| [Valeurs](/fr/charts/concepts/values) | Ce que le propriétaire choisit : un modèle, une heure, un dossier. Jamais un secret. |
| [Connexions](/fr/charts/concepts/sign-ins) | Les comptes à connecter, dans le navigateur du propriétaire. Marche aussi sur un serveur sans écran. |
| [Parties](/fr/charts/concepts/parts) | Les changements, dans l'ordre. Chacun nomme une action d'une liste fermée et attend un oui. |
| [Preuves](/fr/charts/concepts/proofs) | Installé, prêt, en vie. En lecture seule ; elles ne renvoient jamais de secret. |
| [Réparations](/fr/charts/concepts/repairs) | Les corrections que le propriétaire peut autoriser d'avance, une par une. Tout le reste demande. |
| [Dépendances](/fr/charts/concepts/dependencies) | Les charts sur lesquels il s'appuie, et les services qui lui appartiennent. |

## Sûr à installer, même d'un inconnu

- **Aucun code venu d'un fichier.** Un chart nomme des actions d'une liste fermée, livrée avec Alta OS. Il ne peut pas en ajouter.
- **Épinglé.** Un chart de la communauté pointe vers un commit complet et son empreinte. Jamais une branche qui bouge.
- **Tout ce qu'il demande est sur le premier écran.** Les comptes, ce que chaque agent peut faire, ce que le serveur doit permettre.
- **Une nouvelle version qui demande plus redemande.** Elle n'est jamais appliquée en arrière-plan.
- **Les secrets restent sur la machine du propriétaire.** Un chart nomme des comptes, jamais leurs valeurs.

[Comment marche la confiance →](/fr/charts/concepts/trust)

## Par où commencer

- [Ton premier chart en 5 minutes](/fr/charts/quickstart) : crée un chart, vérifie-le, vois le plan de son installation.
- [Empaqueter un agent](/fr/charts/guides/agent) : de bout en bout, avec une connexion et un horaire.
- [Si tu viens de Helm](/fr/charts/guides/from-helm) : les mêmes idées, côte à côte.
- [Comment le jeu montre un chart](https://world.altasystem.ai/docs/fr/concepts/from-chart-to-quests) : l'installation, telle que le propriétaire la joue.

Référence : [référence des charts](/fr/charts/reference) · [chaque champ de chart.json](/fr/reference/standards/chart) · [erreurs](/fr/reference/errors) · [spécification (en anglais)](/reference/advanced/specs/alta-chart-0.1) · [les commandes `alta`](/fr/reference/cli/)
