---
title: Anatomie d'un chart
type: concept
description: "Un chart est un dossier : chart.json et les fichiers qu'il nomme. À quoi sert chaque section de chart.json, et lesquelles chaque genre demande."
---

# Anatomie d'un chart

Un chart est un dossier qui porte le nom de son `id` : `chart.json` et les fichiers qu'il nomme (le `SOUL.md` d'un agent, le message d'une automatisation, les scripts d'un module). Il ne contient jamais de code que le moteur lance. Voici un chart d'agent complet, un brief du matin qui écrit à son propriétaire sur Telegram :

<!-- example: examples/chart-agent/morning-brief/chart.json -->
```json [morning-brief/chart.json]
(drawn from the example)
```

## Les sections

| Section | Ce qu'elle dit | Page |
|---|---|---|
| `schema`, `id`, `version`, `kind` | Quel standard, quel chart, quelle version (semver), quel genre | plus bas |
| `title`, `summary`, `author`, `license`, `price` | Ce que le propriétaire lit avant tout, en anglais et en français | [confiance](/fr/charts/concepts/trust) |
| `origin`, `source` | Qui l'a fait, et le commit et l'empreinte auxquels il est épinglé | [confiance](/fr/charts/concepts/trust) |
| `support`, `resources` | Les systèmes où il tourne, et la plus petite machine qu'il demande | plus bas |
| `requires` | Les charts sur lesquels il s'appuie, avec des plages de versions | [dépendances](/fr/charts/concepts/dependencies) |
| `capabilities` | Ce que le serveur du propriétaire doit permettre (`install`, `setup`, `ask`) | [confiance](/fr/charts/concepts/trust) |
| `values` | Ce que le propriétaire choisit | [valeurs](/fr/charts/concepts/values) |
| `signins` | Les comptes à connecter | [connexions](/fr/charts/concepts/sign-ins) |
| `agents`, `skills`, `automations`, `services`, `hooks` | Ce que le chart ajoute | [référence des champs](/fr/reference/standards/chart) |
| `parts` | Les changements, dans l'ordre, chacun avec son annulation et sa preuve | [parties](/fr/charts/concepts/parts) |
| `proofs` | Comment la machine montre qu'il est installé, prêt et toujours en vie | [preuves](/fr/charts/concepts/proofs) |
| `repairs` | Les corrections que le propriétaire peut autoriser d'avance | [réparations](/fr/charts/concepts/repairs) |

## Les genres

`agent`, `team`, `module`, `package`, `skill` et `system` ajoutent quelque chose à la machine par leurs parties. `content` n'est que des données : aucune partie, aucune capacité, rien ne tourne sur la machine ; il porte des données pour une app dans ses `extensions` sous l'id de l'app (`extensions["<id de l'app>"]`), que l'app documente et vérifie. Une app qui ne lit pas une extension la laisse de côté et le dit.

## Support et ressources

`support.platforms` liste les systèmes où l'auteur l'a vraiment fait tourner ; tout le reste est une note, pas une promesse. `resources` demande des cœurs, de la mémoire, du disque ou un GPU. La machine du propriétaire est mesurée, jamais devinée : un choix trop gros pour elle est grisé, avec la raison.

<!-- example: examples/chart-agent/morning-brief/chart.json#/resources -->
```json [chart.json: resources]
(drawn from the example)
```

<NextSteps :items="[
  { title: 'Valeurs', text: 'Ce que le propriétaire choisit, et comment un chart y fait référence.', link: '/fr/charts/concepts/values', kind: 'concept' },
  { title: 'Chaque champ de chart.json', text: 'La référence des champs, générée.', link: '/fr/reference/standards/chart', kind: 'reference' },
]" />
