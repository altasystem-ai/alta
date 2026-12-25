---
title: Des agents qui se parlent
type: guide
description: "Laisser un agent d'un chart confier du travail à un agent d'un autre chart du même espace, ou lui poser une question, et récupérer le résultat."
---

# Des agents qui se parlent

À la fin de cette page, un agent du chart confie du travail à un agent d'un autre chart du même espace, ou lui pose une question, et récupère le résultat. Les deux charts passent `alta lint`, et `alta template` montre ce que le propriétaire accepte.

Un **échange** est une courte conversation entre deux agents de deux charts d'un même espace : l'un l'ouvre avec un sujet et un message, l'autre répond, et il se termine par un résultat. La machine relaie chaque tour ; aucun agent ne joint l'autre par lui-même. Les deux charts doivent se nommer l'un l'autre, sinon aucun échange ne s'ouvre.

<Prereqs time="20 minutes">

- La commande `alta` : [Installer la CLI](/fr/start/install).
- Deux charts d'agent prévus pour un même espace, un responsable et un membre : [Installer un agent dans un espace](/fr/charts/guides/spaces). Ici, ce sont les dossiers `lead` et `writer`.
- Pour voir un échange avancer : une machine avec Alta OS et les deux charts installés dans le même espace ([Installer un chart sur un Mac](/fr/start/first-install)). Les étapes ci-dessous n'en ont pas besoin.

</Prereqs>

```sh [Terminal]
alta template lead
```

Pour chaque agent qui a un rôle dans son espace et ne déclare pas de `threads`, `alta template` affiche un bloc à copier dans l'entrée de l'agent. Les étapes ci-dessous le remplissent.

<Steps>

<Step title="Le responsable : à qui il demande, à qui il répond" id="lead">

Dans le `chart.json` du responsable, donner à son agent un bloc `threads` et les deux outils des échanges. Les deux vont dans l'extension du moteur, par l'id de l'agent, avec `"requires": ["ai.altasystem.engine"]` à la racine :

```json [lead/chart.json : extensions → ai.altasystem.engine → agents]
"agents": {
  "director": {
    "tools": ["thread.open", "thread.read"],
    "threads": { "open": [{ "role": "member" }], "answer": [{ "role": "member" }], "limits": { "turns": 6, "perDay": 20, "timeout": "2h" } }
  }
}
```

- `open` liste les agents avec qui il peut ouvrir un échange ; `answer` les agents qui peuvent en ouvrir un avec lui. Un pair s'écrit `{ "role": "member" }` (tout agent de l'espace qui n'est pas le responsable), `{ "role": "lead" }` ou un autre rôle de l'espace, `{ "chart": "<id>" }` (les agents de ce chart), ou `{ "chart": "<id>", "agent": "<id>" }`.
- `limits` borne les échanges qu'il ouvre : les tours par échange (2 à 12, 6 par défaut), les échanges par jour (1 à 50, 20 par défaut), le temps que l'autre agent peut prendre pour un tour (90s à 48h, 30m par défaut).
- `thread.open` va à l'agent qui déclare `open`, et à lui seul. `thread.read` va avec `open` ou `answer`. Un bloc sans son outil donne <ErrorRef id="chart.threads-tool" />.

Le rôle lui-même se donne dans `space`, dans la même extension : le responsable écrit `"space": { "roles": { "lead": "director" } }`, et un membre qui a besoin d'un responsable dans son espace écrit `"space": { "requires": ["lead"] }`. Un agent qui ne tient aucun rôle est un membre.

</Step>

<Step title="Le membre : le travail qu'il accepte" id="member">

Dans le `chart.json` du membre, `answer` nomme le responsable et `tasks` le travail qu'il accepte de lui :

```json [writer/chart.json : extensions → ai.altasystem.engine → agents → writer]
"threads": {
  "answer": [{ "role": "lead" }],
  "open": [{ "role": "lead" }],
  "tasks": [{ "name": "post.draft",
    "title": { "en": "Draft a post", "fr": "Rédiger un post" },
    "summary": { "en": "The subject of the post and the pictures to show.", "fr": "Le sujet du post et les images à montrer." },
    "result": "files", "timeout": "2h" }]
}
```

