---
title: Écrire un adaptateur
type: guide
description: "Ajouter un runtime à Alta OS : alta runtime new écrit un squelette d'adaptateur, son manifeste et ses verbes s'écrivent, et alta runtime test le vérifie."
---

# Écrire un adaptateur

À la fin de cette page, un squelette d'adaptateur pour un nouveau runtime passe les charts de conformité, et la suite est connue : son manifeste, ses verbes, son chart. Un adaptateur permet à chaque chart de tourner sur un runtime de plus, sans changer aucun chart.

Un adaptateur est du code du dépôt Alta OS, relu comme toute liste fermée : il s'écrit dans une copie du dépôt et s'envoie par une pull request.

<Prereqs time="30 minutes">

- Une copie du [dépôt Alta OS](https://github.com/altasystem-ai/alta), avec Node 22.18 ou plus récent et `npm install` fait ; lancer les commandes ci-dessous à sa racine ([Ouvrir une première pull request](/fr/contribute/pull-request)).
- Les mots de [Runtimes](/fr/runtimes/), et la [référence](/fr/runtimes/reference) ouverte à côté.

</Prereqs>

<Steps>

<Step title="Écrire le squelette" id="new">

```sh [Terminal]
alta runtime new my-runtime
```

<!-- example: docs-site/.generated/runtimes/new.txt -->
```text [Sortie]
(drawn from the CLI)
```

À regarder : la première ligne, avec les quatre fichiers écrits. Un id déjà dans le registre, ou un dossier qui existe déjà, est refusé : rien n'est écrasé. La dernière ligne nomme la commande qui ajoute l'adaptateur au registre : c'est la dernière étape de ce guide.

</Step>

<Step title="Remplir le manifeste honnêtement" id="manifest">

Le manifeste du squelette dit que le runtime ne sait rien faire : chaque capacité vaut `none`.

<!-- example: docs-site/.generated/runtimes/skeleton/runtime.json -->
```json [runtimes/my-runtime/runtime.json]
(drawn from the CLI)
```

Mettre chaque capacité au niveau que le runtime a vraiment : `native` quand il le fait lui-même, `assisted` quand l'adaptateur le fait pour lui, `none` quand il ne sait pas. Une capacité que le runtime ne sait pas **faire respecter** reste à `none` : les outils interdits d'un agent (`permissions.tools`) et sa liste de programmes (`exec.allowlist`) ne se dégradent jamais, donc un runtime qui ne sait pas refuser un outil est refusé pour tout chart qui a un agent. Remplir ensuite `runtime` (les versions testées), `hosts`, `local`, `provides` et `repairs`.

Enfin, les outils et les dossiers. Les permissions d'un chart nomment des [outils Alta](/fr/runtimes/reference#tools) (`fs.read`, `shell.run`, `web.browse`…), jamais ceux du runtime.

| Champ | Quoi écrire |
|---|---|
| `tools.map` | Pour chaque outil Alta, les unités du runtime qui le donnent : un outil, ou un ensemble d'outils qui en donne plusieurs. Laisser de côté un outil que le runtime n'a pas. |
| `tools.always` | Les outils internes que le runtime donne à chaque agent sans pouvoir les retirer. |
| `tools.mcp` | Comment il nomme un outil MCP, avec `{server}` et `{tool}`. |
| `bin` | Le dossier où le runtime installe des programmes, s'il en a un à lui. |
| `home` | Où le runtime garde son état (`~/.my-runtime`). |
| `profile` | Comment il garde une deuxième installation nommée, s'il sait le faire ([où vit le runtime](/fr/runtimes/reference#home)). |

Construire chaque chemin de cet état avec `runtimeHome` (`runtimes/lib/home.mjs`), jamais avec le nom du dossier.

```json [runtimes/my-runtime/runtime.json: tools]
{
  "tools": {
    "map": { "fs.read": "file", "fs.write": "file", "shell.run": "terminal", "web.browse": "browser" },
    "always": ["memory.use"],
    "mcp": "mcp__{server}__{tool}"
  }
}
```

Le manifeste ne dit jamais quels outils sont le plancher, contactent le réseau ou un autre agent : cela vient de la liste des outils Alta. Quand une unité donne plusieurs outils Alta, un agent qui n'a droit qu'à certains d'entre eux est installé sans cette unité ; l'étape d'accord nomme ce qui est laissé de côté. Jamais élargi.

</Step>

<Step title="Lancer les charts de conformité" id="test">

```sh [Terminal]
alta runtime test my-runtime
```

<!-- example: docs-site/.generated/runtimes/test-new.txt -->
```text [Sortie]
(drawn from the CLI)
```

À regarder : la dernière ligne, `conformant: 0 failed`. Quatre ensembles de charts de conformité sont vérifiés par `alta lint`, puis liés au manifeste :

| Charts | Ce qu'ils contiennent |
|---|---|
| `hello` | Un agent avec ses fichiers |
| `clock` | Un agent et une automatisation quotidienne facultative |
| `drill` | Deux agents, une automatisation obligatoire, une messagerie |
| `threads` | Deux charts, `threads-lead` et `threads-member` : le premier ouvre un fil avec le second (`thread.open`, `thread.read`) |

Chaque résultat doit être celui que les niveaux du manifeste promettent : avec toutes les capacités à `none`, chaque chart est bloqué, et le squelette est conforme. Quand un niveau monte, le résultat bouge : `clock` s'installe sans son automatisation sur un runtime sans `schedule`, `drill` y est bloqué.

Le même test sur l'adaptateur `openclaw` :

```sh [Terminal]
alta runtime test openclaw
```

<!-- example: docs-site/.generated/runtimes/test-first.txt -->
```text [Sortie]
(drawn from the CLI)
```

</Step>

<Step title="Écrire les verbes" id="verbs">

Le `adapter.mjs` du squelette répond à `describe` et `detect` ; tous les autres verbes répondent « not yet ».

<!-- example: docs-site/.generated/runtimes/skeleton/adapter.mjs -->
```js [runtimes/my-runtime/adapter.mjs]
(drawn from the CLI)
```

Écrire `detect` d'abord : en lecture seule, la version du runtime et s'il répond, jamais un appel à un modèle. Puis `locate` : où le runtime garde son état (`runtime: { home, profile? }`) et, pour un agent, où sont son dossier, son dossier de travail et chacun de ses fichiers de chart. Puis chaque verbe qui écrit, son `plan` avant son `apply` : `plan` lit l'état réel et rend la carte que le propriétaire accepte, et n'écrit rien. S'en tenir aux règles de la [référence](/fr/runtimes/reference#verbs) : idempotent, rien d'effacé, aucun secret dans une réponse, chaque entrée et chaque sortie en JSON.

- `agent.render` reçoit un `RenderInput` : les fichiers de l'agent, son modèle, ses outils en outils Alta, ses compétences et ses automatisations, tout résolu par le serveur. L'adaptateur ne lit jamais les fichiers d'Alta.
- Un secret n'est jamais dans l'entrée d'un verbe : le lire dans `ctx.secrets`, et le donner au runtime sur son entrée standard ou dans son propre coffre à secrets, jamais dans ses arguments ni dans un journal.
- `runtime.install` et `runtime.update` tournent comme des jobs. Si l'installation prend plus de quelques secondes, répondre à `apply` par `{ ok: true, job }`.
- `automation.set` nomme l'agent et la clé de l'automatisation : l'adaptateur garde sa propre table de ces deux-là vers la tâche du runtime.

Avec le bac à sable actif, `alta runtime test` charge aussi le code de l'adaptateur : il vérifie les verbes, que `describe` rend le manifeste, et appelle `detect` sur les programmes factices seulement. Le lancer avec `ALTA_SANDBOX=1`, un `ALTA_USER_HOME` temporaire et les programmes factices du dépôt dans `ALTA_BIN_PATH` ; le test propre du squelette se lance avec `node --test runtimes/my-runtime/adapter.test.mjs`.

Quand les verbes sont écrits, `alta runtime test my-runtime --live` les pilote à travers le serveur sur le runtime lui-même : pour chaque chart de conformité qu'il sait faire tourner, il rend chaque agent, le vérifie, trouve ses fichiers, allume et éteint ses automatisations, puis le retire. Il vérifie aussi que deux instances d'un même espace restent séparées.

Le test en vrai écrit dans le runtime du dossier que nomme `ALTA_USER_HOME` : le lancer dans une machine de test (une machine virtuelle), ou avec le bac à sable actif et les programmes factices.

</Step>

<Step title="Donner ses sessions au propriétaire" id="sessions">

Cette étape est facultative. Sans elle, le propriétaire installe toujours des charts sur le runtime, et ne voit aucune session de ses agents.

Une session est une conversation avec un agent que le propriétaire suit en direct. Le contrat est ACP, l'[Agent Client Protocol](https://agentclientprotocol.com) : si le runtime a un programme qui parle ACP sur l'entrée et la sortie standard, les sept verbes de session sont l'argv de ce programme et les noms de ses sessions. `runtimes/lib/acp.mjs` est le client : `connect({ program, args, onUpdate, onAsk })` lance le programme avec un argv constant et donne `request` et `notify` ; `initializeParams` dit que le client ne lit aucun fichier et n'ouvre aucun terminal pour l'agent.

Répondre à `session.list`, `session.new`, `session.load`, `session.prompt`, `session.mode`, `session.cancel` et `session.close`, les sept. Passer chaque mise à jour d'ACP à `ctx.update` sans la changer, et chaque demande de permission à `ctx.ask` ; quand personne ne peut être interrogé, répondre `{ outcome: "cancelled" }`, jamais un oui. La [référence](/fr/runtimes/reference#verbes-de-session) liste l'entrée et la sortie de chaque verbe ; `runtimes/openclaw/lib/sessions.mjs` est un exemple complet.

</Step>

<Step title="Donner ses automatisations au propriétaire" id="automations">

Cette étape est facultative. Sans elle, les automatisations d'un chart tournent toujours sur le runtime, et aucune page ne les liste.

Une automatisation est ce qu'un agent fait seul, à une heure que le runtime garde. Répondre à `automation.list`, `automation.runs`, `automation.write` et `automation.remove`, les quatre, par-dessus le planificateur du runtime. Nommer chaque automatisation par la clé que `observe` lui donne, donner son étiquette de propriétaire quand un chart l'a faite, et refuser d'écrire ou de supprimer une telle automatisation (`code: "ChartOwned"`), sauf si l'entrée porte le même `owner`. Traduire l'horaire du runtime en `when` : cinq champs cron, un intervalle ou une heure unique ; laisser `when` absent pour ce que l'horloge ne démarre pas. Construire chaque argv à partir de constantes et de valeurs vérifiées, jamais une chaîne de shell. La [référence](/fr/runtimes/reference#verbes-d-automatisation) liste l'entrée et la sortie de chaque verbe ; `runtimes/openclaw/lib/automations.mjs` est un exemple complet.

</Step>

<Step title="Écrire son chart, puis l'inscrire" id="chart">

Le squelette a écrit le chart de runtime, `runtime-my-runtime`, le chart de sorte `runtime` qui installe le runtime et prouve qu'il est en vie :

<!-- example: docs-site/.generated/runtimes/skeleton/runtime-my-runtime/chart.json -->
```json [runtimes/my-runtime/runtime-my-runtime/chart.json]
(drawn from the CLI)
```

Ajouter ses réparations, ses services en ligne et ses notes de support. Quand `alta runtime test my-runtime` passe, lancer `npm run runtimes:gen`. La commande réécrit le registre depuis chaque `runtimes/*/runtime.json`, donc il ne se modifie jamais à la main ; un test échoue tant que le registre n'est pas à jour.

Dès lors `alta runtime list` montre l'adaptateur, `alta lint` dit quels charts tournent dessus, et le moteur peut y lier une machine.

</Step>

</Steps>

<NextSteps :items="[
  { title: 'Référence de l’adaptateur', text: 'Le manifeste, les verbes, l’aiguillage.', link: '/fr/runtimes/reference', kind: 'reference' },
  { title: 'alta runtime', text: 'list, new et test, chaque option.', link: '/fr/reference/cli/runtime', kind: 'reference' },
  { title: 'Proposer un changement de standard', text: 'Quand un runtime a besoin d’une capacité que la liste n’a pas.', link: '/fr/contribute/standards', kind: 'guide' },
]" />
