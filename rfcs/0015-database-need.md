# RFC 0015: A `database` need: the store a chart keeps its data in

| | |
|---|---|
| State | draft |
| Format | `alta.chart/0.1` (need kind `database`, providers `postgres-own` and `postgres-existing`, check type `database`, new) |
| Issue | none (asked by the owner on 2026-12-11) |
| Authors | the maintainers |

## Problem

Two charts keep data in Postgres: `alta-os` (the memory) and `flows-inngest` (the runs of the flows). Neither says
so. The engine's install part assumes one thing: a Homebrew Postgres on `127.0.0.1:5432` that accepts the owner's
user with no password. The port is written in ten files.

On a machine where a Postgres already runs, this breaks in three ways:

- a Postgres of another major, or one that asks for a password, makes the memory part fail with a line that names
  no way out. The install never asks which database to use and never asks for a password;
- the owner cannot say "leave mine alone, install another one";
- the flows module looks for the memory's database, hides the connection error, and keeps its runs in a SQLite
  file without saying why.

An author who writes a chart that needs a database has nothing to write at all.

## Proposal

A database is a **need** (`alta-chart-0.1` §4a), like a mind, a channel or embeddings: the chart names the need,
the owner binds it once to a provider, every chart reuses the binding.

### The need

```json
"needs": { "database": { "features": ["vector"] } }
```

`database` joins `NEED_KINDS`. Its features (closed): `vector` (the extension `vector` can be created in the
chart's database). Default `why`: "It needs a database to keep its data." / « Il a besoin d'une base de données
pour garder ses données. » What leaves the machine: nothing, both providers are local (`NEED_DATA` has no word
for it; the generated `external.services` gets no row).

A chart never names Postgres, a host, a port, a role or a password. It gets one database of its own, named after
the chart (`alta-os` keeps the name `gbrain` the memory already uses; `flows-inngest` keeps `inngest`), created by
the part that applies the need.

### The providers

| Provider | Kind | Local | Features | Service | Sign-ins | Proof | Repairs |
|---|---|---|---|---|---|---|---|
| `postgres-own` | database | yes | vector | none | none | `database { provider: postgres-own }` | `service.restart { id: postgres }` |
| `postgres-existing` | database | yes; only on a machine where a Postgres answers on the loopback (`has: ["postgres"]`) | vector when that Postgres has the extension | none | `signin.cli` postgres, flow `secret` | `database { provider: postgres-existing }` | `signin.again` |

- **`postgres-own`**: a Postgres that is Alta's own. Its own data folder (`~/.local/share/alta/postgres`), its own
  service (`ai.altasystem.postgres`: a LaunchAgent on macOS, the systemd user service Linux already has), loopback
  only, trust for the owner's user, no password. Its port is `5432` when nothing listens there, else the first free
  port from `5433` to `5442`. The engine's word: `own`.
- **`postgres-existing`**: the Postgres that already answers on the loopback. Nothing of it is stopped, moved or
  reconfigured: no `pg_hba.conf`, no setting, no restart. The part creates the chart's database in it and nothing
  else. The engine's word: `existing`.

There is no path for a machine installed before this RFC: a Homebrew Postgres on `5432` that holds a database
`gbrain` is a Postgres found on the machine like any other, and the owner is asked.

### The choice

The existing rules of `bind` decide, with one new machine fact:

- `postgres` joins the facts a machine has (`Host.has`): a Postgres that is not Alta's own answers on the loopback
  (`127.0.0.1`, ports `5432` to `5442`). Read-only: `pg_isready`, then one `SELECT` if it lets the owner's user in.
- No such Postgres: `postgres-existing` is not a candidate (rule 1); `postgres-own` is the one candidate and has
  nothing to connect, so it is bound with no question (rule 3).
- One answers and the owner has no default of the kind yet: both are candidates and the consent step asks
  (rule 6). The recommendation order is the table's (`postgres-own` first); a chart may say
  `"prefer": ["postgres-existing"]`. The owner's answer becomes their default of the kind (the answers key
  `database`): the next chart reuses it (rule 4).
