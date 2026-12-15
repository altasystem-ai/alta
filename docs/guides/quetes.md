# Créer un pack de quêtes

Standard : `alta.game/0.2` (une branche entière) et `alta.quests/0.2` (des quêtes ajoutées à une branche qui existe).
Référence : `docs/standards/alta-game-0.2.md`, code `core/quests/standard.ts`.
Exemple complet : `examples/quest-pack/focus.game.json` (une branche avec les sept types) et
`examples/quest-pack/core.fragment.json` (une quête ajoutée à la branche `core`).

## La tâche

Une quête fait avancer la vraie configuration de la machine. Elle n'est **finie que si la machine le prouve** (un
`check` en lecture seule), ou, à défaut, si le joueur le déclare. Elle ne lance rien d'elle-même : une étape qui
écrit passe par un exécuteur d'une liste fermée, avec une carte de plan et l'accord du joueur.

Deux façons de livrer des quêtes :

- **une nouvelle branche** : un fichier `alta.game/0.2` avec une branche (actes, compétences, quêtes) ; aujourd'hui
  elle n'entre dans le jeu que par une chart du store (guide 5) ;
- **un fragment** : `alta.quests/0.2` ajoute des quêtes, des actes, des compétences à une branche existante
  (`content/quests/*.json` ou une chart).

## Les fichiers

### 1. La branche

Le squelette d'un fichier `*.game.json` (les `…` sont à remplir) :

```text
{ "schema": "alta.game/0.2", "langs": ["en", "fr"], "branches": [
  { "id": "…", "version": "0.1.0", "title": {…}, "summary"?: {…}, "requires"?: ["…"], "support"?: {…},
    "acts":   [ { "id": 1, "title": {…}, "sub"?: {…}, "level"?: 2, "optional"?: true } ],
    "skills": [ { "id": "<branche>.…", "title": {…}, "desc"?: {…}, "agent"?: "<rôle>", "after"?: "<id de compétence>" } ],
    "quests": [ … ] } ] }
```

`id` court, `version` semver, `acts` (chapitres, numérotés par `id`, débloqués au niveau `level`), `skills` (ce que
le joueur gagne), `quests`. `support` dit sur quels systèmes la branche se joue (voir la section « Systèmes ») ;
sans `support`, tous les systèmes, et les exécuteurs d'une étape `run` sont alors comparés aux trois systèmes.
`title` est attendu partout où il est montré, mais le validateur ne le vérifie pas.

### 2. Une quête

<!-- example: examples/quest-pack/focus.game.json#/branches/0/quests/0 -->
```json
{
  "id": "quiet-hours",
  "uid": "focus.quiet-hours",
  "act": 1,
  "giver": "operator",
  "main": true,
  "title": { "en": "Set your quiet hours", "fr": "Choisis tes heures calmes" },
  "summary": { "en": "Pick when nothing may disturb you, and let the operator hold the door.", "fr": "Choisis quand rien ne doit te déranger, et laisse l'opérateur tenir la porte." },
  "requires": ["core.wake"],
  "reward": { "xp": 60, "skills": ["focus.quiet"] },
  "steps": [
    {
      "id": "when",
      "kind": "choice",
      "title": { "en": "When do you focus best?", "fr": "Quand te concentres-tu le mieux ?" },
      "choices": [
        { "id": "morning", "label": { "en": "Morning", "fr": "Le matin" } },
        { "id": "afternoon", "label": { "en": "Afternoon", "fr": "L'après-midi" } }
      ],
      "saves": "answers.focus.when"
    },
    {
      "id": "turn-on",
      "kind": "action",
      "title": { "en": "Turn on the quiet hours", "fr": "Active les heures calmes" },
      "hint": { "en": "A plan card shows what changes before anything runs.", "fr": "Une carte de plan montre ce qui change avant que rien ne parte." },
      "run": { "do": "automation.enable", "args": { "key": "focus-quiet-hours" } },
      "check": { "type": "automation", "key": "focus-quiet-hours", "enabled": true }
    }
  ]
}
```

Règles à retenir :

- `uid` = `<branche>.<id>`, unique dans tout le jeu. Le validateur refuse un `uid` qui ne commence pas par la branche.
- `giver` : l'agent qui donne la quête, parmi `daemon`, `architect`, `operator`, `reviewer`, `guardian`.
- `requires` : les `uid` de quêtes (ou les `id` de compétences) à finir avant. **Attention :** aujourd'hui aucun
  validateur ne vérifie qu'ils existent (GAPS G07) ; une faute de frappe bloque la quête pour toujours.
