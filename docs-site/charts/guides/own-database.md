---
title: Own a database
type: guide
description: "Declare the need database, create your chart's own database in the Postgres the owner chose with database.create, and prove it with the check database."
---

# Own a database

By the end of this page, your chart creates a database of its own on the owner's machine and proves it is there, with no host, no port and no password written in the chart.

The owner's machine has one Postgres for every chart: Alta's own, or one that was already there. Your chart says it **needs a database**, creates one in it by name, and proves it is there. You never write where the server is.

<Prereqs time="10 minutes">

- A chart with parts: the module of [Package a module](/charts/guides/module), or any chart made with `alta chart new`.
- [Needs](/charts/concepts/needs): what the owner binds, and how a part names a need.
- To create the database and connect to it: a machine with Alta OS ([Install Alta OS](/start/alta-os)). Writing the chart and `alta lint` need none.

</Prereqs>

<Steps>

<Step title="Declare the need" id="need">

A database is a need only Alta OS knows: it goes in the engine's extension, with `"requires": ["ai.altasystem.engine"]` at the root of `chart.json`. Ask for `vector` only when your data uses vector search (the extension `vector`).

```json [chart.json: extensions → ai.altasystem.engine → needs]
"needs": { "database": { "features": ["vector"] } }
```

On a machine where the need is already bound (the memory of Alta OS uses it), your chart reuses that choice and the owner is asked nothing. On a machine where a Postgres already runs and nothing is chosen yet, the owner picks: use it, or give Alta its own beside it.

</Step>

<Step title="Create your database" id="create">

Add a part that creates it. `need:database` becomes the owner's choice when the part runs.

```json [chart.json: extensions → ai.altasystem.engine → parts]
{
  "id": "store",
  "title": { "en": "The notes database", "fr": "La base des notes" },
  "do": "database.create",
  "args": { "name": "notes", "database": "need:database", "feature": "vector" },
  "requires": ["need:database"],
  "undo": "none",
  "proof": [{ "type": "database", "provider": "need:database", "name": "notes", "feature": "vector" }]
}
```

The owner sees a plan card that names the database and the Postgres it goes in, and agrees before anything runs. A second install keeps the database that is there. An undo never drops a database, so the part says `"undo": "none"`.

- The name is a lowercase letter, then letters, digits or `_`, 31 characters at most.
- It does not run on a hosted machine. Say so in the same extension, with `"support": { "platforms": [{ "os": "macos" }, { "os": "linux" }] }`, or `alta lint` reports <ErrorRef id="chart.part-os" />.

</Step>

<Step title="Prove it, and keep proving it" id="prove">

The same check is your chart's ready proof. Add it to `proofs.alive` when your chart should say so as soon as its database stops answering:

```json [chart.json: extensions → ai.altasystem.engine → proofs]
"proofs": {
  "ready": [{ "type": "database", "provider": "need:database", "name": "notes", "feature": "vector" }],
  "alive": [{ "id": "store-up", "check": { "type": "database", "provider": "need:database", "name": "notes" }, "every": "5m", "part": "store" }]
}
```

```sh [Terminal]
alta lint notes-store
```

The chart's line reads `ok   notes-store (chart)` and the last line counts `0 errors`. A part or a proof that names `need:database` in a chart without the need of the first step is <ErrorRef id="chart.ref-unknown" />.

</Step>

<Step title="Connect from your program" id="connect">

Your program asks the engine where the database is each time it starts. The address has no password in it; when the database has one, it comes in the environment, for a program started right after.

```sh [Terminal]
alta-database url notes      # postgresql://<role>@127.0.0.1:<port>/notes
alta-database env            # PGPASSWORD=… when there is one (never shown on a terminal)
```

Give the password to your program in its environment (`PGPASSWORD`), never in an argument or a file of your chart.

</Step>

</Steps>

## Pitfalls

| Do | Avoid |
|---|---|
| A need: `"needs": { "database": {} }` | A host, a port or a role written in the chart |
| A database of your own, named after your chart | A table in another chart's database; the names `gbrain`, `inngest` and `postgres` are refused when the part runs |
| The address read at each start (`alta-database url`) | An address copied into a settings file at install: the owner's choice can change |
| The password in the environment of your program | A password in an argument, a log or a file |

The complete example is the chart [`examples/chart-database/notes-store`](https://github.com/altasystem-ai/alta/tree/main/examples/chart-database/notes-store) of the repository.

<NextSteps :items="[
  { title: 'Needs', text: 'A model, a channel, a database: what the owner binds.', link: '/charts/concepts/needs', kind: 'concept' },
  { title: 'Declare repairs', text: 'What happens when a proof stops holding.', link: '/charts/guides/repairs', kind: 'guide' },
  { title: 'Checks', text: 'The check database and its fields.', link: '/reference/standards/checks', kind: 'reference' },
]" />
