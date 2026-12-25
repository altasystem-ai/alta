---
title: Faire un chart de connexion
type: guide
description: "Construire un module qui relie seulement la machine à un canal, une source ou un compte, et le dire avec connects : les connexions de la machine le listent."
---

# Faire un chart de connexion

À la fin de cette page, un chart module relie un espace à un suivi de tickets par un serveur MCP en ligne, le dit avec `connects`, et passe `alta lint`.

Certains charts ajoutent une capacité : un agent, une équipe, un résumé du matin. D'autres relient seulement la machine à quelque chose du propriétaire, comme un suivi de tickets, une boîte mail, une tablette ou une voix, et les autres charts s'en servent.

Un chart dit qu'il est de la seconde sorte avec un champ, `connects`. Un store le laisse alors hors de ses cartes, et les connexions de la machine le listent avec ce qui s'en sert.

<Prereqs time="15 minutes">

- Le [Démarrage rapide](/fr/start/quickstart) : `alta chart new`, `alta lint` et `alta template`.
- [Installer des serveurs MCP](/fr/charts/guides/mcp-servers) : la connexion de cette page est un serveur MCP en ligne.
- [Les espaces](/fr/charts/guides/spaces) : un chart de connexion s'installe une fois par machine ou une fois par espace.

</Prereqs>

<Steps>

<Step title="Dire ce qu'il relie" id="connects">

```sh [Terminal]
alta chart new tracker-link --kind module
```

Ce qu'un store dit d'un chart va dans son extension, `ai.altasystem.store`. Y ajouter `connects`, dans `tracker-link/chart.json`. Seul un chart sans agent à lui peut le dire. Son `kind` dit où les connexions de la machine le listent :

| `kind` | Ce que c'est | `directions` |
|---|---|---|
| `channel` | là où le propriétaire écrit aux agents : ils lisent les messages qui leur sont envoyés et y répondent | à ne pas mettre |
| `source` | ce que les agents lisent du propriétaire, là où ils envoient des fichiers | `read`, `send` : l'un ou les deux |
| `account` | un service en ligne où le propriétaire se connecte, comme une voix ou une transcription | aucune : ne pas l'écrire |
| `machine` | une partie de la machine, ce qui y tourne, comme une voix locale ou une transcription locale | aucune : ne pas l'écrire |

<!-- example: examples/chart-module/connector/chart.json#/extensions/ai.altasystem.store/connects -->
```json [tracker-link/chart.json : extensions → ai.altasystem.store → connects]
(drawn from the example)
```

Un canal, un compte ou une partie de la machine dit seulement son type : `"connects": { "kind": "account" }`.

```sh [Terminal]
alta lint tracker-link
```

La première ligne commence par `ok`. Un type hors de la liste, une source sans direction, une direction écrite deux fois, ou toute direction sur un autre type est refusé (<ErrorRef id="chart.connects" />).

</Step>

<Step title="Le relier une fois" id="connect">

La connexion elle-même est faite d'étapes, de connexions de compte et de preuves. Le squelette livre une automatisation quotidienne, qui est une capacité à elle : enlever `questions`, `automations` et le fichier `daily.md`.

La suite va dans l'extension du moteur, `ai.altasystem.engine` : ajouter `"requires": ["ai.altasystem.engine"]` à la racine du fichier, puis `space`, `plugins`, `parts` et `proofs` dans l'extension. Ici, la connexion est un [Agent Plugin](/fr/marketplace/install-a-plugin) avec un serveur MCP en ligne, partagé par l'espace, sa clé demandée une fois et gardée dans le coffre à secrets du runtime.

<!-- example: examples/chart-module/connector/chart.json#/extensions/ai.altasystem.engine/space -->
```json [tracker-link/chart.json : extensions → ai.altasystem.engine → space]
(drawn from the example)
```

<!-- example: examples/chart-module/connector/chart.json#/extensions/ai.altasystem.engine/plugins -->
```json [tracker-link/chart.json : extensions → ai.altasystem.engine → plugins]
(drawn from the example)
```

Le plugin est un dossier du chart, `plugins/issue-tracker/`, avec deux fichiers :

<!-- example: examples/chart-module/connector/plugins/issue-tracker/mcp.json -->
```json [tracker-link/plugins/issue-tracker/mcp.json]
(drawn from the example)
```

