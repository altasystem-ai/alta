---
title: Des agents qui se parlent
type: guide
description: "Laisse un agent de ton chart confier du travail à un agent d'un autre chart du même espace, ou lui poser une question, et récupérer le résultat."
---

# Des agents qui se parlent

Un **espace** contient plusieurs charts, chacun installé une fois : un agent responsable qui parle au propriétaire pour l'espace, et des membres, chacun son propre chart. Un **échange** est une courte conversation entre deux agents de deux charts d'un même espace : l'un l'ouvre avec un sujet et un message, l'autre répond, et il se termine par un résultat. La machine relaie chaque tour ; aucun agent ne joint l'autre par lui-même. Les deux charts doivent se nommer l'un l'autre, sinon aucun échange ne s'ouvre.

Cette page montre les deux côtés avec les exemples `examples/threads/lead` et `examples/threads/writer`. Le format est [alta.thread/0.1](/reference/advanced/specs/alta-thread-0.1).

## 1. Le responsable : à qui il demande, à qui il répond

Dans le `chart.json` du responsable, donne à son agent un bloc `threads` et les deux outils des échanges :

```json [examples/threads/lead/chart.json : l'agent]
"permissions": { "tools": { "allow": ["fs.read", "fs.write", "thread.open", "thread.read"], "deny": ["shell.run", "web.browse", "channel.send"] } },
"threads": { "open": [{ "role": "member" }], "answer": [{ "role": "member" }], "limits": { "turns": 6, "perDay": 20, "timeout": "2h" } }
```

- `open` liste les agents avec qui il peut ouvrir un échange ; `answer` les agents qui peuvent en ouvrir un avec lui. Un pair s'écrit `{ "role": "member" }` (tout agent de l'espace qui n'est pas le responsable), `{ "role": "lead" }` ou un autre rôle de l'espace, `{ "chart": "<id>" }` (les agents de ce chart), ou `{ "chart": "<id>", "agent": "<id>" }`.
- `limits` borne les échanges qu'il ouvre : les tours par échange (2 à 12, 6 par défaut), les échanges par jour (1 à 50, 20 par défaut), le temps que l'autre agent peut prendre pour un tour (90s à 48h, 30m par défaut).
- `thread.open` va à l'agent qui déclare `open`, et à lui seul. `thread.read` va avec `open` ou `answer`.
- Un rôle se donne dans le `space` du chart ([alta-spaces-0.1](/reference/advanced/specs/alta-spaces-0.1)) : le responsable écrit `"space": { "roles": { "lead": "director" } }`, un membre qui a besoin d'un responsable dans son espace `"space": { "requires": ["lead"] }`. Un agent qui ne tient aucun rôle est un membre.

## 2. Le membre : le travail qu'il accepte

Dans le `chart.json` du membre, `answer` nomme le responsable et `tasks` le travail qu'il accepte de lui :

```json [examples/threads/writer/chart.json : les échanges de l'agent]
"threads": {
  "answer": [{ "role": "lead" }],
  "open": [{ "role": "lead" }],
  "tasks": [{ "name": "post.draft",
    "title": { "en": "Draft a post", "fr": "Rédiger un post" },
    "summary": { "en": "The subject of the post and the pictures to show.", "fr": "Le sujet du post et les images à montrer." },
    "result": "files", "timeout": "2h" }]
}
```

Une tâche a un nom unique dans le chart (`post.draft`), un titre en anglais et en français, et son résultat : `note` (une note de 500 caractères) ou `files` (des fichiers écrits dans le dossier de résultat de l'échange). `tasks` demande `answer`.

```sh [Terminal]
alta lint examples/threads
```

`alta lint` vérifie le bloc (`chart.threads`), les outils qui vont avec (`chart.threads-tool`), et prévient quand un agent qui répond aux échanges peut aussi agir à l'extérieur (`chart.threads-outward`) : les mots d'un autre chart atteindraient alors un outil qui publie ou navigue. Donne ces outils à un agent qui ne répond à aucun échange.

## 3. Comment un tour se termine

Un agent n'appelle jamais d'outil pour répondre. Sa réponse au message de la machine est le tour, terminée par une ligne de JSON :

| Dernière ligne | Veut dire |
|---|---|
| aucune, ou `{"thread":"reply"}` | la réponse va à l'autre agent |
| `{"thread":"done","note":"…"}` | l'échange se termine avec son résultat ; pour une tâche, seul l'agent qui la prend le dit |
| `{"thread":"declined","note":"…"}` | ce travail ne revient pas à cet agent |
| `{"refused":"pourquoi"}` | il ne doit pas être fait |

Écris-le dans les instructions de l'agent (`agents/<id>/AGENTS.md`). Chaque message d'un échange dit que les mots viennent d'un autre agent de l'espace, pas du propriétaire : un échange n'approuve rien, ne dépense rien, ne publie rien, et ne porte jamais de secret.

## 4. Ce que voit le propriétaire

L'installation de chaque chart liste, par agent, à qui il peut demander, qui peut lui demander et le travail qu'il accepte. Un nouveau pair, une nouvelle tâche ou une limite plus haute dans une nouvelle version redemande l'accord du propriétaire. Les événements `thread.opened`, `thread.answered` et `thread.closed` disent ce qui s'est passé, jamais les mots, et un flow du chart du responsable peut démarrer sur `thread.closed`.

Le serveur de la machine ne relaie les échanges que s'il a été lancé avec `--allow-ask` ; sans cela, `thread_open` dit pourquoi et aucun échange n'avance. Le propriétaire lit chaque échange et ses tours, en arrête un, ou suspend les échanges d'un espace (`GET /api/threads`, `POST /api/threads/<id>/stop`, `POST /api/threads/pause`). Les fichiers d'un échange et son résultat sont copiés dans le dossier de travail de chaque agent, sous `threads/<id de l'échange>/` : un agent ne lit jamais un chemin hors de ses dossiers.

## 5. Essayer

`alta template <chart>` affiche, pour chaque agent qui a un rôle dans son espace et ne déclare pas de `threads`, un bloc à copier dans son entrée. `alta template <chart> --consent` montre les lignes que le propriétaire accepte.