Une tâche a un nom unique dans le chart (`post.draft`), un titre en anglais et en français, et son résultat : `note` (une note de 500 caractères) ou `files` (des fichiers écrits dans le dossier de résultat de l'échange). `tasks` demande `answer` : sans lui, `alta lint` signale <ErrorRef id="chart.threads" />. Cet agent déclare `open` et `answer` : ses `tools` prennent aussi `thread.open` et `thread.read`.

</Step>

<Step title="Dire comment un tour se termine" id="turn">

Un agent n'appelle jamais d'outil pour répondre. Sa réponse au message de la machine est le tour, terminée par une ligne de JSON :

| Dernière ligne | Veut dire |
|---|---|
| aucune, ou `{"thread":"reply"}` | la réponse va à l'autre agent |
| `{"thread":"done","note":"…"}` | l'échange se termine avec son résultat ; pour une tâche, seul l'agent qui la prend le dit |
| `{"thread":"declined","note":"…"}` | ce travail ne revient pas à cet agent |
| `{"refused":"pourquoi"}` | il ne doit pas être fait |

L'écrire dans les instructions de l'agent (`agents/<id>/AGENTS.md`). Chaque message d'un échange dit que les mots viennent d'un autre agent de l'espace, pas du propriétaire : un échange n'approuve rien, ne dépense rien, ne publie rien, et ne porte jamais de secret.

</Step>

<Step title="Vérifier les deux charts" id="check">

```sh [Terminal]
alta lint lead writer
alta template writer --consent
```

`alta lint` affiche `ok   lead (chart)`, `ok   writer (chart)` et `2 checked, 0 errors`. `alta template --consent` affiche les lignes que le propriétaire accepte, dont à qui l'agent peut demander, qui peut lui demander (`the lead agent of the space`), le travail qu'il accepte (`Draft a post`) et ses limites.

Un avertissement <ErrorRef id="chart.threads-outward" /> veut dire qu'un agent qui répond aux échanges peut aussi agir à l'extérieur : les mots d'un autre chart atteindraient alors un outil qui publie ou navigue. Donner ces outils à un agent qui ne répond à aucun échange.

</Step>

</Steps>

## Ce que voit le propriétaire

L'installation de chaque chart liste, par agent, à qui il peut demander, qui peut lui demander et le travail qu'il accepte. Un nouveau pair, une nouvelle tâche ou une limite plus haute dans une nouvelle version sont redemandés quand le propriétaire met à jour.

Le propriétaire lit chaque échange et ses tours, en arrête un, ou suspend les échanges d'un espace (`GET /api/threads`, `POST /api/threads/<id>/stop`, `POST /api/threads/pause`). Les événements `thread.opened`, `thread.answered` et `thread.closed` disent ce qui s'est passé, jamais les mots, et un flow du chart du responsable peut démarrer sur `thread.closed`.

## Sur la machine

- Le serveur du propriétaire ne relaie les échanges que s'il a été lancé avec `--allow-ask`, comme le lance l'app Mac. Sans cela, `thread_open` dit pourquoi et aucun échange n'avance.
- Les fichiers d'un échange et son résultat sont copiés dans le dossier de travail de chaque agent, sous `threads/<id de l'échange>/` : un agent ne lit jamais un chemin hors de ses dossiers.
- Le moteur ajoute ses propres limites : un agent a quatre échanges ouverts à la fois au plus, et un espace deux cents par jour.

Les deux charts de cette page sont dans le dépôt : [`examples/threads`](https://github.com/altasystem-ai/alta/tree/main/examples/threads).

<NextSteps :items="[
  { title: 'Partager ce que sait un espace', text: 'Ce que les agents d\'un espace lisent et écrivent ensemble.', link: '/fr/charts/guides/space-knowledge', kind: 'guide' },
  { title: 'Émettre des événements', text: 'Démarrer un flow quand un échange se ferme.', link: '/fr/charts/guides/emit-events', kind: 'guide' },
  { title: 'alta.thread/0.1', text: 'Le format : pairs, tâches, limites, tours (en anglais).', link: '/reference/advanced/specs/alta-thread-0.1', kind: 'reference' },
]" />