<!-- example: examples/chart-module/connector/plugins/issue-tracker/plugin.json -->
```json [tracker-link/plugins/issue-tracker/plugin.json]
(drawn from the example)
```

Un chart sans agent ni automatisation a une partie à lui : ici, celle qui branche le serveur.

<!-- example: examples/chart-module/connector/chart.json#/extensions/ai.altasystem.engine/parts -->
```json [tracker-link/chart.json : extensions → ai.altasystem.engine → parts]
(drawn from the example)
```

<!-- example: examples/chart-module/connector/chart.json#/extensions/ai.altasystem.engine/proofs -->
```json [tracker-link/chart.json : extensions → ai.altasystem.engine → proofs]
(drawn from the example)
```

`"share": "space"` sur le plugin enregistre ses serveurs une fois par espace, et seul un chart de portée espace peut le dire (<ErrorRef id="chart.space-cross" />). `connects` n'élargit rien : le plan, l'accord et le risque viennent de ces seuls champs.

</Step>

<Step title="Déclarer ce qui va sur le réseau" id="network">

Un serveur en ligne est un usage du réseau au fonctionnement : Alta déclare d'office l'adresse du serveur, en mots généraux. Pour dire quel compte il demande et ce qui sort de la machine, ajouter son service dans `external` avec l'id `plugin-<serveur>`, qui prend la place de celui qui est généré :

<!-- example: examples/chart-module/connector/chart.json#/extensions/ai.altasystem.engine/external -->
```json [tracker-link/chart.json : extensions → ai.altasystem.engine → external]
(drawn from the example)
```

```sh [Terminal]
alta lint tracker-link
```

La première ligne commence par `ok` et la dernière compte `0 errors`. Le chart n'a pas à dire qu'il marche en ligne : c'est déduit du serveur.

</Step>

<Step title="Lire le plan" id="check">

```sh [Terminal]
alta template tracker-link
```

Rien n'est installé. Le plan a une partie, `mcp-tracker`, qui lance `mcp.add` et s'annule par `mcp.remove`, et une preuve, `mcp`. Son risque est `medium` : les agents envoient leurs appels d'outils à un serveur en ligne. `network:` nomme le service, avec le compte qu'il demande et ce qui sort de la machine.

</Step>

<Step title="S'en servir depuis un autre chart" id="use">

Un chart qui lit le suivi demande le chart de connexion dans `requires.charts`, et nomme le serveur partagé dans `space.uses`, tous deux dans l'extension du moteur :

```json [chart.json du chart qui s'en sert : extensions → ai.altasystem.engine]
"requires": { "charts": [{ "id": "alta-os", "version": ">=0.1.0 <1.0.0" }, { "id": "tracker-link", "version": ">=0.1.0" }] },
"space": { "uses": ["mcp:tracker"] }
```

Ses agents peuvent alors avoir `mcp.tracker.<outil>` dans leurs `tools`. Sans `space.uses`, lint avertit que le propriétaire devrait enregistrer le serveur à la main (<ErrorRef id="chart.mcp-tool" />).

La ligne du catalogue de ce chart liste le chart de connexion dans `uses`, avec `connected` quand il est installé sur la machine : un store le montre sur la ligne « Utilise » de la carte.

</Step>

</Steps>

## Pièges

| À faire | À éviter |
|---|---|
| `connects` sur un module qui relie seulement quelque chose | `connects` sur un chart qui ajoute une capacité à lui : un store ne le listerait plus |
| Les directions qui servent vraiment | `send` sur une source que les agents lisent seulement |
| `requires.charts` dans chaque chart qui s'en sert | Un chart de connexion que le propriétaire doit trouver dans un store : ce n'est jamais une carte |

Un chart de connexion complet est dans le dépôt, à `examples/chart-module/connector` : les blocs de cette page en sont tirés.

<NextSteps :items="[
  { title: 'Installer des serveurs MCP', text: 'Les serveurs qu’un chart donne à ses agents.', link: '/fr/charts/guides/mcp-servers', kind: 'guide' },
  { title: 'Installer un agent dans un espace', text: 'Un chart par espace, et ce que l’espace partage.', link: '/fr/charts/guides/spaces', kind: 'guide' },
  { title: 'Référence des Agent Charts', text: 'Chaque champ d’un chart.', link: '/fr/charts/reference', kind: 'reference' },
]" />
