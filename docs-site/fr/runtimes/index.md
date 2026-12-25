---
title: Runtimes
type: concept
description: "Un runtime garde les agents en vie sur la machine. Un chart n'en nomme jamais : il dit ses besoins, et l'adaptateur du runtime du propriétaire les traduit."
---

# Runtimes

Un **runtime** est le programme qui garde les agents en vie sur la machine : il tient leurs espaces de travail, lance leurs horaires, parle sur leurs messageries et applique leurs outils. À la fin de cette page, trois choses sont claires : pourquoi un chart n'en nomme jamais, comment ce qu'il demande à un runtime est calculé, et ce que fait une installation quand le runtime ne sait pas le faire.

Un Agent Chart dit ce dont il a besoin (des agents, des automatisations, une messagerie, un navigateur), et l'**adaptateur** du runtime choisi par le propriétaire le traduit en commandes propres à ce runtime. Les adaptateurs forment une liste fermée, le registre des adaptateurs. Aujourd'hui il en a deux, `openclaw` et `hermes` :

```sh [Terminal]
alta runtime list
```

<!-- example: docs-site/.generated/runtimes/list.txt -->
```text [Sortie]
(drawn from the CLI)
```

À regarder : les trois lignes `native`, `assisted` et `none` de chaque adaptateur. OpenClaw fait tout lui-même, Hermes Agent ne sait pas faire quatre choses. Tout autre adaptateur se branche de la même façon, sans changer aucun chart.

## L'adaptateur

Un adaptateur est du code du dépôt Alta OS, un dossier par runtime sous `runtimes/<id>/`, relu comme toute liste fermée et jamais téléchargé. Il contient :

