---
title: Référence de l'adaptateur
type: reference
description: "Le manifeste d'un adaptateur de runtime, ses capacités et leurs niveaux, ses verbes, les outils Alta, l'aiguillage des exécuteurs, et les règles de lint."
---

# `alta.runtime/0.1`

Le contrat entre Alta et un runtime : le **manifeste** de l'adaptateur (`runtimes/<id>/runtime.json`), les **verbes** auxquels son code répond, et comment les exécuteurs et les vérifications d'un chart lui sont **aiguillés**. Le texte complet est la [spécification](/reference/advanced/specs/alta-runtime-0.1) (en anglais) ; les mots sont sur la [page de concept](/fr/runtimes/).

Statut : **alpha**. Le format peut encore changer avant sa 1.0 ; un changement est annoncé dans le [journal des changements](/fr/changelog).

## Le manifeste {#manifest}

```text [runtime.json]
Runtime {
  schema: "alta.runtime/0.1"
  id: ^[a-z][a-z0-9-]{1,31}$            the adapter's id; also the runtime's word in charts
  title: { en, fr }
  adapter: semver                       the version of the adapter's own code
  runtime: Range                        the versions of the runtime program it speaks to
  chart: "runtime-<id>"                 the chart that installs it
  hosts: { platforms: Platform[], hosted: "ok" | "no" }
  local: boolean                        true: it needs no online service of its own
  capabilities: { <capability>: "native" | "assisted" | "none" }   every one of the closed list
  provides: { mind: string[], channel: string[], browser: string[] }
  repairs: RepairKind[]                 the repair kinds it carries out
  tools: {                              how it gives the Alta tools
    map: { <Alta tool>: Unit | Unit[] } its own units that give each tool; a tool left out: it has none
    always?: AltaTool[]                 inner tools it gives every agent and cannot take away
    mcp?: string                        how it names an MCP tool, with {server} and {tool}
  }
  home: string                          where it keeps its state on the machine (~/ allowed), such as ~/.openclaw
  profile?: { home, env? }              a named second install on the same account: home with {profile}, the variable
                                        its program reads to select it
  bin?: string[]                        folders where it keeps the programs it installs (~/ allowed)
  installHosts?: string[]               the hosts its installer reaches
  settings?: string[]                   the settings a step may change (runtime.config-set), never a credential
  extension?: "x-<id>"                  the key of its private block in a chart; default "x-<id>"
}
```

Le manifeste de l'adaptateur `openclaw`, tel qu'il est dans le dépôt :

<!-- example: docs-site/.generated/runtimes/manifest.json -->
```json [runtimes/openclaw/runtime.json]
(drawn from the example)
```

### Où vit le runtime {#home}

`home` est le dossier où le runtime garde son état (config, agents, espaces de travail). Un runtime qui sait garder une
deuxième installation nommée sur le même compte dit comment dans `profile` : `--profile travail` d'OpenClaw vit dans
`~/.openclaw-travail`, donc son manifeste dit `"profile": { "home": "~/.openclaw-{profile}", "env": "OPENCLAW_PROFILE" }`.

Le propriétaire choisit le profil quand il démarre le serveur (`--runtime-profile travail`, ou `ALTA_RUNTIME_PROFILE`).
Chaque verbe le reçoit dans `ctx.profile` ; chaque programme que le serveur lance reçoit `OPENCLAW_PROFILE=travail` ;
`locate` répond le dossier ; et le moteur est lancé avec `ALTA_RUNTIME`, `ALTA_RUNTIME_HOME` et `ALTA_RUNTIME_PROFILE`,
pour qu'il ne devine jamais le dossier.

### Les capacités {#capabilities}

