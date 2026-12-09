---
title: Écrire ton adaptateur
type: guide
description: "Ajoute un runtime à Alta : alta runtime new écrit un squelette d'adaptateur, tu remplis son manifeste honnêtement et tu écris ses verbes, et alta runtime test fait passer les charts de conformité."
---

# Écrire ton adaptateur

Un adaptateur permet à chaque chart de tourner sur un runtime de plus, sans changer aucun chart. C'est du code du dépôt Alta OS, relu comme toute liste fermée : tu l'écris dans une copie du dépôt, dans une pull request.

<Prereqs time="30 minutes">

- Une copie du dépôt Alta OS, avec `npm install` fait ; lance les commandes ci-dessous à sa racine.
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

Un id déjà dans le registre, ou un dossier qui existe déjà, est refusé : rien n'est écrasé.

</Step>

<Step title="Remplir le manifeste honnêtement" id="manifest">

Le manifeste du squelette dit que le runtime ne sait rien faire : chaque capacité vaut `none`.

<!-- example: docs-site/.generated/runtimes/skeleton/runtime.json -->
```json [runtimes/my-runtime/runtime.json]
(drawn from the CLI)
```

Mets chaque capacité au niveau que le runtime a vraiment : `native` quand il le fait lui-même, `assisted` quand ton adaptateur le fait pour lui, `none` quand il ne sait pas. Une capacité que ton runtime ne sait pas **faire respecter** reste à `none` : les outils interdits d'un agent (`permissions.tools`) et sa liste de programmes (`exec.allowlist`) ne se dégradent jamais, donc un runtime qui ne sait pas refuser un outil est refusé pour tout chart qui a un agent. Puis remplis `runtime` (les versions que tu as testées), `hosts`, `local`, `provides` et `repairs`.

