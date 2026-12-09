---
title: Runtimes
type: concept
description: "Le runtime est le programme qui garde les agents en vie sur la machine. Un chart ne le nomme jamais : il dit ce dont il a besoin, et l'adaptateur du runtime du propriétaire le traduit en commandes du runtime."
---

# Runtimes

Un **runtime** est le programme qui garde les agents en vie sur la machine : il tient leurs espaces de travail, lance leurs horaires, parle sur leurs messageries et applique leurs outils. Un Agent Chart n'en nomme jamais aucun. Il dit ce dont il a besoin (des agents, des automatisations, une messagerie, un navigateur), et l'**adaptateur** du runtime choisi par le propriétaire le traduit en commandes propres à ce runtime. Aujourd'hui le registre a deux adaptateurs, `openclaw` et `hermes`. Tout autre adaptateur se branche de la même façon, sans changer aucun chart.

```sh [Terminal]
alta runtime list
```

<!-- example: docs-site/.generated/runtimes/list.txt -->
```text [Sortie]
(drawn from the CLI)
```

## L'adaptateur

Un adaptateur est du code du dépôt Alta OS, un dossier par runtime sous `runtimes/<id>/`, relu comme toute liste fermée et jamais téléchargé. Il contient :

- son **manifeste**, `runtime.json` : ce qu'est le runtime, les versions auxquelles il parle, où il tourne, le niveau de chaque capacité, les fournisseurs qu'il sait utiliser, les réparations qu'il fait, et lesquels de ses propres outils donnent chaque outil Alta ;
- son code, `adapter.mjs`, qui répond à douze **verbes** (`describe`, `detect`, `runtime.install`, `agent.render`, `locate`, `automation.set`, `check`, `send`…), et à un treizième dont il peut se passer, `observe`, chaque entrée et chaque sortie en JSON ;
- ses tests, et son **chart de runtime** `runtime-<id>`, le chart de sorte `runtime` qui installe le runtime et prouve qu'il est en vie.

Les exécuteurs et les vérifications qu'un chart nomme restent les mêmes listes fermées. Ceux qui agissent sur le runtime (`agent.create`, `automation.enable`, `channel.connect`, `runtime.recover`…) sont envoyés à l'adaptateur du runtime auquel le chart est lié. Le serveur résout tout ce dont un adaptateur a besoin (les fichiers de l'agent, son modèle, ses outils, ses compétences) et le lui envoie dans l'entrée du verbe : un adaptateur ne lit jamais les fichiers d'Alta. Le contrat complet est sur la [page de référence](/fr/runtimes/reference).

## Les capacités

Une capacité est une chose qu'un chart peut demander à un runtime, dans une liste fermée de douze : `agent.persistent`, `agent.files`, `skills`, `schedule`, `channel`, `browser`, `mcp`, `multi-agent`, `permissions.tools`, `exec.allowlist`, `mind.choice`, `mind.local`. Un runtime offre chacune à un **niveau** :

| Niveau | Sens |
|---|---|
| `native` | le runtime le fait lui-même |
| `assisted` | l'adaptateur le fait pour le runtime (l'étape d'accord dit « fait par Alta pour … ») |
| `none` | il ne sait pas |

Tu ne déclares jamais ce que ton chart demande au runtime : c'est **calculé** depuis ce que le chart nomme, comme le plancher de localité. Un agent demande `agent.persistent` et `permissions.tools` ; ses fichiers, `agent.files` ; une automatisation, `schedule` (facultatif quand l'automatisation l'est) ; deux agents, `multi-agent` ; un besoin de messagerie, `channel` ; un agent qui peut piloter un navigateur (`web.browse`), `browser` ; une liste de programmes, `exec.allowlist`. `alta chart plan` affiche la liste :

```sh [Terminal]
alta chart new my-agent
alta lint my-agent
```

<!-- example: docs-site/.generated/runtimes/lint.txt -->
```text [Sortie]
(drawn from the CLI)
```

`alta lint` dit, pour chaque chart, les runtimes du registre sur lesquels il tourne (« runs on: none », avec la raison, quand aucun ne peut).

## La dégradation

Quand le runtime lié n'a pas une capacité que le chart demande, l'installation ne devine pas :

| Le runtime l'offre | L'installation |
|---|---|
| `native` | l'installe tel quel |
| `assisted` | l'installe ; l'étape d'accord dit que l'adaptateur le fait |
| `none`, et chaque source est facultative | installe le chart **sans** cette partie (une automatisation facultative, un besoin facultatif) ; l'état de la release dit `RuntimeDegraded` et l'étape d'accord liste ce qui est laissé de côté |
| `none`, et une source est obligatoire | bloque le chart : `RuntimeLacks`, avec la phrase (« Il faut des horaires ; … ne sait pas les lancer. ») |

Deux capacités ne se dégradent jamais : `permissions.tools` et `exec.allowlist`. Un runtime qui ne sait pas refuser un outil interdit, ou tenir un agent à sa liste de programmes, est refusé pour ce chart. Une dégradation n'élargit jamais une permission : ce qui ne peut pas être appliqué est laissé de côté, jamais relâché.

```sh [Terminal]
alta chart plan my-agent --runtime openclaw
```

<!-- example: docs-site/.generated/runtimes/plan.txt -->
```text [Sortie]
(drawn from the CLI)
```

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
- `requires.runtime` donne les versions avec lesquelles il marche : `{ "openclaw": ">=2026.11.0" }`.
- `automations[].optional: true` laisse le chart s'installer sans cette automatisation sur un runtime qui ne sait pas lancer d'horaires.
- Les `permissions.tools` d'un agent nomment des **outils Alta** (`fs.read`, `shell.run`, `web.browse`…), les mêmes mots sur tous les runtimes. Chaque adaptateur les traduit en ses propres outils. Un outil que le runtime ne sait donner qu'avec un outil interdit est laissé de côté, jamais élargi.
- Un bloc au nom d'un runtime, `x-<id>`, garde ce que seul ce runtime sait faire (aujourd'hui une automatisation lancée par un fichier déclencheur, pour les charts d'Alta). Tout autre adaptateur l'ignore, donc un objet qui ne marche que par lui doit être facultatif.

<NextSteps :items="[
  { title: 'La référence alta.runtime/0.1', text: 'Le manifeste, les douze verbes, les outils Alta, l’aiguillage.', link: '/fr/runtimes/reference', kind: 'reference' },
  { title: 'Écrire ton adaptateur', text: 'alta runtime new, puis alta runtime test.', link: '/fr/runtimes/write-an-adapter', kind: 'guide' },
  { title: 'Besoins', text: 'L’esprit et la messagerie, liés une fois et réutilisés.', link: '/fr/charts/concepts/needs', kind: 'concept' },
]" />
