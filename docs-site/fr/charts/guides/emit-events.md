---
title: Émettre des événements
type: guide
description: "Déclarer les événements que disent les agents et les programmes d'un chart, les émettre depuis la machine, et laisser un flow démarrer dessus."
---

# Émettre des événements

À la fin de cette page, le chart déclare ses événements, l'un de ses agents ou de ses programmes en dit un sur la machine du propriétaire, et un flow démarre dessus.

Un **événement** dit que quelque chose est arrivé : une commande a été payée, un brouillon est prêt, un rapport est parti. Sur la machine du propriétaire, chacun est gardé dans un journal et donné à Inngest, et un flow peut démarrer dessus. Un événement porte des faits (un identifiant, un nombre, un chemin), jamais les mots d'un message, le contenu d'un fichier ou un secret.

<Prereqs time="20 minutes">

- La commande `alta` : [Installer la CLI](/fr/start/install).
- Un chart, comme celui du [Démarrage rapide](/fr/start/quickstart). Ici, c'est `studio`.
- Pour dire un événement et démarrer un flow : un Mac avec Alta OS, son installation faite jusqu'à **Le moteur des flows** ([Installer Alta OS](/fr/start/alta-os)), et le chart installé. Déclarer et vérifier les événements n'en demande pas.

</Prereqs>

<Steps>

<Step title="Déclarer les événements" id="declare">

Dans `chart.json`, les événements vont dans l'extension du moteur : `"requires": ["ai.altasystem.engine"]` à la racine, et `events` dans `extensions["ai.altasystem.engine"]`. Lister chaque événement avec un nom, un titre en anglais et en français, et les faits qu'il porte : `needs` pour les faits que chaque événement a, `may` pour ceux qu'il peut avoir.

```json [chart.json : extensions → ai.altasystem.engine → events]
"events": [
  { "name": "draft.ready",
    "title": { "en": "A draft is ready to review", "fr": "Un brouillon est prêt à relire" },
    "needs": ["draft"], "may": ["file", "words"] }
]
```

Un nom fait un à trois mots en minuscules, joints par des points. Un fait est un mot court (`draft`, `file`, `wordCount`). Sur la machine, le nom complet de l'événement porte l'id du chart : pour le chart `studio`, c'est `chart.studio.draft.ready`. Deux charts ne partagent jamais un nom.

```sh [Terminal]
alta lint studio
```

La ligne du chart dit `ok   studio (chart)`. Un nom de quatre mots ou avec une majuscule, ou un fait listé à la fois dans `needs` et dans `may`, donne <ErrorRef id="chart.events" /> ; un titre sans son français donne <ErrorRef id="chart.texts" />.

</Step>

<Step title="Dire un événement" id="say">

Une fois le chart installé, un agent, une automatisation ou un programme du chart dit l'événement. Le code n'a besoin d'aucun client ni d'aucune clé du moteur de flows : il le dit à la machine du propriétaire, qui vérifie l'événement par rapport à ce que le chart déclare, le garde et le transmet. Chacune des façons ci-dessous refuse un événement que le chart ne déclare pas et un fait qu'il ne liste pas : ce qui est déclaré est ce que reçoivent ceux qui écoutent.

**Depuis Node**, avec `emit` du SDK :

```js [scripts/publish.mjs]
import { emit } from "@altasystem/sdk/node";

const said = await emit("draft.ready", { draft: "fire-safety", file: "/Users/me/drafts/fire-safety.md", words: 612 }, { chart: "studio" });
if (!said.ok) console.error(said.error);
```

`emit` trouve seul le serveur de la machine et ne lève jamais d'erreur : quand rien ne peut être dit (l'app est fermée, le chart ne déclare pas ce nom), il renvoie `{ ok: false, error }` et le programme continue. L'option `id`, comme dans `{ chart: "studio", id: "draft-fire-safety.ready" }`, fait qu'un même fait dit deux fois compte une fois.