- The consent line: "Alta OS will keep its data in a Postgres of its own · change" / « Alta OS gardera ses
  données dans un Postgres à lui · changer », or "… in the Postgres already on this machine (port 5432)" / « … dans
  le Postgres déjà présent sur cette machine (port 5432) ».

### The password

`postgres-existing` has one sign-in, `need-postgres`: `signin.cli` with the tool `postgres`, flow `secret`. Its
proof is `signin { tool: postgres }`: the tool's status command exits 0 when the Postgres lets Alta in. On a
Postgres that trusts the owner's user (the default of Homebrew and of Postgres.app) the proof is already met and
the step asks nothing. Otherwise the page shows one password field.

- What is typed: the password of the role `postgres`, or `<role>:<password>` for another role that may create a
  role and a database. It goes from the page to the owner's server, then on standard input to the tool's program
  (`alta-database set`, an Engine command), which gives it to `psql` in that program's environment only. Never an
  argument, a file, a log, a URL, the run journal, or read back.
- The program uses it once: it creates the role `alta` (LOGIN, CREATEDB) with a password it makes on the machine
  (32 random bytes), and keeps that one in the owner's keychain (service `alta-database`; on Linux a file of mode
  600 in `~/.config/alta/`). The password the owner typed is not kept.
- An extension is created by a superuser only. While the typed password is there, the program makes a template
  database, `alta_template`, that holds each extension the server offers (`vector`); a chart's database with the
  feature is a copy of it, so Alta's role never needs more than CREATEDB.
- The programs that read the database get the password from the keychain at start, in their environment
  (`PGPASSWORD`), or in their own settings file of mode 600 when they have one and read nothing else
  (`~/.gbrain/config.json`, `<flows home>/inngest.env`).

### The address

One file says where the database is, for every program of the engine: `~/.config/alta/database.toml`, mode 600,
written by the part that applies the need, no secret in it.

```toml
provider = "own"          # or "existing"
host = "127.0.0.1"
port = 5433
role = "ada"              # the owner's user, or "alta" on a Postgres with a password
password = "keychain"     # or "none"
```

The memory part, the flows module, the backup, the fresh start and the checks read it instead of a constant.
Absent: no database is set up yet, and a program that needs one says so.

### The check

```
Check { type: "database", provider: "postgres-own" | "postgres-existing", feature?: "vector", name?: <database> }
```

Read-only: the Postgres of the address file answers, lets Alta in, is on the loopback only for `postgres-own`,
holds the database `name` when given, and has the extension available when `feature` is given. It says which of
these failed, never the password. Sentence: "The database answers." / « La base de données répond. »

### The chart's database

An executor creates it, so that an author's chart does what `alta-os` does:

```json
{ "id": "store", "do": "database.create", "args": { "name": "notes", "database": "need:database" },
  "proof": [{ "type": "database", "provider": "need:database", "name": "notes" }] }
```

`database.create { name, database, feature? }`: capability `setup`, a plan card ("Create the database notes"),
a constant argv (`alta-database create <name> [--feature vector]`), undo `none` (a database is never dropped by
an undo: the card says so). `name` is `^[a-z][a-z0-9_]{0,30}$`; `gbrain`, `inngest`, `alta_template` and the
server's own (`postgres`, `template0`, `template1`) are refused: `alta-os` and `flows-inngest` create theirs in
their own install. A second run keeps what is there.

### The engine's part

- `alta-step memory` takes `--database own|existing` (the word of the need, the answers key `database`). With
  none, on a machine where a Postgres that is not Alta's answers, the part stops with a `need` (`database`): it
  never picks one by itself.
- `flows-inngest` declares `"needs": { "database": {} }`, its part requires `need:database` and proves
  `database { provider: need:database, name: inngest }`: its runs are in the database `inngest` of the owner's
  Postgres, whose address it reads from `alta-database` each time Inngest starts (the password, when there is one,
  in the environment). A database that does not answer is a FAIL that says so: the connection error is never
  hidden. The SQLite store and `--store` are gone: `postgres-own` can always be installed, so a machine with no
  database gets one.

## Rules

- `chart.need-kind`, `chart.need-feature`, `chart.need-accept`, `chart.need-default-provider`: unchanged, they
  read the two tables.