| Capacité | Le runtime sait | Un chart la demande quand il nomme |
|---|---|---|
| `agent.persistent` | garder un agent d'un tour à l'autre, avec son identité et sa mémoire | un agent (`agent`, `agents`) |
| `agent.files` | donner à un agent les fichiers texte de son chart | un agent, par ses `instructions` |
| `skills` | installer une compétence et la donner à un agent | un plugin avec un skill, un `package.type: "skill"`, une partie `skill.install` |
| `schedule` | lancer une automatisation à heure fixe | une automatisation (facultatif quand elle l'est) |
| `channel` | laisser un agent parler sur une messagerie | un besoin de messagerie, un `channel` d'agent, une connexion ou un exécuteur de messagerie |
| `browser` | laisser un agent piloter un navigateur | un besoin de navigateur, ou un agent qui permet `web.browse` |
| `mcp` | brancher un agent à un serveur MCP | un plugin avec un serveur MCP |
| `multi-agent` | laisser les agents d'un chart se parler | deux agents, ou un agent qui permet un outil qui touche un autre agent (`agent.start`, `agent.send`, `agent.spawn`, `agent.wait`) |
| `permissions.tools` | permettre et interdire chaque outil, par agent ; l'interdit l'emporte | un agent (ne se dégrade jamais) |
| `exec.allowlist` | tenir un agent à une liste de programmes | `exec`, dans les charts d'Alta (ne se dégrade jamais) |
| `mind.choice` | laisser chaque agent penser avec son propre esprit | deux besoins de modèle, ou un modèle fixé |
| `mind.local` | penser avec un modèle sur la machine | un besoin de modèle lié ou fixé à un fournisseur local |
| `transcription` | transcrire les notes vocales avec un programme de la machine | une partie `transcription.connect` |
| `phones` | lister les téléphones qui lui sont appairés et, sur celui dont le propriétaire a activé le contrôle de l'écran, voir l'écran et faire un geste | un agent qui permet `phone.see` ou `phone.act` |
| `accounts` | garder plusieurs connexions à un même fournisseur d'esprit, les utiliser dans un ordre et passer à la suivante quand l'une atteint sa limite | jamais : le propriétaire le règle, dans les réglages de la machine |

Niveaux : `native` (le runtime le fait), `assisted` (l'adaptateur le fait pour le runtime), `none`.

### Les règles {#rules}

| Règle | Dit |
|---|---|
| `runtime.schema` | `schema` vaut `alta.runtime/0.1` ; `title` en anglais et en français ; `local` un booléen ; `installHosts`, `bin`, `settings`, `extension` bien formés |
| `runtime.id` | un id mal formé, ou `chart` n'est pas `runtime-<id>` |
| `runtime.version` | `adapter` n'est pas du semver, ou `runtime` n'est pas une plage |
| `runtime.hosts` | `hosts` n'est pas un bloc de support |
| `runtime.capabilities` | une capacité manquante ou inconnue, ou un niveau qui n'est pas `native`, `assisted` ou `none` |
| `runtime.provides` | un fournisseur qui n'est pas de sa sorte |
| `runtime.repairs` | une sorte de réparation hors de la liste fermée |
| `runtime.tools` | `map` nomme un outil qui n'est pas un outil Alta, ou une unité qui n'est pas un mot ; `always` nomme un outil qui n'est pas interne ; `mcp` n'a pas `{server}` ou pas `{tool}` |
| `runtime.home` | `home` n'est pas un dossier (absolu ou sous `~/`) ; `profile.home` n'a pas `{profile}` ; `profile.env` n'est pas un nom de variable |
| `runtime.unknown-key` | une clé que l'objet n'a pas |

## Les outils Alta {#tools}

Les `tools` et `deny` d'un agent nomment des **outils Alta** : une seule liste fermée de mots pour tous les runtimes. Un chart ne nomme jamais un outil propre à un runtime (règle [`chart.tool`](/fr/reference/errors#chart-tool)). Chaque manifeste dit lesquelles de ses propres **unités** donnent chaque outil Alta, dans `tools.map`. Une unité est la plus petite chose que le runtime allume ou éteint pour un agent : un outil sur OpenClaw, un ensemble d'outils sur Hermes. Chaque outil Alta a un point dans son nom, donc il ne se confond jamais avec un outil du runtime.

Les outils Alta, avec les unités de chaque adaptateur du registre :

<!--@include: @/.generated/runtimes/tools-map.txt-->

Sorte (« Kind ») : `floor`, un chart de la communauté ne le permet jamais ; `net`, il contacte le réseau là où l'agent choisit ; `multi`, il touche un autre agent (la capacité `multi-agent`) ; `inner`, il n'agit que sur l'agent lui-même. Ces colonnes viennent de la liste des outils Alta, jamais d'un manifeste. Seul un outil interne peut être dans le `always` d'un manifeste.

Chaque adaptateur traduit les outils d'un agent quand il le rend :

1. L'agent reçoit ce que ses `tools` nomment, `fs.read`, et rien d'autre. Un outil à la fois dans `tools` et `deny` est interdit.
2. Une unité est **allumée** quand chaque outil Alta qui y mène est permis. Toute autre unité est **éteinte**.
3. Un outil permis dont l'unité est éteinte, ou que le runtime n'a pas, est **retiré** : l'agent est installé sans lui, et l'étape d'accord le nomme (`RuntimeDegraded`). Jamais élargi.
4. Un outil interdit que le runtime donne quand même (il est dans `always`) est **inapplicable** : le chart est refusé sur ce runtime (`RuntimeLacks`).

Le niveau de `permissions.tools` en découle : `native` quand chaque unité donne un seul outil Alta, `assisted` quand des unités en regroupent plusieurs, `none` quand le runtime ne sait pas éteindre un outil pour un agent.

## Les verbes {#verbs}

Un adaptateur répond à douze verbes, et à vingt-quatre dont il peut se passer : `observe`, `mcp.set`, les trois verbes des téléphones (`phones`, `phone.see`, `phone.act`), qui vont avec la capacité `phones`, les deux verbes des comptes (`accounts`, `account.set`), qui vont avec la capacité `accounts`, les sept verbes de session (`session.list`, `session.new`, `session.load`, `session.prompt`, `session.mode`, `session.cancel`, `session.close`), tous ou aucun, les quatre verbes d'automatisation (`automation.list`, `automation.runs`, `automation.write`, `automation.remove`), tous ou aucun, les trois qui écoutent le runtime (`events` et `limits.set`, les deux ou aucun, et `skill.learned`), les deux qui cherchent les compétences publiques (`skill.find`, `skill.read`), les deux ou aucun, et `runtime.keep`, qui va avec la réparation `runtime.rollback`.

Chaque entrée et chaque sortie est du JSON : elle survit à `JSON.parse(JSON.stringify(x))` sans changer. Un verbe qui écrit a trois modes, comme une partie : `plan` (lit l'état réel, rend la carte de plan, n'écrit rien), `apply` (après l'accord du propriétaire), `check` (lit, rend des preuves).

| Verbe | Écrit | Entrée | Sortie |
|---|---|---|---|
| `describe` | non | `{}` | le manifeste |
| `detect` | non | `{}` | `{ present, version?, inRange?, healthy?, detail }` |
| `runtime.install` | oui | `{ version? }` | plan : une carte de plan ; apply : un résultat ; check : des preuves |
| `runtime.update` | oui | `{ version }` | pareil |
| `agent.render` | oui | `RenderInput` (plus bas) | pareil |
| `agent.remove` | oui | `{ chart, agent, archive?, main?, skills?, automations? }` : l'adaptateur copie le dossier de travail de l'agent dans le dossier d'archive que le serveur nomme, avant que le runtime supprime l'agent ; avec `main: true`, il reprend seulement les compétences et les automatisations données à l'agent principal du runtime | pareil |
| `locate` | non | `{ agent? }` | `{ runtime: { home, profile? }, home?, work?, files?: { path, at }[] }` : où le runtime garde son état et, avec un agent, où sont le dossier propre de l'agent, son dossier de travail et chacun de ses fichiers de chart, en chemins absolus |
| `bind` | oui | `{ kind: "mind" \| "channel" \| "browser" \| "transcription", provider, primary?, agent?, args? }` ; un secret seulement dans `ctx.secrets` ; `primary: true` fait d'un esprit le modèle par défaut du runtime | pareil |
| `automation.set` | oui | `{ chart, agent, key, state: "on" \| "off" \| "once", owner? }` (l'agent, car un runtime peut garder ses horaires par agent) | pareil |
| `check` | non | `{ type, … }` une vérification de la liste fermée | `{ status: "pass" \| "fail" \| "unverifiable", detail, reason? }` ; `reason: "outdated"` sur un `fail` : ce qui est là marche, dans une autre version que celle qu'Alta livre |
| `repair` | oui | `{ kind, args }` une sorte de réparation de ses `repairs` | plan, apply, check |
| `send` | oui | `{ agent, text, session?, timeoutMs? }` (le texte va sur l'entrée standard du runtime, jamais dans ses arguments ; `session` nomme une des sessions de l'agent ; `timeoutMs` est le temps d'attente de l'émetteur, 3 minutes s'il est absent) | `{ ok, reply?, error?, running? }` |
| `mcp.set` | oui | un serveur MCP d'un chart installé, résolu par le serveur ; `state: "off"` le retire ; un secret seulement dans `ctx.secrets`. Un adaptateur peut s'en passer : il ne peut alors brancher aucun serveur MCP | plan, apply, check |
| `observe` | non | `{}` | chaque agent, automatisation et compétence que le runtime tient, chacun avec son étiquette de propriétaire `{ chart, revision, space?, project? }` quand un chart l'a créé ; une liste que le runtime ne sait pas lire vaut `"unknown"`. Un adaptateur peut s'en passer : l'aiguilleur répond alors `"unknown"` ([la spécification, §3.2](/reference/advanced/specs/alta-runtime-0.1)) |
| `phones` | non | `{}` | `{ phones }` : les téléphones appairés au runtime, ou `"unknown"` |
| `phone.see` | non | `{ node }` | l'écran d'un téléphone, ou `{ error, code }` |
| `phone.act` | le téléphone, jamais la machine | `{ node, snapshotId, action }` | `{ code, message? }`, ou `{ error, code }` |

Les trois verbes des téléphones ne sont appelés que par le serveur, jamais par un chart, une étape ou un agent. Un adaptateur dont le manifeste dit `phones: "none"` s'en passe ([la spécification, §3.3](/reference/advanced/specs/alta-runtime-0.1)).

### Verbes de comptes

Un compte est une connexion à un fournisseur d'esprit, gardée par le runtime. Le runtime utilise les comptes d'un fournisseur dans un ordre, et passe au suivant quand l'un atteint sa limite. Les deux verbes vont avec la capacité `accounts` ; le serveur les appelle, jamais un chart.

| Verbe | Écrit | Entrée | Sortie |
|---|---|---|---|
| `accounts` | non | `{}` | `{ accounts: { <provider>: [{ id, who?, plan?, limitedUntil?, signedOut? }] } }`, dans l'ordre du runtime ; un fournisseur sans connexion est absent |
| `account.set` | oui | `{ state: "add", provider }`, `{ state: "order", provider, order }` ou `{ state: "remove", provider, account }` | plan, apply, check |

`add` ouvre la connexion propre au runtime dans une fenêtre du Terminal : le secret s'y tape, jamais dans Alta ([la spécification, §3.4](/reference/advanced/specs/alta-runtime-0.1)).

### Verbes d'écoute

Par ces verbes, le moteur apprend ce que le runtime fait de lui-même, et le dit sous forme d'[événements](/fr/charts/guides/emit-events#engine-events) sur lesquels un flow peut démarrer. Ils ne vont avec aucune capacité, ne lancent aucun programme, et seul le serveur les appelle.

| Verbe | Entrée | Sortie |
|---|---|---|
| `events` | `{ after? }`, le `seq` du dernier fait lu | `{ events, last }`, du plus ancien au plus récent, 500 au plus ; chacun `{ seq, at, name, … }` avec pour `name` l'un de `turn.failed`, `approval.asked`, `approval.closed`, `automation.ended`, `skill.changed`, `agent.messaged`, `agent.capped` ; `"unknown"` quand le runtime n'a jamais été relié |
| `limits.set` | `{ limits }`, les plafonds de messages entre agents fixés par le propriétaire et ce qui est déjà compté | `{}` |
| `skill.learned` | `{ agent, skill }`, ou `{}` pour tous | `{ skills: [{ agent, skill, dir }] }` : le dossier de chaque compétence qu'un agent a écrite pour lui-même |

Un fait ne contient aucun mot d'une conversation, aucune commande et aucun texte d'erreur. `events` et `limits.set` vont ensemble : un adaptateur répond aux deux ou à aucun. La vérification `runtime` avec `state: "linked"` dit si le runtime est relié, et la réparation `runtime.link` le relie ([la spécification, §3.7 et §3.8](/reference/advanced/specs/alta-runtime-0.1)).

### Le verbe d'une version qui marchait

`runtime.keep` prend `{}` et répond `{ ok: true, kept, version? }` : l'adaptateur copie les données du runtime une fois par jour tant qu'il marche, et à chaque nouvelle version. La réparation `runtime.rollback` se sert de cette copie pour revenir à la version qui marchait, quand une nouvelle ne répond plus. Le gardien de la machine appelle ce verbe, et aucune capacité ne va avec ([la spécification, §3.9](/reference/advanced/specs/alta-runtime-0.1)).

### Les verbes des compétences publiques

Ces deux verbes lisent le registre public de compétences du runtime. Ils n'installent rien, ne vont avec aucune capacité, et seul le serveur les appelle. OpenClaw y répond depuis ClawHub ; Hermes s'en passe.

| Verbe | Entrée | Sortie |
|---|---|---|
| `skill.find` | `{ words }`, 80 caractères au plus | `{ from, skills: [{ ref, title, summary }] }` : le nom du registre, et 8 compétences au plus |
| `skill.read` | `{ ref }`, une `ref` de `skill.find` | `{ ref, version, by, page, check: { ok, words }, files, texts? }` : `check`, ce que le registre dit de cette version ; `files`, le nom de chaque fichier ; `texts`, ceux de texte |

Un échec est `{ error, code }`. Un adaptateur répond aux deux ou à aucun ([la spécification, §3.10](/reference/advanced/specs/alta-runtime-0.1)).

### Verbes de session

Une session est une conversation avec un agent, gardée par le runtime. Le propriétaire en démarre une, la suit en direct et répond à ce que l'agent demande sur une page du serveur ; entre le serveur et l'adaptateur, le contrat est ACP, l'[Agent Client Protocol](https://agentclientprotocol.com). Les sept verbes sont les méthodes d'ACP, et ce qu'ils portent est fait des objets d'ACP, inchangés.

| Verbe | Méthode ACP | Entrée | Sortie |
|---|---|---|---|
| `session.list` | `session/list` | `{ cursor? }` | `{ sessions, next? }` : une page, la plus récente d'abord ; chaque session `{ id, agent?, title?, at?, cwd? }` |
| `session.new` | `session/new` | `{ agent, cwd }` | `{ session, modes? }` ; la session est tenue ouverte |
| `session.load` | `session/load` | `{ session, cwd }` | `{ modes? }` ; la session est tenue ouverte, son historique arrive en mises à jour |
| `session.prompt` | `session/prompt` | `{ session, text, context? }` ; `context`, ce que le serveur dit à l'agent avant les mots du propriétaire | `{ stop }` quand le tour finit |
| `session.mode` | `session/set_mode` | `{ session, mode }` | `{}` |
| `session.cancel` | `session/cancel` | `{ session }` | `{}` |
| `session.close` | `session/close` | `{ session }` | `{}` |

Tant qu'une session est tenue ouverte, l'adaptateur appelle `ctx.update(update)` avec chaque `SessionUpdate` d'ACP, et `ctx.ask(request)` avec chaque demande de permission ; `ctx.ask` se résout avec la réponse du propriétaire, ou `{ outcome: "cancelled" }`. Un adaptateur n'accepte jamais à la place du propriétaire. Le texte du propriétaire arrive au runtime sur l'entrée standard, jamais dans argv, et l'adaptateur n'offre à l'agent ni fichier ni terminal de la machine à travers le client. Un échec est `{ error, code }`.

Ces verbes ne sont appelés que par le serveur. Un adaptateur répond aux sept ou à aucun : s'il en manque un, le serveur dit que le runtime n'a pas de sessions et une page n'en montre aucune ([la spécification, §3.5](/reference/advanced/specs/alta-runtime-0.1)).

### Verbes d'automatisation

Une automatisation est ce qu'un agent fait seul, à une heure que le runtime garde. Une page du serveur montre les automatisations d'un espace de travail, les heures où elles tournent et leurs lancements, et le propriétaire en crée une hors de tout chart. Les quatre verbes sont ce que le serveur demande au runtime pour cela.

| Verbe | Entrée | Sortie |
|---|---|---|
| `automation.list` | `{}` | `{ automations }` : chaque automatisation du runtime, chacune `{ key, agent?, owner?, title?, when?, text?, state, next?, lastRun?, running?, deliver?, fixed? }` |
| `automation.runs` | `{ key, n? }` | `{ runs }`, le plus récent d'abord ; chaque lancement `{ at, status, ms?, summary?, session? }` |
| `automation.write` | `{ key?, agent, title, when, text, deliver?, owner? }` | `{ key }` : créée (sans `key`) ou modifiée (`key`) |
| `automation.remove` | `{ key, owner? }` | `{}` |

`when` est `{ cron, tz? }` (cinq champs), `{ every }` (`30m`, `2h`, `1d`) ou `{ at }` (une heure ISO). `key` est le nom que `observe` donne à la même automatisation, et `owner` son étiquette de propriétaire quand un chart l'a faite : `automation.write` avec une `key` et `automation.remove` refusent une telle automatisation avec `code: "ChartOwned"`, sauf si l'entrée porte l'`owner` du même chart, du même espace et du même projet : le serveur crée, modifie et supprime ainsi une automatisation qu'un chart déclare pour un projet. L'étiquette est alors écrite avec l'automatisation. Celle qui a `fixed: true` est déclarée par autre chose que le propriétaire ou un chart : elle est refusée avec le même code. Un échec est `{ error, code }`.

Ces verbes ne sont appelés que par le serveur. Un adaptateur répond aux quatre ou à aucun : s'il en manque un, le serveur dit que le runtime ne liste aucune automatisation ([la spécification, §3.6](/reference/advanced/specs/alta-runtime-0.1)).

`RenderInput` est tout ce dont le runtime a besoin pour rendre un agent. Le serveur le construit depuis le chart installé et sa release, donc un adaptateur ne lit jamais les fichiers d'Alta et peut tourner dans un autre processus :

```text [RenderInput]
RenderInput {
  chart: string, agent: string                  agent: the agent's runtime name
  owner: { chart, revision, space?, project? }            the owner label the adapter writes (given by the server)
  name?: Text                                   the agent's name
  files: { path, text }[]                       its chart files, render marks replaced, paths relative to its workspace
  model?: string                                the model id its mind resolves to; absent, the runtime's default
  modelDefault?: true                           with `model`: the runtime's own default model wins when it is one of the
                                                same provider
  tools?: { allow: AltaTool[], deny: AltaTool[] } Alta tools, never a runtime's own names; absent when the chart
                                                gives the agent no permissions
  exec?: { mode: "allowlist" | "ask" | "full", programs?: string[] }
  skills?: { id, dir? }[]                       dir: a folder the server unpacked; no dir: a reference to the runtime's hub
  automations?: { key, title: Text, when: { cron, tz? } | { every }, text, optional }[]   created off
  alta?: string                                 the runtime name of the instance's own Alta server, when an agent of the
                                                chart allows one of its tools
  main?: true                                   the agent is the runtime's own main agent: the adapter gives it the
                                                skills and creates the automations, and writes nothing else
  instanceAgents?: string[]                     the runtime names of every agent of the instance: the only agents the
                                                runtime may let this one send to or start
}
```

Quand le serveur ne peut pas le construire (le chart n'est pas installé, ou n'a pas cet agent), le verbe reçoit `{ chart, agent, error }` : la carte de plan dit pourquoi et `apply` refuse. Une étape `skill.install` n'envoie que `{ chart?, agent, skills, owner? }` ; l'adaptateur ne change rien d'autre. Quand une partie d'un chart installe la compétence, l'étape nomme le chart et le serveur ajoute son étiquette de propriétaire `{ chart, revision }`, que l'adaptateur écrit sur la compétence.

Le `plan` d'un verbe qui écrit rend aussi `planIntegrity`, l'empreinte de la carte et de l'état réel dont elle vient ; un `apply` qui la reçoit ne change rien quand l'état a bougé depuis.

Tout adaptateur est **idempotent** (`apply` deux fois vaut `apply` une fois), **n'efface rien** (ce qu'il retire part aux archives), ne met **aucun secret, compte ou nom de modèle** dans ses réponses, garde ses preuves `alive` **peu coûteuses** (l'état local, jamais un appel à un modèle), et n'accepte que les entrées ci-dessus.

- **Les secrets** ne passent jamais dans l'entrée d'un verbe. Le serveur les donne dans `ctx.secrets` (`{ <nom>: valeur }`), à côté de `ctx.target` et du signal du run. L'adaptateur écrit un secret sur l'entrée standard du programme ou dans le coffre à secrets du runtime, jamais dans ses arguments, jamais dans un journal.
- **Le travail long est un job.** `runtime.install` et `runtime.update` tournent comme des jobs : un adaptateur dont l'installation prend plus de quelques secondes répond à `apply` par `{ ok: true, job }`, et le job dit la suite. Un adaptateur rapide peut répondre `{ ok: true }`.

## L'aiguillage {#routing}

| Exécuteur ou vérification d'un chart | Verbe de l'adaptateur lié |
|---|---|
| `runtime.install`, `runtime.update` | `runtime.install`, `runtime.update` |
| `agent.create`, `agent.archive` | `agent.render`, `agent.remove` |
| `skill.install` | `agent.render` avec `skills` seulement |
| `skill.give` | `agent.render` avec `skills: [{ id, dir }]` seulement : une compétence faite sur la machine |
| `agent.render-main` | `agent.render { agent: "main", name }` : seulement le nom de l'agent principal du runtime |
| `automation.enable`, `automation.disable`, `automation.run` | `automation.set` `on`, `off`, `once` ; pour une automatisation d'un projet ou de l'agent principal, `automation.enable` est `automation.write` et `automation.disable` est `automation.remove` |
| `runtime.bind { kind, provider, primary? }` | `bind { kind, provider, primary }` |
| `channel.connect`, `channel.pair-approve`, `channel.reconnect` | `bind { kind: "channel" }` |
| `channel.group` | `bind { kind: "channel", provider, args: { group, agent, … } }` : un groupe aiguillé vers un agent |
| `channel.topics`, `channel.rooms`, `channel.read` | `bind { kind: "channel", provider, args }`, avec `topics: true`, `rooms: true` ou `read: true` dans `args` |
| `browser.signin` | `bind { kind: "browser", provider: "agent-chrome", args: { site } }` |
| `account.add`, `account.order`, `account.remove` | `account.set` |
| `transcription.connect` | `bind { kind: "transcription", provider: "local" }` |
| `agent.message` | `send` |
| `mcp.add`, `mcp.remove`, `alta.connect`, `alta.disconnect` | `mcp.set` (`state: "off"` pour le retrait) |
| `runtime.config-set`, `runtime.read` | les aides propres de l'adaptateur : les `settings` de son manifeste ; lecture seule |
| réparations `service.restart` du runtime, `runtime.recover`, `runtime.rollback`, `runtime.settings`, `runtime.link`, `channel.reconnect` | `repair` |
| vérifications `runtime`, `agent`, `skill`, `channel`, `model`, `config`, `permission`, `identity`, `transcription`, `mcp`, `browser` | `check` |
| vérification `automation` | `observe` : le serveur lit sa liste d'automatisations |
| vérification `file` sur les fichiers d'un agent (`agent:<id>/<path>`) | `locate`, puis le serveur lit le fichier |

Le runtime lié est celui de la release du chart (`runtime: { id, version, adapter, target }` dans son enregistrement) ; hors d'un chart, celui de la machine : celui enregistré pour la machine, sinon le premier du registre qui est installé, sinon le premier du registre. Aucun runtime n'est écrit dans le code comme défaut. Une vérification à laquelle l'adaptateur lié ne répond pas est `unverifiable`, jamais `pass`. Aucun exécuteur n'est aiguillé vers `observe` : le serveur l'appelle lui-même.

## Le chart de runtime {#runtime-chart}

Un adaptateur est livré comme un chart de sorte `runtime`, `runtime-<id>`, d'origine `alta`. Il a `runtime: "<id>"`, une partie `runtime.install`, les preuves `installed` et `ready` `{ "type": "runtime", "id" }` et une preuve `alive` `{ "type": "runtime", "id", "state": "alive" }`. Il n'a ni agents, ni automatisations, ni compétences, et pas d'autres besoins que `mind` et `channel`. Sur une machine où le runtime est déjà là et en bonne santé, sa preuve `installed` passe et le chart est enregistré sans qu'aucune étape ne tourne.

<!-- example: docs-site/.generated/runtimes/runtime-chart.json#/extensions/ai.altasystem.engine/proofs -->
```json [runtime-openclaw/chart.json : extensions → ai.altasystem.engine → proofs]
(drawn from the example)
```

## Ligne de commande {#command-line}

| Commande | Fait |
|---|---|
| [`alta runtime list`](/fr/reference/cli/runtime) | les adaptateurs du registre, leurs capacités, si chacun est installé ici |
| [`alta chart plan <dir> --runtime <id>`](/fr/reference/cli/chart) | le plan d'installation sur ce runtime : ce qu'il demande, ce qui est laissé de côté |
| [`alta lint <dir>`](/fr/reference/cli/lint) | affiche aussi « runs on: … » pour chaque chart |
| [`alta runtime new <id>`](/fr/reference/cli/runtime) | un squelette d'adaptateur |
| [`alta runtime test <id>`](/fr/reference/cli/runtime) | les charts de conformité (`hello`, `clock`, `drill`, `threads`) contre un adaptateur |
| [`alta runtime test <id> --live`](/fr/reference/cli/runtime) | puis pilote les verbes sur le runtime lui-même, dans le dossier que nomme `ALTA_USER_HOME`, et vérifie que deux instances d'un même espace restent séparées : à lancer dans une machine de test, ou avec le bac à sable actif |