- son **manifeste**, `runtime.json` : ce qu'est le runtime, les versions auxquelles il parle, où il tourne, le niveau de chaque capacité, les fournisseurs qu'il sait utiliser, les réparations qu'il fait, et lesquels de ses propres outils donnent chaque outil Alta ;
- son code, `adapter.mjs`, qui répond à douze **verbes** (`describe`, `detect`, `runtime.install`, `agent.render`, `locate`, `automation.set`, `check`, `send`…) et peut répondre à vingt-quatre de plus (`observe`, `mcp.set`, les trois verbes des téléphones, les deux des comptes, les sept verbes de session, les quatre verbes d'automatisation, les trois qui écoutent le runtime, les deux qui cherchent les compétences publiques et `runtime.keep`), chaque entrée et chaque sortie en JSON ;
- ses tests, et son **chart de runtime** `runtime-<id>`, le chart de sorte `runtime` qui installe le runtime et prouve qu'il est en vie.

Les exécuteurs et les vérifications qu'un chart nomme restent les mêmes listes fermées. Ceux qui agissent sur le runtime (`agent.create`, `automation.enable`, `channel.connect`, `runtime.recover`…) sont envoyés à l'adaptateur du runtime auquel le chart est lié. Le serveur résout tout ce dont un adaptateur a besoin (les fichiers de l'agent, son modèle, ses outils, ses compétences) et le lui envoie dans l'entrée du verbe : un adaptateur ne lit jamais les fichiers d'Alta. Le contrat complet est sur la [page de référence](/fr/runtimes/reference).

## Les capacités

Une capacité est une chose qu'un chart peut demander à un runtime, dans une liste fermée de quinze : `agent.persistent`, `agent.files`, `skills`, `schedule`, `channel`, `browser`, `mcp`, `multi-agent`, `permissions.tools`, `exec.allowlist`, `mind.choice`, `mind.local`, `transcription`, `phones`, `accounts`. Un runtime offre chacune à un **niveau** :

| Niveau | Sens |
|---|---|
| `native` | Le runtime le fait lui-même |
| `assisted` | L'adaptateur le fait pour le runtime (l'étape d'accord dit « fait par Alta pour … ») |
| `none` | Il ne sait pas |

Ce qu'un chart demande au runtime ne se déclare jamais : c'est **calculé** depuis ce que le chart nomme, comme le plancher de localité.

| Le chart nomme | Il lui faut |
|---|---|
| Un agent | `agent.persistent` et `permissions.tools` |
| Les fichiers d'un agent | `agent.files` |
| Une automatisation | `schedule` (facultatif quand l'automatisation l'est) |
| Deux agents | `multi-agent` |
| Un besoin de messagerie | `channel` |
| Un agent qui peut piloter un navigateur (`web.browse`) | `browser` |
| Une liste de programmes permis | `exec.allowlist` |
| Un serveur MCP | `mcp` |

Le tableau complet est dans la [référence](/fr/runtimes/reference#capabilities). `alta lint` dit sur quels runtimes du registre un chart tourne :

```sh [Terminal]
alta chart new my-agent
alta lint my-agent
```

<!-- example: docs-site/.generated/runtimes/lint.txt -->
```text [Sortie]
(drawn from the CLI)
```

À regarder : la ligne `runs on:`. Les mots entre parenthèses après un runtime nomment ce sans quoi le chart serait installé sur celui-là. Ici, deux outils permis : `fs.read`, que Hermes Agent ne donne qu'avec des outils que le chart interdit, et `channel.send`, qu'il n'a pas. Quand aucun runtime ne peut faire tourner le chart, la ligne dit `runs on: none`, avec la raison.

## La dégradation

Quand le runtime lié n'a pas une capacité que le chart demande, l'installation ne devine pas :

| Le runtime l'offre | L'installation |
|---|---|
| `native` | L'installe tel quel |
| `assisted` | L'installe ; l'étape d'accord dit que l'adaptateur le fait |
| `none`, et chaque source est facultative | Installe le chart **sans** cette partie (une automatisation facultative, un besoin facultatif) ; l'état de la release dit `RuntimeDegraded` et l'étape d'accord liste ce qui est laissé de côté |
| `none`, et une source est obligatoire | Bloque le chart : `RuntimeLacks`, avec la phrase (« Il faut des horaires ; … ne sait pas les lancer. ») |

Deux capacités ne se dégradent jamais : `permissions.tools` et `exec.allowlist`. Un runtime qui ne sait pas refuser un outil interdit, ou tenir un agent à sa liste de programmes, est refusé pour ce chart. Une dégradation n'élargit jamais une permission : ce qui ne peut pas être appliqué est laissé de côté, jamais relâché.

`alta chart plan` affiche le plan d'installation sur un runtime :

```sh [Terminal]
alta chart plan my-agent --runtime openclaw
```

<!-- example: docs-site/.generated/runtimes/plan.txt -->
```text [Sortie]
(drawn from the CLI)
```

À regarder : le bloc `runtime:` en haut. Il donne le runtime sur lequel le chart tournerait, les capacités demandées (`requires`), et le résultat (`result` : `ok`, `degraded` ou `blocked`).

## Comment le runtime est choisi {#how-the-runtime-is-chosen}

Il y a **un runtime par machine**, réutilisé comme l'esprit du propriétaire. Pour chaque chart, la première règle qui s'applique :

1. **Candidats** : les runtimes du registre que le chart accepte (`needs.runtime.accept`, tous quand il ne dit rien), qui tournent sur cette machine, dans la plage de versions de `requires.runtime`, et que la dégradation ne bloque pas.
2. **Aucun** : le chart est bloqué, `RuntimeLacks` (un runtime existe mais il lui manque une capacité) ou `RuntimeMissing`.
3. **Le runtime de la machine**, celui déjà installé, est candidat : il est lié, sans question. S'il n'est pas candidat, le chart est bloqué avec sa raison : un chart n'apporte jamais un second runtime.
4. **Sinon** le premier selon `needs.runtime.prefer` du chart, puis selon l'ordre du registre ; son chart de runtime est installé d'abord.

L'étape d'accord dit le résultat en une ligne : « Point du matin tournera sur OpenClaw ». Changer de runtime n'est jamais une réparation ni une mise à jour : c'est une nouvelle installation de chaque chart, avec son étape d'accord.

## Ce qu'un chart écrit

Rien, la plupart du temps. Quand il le faut :

- `needs.runtime` restreint le choix : `{ "accept": ["openclaw"], "prefer": ["openclaw"], "why": {…} }`.
- `requires.runtime`, dans l'extension du moteur, donne les versions avec lesquelles il marche : `{ "openclaw": ">=2026.11.0" }`.
- `automations.<id>.optional: true`, dans la même extension, laisse le chart s'installer sans cette automatisation sur un runtime qui ne sait pas lancer d'horaires.
- Les `tools` et `deny` d'un agent nomment des **outils Alta** (`fs.read`, `shell.run`, `web.browse`…), les mêmes mots sur tous les runtimes. Chaque adaptateur les traduit en ses propres outils. Un outil que le runtime ne sait donner qu'avec un outil interdit est laissé de côté, jamais élargi.
- Un bloc au nom d'un runtime, `x-<id>`, garde ce que seul ce runtime sait faire (aujourd'hui une automatisation lancée par un fichier déclencheur, pour les charts d'Alta). Tout autre adaptateur l'ignore, donc un objet qui ne marche que par lui doit être facultatif.

<NextSteps :items="[
  { title: 'Référence de l’adaptateur', text: 'Le manifeste, les verbes, les outils Alta, l’aiguillage.', link: '/fr/runtimes/reference', kind: 'reference' },
  { title: 'Écrire un adaptateur', text: 'alta runtime new, puis alta runtime test.', link: '/fr/runtimes/write-an-adapter', kind: 'guide' },
  { title: 'Besoins', text: 'Le modèle et la messagerie, liés une fois et réutilisés.', link: '/fr/charts/concepts/needs', kind: 'concept' },
]" />