**Depuis un autre langage**, envoyer la même requête au serveur de la machine. Tant qu'il tourne, le serveur garde son adresse et son jeton dans `~/.local/share/alta/server.json`, un fichier que seul le compte du propriétaire lit. Le jeton va dans l'en-tête `X-Alta-Token`, jamais dans une adresse ni sur une ligne de commande :

```py [scripts/publish.py]
import json, os, urllib.request

server = json.load(open(os.path.expanduser("~/.local/share/alta/server.json")))
body = {"name": "chart.studio.draft.ready", "data": {"draft": "fire-safety", "words": 612}}
request = urllib.request.Request(server["url"] + "/api/events", json.dumps(body).encode(), method="POST",
    headers={"X-Alta-Token": server["token"], "Origin": server["url"], "Content-Type": "application/json"})
print(json.load(urllib.request.urlopen(request))["event"]["id"])
```

**Depuis un terminal ou un script shell**, avec la commande des événements, sur une machine où le moteur de flows est installé :

```sh [Terminal]
flows-inngest event emit chart.studio.draft.ready draft=fire-safety file=/Users/me/drafts/fire-safety.md words=612 --source studio
```

Une valeur qui se lit comme un nombre, `true` ou `false` en est un ; tout le reste est un texte de 500 caractères au plus. `--id <id>` fait qu'un même fait dit deux fois compte une fois.

**Depuis un agent**, avec un outil, pas un shell. Seul Alta OS a l'outil `mcp.alta.event_emit` : il se donne donc dans la même extension, par l'id de l'agent. Dire à l'agent quand s'en servir dans ses instructions :

```json [chart.json : extensions → ai.altasystem.engine → agents]
"agents": { "editor": { "tools": ["mcp.alta.event_emit"] } }
```

L'outil prend le nom complet de l'événement et ses faits. Il est servi par le serveur MCP d'Alta pour l'instance du chart : aucun chart ne déclare ce serveur. Un chart dont les agents ont l'un de ses outils reçoit une étape pour lui, `alta`, qui relie les agents à l'installation. `alta template studio` la liste.

**Depuis un flow**, sans code : lister l'événement dans le `emits` d'une étape, et l'étape le dit quand elle est terminée.

```json [flow.json : une étape]
{ "id": "publish", "title": { "en": "Publish the draft", "fr": "Publier le brouillon" },
  "by": "script", "run": "scripts/publish.mjs", "after": ["review"],
  "emits": [{ "event": "chart.studio.draft.ready", "data": { "draft": { "from": "topic" }, "words": 612 } }] }
```

Un fait est une valeur écrite dans le flow, ou `{ "from": "<entrée>" }` pour prendre une entrée texte ou choix du run. Le moteur ajoute le run, le flow et l'étape. Une étape qui échoue ne dit rien.

Pour voir ce qui a été dit :

```sh [Terminal]
flows-inngest event list chart.studio     # the latest events of the chart
flows-inngest event names                 # every event of this machine, with its facts
```

</Step>

<Step title="Démarrer un flow dessus" id="start">

Un flow nomme l'événement dans `on` et prend ses entrées dans les faits de l'événement :

```json [flow.json : on]
"on": [
  { "event": "chart.studio.draft.ready",
    "inputs": { "draft": { "from": "file" } } }
]
```

Un flow qui démarre tout seul ne tourne qu'une fois approuvé par le propriétaire : l'installation du chart qui le livre le fait, et `alta flow approve <id>` le fait pour un flow ajouté à la main. Chaque `draft.ready` démarre alors un run, avec le fichier comme entrée `draft`.

Pour régler le rythme des démarrages, le déclencheur le dit :

| Dans le déclencheur | Ce que ça fait |
|---|---|
| `"batch": { "max": 10, "wait": "60s" }` | Un run pour les événements qui arrivent ensemble, avec tous. |
| `"quiet": "30m"` | Un run quand aucun événement de ce type n'est arrivé depuis 30 minutes, avec le dernier. Jamais avec `batch`. |
| `"limit": { "runs": 10, "per": "1h" }` | Au plus 10 démarrages par heure ; les événements en trop attendent leur tour. Avec `"over": "drop"`, ils ne démarrent rien. |
| `"key": "draft"` | Un compte par valeur de ce fait : chaque brouillon a son propre `quiet`, `limit` et `batch`. |

