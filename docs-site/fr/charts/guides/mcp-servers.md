---
title: Donner un serveur MCP à tes agents
type: guide
description: "Déclare dans le chart les serveurs MCP qu'utilisent tes agents : l'installation branche chacun au runtime, demande sa clé à son étape, le prouve, et le retrait l'enlève."
---

# Donner un serveur MCP à tes agents

Un agent utilise les outils d'un serveur MCP comme n'importe quel outil Alta : `mcp.<serveur>.<outil>` dans ses `permissions.tools`. Déclare le serveur dans le `mcp` de ton chart, et l'installation le branche au runtime avec sa propre étape, comme toute partie : une carte, l'accord du propriétaire, une preuve. Retirer le chart l'enlève. Rien ne s'enregistre à la main.

## 1. Dis d'où vient le serveur

```json [chart.json]
"mcp": {
  "github": {
    "title": { "en": "GitHub issues and pull requests", "fr": "Les tickets et pull requests de GitHub" },
    "from": { "npm": "@modelcontextprotocol/server-github", "version": "2025.4.8" },
    "env": { "GITHUB_PERSONAL_ACCESS_TOKEN": "secret:token" },
    "secrets": {
      "token": {
        "label": { "en": "A GitHub token that can read issues", "fr": "Un jeton GitHub qui peut lire les tickets" },
        "hint": { "en": "github.com, Settings, Developer settings, fine-grained token.", "fr": "github.com, Settings, Developer settings, jeton à portée fine." }
      }
    },
    "tools": ["list_issues", "get_issue", "search_issues", "get_issue_comments"]
  }
}
```

`from` est l'un de :

| `from` | Ce que fait le runtime |
|---|---|
| `{ "npm": "<paquet>", "version": "1.2.3" }` | lance `npx -y <paquet>@1.2.3` sur la machine |
| `{ "pypi": "<projet>", "version": "1.2.3" }` | lance `uvx <projet>==1.2.3` sur la machine |
| `{ "url": "https://…" }` | se branche sur ce serveur en ligne (`"transport": "sse"` pour un ancien) |

La version est exacte : jamais une plage. Ton chart ne livre jamais le code du serveur et ne nomme jamais de programme.

## 2. Demande la clé, ne l'écris jamais

Une clé ou un jeton est un **secret** du serveur. Écris `"secret:<id>"` comme valeur entière d'une variable (`env`) ou d'un en-tête (`headers` ; `"Bearer secret:<id>"` marche aussi), et déclare-le dans `secrets` avec les mots que lit le propriétaire. Pour un serveur en ligne :

```json [chart.json]
"linear": {
  "from": { "url": "https://mcp.linear.app/mcp" },
  "headers": { "Authorization": "Bearer secret:key" },
  "secrets": { "key": { "label": { "en": "A Linear API key", "fr": "Une clé d'API Linear" } } }
}
```

À l'installation, l'étape du serveur le demande dans un champ mot de passe. Il va au serveur du propriétaire, puis au coffre à secrets du runtime : jamais dans le chart, une valeur, la config du runtime ou un journal. Une valeur que choisit le propriétaire et qui n'est pas secrète (une équipe, une région) est une valeur du chart, écrite `"$<valeur>"`.

## 3. Permets ses outils à tes agents

```json [chart.json]
"permissions": { "tools": { "allow": ["mcp.github.list_issues", "mcp.github.get_issue"], "deny": ["shell.run"] } }
```

Avec `tools` écrit sur le serveur, `alta lint` refuse un outil qu'il ne liste pas. Un serveur que nomment tes agents et qu'aucun `mcp` ne déclare est un avertissement : le propriétaire devrait l'enregistrer à la main.

## 4. Déclare ce qui va sur le réseau

Le téléchargement d'un paquet est un usage du réseau à l'installation (`registry.npmjs.org`, ou `pypi.org`), un serveur en ligne en est un au fonctionnement : ajoute les services dans `external`, avec le compte que demande le serveur et ce qui sort de la machine. L'étape d'accord les montre, avec une ligne par serveur MCP et les secrets qu'il demande.

## 5. Vérifie

```sh [Terminal]
alta lint ./issue-scout
alta template ./issue-scout
```

Le plan a l'étape `part-mcp-github` avant tes agents, prouvée par `mcp { "server": "github" }`. La partie générée lance `mcp.add` : ton chart liste la capacité `install`. L'exemple complet est `examples/chart-agent/issue-scout`.

<NextSteps :items="[
  { title: 'Déclarer ce qui va en ligne', text: 'Localité, services en ligne, comptes, ce qui sort de la machine.', link: '/fr/charts/guides/declare-services', kind: 'guide' },
  { title: 'alta.chart/0.1, serveurs MCP', text: 'Le champ mcp, ses règles, les secrets, le retrait.', link: '/reference/advanced/specs/alta-chart-0.1', kind: 'reference' },
]" />
