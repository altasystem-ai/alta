---
title: Anatomie d'un chart
type: concept
description: "Un chart est un dossier : chart.json, les instructions de son agent et ses plugins. À quoi sert chaque champ de chart.json, et où va le reste."
---

# Anatomie d'un chart

Un chart est un dossier qui porte son nom (`name`) : `chart.json`, les instructions de son agent, et les [Agent Plugins](https://agent-plugins.org) qui contiennent ses compétences et ses serveurs MCP. `chart.json` est le fichier que le moteur lit en premier.

```text [hello-agent/]
chart.json
AGENTS.md
plugins/greet/plugin.json
plugins/greet/skills/greet/SKILL.md
```

<!-- example: examples/chart-agent/hello-agent/chart.json -->
```json [hello-agent/chart.json]
(drawn from the example)
```

C'est un chart complet. Alta OS crée l'agent, lui donne la compétence, le lance à neuf heures chaque matin, vérifie qu'il le fait, et remet ce qui disparaît. Rien de cela n'est à écrire.

## Les champs

Seuls `schema`, `name`, `version` et `description` sont obligatoires, avec au moins un agent, une automatisation ou un plugin.

| Champ | Ce qu'il dit | Page |
|---|---|---|
| `schema`, `name`, `version`, `description` | Quel format, quel chart, quelle version (semver), et ce qu'il fait en une phrase | |
| `displayName`, `author`, `license`, `homepage`, `repository`, `keywords` | Ce qu'une personne lit avant tout | |
| `agent`, ou `agents` quand il y en a plusieurs | Ses instructions, et les outils qu'il peut utiliser | [Empaqueter un agent](/fr/charts/guides/agent) |
| `plugins` | Ce qu'il y a à ajouter sur un plugin : la version d'un paquet, la clé à demander | [Donner des outils MCP à un agent](/fr/charts/guides/mcp-servers) |
| `needs` | Un modèle ou un canal, sans nommer de produit | [besoins](/fr/charts/concepts/needs) |
| `questions` | Ce que le propriétaire choisit | [questions](/fr/charts/concepts/values) |
| `automations` | Le travail fait à heure fixe | [Planifier un agent](/fr/charts/guides/automations) |
| `checks` | À quoi voir qu'il marche, au-delà de ce que le moteur vérifie seul | [preuves](/fr/charts/concepts/proofs) |
| `platforms` | Les seuls systèmes où il marche ; sans ce champ, tous | |
| `requires`, `extensions` | Ce qui dépasse ces champs | [plus bas](#extensions) |

Chaque champ, avec ses règles, est sur une seule page : [le standard (en anglais)](/reference/advanced/specs/alta-chart-0.2).

## Un chart plus fourni

Ce point du matin demande l'heure, écrit sur le canal du propriétaire, et signale un retard. Sa dernière partie est une extension : ce qu'un chart demande à Alta OS au-delà du format court.

<!-- example: examples/chart-agent/morning-brief/chart.json -->
```json [morning-brief/chart.json]
(drawn from the example)
```

## Les extensions {#extensions}

Ce que le format court ne dit pas va dans `extensions`, sous le nom du programme qui le lit. La plupart des charts n'en ont pas besoin.

| Extension | Ce qu'elle ajoute |
|---|---|
| `ai.altasystem.engine` | Ce qu'Alta OS fait au-delà du format : des [étapes](/fr/charts/concepts/parts), des [preuves](/fr/charts/concepts/proofs) et des [réparations](/fr/charts/concepts/repairs) propres au chart, des [connexions](/fr/charts/concepts/sign-ins), des [flows et des événements](/fr/charts/guides/ship-flows), d'autres [besoins](/fr/charts/concepts/needs), des [charts requis](/fr/charts/concepts/dependencies) |
| `ai.altasystem.output` | [Un document que l'agent produit](/fr/charts/guides/output), mis en page par le moteur |
| `ai.altasystem.store` | Sa page dans une bibliothèque : catégories, images, prix, ce qui a changé |
| l'id d'une app | Des données pour cette app, vérifiées par l'app et jamais exécutées |

`requires` liste les extensions sans lesquelles le chart ne peut pas marcher. Un programme qui n'en connaît pas une refuse le chart et dit laquelle ; une extension qui n'est pas listée est laissée de côté, et le reste est installé.

## Les sortes {#kinds}

La sorte d'un chart est déduite de ce qu'il contient : un agent fait un `agent`, deux ou plus une `team`, des plugins seuls un `skill`, le reste un `module`. Les autres s'écrivent, dans `extensions["ai.altasystem.engine"].kind` (<ErrorRef id="chart.kind" />).

| Sorte | Ce qu'elle installe | Doit avoir | Ne doit pas avoir |
|---|---|---|---|
| `agent` | un agent | un agent | |
| `team` | plusieurs agents qui travaillent ensemble | deux agents ou plus | |
| `skill` | des compétences et des outils MCP, donnés à l'agent principal | un plugin | des agents, des services |
| `module` | une capacité autour des agents : automatisations, services | une automatisation ou une étape | |
| `package` | un outil autonome qu'un module utilise : une commande ou un serveur MCP | `package`, une preuve `installed` | des agents, des automatisations |
| `content` | des données pour une app ou plusieurs, et rien d'autre | l'extension d'une app | tout ce qui agit sur la machine (<ErrorRef id="chart.data-only" />) |
| `bundle` | plusieurs charts publiés, chacun comme sa propre instance, après un seul accord | `requires.charts` avec 2 à 12 entrées | tout contenu propre (<ErrorRef id="chart.bundle" />) |
| `system`, `runtime` | une couche d'Alta OS lui-même, et le programme qui fait tourner les agents ; réservé aux charts d'Alta | | |

Un `bundle` ne porte que la liste de ses membres, et ce qu'il demande, c'est ce qu'ils demandent : [Réunir un service entier en un bundle](/fr/charts/guides/bundle).

## Les règles du dossier

- **Le dossier porte le nom du chart.** Les chemins partent du dossier du chart et n'en sortent jamais (<ErrorRef id="chart.path" />).
- **Du JSON, sans commentaires.** Un champ que le format ne nomme pas est refusé, pour qu'une faute de frappe se voie (<ErrorRef id="chart.core" />).
- **Un texte est une chaîne, ou une chaîne par langue** : `{ "en": "At what time?", "fr": "À quelle heure ?" }`.
- **L'icône est `assets/icon.png`**, sans champ pour elle.
- **Limites de taille** : `chart.json` 256 Ko, un fichier texte 256 Ko, le chart entier 20 Mo (<ErrorRef id="chart.size" />).

Installer un chart de la communauté n'exécute aucun de ses fichiers. Ce qui tourne ensuite est sur le plan que le propriétaire lit d'abord : les serveurs MCP de ses plugins, à une version exacte, et les scripts d'un flow, listés fichier par fichier avec leur empreinte.

## Systèmes et ressources

`platforms` liste les systèmes où le chart marche (`macos`, `linux`, `windows`). Dans l'extension du moteur, `resources` demande des cœurs, de la mémoire, du disque ou un GPU. Ce sont des demandes, pas des limites : le moteur n'isole pas les processus.

La machine du propriétaire est mesurée, jamais devinée. Un chart ou un choix trop gros pour elle est affiché grisé, avec la raison ; une ressource qui n'a pas pu être mesurée n'est jamais refusée.

<!-- example: examples/chart-agent/morning-brief/chart.json#/extensions/ai.altasystem.engine/resources -->
```json [chart.json : extensions → ai.altasystem.engine → resources]
(drawn from the example)
```

<NextSteps :items="[
  { title: 'Questions', text: 'Ce que le propriétaire choisit, et comment un chart utilise la réponse.', link: '/fr/charts/concepts/values', kind: 'concept' },
  { title: 'Empaqueter un agent', text: 'Écrire ces champs pour un agent, depuis un dossier vide.', link: '/fr/charts/guides/agent', kind: 'guide' },
  { title: 'Chaque champ de chart.json', text: 'La référence des champs, générée.', link: '/fr/reference/standards/chart', kind: 'reference' },
]" />