Un flow démarre aussi à une heure donnée, avec un horaire à la place d'un événement :

```json [flow.json : on]
"on": [
  { "schedule": "0 8 * * 1-5", "tz": "Europe/Paris", "inputs": { "topic": "the morning brief" } }
]
```

Un déclencheur qu'`alta lint` refuse donne <ErrorRef id="flow.on" />, son rythme <ErrorRef id="flow.on-pace" />, son horaire <ErrorRef id="flow.on-schedule" />.

</Step>

</Steps>

## Démarrer un flow sur ce que dit le moteur {#engine-events}

Le moteur émet ses propres événements, sans code de l'auteur : un run a démarré, fini ou échoué (`flow.run.…`), une étape aussi (`flow.step.…`), un agent a reçu du travail, a répondu, a échoué ou a refusé (`agent.…`), une personne a été sollicitée ou a répondu (`person.…`). Il dit aussi ce que le runtime des agents fait de lui-même : un tour qui a échoué (`agent.turn.failed`), un agent qui a confié un travail à un autre (`agent.messaged`), une commande qui attend une autorisation (`approval.asked`, `approval.closed`), une automatisation qui a tourné ou échoué (`automation.done`, `automation.failed`), une compétence qu'un agent a apprise (`skill.learned`). `flows-inngest event names` les liste avec leurs faits. `emit`, le serveur de la machine et l'outil des agents refusent de les dire.

Un flow démarre sur l'un d'eux comme sur l'événement d'un chart. Celui-ci confie chaque refus d'un agent à un autre agent, qui écrit quoi changer :

```json [flow.json : on]
"inputs": {
  "agent": { "kind": "text", "label": { "en": "Agent that refused", "fr": "Agent qui a refusé" } },
  "reason": { "kind": "text", "label": { "en": "Its reason", "fr": "Sa raison" } }
},
"on": [
  { "event": "agent.refused", "inputs": { "agent": { "from": "agent" }, "reason": { "from": "reason" } } }
],
"steps": [
  { "id": "analyse", "title": { "en": "Analyse the refusal", "fr": "Analyser le refus" },
    "by": "agent", "agent": "editor", "brief": "briefs/analyse.md", "writes": ["analysis"] }
]
```

`when` n'en garde qu'une partie : `"when": { "flow": "course-localization" }` pour les refus d'un seul flow, `"when": { "agent": "translator-a" }` pour un seul agent. La même forme marche sur `flow.run.failed` (fait `error`) ou `flow.step.failed`.

Un run démarré par un flow ne redémarre jamais ce flow, donc un refus pendant l'analyse ne boucle pas. L'exemple [`course-localization-crew`](https://github.com/altasystem-ai/alta/tree/main/examples/chart-flow/course-localization-crew) livre ce flow sous le nom `refusal-review`.

## Ce qui reste hors d'un événement {#stays-out}

- Les mots d'un message, la réponse d'un agent, le contenu d'un fichier : donner un chemin (`file`) à la place, et celui qui écoute le lit.
- Un secret, un jeton, un mot de passe.
- Les données privées d'une personne. Un identifiant suffit.

<NextSteps :items="[
  { title: 'Livrer des flows et des déclencheurs', text: 'Mettre dans le chart le flow qui démarre sur l\'événement.', link: '/fr/charts/guides/ship-flows', kind: 'guide' },
  { title: 'alta.event/0.1', text: 'Le format, les événements du moteur, le journal et l\'envoi à Inngest (en anglais).', link: '/reference/advanced/specs/alta-event-0.1', kind: 'reference' },
  { title: 'alta.flow/0.1', text: 'Les flows, et comment l\'un démarre sur un événement (en anglais).', link: '/reference/advanced/specs/alta-flow-0.1', kind: 'reference' },
]" />