Enfin, les outils. Les permissions d'un chart nomment des [outils Alta](/fr/runtimes/reference#tools) (`fs.read`, `shell.run`, `web.browse`…), jamais ceux de ton runtime. Dans `tools.map`, donne à chaque outil Alta les unités de ton runtime qui le donnent : un outil, ou un ensemble d'outils qui en donne plusieurs. Laisse de côté un outil que ton runtime n'a pas. Liste dans `tools.always` les outils internes que ton runtime donne à chaque agent sans pouvoir les retirer, et dans `tools.mcp` comment il nomme un outil MCP (avec `{server}` et `{tool}`). Si ton runtime installe des programmes dans un dossier à lui, nomme-le dans `bin`. Dis dans `home` où ton runtime garde son état (`~/.mon-runtime`), et dans `profile` comment il garde une deuxième installation nommée, s'il sait le faire ([où vit le runtime](/fr/runtimes/reference#home)) ; construis chaque chemin de cet état avec `runtimeHome` (`runtimes/lib/home.mjs`), jamais avec le nom du dossier.

```json [runtimes/my-runtime/runtime.json: tools]
{
  "tools": {
    "map": { "fs.read": "file", "fs.write": "file", "shell.run": "terminal", "web.browse": "browser" },
    "always": ["memory.use"],
    "mcp": "mcp__{server}__{tool}"
  }
}
```

Tu n'écris jamais quels outils sont le plancher, contactent le réseau ou un autre agent : ça vient de la liste des outils Alta. Quand une unité donne plusieurs outils Alta, un agent qui n'a droit qu'à certains d'entre eux est installé sans cette unité ; l'étape d'accord nomme ce qui est laissé de côté. Jamais élargi.

</Step>

<Step title="Lancer les charts de conformité" id="test">

```sh [Terminal]
alta runtime test my-runtime
```

<!-- example: docs-site/.generated/runtimes/test-new.txt -->
```text [Sortie]
(drawn from the CLI)
```

Trois charts, `hello` (un agent avec ses fichiers), `clock` (un agent et une automatisation quotidienne facultative) et `drill` (deux agents, une automatisation obligatoire, une messagerie), sont vérifiés, puis liés à ton manifeste. Chaque résultat doit être celui que ses niveaux promettent : avec toutes les capacités à `none`, chaque chart est bloqué, et le squelette est conforme. Quand tu montes un niveau, le résultat bouge : `clock` s'installe sans son automatisation sur un runtime sans `schedule`, `drill` y est bloqué.

Le même test sur l'adaptateur livré aujourd'hui :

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

Écris `detect` d'abord : en lecture seule, la version du runtime et s'il répond, jamais un appel à un modèle. Puis `locate` : où ton runtime garde son état (`runtime: { home, profile? }`) et, pour un agent, où sont son dossier, son dossier de travail et chacun de ses fichiers de chart. Puis chaque verbe qui écrit, son `plan` avant son `apply` : `plan` lit l'état réel et rend la carte que le propriétaire accepte, et n'écrit rien. Tiens-toi aux règles de la [référence](/fr/runtimes/reference#verbs) : idempotent, rien d'effacé, aucun secret dans une réponse, chaque entrée et chaque sortie en JSON.

- `agent.render` reçoit un `RenderInput` : les fichiers de l'agent, son modèle, ses outils en outils Alta, ses compétences et ses automatisations, tout résolu par le serveur. Ton adaptateur ne lit jamais les fichiers d'Alta.
- Un secret n'est jamais dans l'entrée d'un verbe : lis-le dans `ctx.secrets`, et donne-le au runtime sur son entrée standard ou dans son propre coffre à secrets, jamais dans ses arguments ni dans un journal.
- `runtime.install` et `runtime.update` tournent comme des jobs. Si ton installation prend plus de quelques secondes, réponds à `apply` par `{ ok: true, job }`.
- `automation.set` nomme l'agent et la clé de l'automatisation : garde ta propre table de ces deux-là vers la tâche du runtime.

Avec le bac à sable actif, `alta runtime test` charge aussi ton code : il vérifie les verbes, que `describe` rend le manifeste, et appelle `detect` sur les programmes factices seulement. Lance-le avec `ALTA_SANDBOX=1`, un `ALTA_USER_HOME` temporaire et les programmes factices du dépôt dans `ALTA_BIN_PATH` ; le test propre du squelette se lance avec `node --test runtimes/my-runtime/`.

Quand les verbes sont écrits, `alta runtime test my-runtime --live` les pilote à travers le serveur sur le runtime lui-même : pour chaque chart de conformité qu'il sait faire tourner, il rend chaque agent, le vérifie, trouve ses fichiers, allume et éteint ses automatisations, puis le retire. Il écrit dans le runtime du dossier que nomme `ALTA_USER_HOME` : lance-le dans une machine de test (une machine virtuelle), ou avec le bac à sable actif et les programmes factices.

</Step>

<Step title="Écrire son chart, puis l'inscrire" id="chart">

Le squelette a écrit le chart de runtime, `runtime-my-runtime`, le chart de sorte `runtime` qui installe ton runtime et prouve qu'il est en vie :

<!-- example: docs-site/.generated/runtimes/skeleton/runtime-my-runtime/chart.json -->
```json [runtimes/my-runtime/runtime-my-runtime/chart.json]
(drawn from the CLI)
```

Ajoute ses réparations, ses services en ligne et ses notes de support. Quand `alta runtime test my-runtime` passe, lance `npm run runtimes:gen`. Il réécrit le registre depuis chaque `runtimes/*/runtime.json`, donc tu ne modifies jamais le cœur à la main ; un test échoue tant que le registre n'est pas à jour. Dès lors `alta runtime list` le montre, `alta lint` dit quels charts tournent dessus, et le moteur peut y lier une machine.

</Step>

</Steps>

<NextSteps :items="[
  { title: 'La référence alta.runtime/0.1', text: 'Le manifeste, les verbes, l’aiguillage.', link: '/fr/runtimes/reference', kind: 'reference' },
  { title: 'alta runtime', text: 'list, new et test, chaque option.', link: '/fr/reference/cli/runtime', kind: 'reference' },
  { title: 'Proposer un changement de standard', text: 'Quand un runtime a besoin d’une capacité que la liste n’a pas.', link: '/fr/contribute/standards', kind: 'guide' },
]" />