- `reward.xp` : l'expérience à la fin ; dans une quête de campagne, chaque étape faite donne en plus 10 points.

### 3. Les étapes

| `kind` | Ce que voit le joueur | Prouvée par |
|---|---|---|
| `check` | une vérification | son `check`, lancé par le serveur ou résolu par le cœur |
| `choice` | un choix (`choices`, `saves`) | la réponse enregistrée |
| `manual` | une case à cocher | la déclaration du joueur |
| `action` | un bouton qui ouvre une carte de plan (`run`) | son `check`, sinon la déclaration |
| `command` | une commande à copier (`cmd`) | son `check`, sinon la déclaration |
| `link` | un lien `https://` (`open`) | la déclaration |
| `mission` | envoyer un agent (`mission`, guide 4) | le retour de l'agent |

Un genre d'étape inconnu du standard est accepté s'il est bien formé (`^[a-z][a-z0-9-]{1,31}$`) : une fonctionnalité
du client le dessine (`registerStepKind`), sinon il s'affiche comme `action`.

**Les vérifications (`check`).** Elles ne lisent jamais une valeur de la machine, seulement « vrai / faux ».

| `type` | Paramètres | Où |
|---|---|---|
| `file` | `path` sous `~/` | serveur |
| `automation` | `key`, `enabled?` | serveur (carte du système) |
| `module` | `id` | serveur (carte du système) |
| `config` | `path`, `equals?` | serveur (`openclaw config get`) |
| `skill` | `name` | serveur |
| `service` | `url` en `http://127.0.0.1:<port>` | serveur |
| `entity` | `id`, `state[]` | cœur, d'après la carte |
| `world` | `kind`, `state[]`, `min?`, `max?` | cœur, d'après la carte |
| `answer` | `key` | cœur, d'après les réponses |
| `item` | `id` | cœur ou serveur |

Ces paramètres ne sont écrits nulle part ailleurs que dans `server/checks/*.mjs` et ne sont pas validés : un `type`
inconnu passe le validateur et devient « invérifiable » en jeu (GAPS G07, G31).

**Les étapes qui écrivent (`run`).** `run.do` nomme un exécuteur de la liste fermée (`core/runs/executors.ts`) :
`automation.enable`, `workflow.install`, `skill.install`… Le validateur refuse un exécuteur inconnu ou qui ne tourne
pas sur un système déclaré.

## Les types de quêtes

`type` absent = `campaign`. Les autres types ont chacun leur règle, vérifiée par `checkGame` :

| Type | Ce qu'il faut écrire | Exemple |
|---|---|---|
| `campaign` | rien de plus | `focus.quiet-hours` |
| `instant` | une seule étape, 10 à 30 xp | `focus.pin-note` |
| `daily` | `reset` (`every: day` ou `week`, `at: "HH:MM"`, `weekday` pour la semaine) ; au moins une étape prouvée par la machine ; 60 xp par jour et par branche au plus | `focus.evening-review`, `focus.weekly-plan` |
| `repeatable` | `repeat` (`cooldownS`, `max`) ; au plus 30 xp ; une étape prouvée par la machine | `focus.inbox-sweep` |
| `repair` | `origin` et une étape `check` de type `entity` | `focus.quiet-hours-down` |
| `system` | rien de plus ; 20 xp donnés par incident | `focus.nothing-broken` |
| `personal` | `origin` (`kind: task`) ; 5 xp au plus | `focus.call-back` |

Unités : `reset.at` est une heure **locale** du joueur (`"04:00"` par défaut), `weekday` 1 = lundi à 7 = dimanche ;
`repeat.cooldownS` est en secondes entre deux tours, `repeat.max` le nombre total de tours (pas par jour).

Une quête quotidienne :

<!-- example: examples/quest-pack/focus.game.json#/branches/0/quests/2 -->
```json
{
  "id": "evening-review",
  "uid": "focus.evening-review",
  "act": 2,
  "giver": "daemon",
  "type": "daily",
  "reset": { "every": "day", "at": "18:00" },
  "title": { "en": "Evening review", "fr": "Bilan du soir" },
  "requires": ["focus.first-block"],
  "reward": { "xp": 20 },
  "steps": [
    { "id": "write", "kind": "check", "title": { "en": "Write three lines in today's note", "fr": "Écris trois lignes dans la note du jour" }, "check": { "type": "file", "path": "~/Documents/focus/today.md" } }
  ]
}
```

