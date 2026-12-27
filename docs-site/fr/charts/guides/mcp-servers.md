---
title: Installer des serveurs MCP
type: guide
description: "Donner un serveur MCP aux agents d'un chart avec un Agent Plugin : l'installation le branche, demande sa clé et le prouve ; le retrait l'enlève."
---

# Installer des serveurs MCP

À la fin de cette page, un chart d'agent contient un plugin avec un serveur MCP, son agent peut appeler deux outils du serveur, `alta lint` accepte le chart, et le plan montre l'étape qui branche le serveur.

Un chart donne des serveurs MCP à ses agents avec un [Agent Plugin](/fr/marketplace/install-a-plugin) : un dossier avec un `plugin.json` et un `mcp.json`, dans un format ouvert que d'autres logiciels lisent aussi. Installer le chart branche le serveur au runtime et vérifie qu'il répond ; retirer le chart l'enlève. Rien ne s'enregistre à la main.

<Prereqs time="15 minutes">

- Le [Démarrage rapide](/fr/start/quickstart) : `alta chart new`, `alta lint` et `alta template`.
- Alta OS n'est pas nécessaire : `alta lint` et `alta template` lisent le chart et n'installent rien.

</Prereqs>

<Steps>

<Step title="Créer un chart d'agent" id="new">

```sh [Terminal]
alta chart new issue-scout --kind agent
mkdir -p issue-scout/plugins/github
```

La première commande écrit `issue-scout/chart.json`, un `README.md` et les instructions de l'agent. La seconde crée le dossier du plugin. Un chart complet construit ainsi est dans le dépôt, à `examples/chart-agent/issue-scout` : les fichiers et les blocs ci-dessous en sont tirés.

