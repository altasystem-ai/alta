---
title: Installer des serveurs MCP
type: guide
description: "Déclarer les serveurs MCP des agents d'un chart : l'installation branche chacun au runtime, demande sa clé et le prouve ; le retrait l'enlève."
---

# Installer des serveurs MCP

À la fin de cette page, un chart d'agent déclare un serveur MCP, son agent peut appeler deux outils du serveur, `alta lint` accepte le chart, et le plan montre l'étape qui branche le serveur.

Un agent utilise les outils d'un serveur MCP comme n'importe quel autre outil : `mcp.<serveur>.<outil>` dans ses `permissions.tools`. Un serveur déclaré dans `mcp` s'installe comme toute partie : une carte de plan, l'accord du propriétaire, une preuve. Retirer le chart l'enlève. Rien ne s'enregistre à la main.

Le serveur est déjà dans un Agent Plugin, un dossier avec un `plugin.json` ? [Mettre le plugin dans le chart](/fr/marketplace/install-a-plugin#chart) à la place : ses serveurs et ses skills viennent ensemble.

<Prereqs time="15 minutes">

- Le [Démarrage rapide](/fr/start/quickstart) : `alta chart new`, `alta lint` et `alta template`.
- Alta OS n'est pas nécessaire : `alta lint` et `alta template` lisent le chart et n'installent rien.

</Prereqs>

<Steps>

<Step title="Créer un chart d'agent" id="new">

```sh [Terminal]
alta chart new issue-scout --kind agent
```

La commande écrit `issue-scout/chart.json`, un `README.md` et les deux fichiers de l'agent. Un chart complet construit ainsi est dans le dépôt, à `examples/chart-agent/issue-scout` : les blocs `mcp` et `external` ci-dessous en sont tirés.

</Step>

<Step title="Dire d'où vient le serveur" id="server">

Ajouter `mcp` dans `chart.json`, une entrée par serveur :

<!-- example: examples/chart-agent/issue-scout/chart.json#/mcp -->
```json [issue-scout/chart.json : mcp]
(drawn from the example)
```

`from` est l'un de :

| `from` | Ce que fait le runtime |
|---|---|
| `{ "npm": "<paquet>", "version": "1.2.3" }` | lance `npx -y --prefer-offline <paquet>@1.2.3` sur la machine ; l'installation télécharge le paquet, le serveur démarre donc sans réseau |
| `{ "pypi": "<projet>", "version": "1.2.3" }` | lance `uvx <projet>==1.2.3` sur la machine |
| `{ "url": "https://…" }` | se branche sur ce serveur en ligne (`"transport": "sse"` pour un ancien) |

La version est exacte : jamais une plage, jamais `latest` (<ErrorRef id="chart.mcp" />). Un chart ne livre jamais le code du serveur et ne nomme jamais de programme à lancer. `tools` liste ce que donne le serveur : une fois écrit, un agent ne peut nommer que ces outils.

```sh [Terminal]
alta lint issue-scout
```

La première ligne commence par `FAIL` : <ErrorRef id="external.undeclared" /> sur `mcp.github.from`. Télécharger le paquet est un usage du réseau à l'installation, et aucun service ne le couvre encore.

</Step>

<Step title="Déclarer ce qui va sur le réseau" id="network">

Ajouter `external`, avec un service par usage du réseau : le registre d'où vient le paquet, à l'installation, et l'API qu'appelle le serveur, au fonctionnement, avec le compte qu'elle demande et ce qui sort de la machine.

<!-- example: examples/chart-agent/issue-scout/chart.json#/external -->
```json [issue-scout/chart.json : external]
(drawn from the example)
```

L'agent ne marche pas sans GitHub : changer `"locality"` de `"local-first"` à `"cloud"`. Puis vérifier de nouveau :

```sh [Terminal]
alta lint issue-scout
```

La première ligne commence par `ok` et la dernière compte `0 errors`. Si `local-first` reste en place, lint répond <ErrorRef id="chart.locality-first" /> : un service est requis au fonctionnement.

</Step>

<Step title="Permettre ses outils à l'agent" id="tools">

Dans les `permissions.tools` de l'agent, remplacer la liste `allow` par les outils du serveur que l'agent peut appeler. Laisser `deny` tel quel :

```json [issue-scout/chart.json : agents[0].permissions.tools]
"allow": ["mcp.github.list_issues", "mcp.github.get_issue"]
```

```sh [Terminal]
alta lint issue-scout
```

Toujours `ok`. Un outil que le serveur ne liste pas dans `tools` est une erreur. Un serveur qu'aucun `mcp` ne déclare est un avertissement : le propriétaire devrait l'enregistrer à la main (<ErrorRef id="chart.mcp-tool" />).

</Step>

<Step title="Lire le plan" id="plan">

```sh [Terminal]
alta template issue-scout
```

Rien n'est installé. Quatre sections du plan montrent le serveur :

| Section | Ce qu'il faut regarder |
|---|---|
| `risk:` | `Risk: high` : un serveur venu d'un registre de paquets lance son code sur la machine. Un serveur en ligne compte pour `medium` |
| `network:` | `npm`, avec les mots `Only to install.`, et `GitHub`, avec ce qui sort de la machine |
| `parts:` | la partie générée `mcp-github`, qui lance `mcp.add` avant `agent` et s'annule par `mcp.remove` |
| `proofs:` | `mcp`, listée en premier |

La partie lance `mcp.add`, dont la capacité est `install` : le squelette la liste déjà. Après l'installation, le serveur est relu toutes les heures, et une panne propose de refaire son étape.

`alta template issue-scout --consent` affiche le texte de l'étape d'accord. Il compte `1 MCP server` et a une ligne par serveur, avec où il tourne, d'où il vient et ce qu'il demande.

</Step>

</Steps>

## La clé est demandée, jamais écrite {#secrets}

Une clé ou un jeton est un **secret** du serveur. Écrire `"secret:<id>"` comme valeur entière d'une variable (`env`) ou d'un en-tête (`headers` ; `"Bearer secret:<id>"` marche aussi), et le déclarer dans `secrets` avec les mots que lit le propriétaire. Pour un serveur en ligne :

```json [chart.json : mcp, un serveur en ligne]
"linear": {
  "from": { "url": "https://mcp.linear.app/mcp" },
  "headers": { "Authorization": "Bearer secret:key" },
  "secrets": { "key": { "label": { "en": "A Linear API key", "fr": "Une clé d'API Linear" } } }
}
```

À l'installation, l'étape du serveur demande le secret dans un champ mot de passe. Il va au serveur du propriétaire, puis au coffre à secrets du runtime : jamais dans le chart, une valeur, la config du runtime ou un journal. Le retrait enlève les secrets que le serveur du chart a écrits.

Une valeur que choisit le propriétaire et qui n'est pas secrète (une équipe, une région) est une valeur du chart, écrite `"$<valeur>"`. Un serveur en ligne prend des `headers`, pas d'`env`, et son hôte est un service de la phase `run`.

## Si alta lint refuse le chart

`alta lint issue-scout --json` donne le message complet du validateur pour chaque problème, avec les hôtes à déclarer.

| Règle | Ce qu'elle a trouvé | Correction |
|---|---|---|
| <ErrorRef id="external.undeclared" /> | un paquet à télécharger ou un serveur en ligne, et aucun service pour lui | un service avec `registry.npmjs.org` (npm) ou `pypi.org` et `files.pythonhosted.org` (PyPI) dans la phase `install` ; l'hôte du serveur dans la phase `run` |
| <ErrorRef id="chart.locality-first" /> | `local-first`, et un service est requis au fonctionnement | `"locality": "cloud"`, ou `"required": false` sur le service |
| <ErrorRef id="chart.mcp" /> | une version qui n'est pas exacte, ou une adresse qui n'est pas en `https` | épingler la version ; écrire une adresse `https` |
| <ErrorRef id="chart.mcp-secret" /> | une clé écrite dans le chart, un `secret:<id>` que `secrets` ne déclare pas, ou un secret jamais utilisé | le déclarer dans `secrets` et écrire `"secret:<id>"` là où il va |
| <ErrorRef id="chart.mcp-tool" /> | un agent nomme un outil que le serveur ne liste pas | l'ajouter aux `tools` du serveur, ou l'enlever de `allow` |
| <ErrorRef id="chart.capabilities" /> | `capabilities` ne liste pas `install` | ajouter `install` |

<NextSteps :items="[
  { title: 'Faire un chart de connexion', text: 'Un module qui relie un outil ou un compte aux agents.', link: '/fr/charts/guides/connector', kind: 'guide' },
  { title: 'Déclarer les services en ligne', text: 'Localité, services en ligne, comptes, ce qui sort de la machine.', link: '/fr/charts/guides/declare-services', kind: 'guide' },
  { title: 'alta.chart/0.1, serveurs MCP', text: 'Le champ mcp, ses règles, les secrets, le retrait.', link: '/reference/advanced/specs/alta-chart-0.1', kind: 'reference' },
]" />
