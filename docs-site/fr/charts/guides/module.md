---
title: Empaqueter un module
type: guide
description: "Un chart de module : un module de la communauté fait d'horaires et de skills, et comment les modules d'Alta ajoutent des scripts que seul Alta peut livrer."
---

# Empaqueter un module

Un module ajoute un flux de travail à Alta OS : des tâches planifiées, des skills, des fichiers. Il y a deux sortes de charts de module, et la différence, c'est qui peut livrer un script.

## Un module de la communauté

`alta chart new --kind module` écrit un module fait seulement de données : un horaire et son message. Sa seule partie allume l'horaire, après le oui du propriétaire.

```sh [Terminal]
alta chart new my-module --kind module
alta lint my-module
alta template my-module
```

Un chart de la communauté ne livre jamais de script à lancer (<ErrorRef id="chart.scripts-alta" />) : tout ce qu'il fait passe par une action de la [liste fermée](/fr/reference/standards/executors).

## Les modules d'Alta

Les modules d'Alta sont livrés avec Alta OS, et eux seuls peuvent porter des scripts. Voici le module d'import depuis un disque externe, qui importe photos, vidéos et sons d'un disque branché dans la bibliothèque du propriétaire :

<!-- example: docs-site/.generated/charts/module-drive.json -->
```json [modules/external-drive-ingest/chart.json]
(drawn from the CLI)
```

- **`package.type: "alta-module"`** avec des `scripts` par système : le script d'installation, le script de vérification et ses arguments, l'autotest. Le moteur lance les scripts du système du propriétaire, et refuse un système que le chart ne liste pas, avant d'écrire quoi que ce soit.
- **Une partie** nomme `workflow.install` ; son annulation est la commande que le plan montre.
- **`requires.charts`** commence par `alta-os`, le système de base, puis les modules sur lesquels il s'appuie.
- **`support`** ne liste que les systèmes où les scripts ont vraiment passé ; les candidats vont dans `notes`, en anglais et en français.

<NextSteps :items="[
  { title: 'Dépendances', text: 'Plages, une version à la fois, un propriétaire par service.', link: '/fr/charts/concepts/dependencies', kind: 'concept' },
  { title: 'Parties', text: 'Planifier, appliquer, vérifier ; et annuler.', link: '/fr/charts/concepts/parts', kind: 'concept' },
]" />
