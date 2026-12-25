---
title: Posséder une base de données
type: guide
description: "Déclarer le besoin database, créer la base du chart dans le Postgres choisi par le propriétaire avec database.create, et la prouver avec le check database."
---

# Posséder une base de données

À la fin de cette page, le chart crée une base de données à lui sur la machine du propriétaire et prouve qu'elle est là, sans hôte, sans port et sans mot de passe écrits dans le chart.

La machine du propriétaire a un seul Postgres pour tous les charts : celui d'Alta, ou un qui était déjà là. Le chart dit qu'il **a besoin d'une base de données**, en crée une dedans par son nom, et prouve qu'elle est là. L'endroit où se trouve le serveur n'est jamais écrit.

<Prereqs time="10 minutes">

- Un chart avec des parties : le module de [Empaqueter un module](/fr/charts/guides/module), ou n'importe quel chart créé avec `alta chart new`.
- [Les besoins](/fr/charts/concepts/needs) : ce que le propriétaire lie, et comment une partie nomme un besoin.
- Pour créer la base et s'y connecter : une machine avec Alta OS ([Installer Alta OS](/fr/start/alta-os)). Écrire le chart et lancer `alta lint` n'en demande pas.

</Prereqs>

<Steps>

<Step title="Déclarer le besoin" id="need">

Une base de données est un besoin que seul Alta OS connaît : il va dans l'extension du moteur, avec `"requires": ["ai.altasystem.engine"]` à la racine de `chart.json`. Demander `vector` seulement quand les données utilisent la recherche vectorielle (l'extension `vector`).

```json [chart.json : extensions → ai.altasystem.engine → needs]
"needs": { "database": { "features": ["vector"] } }
```

Sur une machine où le besoin est déjà lié (la mémoire d'Alta OS l'utilise), le chart reprend ce choix et rien n'est demandé au propriétaire. Sur une machine où un Postgres tourne déjà et où rien n'est encore choisi, le propriétaire choisit : l'utiliser, ou donner à Alta le sien à côté.

</Step>

<Step title="Créer la base" id="create">

Ajouter une partie qui la crée. `need:database` devient le choix du propriétaire quand la partie s'exécute.

```json [chart.json : extensions → ai.altasystem.engine → parts]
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

Le propriétaire voit une carte de plan qui nomme la base et le Postgres où elle va, et donne son accord avant que quoi que ce soit s'exécute. Une deuxième installation garde la base qui est là. Une annulation ne supprime jamais une base, donc la partie dit `"undo": "none"`.

- Le nom est une lettre minuscule, puis des lettres, des chiffres ou `_`, 31 caractères au plus.
- Il ne tourne pas sur une machine hébergée. Le dire dans la même extension, avec `"support": { "platforms": [{ "os": "macos" }, { "os": "linux" }] }`, sinon `alta lint` signale <ErrorRef id="chart.part-os" />.

</Step>

<Step title="La prouver, et continuer à la prouver" id="prove">

Le même check est la preuve « prêt » du chart. L'ajouter à `proofs.alive` quand le chart doit le dire dès que sa base ne répond plus :

```json [chart.json : extensions → ai.altasystem.engine → proofs]
"proofs": {
  "ready": [{ "type": "database", "provider": "need:database", "name": "notes", "feature": "vector" }],
  "alive": [{ "id": "store-up", "check": { "type": "database", "provider": "need:database", "name": "notes" }, "every": "5m", "part": "store" }]
}
```

```sh [Terminal]
alta lint notes-store
```

La ligne du chart dit `ok   notes-store (chart)` et la dernière ligne compte `0 errors`. Une partie ou une preuve qui nomme `need:database` dans un chart sans le besoin de la première étape donne <ErrorRef id="chart.ref-unknown" />.

</Step>

<Step title="Se connecter depuis un programme" id="connect">

Le programme demande au moteur où est la base à chaque démarrage. L'adresse ne contient pas de mot de passe ; quand la base en a un, il arrive dans l'environnement, pour un programme lancé juste après.

```sh [Terminal]
alta-database url notes      # postgresql://<role>@127.0.0.1:<port>/notes
alta-database env            # PGPASSWORD=… when there is one (never shown on a terminal)
```

Donner le mot de passe au programme dans son environnement (`PGPASSWORD`), jamais dans un argument ni dans un fichier du chart.

</Step>

</Steps>

## Pièges

| À faire | À éviter |
|---|---|
| Un besoin : `"needs": { "database": {} }` | Un hôte, un port ou un rôle écrit dans le chart |
| Une base propre au chart, à son nom | Une table dans la base d'un autre chart ; les noms `gbrain`, `inngest` et `postgres` sont refusés quand la partie s'exécute |
| L'adresse lue à chaque démarrage (`alta-database url`) | Une adresse copiée dans un fichier de réglages à l'installation : le choix du propriétaire peut changer |
| Le mot de passe dans l'environnement du programme | Un mot de passe dans un argument, un journal ou un fichier |

L'exemple complet est le chart [`examples/chart-database/notes-store`](https://github.com/altasystem-ai/alta/tree/main/examples/chart-database/notes-store) du dépôt.

<NextSteps :items="[
  { title: 'Les besoins', text: 'Un esprit, un canal, une base de données : ce que le propriétaire lie.', link: '/fr/charts/concepts/needs', kind: 'concept' },
  { title: 'Déclarer les réparations', text: 'Ce qui se passe quand une preuve ne tient plus.', link: '/fr/charts/guides/repairs', kind: 'guide' },
  { title: 'Les checks', text: 'Le check database et ses champs.', link: '/fr/reference/standards/checks', kind: 'reference' },
]" />