- `chart.need-database-name` (error): a part applied with `need:database` whose chart id is not a valid database
  name once `-` is `_` (it always is: a chart id is `^[a-z][a-z0-9-]*$`; the rule guards the table of the two
  historical names).
- `proof.database-provider` (error): a check `database` names a provider that is not of the kind.

## Compatibility

Additive: a chart without the need stays valid. An older reader refuses the kind `database`: a chart that uses it
sets `requires.alta` to the version that ships it. `alta-os` gains the need in a minor version. Nothing is kept for a machine installed before: no
fallback, no migration.

## Security and privacy

- A chart cannot name a host: both providers are on the loopback of the owner's machine. A database elsewhere is
  not in this RFC.
- A chart gets its own database, not the others'. On `postgres-own` every chart's database belongs to the owner's
  user, as today. On `postgres-existing` with a password they belong to the role `alta`, which owns nothing else.
- The detection reads only: a port that answers, the server's version. It never lists the owner's databases in a
  report.
- The typed password is used once and not kept; what is kept is a password made on the machine, in the keychain.
- Choosing `postgres-existing` adds a database to a Postgres the owner backs up their own way: the plan card says
  that the memory will live there.

## How it is shown

The consent step shows the need as any other. With two candidates:

- "Where should it keep its data?" / « Où garder ses données ? »
- "A Postgres of its own (recommended): installed for it, on its own port, nothing else touched." / « Un Postgres à
  lui (recommandé) : installé pour lui, sur son propre port, rien d'autre n'est touché. »
- "The Postgres already on this machine (port 5432): a database is added to it." / « Le Postgres déjà présent sur
  cette machine (port 5432) : une base y est ajoutée. »

The sign-in step, only when that Postgres asks for a password: "Password of the Postgres role `postgres`" /
« Mot de passe du rôle Postgres `postgres` », with the sentence "Used once to create a role for Alta; not kept." /
« Utilisé une fois pour créer un rôle pour Alta ; non conservé. »

## Alternatives

- **Do nothing but better messages.** The install still cannot use a Postgres with a password, and still cannot
  leave one alone.
- **A value of the chart `alta-os` (`database: own | existing`).** One chart only; the flows module would ask
  again, and another author's chart could not say it needs a database.
- **A generic "dependency" block in a chart (detect, reuse, install, credentials as fields).** It lets a
  downloaded file describe a detection and an install: the closed lists stay closed, a provider is a row of the
  engine with its code.
- **Keep the typed password.** Simpler, but Alta would hold the owner's administrator password of a database that
  is not its own.

## Implementation and examples

1. `core/charts/needs.ts` (kind, features, two rows), `core/platform/platform.ts` (fact `postgres`),
   `core/steps/checks.ts` and `server/checks/database.mjs`, `core/runs/signin.ts` (tool `postgres`), the SDK
   (schemas, rules, descriptions, the errors page), the standard's page, an author guide in English and French.
2. The engine: `alta-database` (address file, detection, `set`, `status`), the memory part (`--database`, the own
   cluster on macOS, the existing one), every reader of the port (backup, fresh start, checks), `engine/STEPS.md`.
3. `flows-inngest`: the need, the address file, no hidden error.
4. Tests with the fakes (`tests/fakes/lib/postgres.mjs`): no Postgres, Alta's own, another one with trust, another
   one with a password, another major.

## Open questions

1. The role typed with the password: `<role>:<password>` in one field, or a second field that is not secret?
2. Should `postgres-own` on macOS use Homebrew's binaries with Alta's own data folder and LaunchAgent (as on
   Linux), or a second Homebrew service? The first is proposed: a formula has one service.
3. Moving an installed machine from one provider to the other (dump and restore) is not in this RFC: changing the
   binding of an installed chart is refused with a sentence that says so.
4. A database on another machine (the owner's server) is a third provider, later.
5. Answered: the repair that restarts Alta's own Postgres is `service.restart { id: postgres }`. The service
   `postgres` is declared by the chart whose part installs that Postgres (`alta-os`), as `ollama` is.

## Changes during comment
