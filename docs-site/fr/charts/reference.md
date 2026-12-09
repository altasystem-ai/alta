---
title: Référence des Agent Charts
type: reference
description: "Où trouver chaque champ de chart.json, chaque commande, chaque règle de vérification, la liste fermée des réparations et les conditions d'une release."
---

# Référence des Agent Charts

Tout ce qui, sur les charts, est exact plutôt qu'expliqué : le format, les commandes, les règles de vérification et les listes fermées, un lien chacun.

## Le format

- [Le standard des charts](/fr/reference/standards/chart) : chaque champ de `chart.json`, généré depuis son schéma.
- [La spécification, en anglais](/reference/advanced/specs/alta-chart-0.1) : le format en entier, pour les auteurs d'outils.
- [Les actions qu'une partie peut utiliser](/fr/reference/standards/executors) : la liste fermée.
- [Erreurs](/fr/reference/errors) : chaque règle de vérification, avec sa correction.

## Les commandes

| Commande | Ce qu'elle fait |
|---|---|
| [`alta chart new`](/fr/reference/cli/chart) | écrit un squelette de chart |
| [`alta lint`](/fr/reference/cli/lint) | vérifie un chart avec les mêmes règles que le moteur |
| [`alta template`](/fr/reference/cli/template) | montre ce qu'un chart ferait avec des valeurs données |
| [`alta package`](/fr/reference/cli/package) | affiche l'empreinte et le contenu du chart ; `--public` refuse un chart personnel ([Partage un agent](/fr/charts/guides/share)) |
| [`alta publish`](/fr/reference/cli/publish) | affiche le bloc source d'un chart commité |
| [`alta install`](/fr/reference/cli/install) | affiche le plan ; `--yes` le lance |
| [`alta status`](/fr/reference/cli/status) | l'état d'une machine : conformité et santé par release et par objet, et ce qui reste à faire |
| [`alta upgrade`](/fr/reference/cli/upgrade) | passe une release à une nouvelle version |
| [`alta uninstall`](/fr/reference/cli/uninstall) | défait une release, partie par partie |
| [`alta repo`](/fr/reference/cli/repo) | les dépôts depuis lesquels une machine installe |
| [`alta repairs`](/fr/reference/cli/repairs) | la politique de réparation de la machine, les réparations autorisées par le propriétaire, et leur journal |

## Les sortes de réparations

<!--@include: @/.generated/charts/repair-kinds.fr.txt-->

## Les conditions d'une release

<!--@include: @/.generated/charts/conditions.fr.txt-->

<NextSteps :items="[
  { title: 'Anatomie d’un chart', text: 'Chaque section, sur une page.', link: '/fr/charts/concepts/anatomy', kind: 'concept' },
  { title: 'Ton premier chart en 5 minutes', text: 'Créer, vérifier, empaqueter, installer.', link: '/fr/charts/quickstart', kind: 'guide' },
]" />
