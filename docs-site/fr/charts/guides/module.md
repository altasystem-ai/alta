---
title: Empaqueter un module
type: guide
description: "Créer un chart de module fait de données seulement, le vérifier et lire son plan. Puis voir ce que seuls les modules d'Alta peuvent ajouter : des scripts."
---

# Empaqueter un module

À la fin de cette page, un chart de module écrit par son auteur passe `alta lint`, et `alta template` affiche son plan d'installation. Un module ajoute une capacité autour des agents : des tâches planifiées, des skills, des fichiers. Il n'a pas d'agent à lui.

<Prereqs time="5 minutes">

- Le [Démarrage rapide](/fr/start/quickstart) : `alta chart new`, `alta lint` et `alta template`.

</Prereqs>

<Steps>

<Step title="Créer le module" id="new">

```sh [Terminal]
alta chart new my-module --kind module
```

La commande écrit `my-module/chart.json`, un README et `automations/my-module.daily.message.md`. Le module n'est fait que de données : une automatisation qui envoie ce message à l'agent principal de la machine chaque jour, et une partie qui l'allume. Le propriétaire choisit l'heure, la valeur `hour` (`08:00` par défaut).

</Step>

<Step title="Le vérifier" id="lint">

```sh [Terminal]
alta lint my-module
```

La première ligne commence par `ok` et la dernière dit `1 checked, 0 errors, 1 warning`. L'avertissement est la `source` provisoire, remplie à la [publication](/fr/marketplace/publish).

</Step>

<Step title="Lire son plan" id="template">

```sh [Terminal]
alta template my-module
```

Le plan a une partie, `schedule`, lancée par `automation.enable` et annulée par `automation.disable`, et une preuve, `automation my-module.daily`. Rien n'est installé.

</Step>

</Steps>

## Ce qu'un module de la communauté ne peut pas livrer

Un chart de la communauté ne livre jamais de script à lancer (<ErrorRef id="chart.scripts-alta" />). Tout ce qu'il fait passe par un exécuteur de la [liste fermée](/fr/reference/standards/executors), sur ses propres données : skills, automatisations, fichiers.

## Les modules d'Alta

Les modules d'Alta sont livrés avec Alta OS, et eux seuls peuvent porter des scripts. Voici le module d'import depuis un disque externe, qui importe photos, vidéos et sons d'un disque branché dans la bibliothèque du propriétaire :

<!-- example: docs-site/.generated/charts/module-drive.json -->
```json [modules/external-drive-ingest/chart.json]
(drawn from the CLI)
```

- **`package.type: "alta-module"`** avec des `scripts` par système : le script d'installation, le script de vérification et l'autotest. L'installation peut tourner deux fois et archive au lieu de supprimer ; la vérification est en lecture seule et hors ligne.
- **Une partie** nomme `workflow.install` ; son annulation est une commande que montre la carte de plan.
- **`requires.charts`** commence par `alta-os`, le système de base, puis les modules sur lesquels il s'appuie.
- **`support`** liste les systèmes où le module tourne, ici macOS seulement, et dit pourquoi dans `notes`, en anglais et en français.

<NextSteps :items="[
  { title: 'Faire un chart de connexion', text: 'Un module qui relie la machine à un canal, une source ou un compte.', link: '/fr/charts/guides/connector', kind: 'guide' },
  { title: 'Dépendances', text: 'Plages, une version à la fois, un propriétaire par service.', link: '/fr/charts/concepts/dependencies', kind: 'concept' },
  { title: 'Parties', text: 'Planifier, appliquer, vérifier ; et annuler.', link: '/fr/charts/concepts/parts', kind: 'concept' },
]" />
