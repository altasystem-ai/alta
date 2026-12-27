---
title: Installer un plugin
type: guide
description: "Installer un Agent Plugin, ses skills et ses serveurs MCP, depuis un dossier ou une adresse Git, pour l'agent de son choix, ou dans un chart."
---

# Installer un plugin

Un [Agent Plugin](https://agent-plugins.org) est un dossier qui donne à un agent des skills et des serveurs MCP, dans un format ouvert que plusieurs logiciels lisent. À la fin de cette page, un plugin s'installe pour l'agent principal ou un autre, et se met dans un chart.

```sh [Terminal]
alta install ./people
```

`alta install` voit le `plugin.json` du dossier, range avec les charts locaux un chart fait pour le plugin, et affiche le plan de ce chart. Rien n'est encore donné à un agent.

> **Alpha.** Alta lit les Agent Plugins 1.0.0 et 1.1.0. La façon de les installer peut encore changer.

<Prereqs time="5 minutes">

- La commande `alta` : [installer la CLI](/fr/start/install).
- Alta OS en marche sur la machine : `alta install` passe par son serveur ([Installer un chart sur un Mac](/fr/start/first-install)).
- Un plugin : un dossier avec un `plugin.json` à sa racine, sur la machine ou dans un dépôt Git.

</Prereqs>

<Steps>

<Step title="Lire le plan" id="plan">

Donner un dossier, ou l'adresse `https` d'un dépôt Git :

```sh [Terminal]
alta install https://git.example.org/someone/people
```

L'adresse est un exemple. Un plugin qui vient d'une adresse Git est gardé à un commit, avec l'empreinte de ses fichiers.

Lire d'abord le risque et le réseau : ils disent quels programmes tournent sur la machine, à quelle version, et quelles adresses l'agent joint.

</Step>

<Step title="Choisir l'agent" id="agent">

L'agent principal reçoit le plugin. Pour le donner à un autre agent de la machine, le nommer :

```sh [Terminal]
alta install ./people --agent support--triage
```

C'est l'agent `triage` de l'espace `support` ; dans l'espace `default`, son nom est `triage` seul. Avec un nom absent de la machine, la commande liste ceux qui y sont.

Cet agent garde ses textes, son modèle et ce que son chart refuse. Il gagne les skills, et les outils des serveurs du plugin.

</Step>

<Step title="L'installer" id="install">

Lancer la même commande avec `--yes` :

```sh [Terminal]
alta install ./people --yes
```

Les skills sont donnés à l'agent, chaque serveur MCP est branché au runtime et ses outils sont permis à cet agent. L'agent principal, qu'aucun chart ne limite, atteint aussi les serveurs. Chaque partie est ensuite prouvée, comme pour [tout chart](/fr/charts/concepts/proofs).

</Step>

</Steps>

## Ce qui est repris {#taken}

| Dans le plugin | Ce que fait Alta |
|---|---|
| `plugin.json` | lit son nom, sa version, sa description, son auteur et sa licence |
| `skills/<nom>/SKILL.md` | donne le skill à l'agent, avec les fichiers à côté |
| `mcp.json` | branche ses serveurs : `stdio`, `streamable-http`, `sse` |
| `assets/icon.png` | lit son icône |
| `hooks.json` | l'ignore : les hooks ne sont pas lancés |
| `.claude-plugin`, `.codex-plugin`, `agents/`, `commands/` et semblables | les ignore : chacun est pour un autre logiciel |

Une erreur n'écarte que sa propre partie : un skill sans description est écarté, et les autres skills sont installés. Une erreur dans `plugin.json` refuse le plugin entier.

Un plugin fait pour un seul logiciel, sans `plugin.json` à sa racine, est d'un autre format : il n'est pas installé.

## Ce qui est refusé, et pourquoi {#refused}

Lire un plugin ne lance rien. Ce qu'il lancerait décide :

| Le plugin apporte | Résultat | Risque |
|---|---|---|
| des skills de texte seulement | installé | faible |
| un serveur MCP à une adresse `https` | installé, l'adresse est montrée | moyen |
| un serveur MCP depuis un paquet de npm ou de PyPI (`npx`, `uvx`) | installé, à une version exacte | élevé |
| un programme à lui | refusé, sauf si son éditeur est vérifié | critique |

Un programme à lui est, par exemple, un script dans un skill, un fichier du plugin utilisé comme serveur, une commande autre que `npx` ou `uvx`, ou une variable comme `PATH` qui change la façon dont les programmes sont trouvés.

La raison : un paquet publié est gardé par un registre, à une version qui ne bouge pas. Un script dans un dossier n'a ni l'un ni l'autre, et personne ne l'a relu. Le plugin entier est refusé, car ses autres skills peuvent avoir besoin de ce script. Le refus nomme chaque programme.

Un éditeur est vérifié quand un dépôt de charts le liste comme `official` ou `verified` : voir [Badges](/fr/marketplace/badges).

## Les versions sont fixées {#versions}

Beaucoup de plugins écrivent `npx -y some-server`, sans version : un autre programme pourrait tourner demain. Alta demande à npm ou à PyPI quelle est cette version aujourd'hui, la montre et la garde. Le serveur tourne à cette version jusqu'à l'installation d'une nouvelle. Seul le nom du paquet est envoyé. Quand la version est introuvable, rien n'est installé.

## Ce qui est demandé {#asks}

Alta demande les clés et les réglages qu'un plugin laisse ouverts : une variable ou un en-tête écrit `${NAME}`, ou une variable que l'auteur déclare. Une clé va dans le coffre du runtime, jamais dans un fichier d'Alta. Le libellé montré est celui que l'auteur a écrit, sinon le nom de la variable.

## Le retirer {#remove}

Un plugin est installé comme un chart, et se retire de même. L'id du chart est le nom écrit dans `plugin.json`, ou `plugin-<nom>` quand un chart ne peut pas porter ce nom. `alta status` le liste.

```sh [Terminal]
alta uninstall people --yes
```

L'agent perd les skills, et les serveurs sont débranchés. Pour donner le plugin à un autre agent, le retirer, puis l'installer de nouveau avec `--agent`. Un chart dont un agent a un plugin se retire après ce plugin. Ce qu'un serveur a écrit dans son dossier de données, sous `~/.local/share/alta/plugins/`, reste sur le disque.

## Mettre un plugin dans un chart {#chart}

Un chart donne des plugins à ses propres agents. Copier le plugin, sans le changer, dans `plugins/<nom>/` : il est trouvé du seul fait d'être là. `chart.json` ne le nomme que pour ajouter quelque chose, comme la version d'un paquet. Un exemple complet est dans le dépôt, à `examples/chart-agent/people-notes` :

<!-- example: examples/chart-agent/people-notes/chart.json#/plugins -->
```json [chart.json : plugins]
(drawn from the example)
```

`versions` donne la version exacte de chaque paquet que le plugin laisse ouvert. Les autres champs sont facultatifs :

| Champ | Dit |
|---|---|
| `from` | où le plugin a été pris : `git`, `commit`, `path`, et `sha256`, l'empreinte de ses fichiers |
| `versions` | la version de chaque paquet laissé ouvert : `npm:<paquet>` ou `pypi:<projet>` |
| `names` | un autre nom ici pour un skill ou un serveur : `{ "servers": { "memory": "people-memory" } }` |
| `asks` | les mots pour demander une variable, quand l'auteur ne les a pas écrits |
| `when` | ne donner le plugin que si une [question](/fr/charts/concepts/values) a cette réponse : `{ "notes": true }` |

Dans un espace, les serveurs d'un plugin peuvent être enregistrés une fois pour tous les charts : [Partager un serveur](/fr/charts/guides/spaces#share).

Chaque agent du chart reçoit les skills et tous les outils des serveurs. Pour ne donner un plugin qu'à certains agents, le lister dans leurs `plugins` : `"plugins": ["people"]`. Pour ne donner que certains outils d'un serveur, les nommer dans les `tools` de l'agent (`mcp.<serveur>.<outil>`) : il reçoit ceux-là et aucun autre. Un outil dans `deny` reste refusé. Un chart sans agent donne ses plugins à l'agent principal.

```sh [Terminal]
alta lint people-notes
```

`alta lint` vérifie le plugin avec le chart :

| Règle | Ce qu'elle a trouvé |
|---|---|
| <ErrorRef id="chart.plugin" /> | le dossier manque ou n'est pas un plugin, ou aucun agent ne le reçoit |
| <ErrorRef id="chart.plugin-version" /> | la version d'un paquet est laissée ouverte |
| <ErrorRef id="chart.plugin-refused" /> | le plugin apporte un programme à lui |
| <ErrorRef id="chart.plugin-from" /> | les fichiers ne sont pas ceux de l'empreinte de `from` |
| <ErrorRef id="chart.plugin-left" /> | une partie du plugin est écartée (un avertissement) |

## Deux plugins avec les mêmes noms {#names}

Dans un chart, deux plugins peuvent avoir chacun un skill `search` ou un serveur `memory`. Les deux marchent : le premier garde son nom, le second devient `<plugin>-<nom>`, comme `people-memory`. Rien ne change dans les fichiers des plugins.

Installé seul, un plugin fait de même : un skill ou un serveur dont le nom est déjà pris par un autre chart devient `<chart>-<nom>`.

<NextSteps :items="[
  { title: 'Publier un plugin', text: 'En écrire un qui s’installe ici et dans les autres logiciels qui lisent le format.', link: '/fr/marketplace/publish-a-plugin', kind: 'guide' },
  { title: 'Installer des serveurs MCP', text: 'Écrire un plugin avec un serveur, sa clé et ses outils, dans un chart.', link: '/fr/charts/guides/mcp-servers', kind: 'guide' },
  { title: 'alta-plugin 0.1', text: 'Ce qu’Alta lit d’un plugin, champ par champ.', link: '/reference/advanced/specs/alta-plugin-0.1', kind: 'reference' },
]" />