Le serveur est déjà dans un plugin ? Copier son dossier à cet endroit, sans le changer, et passer à [Vérifier que l'agent l'a](#agent).

</Step>

<Step title="Dire d'où vient le serveur" id="server">

`mcp.json` liste les serveurs, une entrée par serveur :

<!-- example: examples/chart-agent/issue-scout/plugins/github/mcp.json -->
```json [issue-scout/plugins/github/mcp.json]
(drawn from the example)
```

| Le serveur | Ce qu'il faut écrire | Ce que fait le runtime |
|---|---|---|
| un paquet de npm | `"type": "stdio"`, `"command": "npx"`, `"args": ["-y", "<paquet>@1.2.3"]` | le lance sur la machine |
| un paquet de PyPI | `"type": "stdio"`, `"command": "uvx"`, `"args": ["<projet>==1.2.3"]` | le lance sur la machine |
| un serveur en ligne | `"type": "streamable-http"` (`"sse"` pour un ancien), `"url": "https://…"` | s'y branche |

Écrire la version exacte. Une plage est refusée (<ErrorRef id="chart.plugin-refused" />). Sans version, le chart doit la donner dans `plugins.<dossier>.versions` (<ErrorRef id="chart.plugin-version" />). Un programme propre au plugin, comme un script dans son dossier, est refusé aussi : voir [Ce qui est refusé](/fr/marketplace/install-a-plugin#refused).

</Step>

<Step title="Décrire le plugin" id="plugin">

`plugin.json` dit ce qu'est le plugin. Sous `extensions`, `ai.altasystem` porte les mots que montre Alta : le titre du serveur, et ce qui est demandé pour la variable que `mcp.json` laisse ouverte.

<!-- example: examples/chart-agent/issue-scout/plugins/github/plugin.json -->
```json [issue-scout/plugins/github/plugin.json]
(drawn from the example)
```

Un autre logiciel qui lit le format ignore `extensions` : le même dossier s'y installe.

</Step>

<Step title="Vérifier que l'agent l'a" id="agent">

Il n'y a rien à écrire dans `chart.json` : un plugin est trouvé parce qu'il est là, et l'agent reçoit ses serveurs.

```sh [Terminal]
alta lint issue-scout
```

La première ligne commence par `ok`. Dans un chart qui a plusieurs `agents`, chacun reçoit tous les plugins, sauf s'il liste les siens avec `"plugins": ["github"]`.

</Step>

<Step title="Garder les seuls outils utiles" id="tools">

Un agent reçoit tous les outils des serveurs de ses plugins. Dès que ses `tools` nomment un outil d'un serveur, il reçoit ceux qu'il nomme et aucun autre :

```json [issue-scout/chart.json : agent]
"agent": {
  "instructions": "AGENTS.md",
  "tools": ["mcp.github.list_issues", "mcp.github.get_issue"]
}
```

Un outil s'écrit `mcp.<serveur>.<outil>`, avec le nom du serveur dans `mcp.json`. `alta lint` ne connaît pas les outils d'un serveur : copier leurs noms depuis sa documentation. Un serveur qu'aucun plugin du chart n'apporte est un avertissement (<ErrorRef id="chart.mcp-tool" />).

</Step>

<Step title="Dire ce que le serveur joint" id="network">

Le téléchargement du paquet est déjà déclaré : Alta le lit dans le plugin. Ce que le paquet appelle lui-même n'est écrit que dans son code : c'est donc au chart de le dire, dans l'extension du moteur : l'adresse qu'appelle le serveur, le compte qu'elle demande et ce qui sort de la machine.

<!-- example: examples/chart-agent/issue-scout/chart.json#/extensions/ai.altasystem.engine/external -->
```json [chart.json : extensions → ai.altasystem.engine → external]
(drawn from the example)
```

Une extension sans laquelle le chart ne peut pas marcher est aussi nommée à la racine : `"requires": ["ai.altasystem.engine"]`. Vérifier de nouveau : la première ligne commence par `ok`.

</Step>

<Step title="Lire le plan" id="plan">

```sh [Terminal]
alta template issue-scout
```

Rien n'est installé. Quatre sections du plan montrent le serveur :

| Section | Ce qu'il faut regarder |
|---|---|
| `risk:` | `Risk: high` : un serveur venu d'un registre de paquets lance son code sur la machine. Un serveur en ligne compte pour `medium` |
| `network:` | `GitHub`, avec ce qui sort de la machine, et `npm`, avec les mots `Only to install.` |
| `parts:` | l'étape `mcp-github`, qui lance `mcp.add` avant la création de l'agent et s'annule par `mcp.remove` |
| `proofs:` | `mcp`, listée en premier |

Après l'installation, le serveur est relu toutes les heures, et une panne propose de refaire son étape.

`alta template issue-scout --consent` affiche le texte de l'étape d'accord. Il compte `1 MCP server` et a une ligne par serveur, avec où il tourne, d'où il vient et ce qu'il demande.

</Step>

</Steps>

## La clé est demandée, jamais écrite {#secrets}

Ne jamais écrire une clé ou un jeton dans `mcp.json`. Laisser sa place ouverte avec `${NAME}`, comme valeur entière d'une variable (`env`) ou d'un en-tête (`headers` ; `Bearer ${NAME}` marche aussi). Puis donner les mots que lit le propriétaire, sous le même nom, dans `extensions` de `plugin.json` :

<!-- example: examples/chart-team/support-desk/plugins/linear/mcp.json#/mcpServers -->
```json [mcp.json : mcpServers, un serveur en ligne]
(drawn from the example)
```

<!-- example: examples/chart-team/support-desk/plugins/linear/plugin.json#/extensions -->
```json [plugin.json : extensions]
(drawn from the example)
```

À l'installation, l'étape du serveur demande le secret dans un champ mot de passe. Il va au serveur du propriétaire, puis au coffre à secrets du runtime : jamais dans le chart, une réponse, la config du runtime ou un journal. Le retrait enlève les secrets que le serveur du chart a écrits.

Un nom avec `KEY`, `TOKEN`, `SECRET` ou `PASSWORD`, ou une valeur après `Bearer`, est un secret. Tout autre nom, comme `REGION`, devient une [question](/fr/charts/concepts/values) du chart, demandée en texte simple ; `"secret": true` dans son entrée de `asks` en fait un secret, et `"optional": true` permet de la laisser vide.

Le plugin vient de quelqu'un d'autre et ne dit rien de ce qu'il demande ? Ses fichiers restent tels quels : le chart donne les mots, avec la version exacte du paquet quand elle est laissée ouverte.

```json [chart.json : plugins]
"plugins": {
  "search": {
    "versions": { "npm:@example/search-mcp": "2.1.0" },
    "asks": { "SEARCH_API_KEY": { "label": "A key of the search service", "secret": true } }
  }
}
```

## Un serveur en ligne est déclaré d'office {#online}

L'adresse d'un serveur en ligne devient un service de l'étape d'accord, avec son hôte et des mots généraux. Pour en dire plus, comme la sorte de compte ou ce qui sort de la machine, écrire ce service dans `external` avec l'id `plugin-<serveur>` : il prend la place de celui qui est généré. `examples/chart-team/support-desk` le fait pour Linear.

## Si alta lint refuse le chart

`alta lint issue-scout --json` donne le message complet du validateur pour chaque problème.

| Règle | Ce qu'elle a trouvé | Correction |
|---|---|---|
| <ErrorRef id="chart.plugin" /> | le dossier `plugins/<nom>/` manque ou n'est pas un plugin, ou aucun agent ne le reçoit | y mettre les fichiers ; corriger le nom dans `plugins` |
| <ErrorRef id="chart.plugin-version" /> | la version d'un paquet est laissée ouverte | l'écrire dans `mcp.json`, ou dans `plugins.<dossier>.versions` pour un plugin fait par quelqu'un d'autre |
| <ErrorRef id="chart.plugin-refused" /> | une plage de versions, ou un programme propre au plugin | écrire une version exacte ; prendre un paquet publié ou un serveur en ligne |
| <ErrorRef id="chart.plugin-left" /> | un serveur est écarté : un champ inconnu, ou une adresse qui n'est pas en `https` | lire le message, puis corriger `mcp.json` |
| <ErrorRef id="chart.mcp-tool" /> | un agent nomme un outil d'un serveur que le chart n'a pas | corriger le nom du serveur, ou ajouter le plugin qui l'apporte |

<NextSteps :items="[
  { title: 'Faire un chart de connexion', text: 'Un module qui relie un outil ou un compte aux agents.', link: '/fr/charts/guides/connector', kind: 'guide' },
  { title: 'Publier un plugin', text: 'Le même dossier, installé par d’autres logiciels aussi.', link: '/fr/marketplace/publish-a-plugin', kind: 'guide' },
  { title: 'Déclarer les services en ligne', text: 'Localité, services en ligne, comptes, ce qui sort de la machine.', link: '/fr/charts/guides/declare-services', kind: 'guide' },
]" />
