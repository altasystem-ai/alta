---
title: Référence des Agent Charts
type: reference
description: "Où trouver chaque champ de chart.json, chaque commande, chaque règle de lint, la liste fermée des réparations et les états d'une release."
---

# Référence des Agent Charts

Tout ce qui, sur les charts, est exact plutôt qu'expliqué : le format, les commandes, les règles de lint et les listes fermées, un lien chacun.

## Le format

- [Le standard des charts](/fr/reference/standards/chart) : chaque champ de `chart.json`, généré depuis son schéma.
- [La spécification, en anglais](/reference/advanced/specs/alta-chart-0.2) : le format en entier, pour les auteurs d'outils.
- [Les actions qu'une partie peut utiliser](/fr/reference/standards/executors) : la liste fermée des exécuteurs.
- [Les vérifications qu'une preuve peut utiliser](/fr/reference/standards/checks) : la liste fermée des types de vérification.
- [Erreurs](/fr/reference/errors) : chaque règle de lint, avec sa correction.

## Les commandes

Les commandes d'auteur tournent sur toute machine avec Node 20 et ne changent rien hors du dossier qui leur est donné.

| Commande | Ce qu'elle fait |
|---|---|
| [`alta chart new`](/fr/reference/cli/chart) | écrit un squelette de chart : `--kind agent` (par défaut), `team`, `module`, `skill` ou `content` |
| [`alta lint`](/fr/reference/cli/lint) | vérifie un chart avec les mêmes règles que le moteur ; sort avec 1 en cas de problème |
| [`alta template`](/fr/reference/cli/template) | affiche ce que l'installation du chart ferait : ses questions, connexions, étapes et preuves. Lecture seule |
| [`alta package`](/fr/reference/cli/package) | passe lint, puis écrit une archive déterministe et affiche son sha256 et l'empreinte de l'arbre ; `--public` refuse un chart personnel ([Partager un agent](/fr/charts/guides/share)) |
| [`alta publish`](/fr/reference/cli/publish) | un essai à blanc : vérifie que le dossier est commité et poussé, affiche le bloc source, n'envoie rien |
| [`alta verify`](/fr/reference/cli/verify) | recalcule l'empreinte de l'arbre, vérifie une attestation hors ligne, affiche le niveau de risque du chart |

Les commandes de dépôt lisent et récupèrent les index des dépôts ajoutés à une machine.

| Commande | Ce qu'elle fait |
|---|---|
| [`alta repo`](/fr/reference/cli/repo) | les dépôts depuis lesquels une machine installe : lister, ajouter, retirer, mettre à jour |
| [`alta search`](/fr/reference/cli/search) | liste les charts des dossiers de la machine et de ces dépôts, depuis leurs index en cache |
| [`alta pull`](/fr/reference/cli/pull) | télécharge un chart, vérifie son sha256 et l'empreinte de son arbre contre l'index, le passe à lint |

Les commandes de machine passent par le serveur d'une machine où Alta OS tourne.

| Commande | Ce qu'elle fait |
|---|---|
| [`alta install`](/fr/reference/cli/install) | affiche le plan ; `--yes` lance chaque partie dans l'ordre et lit ses preuves |
| [`alta status`](/fr/reference/cli/status) | l'état d'une machine : conformité et santé par release et par objet, et ce qui reste à faire |
| [`alta upgrade`](/fr/reference/cli/upgrade) | une nouvelle révision d'une release installée, à la version actuelle du chart |
| [`alta rollback`](/fr/reference/cli/rollback) | revient à une révision antérieure d'une release |
| [`alta uninstall`](/fr/reference/cli/uninstall) | lance l'annulation de chaque partie dans l'ordre inverse, puis archive la release |
| [`alta repairs`](/fr/reference/cli/repairs) | la politique de réparation de la machine, les réparations permises par le propriétaire, et leur journal |

## Les sortes de réparations

<!--@include: @/.generated/charts/repair-kinds.fr.txt-->

## Les états d'une release

<!--@include: @/.generated/charts/conditions.fr.txt-->

<NextSteps :items="[
  { title: 'Anatomie d\'un chart', text: 'Chaque section, sur une page.', link: '/fr/charts/concepts/anatomy', kind: 'concept' },
  { title: 'Démarrage rapide', text: 'Écrire un premier chart, le vérifier et lire son plan d\'installation.', link: '/fr/start/quickstart', kind: 'tutorial' },
  { title: 'Glossaire', text: 'Les mots de cette documentation, en une ou deux phrases chacun.', link: '/fr/reference/glossary', kind: 'reference' },
]" />
