---
title: Publier un plugin
type: guide
description: "Écrire un Agent Plugin qui s'installe dans Alta et dans les autres logiciels qui lisent le format : fichiers, clés, données, vérification, dépôt."
---

# Publier un plugin

À la fin de cette page, un dépôt Git contient un [Agent Plugin](https://agent-plugins.org) avec un skill et un serveur MCP. Les mêmes fichiers s'installent dans Alta et dans les autres logiciels qui lisent le format.

Un plugin porte des skills et des serveurs MCP, rien de plus. Pour un agent, un horaire, une connexion ou une réparation, écrire [un chart](/fr/charts/) : un chart peut contenir le plugin.

```text [Les fichiers]
people/
  plugin.json
  mcp.json
  skills/
    note-a-person/
      SKILL.md
```

Ce plugin est dans le dépôt, à `examples/chart-agent/people-notes/plugins/people` : les fichiers ci-dessous en sont tirés.

<Steps>

<Step title="Décrire le plugin" id="manifest">

`plugin.json` est à la racine du dossier :

<!-- example: examples/chart-agent/people-notes/plugins/people/plugin.json -->
```json [people/plugin.json]
(drawn from the example)
```

- **`$schema`** donne la version du format. Écrire `1.0.0` : Alta lit aussi `1.1.0`, mais pas tous les logiciels.
- **`name`** est en minuscules et chiffres, avec `-` ou `.` à l'intérieur, 64 caractères au plus.
- **`version`** a trois nombres, comme `1.0.0`. Alta compte toute autre forme comme `0.0.0`.

Ne pas ajouter de champ que le format n'a pas : Alta l'écarte, et un autre logiciel peut refuser le fichier.

</Step>

<Step title="Écrire un skill" id="skill">

Un dossier par skill, juste sous `skills/` :

<!-- example: examples/chart-agent/people-notes/plugins/people/skills/note-a-person/SKILL.md -->
```md [people/skills/note-a-person/SKILL.md]
(drawn from the example)
```

`name` est le nom du dossier. `description` est obligatoire : l'agent la lit pour choisir le skill.

</Step>

<Step title="Ajouter un serveur MCP" id="mcp">

`mcp.json` est à la racine, dans la même version du format que `plugin.json` :

<!-- example: examples/chart-agent/people-notes/plugins/people/mcp.json -->
```json [people/mcp.json]
(drawn from the example)
```

`type` est toujours écrit : `stdio` pour un programme, `streamable-http` ou `sse` pour une adresse. Un serveur en ligne a une `url` en `https`, et des `headers` s'il en a besoin.

**Écrire dans `${PLUGIN_DATA}` ce que le serveur garde.** C'est un dossier propre au plugin, conservé d'une version à l'autre. Alta le crée avant le démarrage du serveur.

**Écrire une version** quand c'est possible : `@modelcontextprotocol/server-memory@2.2.4`. Sans version, Alta fixe celle du jour de l'installation. Une plage, comme `^2.0.0`, compte comme un programme propre au plugin.

</Step>

<Step title="Le vérifier dans un chart" id="check">

`alta lint` vérifie un chart, pas le dossier d'un plugin seul. Créer un chart d'agent, et y copier le plugin :

```sh [Terminal]
alta chart new plugin-try --kind agent
mkdir plugin-try/plugins
cp -R people plugin-try/plugins/people
```

Dans `plugin-try/chart.json`, déclarer le plugin, avec la version de chaque paquet qu'il laisse ouvert :

<!-- example: examples/chart-agent/people-notes/chart.json#/plugins -->
```json [plugin-try/chart.json : plugins]
(drawn from the example)
```

Ajouter `"plugins": ["people"]` à l'agent dans `agents`, puis :

```sh [Terminal]
alta lint plugin-try
```

La première ligne commence par `ok`. Un avertissement est attendu, <ErrorRef id="chart.source-placeholder" /> : le chart d'essai n'a pas encore de source. <ErrorRef id="chart.plugin-refused" /> ou <ErrorRef id="chart.plugin-left" /> concerne le plugin : `alta lint plugin-try --json` donne la phrase entière, avec le skill ou le serveur en cause.

</Step>

<Step title="Publier le dépôt" id="publish">

Pousser le dossier dans un dépôt Git public, avec `plugin.json` à sa racine :

```sh [Terminal]
cd people
git init
git add .
git commit -m "people 1.0.0"
git remote add origin https://git.example.org/someone/people
git push -u origin HEAD
```

Remplacer l'adresse par la bonne. Chacun peut maintenant lire le plan du plugin, puis l'installer :

```sh [Terminal]
alta install https://git.example.org/someone/people
```

Pour une nouvelle version, monter `version` dans `plugin.json` et pousser. Un plugin installé reste à son commit jusqu'à ce que son propriétaire installe la nouvelle.

</Step>

</Steps>

## Demander une clé {#asks}

Ne jamais écrire une clé dans le plugin. Laisser la valeur ouverte, sous la forme `${NAME}` :

```json [mcp.json : mcpServers]
"search": {
  "type": "stdio",
  "command": "npx",
  "args": ["-y", "@someone/search-server@1.4.0"],
  "env": { "SEARCH_API_KEY": "${SEARCH_API_KEY}" }
}
```

Dans un en-tête, `"Bearer ${SEARCH_API_KEY}"` marche aussi. Alta demande alors la clé à l'installation, sous le nom de la variable. Pour lui donner un libellé et dire où la trouver, ajouter `asks` à `plugin.json` :

```json [plugin.json]
"extensions": {
  "ai.altasystem": {
    "asks": {
      "SEARCH_API_KEY": {
        "label": { "en": "A key of the search service", "fr": "Une clé du service de recherche" },
        "hint": { "en": "Made on the page API keys", "fr": "À créer sur la page des clés d'API" },
        "secret": true
      }
    }
  }
}
```

| Champ | Dit |
|---|---|
| `label` | ce qu'il faut donner, en anglais et en français ; obligatoire |
| `hint` | où le trouver, dans les deux langues |
| `secret` | `true` pour une clé : elle va dans le coffre du runtime. Sans lui, Alta lit le nom (`KEY`, `TOKEN`, `SECRET`…) |
| `optional` | `true` pour un réglage qui peut rester vide : la variable n'est alors pas fixée |
| `server` | le serveur qui prend la variable, quand le plugin en a plusieurs et qu'aucun ne la nomme |

Le nom d'une variable est en majuscules. `extensions` fait partie du format : chaque logiciel lit son entrée et laisse les autres. Une variable déclarée seulement ici n'est demandée que par Alta : la nommer aussi dans `mcp.json` quand les autres logiciels en ont besoin.

## Rester installable sans éditeur vérifié {#installable}

Alta refuse un plugin qui apporte un programme à lui, sauf si son éditeur est vérifié. Ces trois sortes de parties sont toujours acceptées :

| Faire | Éviter |
|---|---|
| Des skills de texte : Markdown, JSON, YAML, CSV, images, PDF | Un script dans un skill (`.py`, `.sh`, `.js`), ou un texte qui commence par `#!` |
| Un serveur publié sur npm ou PyPI, lancé avec `npx` ou `uvx` | Un serveur lancé depuis un fichier du plugin (`./server.js`, `${PLUGIN_ROOT}`), ou avec `node`, `python` ou `docker` |
| Un serveur en ligne, en `https` | Une adresse en `http`, sauf sur la machine elle-même |

Un skill a besoin d'un script ? Publier le script comme serveur MCP sur npm ou PyPI, et laisser le skill nommer ses outils.

Alta ne lance pas les hooks. Ne rien garder d'essentiel dans `hooks.json`.

<NextSteps :items="[
  { title: 'Installer un plugin', text: 'Ce qui est repris, ce qui est demandé, et comment mettre un plugin dans un chart.', link: '/fr/marketplace/install-a-plugin', kind: 'guide' },
  { title: 'Publier un chart', text: 'Un agent avec ses plugins, listé dans le store.', link: '/fr/marketplace/publish', kind: 'guide' },
  { title: 'alta-plugin 0.1', text: 'Ce qu’Alta lit d’un plugin, champ par champ.', link: '/reference/advanced/specs/alta-plugin-0.1', kind: 'reference' },
]" />