Une quête de réparation, liée à une entité de la carte :

<!-- example: examples/quest-pack/focus.game.json#/branches/0/quests/6 -->
```json
{
  "id": "quiet-hours-down",
  "uid": "focus.quiet-hours-down",
  "act": 2,
  "giver": "guardian",
  "type": "repair",
  "origin": { "kind": "entity", "ref": "automation:focus-quiet-hours" },
  "target": "automation:focus-quiet-hours",
  "title": { "en": "The quiet hours stopped", "fr": "Les heures calmes se sont arrêtées" },
  "why": { "en": "The automation that holds your quiet hours is in error.", "fr": "L'automatisation qui tient tes heures calmes est en erreur." },
  "reward": { "xp": 40 },
  "steps": [
    { "id": "restart", "kind": "action", "title": { "en": "Turn it back on", "fr": "Rallume-la" }, "run": { "do": "automation.enable", "args": { "key": "focus-quiet-hours" } } },
    { "id": "healthy", "kind": "check", "title": { "en": "It runs again", "fr": "Elle tourne à nouveau" }, "check": { "type": "entity", "id": "automation:focus-quiet-hours", "state": ["running", "ok"] } }
  ]
}
```

Les identifiants d'entités suivent la carte : `module:<id>`, `automation:<id>`, `agent:<rôle>`, `peer:<nom>`.
Une quête de réparation écrite à la main vise **une** entité précise. Les réparations « pour toute automation en
panne » sont générées par le client (`registerQuestSource`, branche `_repair`) : on ne peut pas encore les écrire comme
des données (GAPS G32).

## Systèmes et mode hébergé

`support` (sur la branche ou la quête) liste les systèmes ; une valeur par système s'écrit comme une table
(`PerOS`) qui doit couvrir exactement les systèmes déclarés :

<!-- example: examples/quest-pack/core.fragment.json#/quests/0/support -->
```json
{
  "platforms": [{ "os": "macos", "min": "14" }, { "os": "linux" }],
  "hosted": "limited",
  "notes": { "linux": { "en": "In a hosted world there is no downloads folder to tidy.", "fr": "Dans un monde hébergé, il n'y a pas de dossier de téléchargements à ranger." } }
}
```

`cmd`, `open` et `run` acceptent une table par système. **Pas `check`** : pour un chemin qui change selon le système,
il faut deux étapes avec `os: ["macos"]` et `os: ["linux"]` (voir `examples/chart-agent/teaser-editor/chart.json`,
GAPS G10). Une étape `when` ne s'affiche que si une réponse vaut une valeur donnée.

## Un fragment

<!-- example: examples/quest-pack/core.fragment.json#/skills -->
```json
[
  { "id": "core.tidy", "title": { "en": "Tidy machine", "fr": "Machine rangée" }, "agent": "guardian" }
]
```

Un fragment nomme sa `branch` (qui doit exister), puis ses `skills`, `acts` et `quests`. Il ne peut pas créer de
branche (GAPS G18). Un `uid` déjà présent dans le jeu est refusé.

## La validation

1. `npx vitest run tests/examples.test.ts` (voir [README](README.md)) : `checkGame` pour `*.game.json`,
   `checkFragment` pour `*.fragment.json`.
2. Messages fréquents :
   - `focus.x: uid must start with the branch id focus.` : préfixez le `uid` ;
   - `focus.x: reset is required for daily quests and only for them` ;
   - `focus.x: a daily quest needs at least one step proven by the machine` : ajoutez un `check` (pas `answer`) ou
     une mission ;
   - `focus.x/step: run.do shell.run is not an executor` : seuls les exécuteurs de la liste fermée sont permis ;
   - `undefined: uid must start with the branch id core.` : une quête n'a pas de `uid` (message à améliorer, G19).
3. Ce que le validateur **ne voit pas** et que vous devez relire vous-même : `requires`, `act`, `giver`,
   `reward.skills`, `when.answer`, `choices` d'une étape `choice`, le `type` d'un `check`, l'agent d'une mission
   (GAPS G07).
