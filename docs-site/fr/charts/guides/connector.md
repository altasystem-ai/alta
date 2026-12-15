---
title: Faire un chart de connexion
type: guide
description: "Dis avec connects que ton module relie la machine à un canal, une source ou un compte, pour qu'une boutique le laisse de côté et que les connexions de la machine le listent."
---

# Faire un chart de connexion

Certains charts ajoutent une capacité : un agent, une équipe, un résumé du matin. D'autres relient seulement la machine à quelque chose du propriétaire, comme un suivi de tickets, une boîte mail, une tablette ou une voix sur la machine, et les autres charts s'en servent. Ton chart dit qu'il est de la seconde sorte avec un champ, `connects`. Une boutique le laisse alors hors de ses cartes, et les connexions de la machine le listent avec ce qui s'en sert.

<Prereqs time="10 minutes">

- Un chart module avec des parties : le module de [Empaqueter un module](/fr/charts/guides/module), ou le serveur de [Installer des serveurs MCP](/fr/charts/guides/mcp-servers).
- [Les espaces](/fr/charts/guides/spaces) : un chart de connexion s'installe une fois par machine ou une fois par espace.

</Prereqs>

<Steps>

<Step title="Dire ce qu'il relie" id="connects">

Ajoute `connects` au premier niveau d'un chart de type `module`. Son `kind` dit où les connexions de la machine le listent :

| `kind` | Ce que c'est | `directions` |
|---|---|---|
| `channel` | là où les agents parlent avec le propriétaire, ou les messages qu'ils lisent | `talk`, `read` : l'un ou les deux |
| `source` | ce que les agents lisent du propriétaire, là où ils envoient des fichiers | `read`, `send` : l'un ou les deux |
| `account` | ce avec quoi les agents travaillent, comme une voix ou une transcription | aucune : ne l'écris pas |

```json [chart.json : connects]
"connects": { "kind": "source", "directions": ["read"] }
```

Un compte dit seulement son type : `"connects": { "kind": "account" }`.

</Step>

<Step title="Le relier une fois" id="connect">

La connexion elle-même, ce sont les parties, les connexions de compte et les preuves du chart, inchangées. Ici, un serveur MCP en ligne partagé par l'espace, sa clé demandée une fois et gardée dans le coffre à secrets du runtime :

```json [chart.json : mcp, parts]
"space": { "scope": "space" },
"mcp": {
  "tracker": {
    "from": { "url": "https://mcp.linear.app/mcp" },
    "headers": { "Authorization": "Bearer secret:key" },
    "secrets": { "key": { "label": { "en": "An API key that can read issues", "fr": "Une clé d'API qui peut lire les tickets" } } },
    "tools": ["list_issues", "get_issue", "search_issues"],
    "share": "space"
  }
},
"parts": [{ "id": "mcp-tracker", "do": "mcp.add", "args": { "server": "tracker" }, "undo": "auto", "proof": [{ "type": "mcp", "server": "tracker" }] }]
```

`connects` n'élargit rien : le plan, l'accord et le risque viennent de ces seuls champs.

</Step>

<Step title="S'en servir depuis un autre chart" id="use">

Un chart qui lit le suivi demande le chart de connexion, et nomme le serveur partagé :

```json [chart.json du chart qui s'en sert]
"requires": { "charts": [{ "id": "alta-os", "version": ">=0.5.0" }, { "id": "connector", "version": ">=0.1.0" }] },
"space": { "uses": ["mcp:tracker"] }
```

Sa ligne du catalogue liste alors le chart de connexion dans `uses`, avec `connected` quand il est installé sur la machine : une boutique le montre sur la ligne « Utilise » de la carte.

</Step>

<Step title="Le vérifier" id="check">

```sh [Terminal]
alta lint examples/chart-module/connector
```

`chart.connects` refuse un type hors de la liste, un canal ou une source sans direction, une direction que son type n'a pas, toute direction sur un compte, et `connects` sur un chart qui n'est pas un module ou qui s'installe par projet.

</Step>

</Steps>

## Pièges

| À faire | À éviter |
|---|---|
| `connects` sur un module qui relie seulement quelque chose | `connects` sur un chart qui ajoute une capacité à lui : il quitterait la boutique |
| Les directions dont on se sert vraiment | `send` sur une source que les agents lisent seulement |
| `requires.charts` dans chaque chart qui s'en sert | Un chart de connexion que le propriétaire doit trouver dans une boutique : ce n'est jamais une carte |

L'exemple complet est `examples/chart-module/connector/chart.json`.

<NextSteps :items="[
  { title: 'Installer des serveurs MCP', text: 'Les serveurs qu’un chart donne à ses agents.', link: '/fr/charts/guides/mcp-servers', kind: 'guide' },
  { title: 'Installer un agent dans un espace', text: 'Un chart par espace, et ce que l’espace partage.', link: '/fr/charts/guides/spaces', kind: 'guide' },
  { title: 'Référence des charts', text: 'Chaque champ d’un chart.', link: '/fr/charts/reference', kind: 'reference' },
]" />
