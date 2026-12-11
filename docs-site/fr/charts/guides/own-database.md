---
title: Donner une base de données à ton chart
type: guide
description: "Déclare le besoin database, crée la base de ton chart dans le Postgres choisi par le propriétaire avec database.create, et prouve-la avec le check database."
---

# Donner une base de données à ton chart

Ton chart garde ses données dans une base à lui, et tu n'écris jamais où se trouve le serveur. La machine du propriétaire a un seul Postgres pour tous les charts : celui d'Alta, ou un qui était déjà là. Ton chart dit qu'il **a besoin d'une base de données**, en crée une dedans par son nom, et prouve qu'elle est là. Aucun hôte, aucun port et aucun mot de passe n'apparaît dans ton chart.

<Prereqs time="10 minutes">

- Un chart avec des parties : le module de [Empaqueter un module](/fr/charts/guides/module), ou n'importe quel chart fait avec `alta chart new`.
- [Les besoins](/fr/charts/concepts/needs) : ce que le propriétaire lie, et comment une partie nomme un besoin.

</Prereqs>

<Steps>

<Step title="Déclarer le besoin" id="need">

Ajoute le besoin à ton chart. Demande `vector` seulement quand tes données utilisent la recherche vectorielle (l'extension `vector`).

```json [chart.json: needs]
"needs": { "database": { "features": ["vector"] } }
```

Sur une machine où le besoin est déjà lié (la mémoire d'Alta OS l'utilise), ton chart reprend ce choix et rien n'est demandé au propriétaire. Sur une machine où un Postgres tourne déjà et où rien n'est encore choisi, le propriétaire choisit : l'utiliser, ou donner à Alta le sien à côté.

</Step>

<Step title="Créer ta base" id="create">

Ajoute une partie qui la crée. `need:database` devient le choix du propriétaire quand la partie s'exécute.

```json [chart.json: parts]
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

Le propriétaire voit une carte qui nomme la base et le Postgres où elle va, et donne son accord avant que quoi que ce soit s'exécute. Une deuxième installation garde la base qui est là. Une annulation ne supprime jamais une base, donc la partie dit `"undo": "none"`. L'exécuteur demande la capacité `setup` : ajoute-la à `capabilities`.

</Step>

<Step title="La prouver, et continuer à la prouver" id="prove">

Le même check est la preuve « prêt » de ton chart. Ajoute-le à `proofs.alive` quand ton chart doit le dire dès que sa base ne répond plus :

```json [chart.json: proofs]
"proofs": {
  "ready": [{ "type": "database", "provider": "need:database", "name": "notes", "feature": "vector" }],
  "alive": [{ "id": "store-up", "check": { "type": "database", "provider": "need:database", "name": "notes" }, "every": "5m", "part": "store" }]
}
```

```sh [Terminal]
alta lint notes-store
```

</Step>

<Step title="Se connecter depuis ton programme" id="connect">

Ton programme demande au moteur où est la base à chaque démarrage. L'adresse ne contient pas de mot de passe ; quand la base en a un, il arrive dans l'environnement, pour un programme lancé juste après.

```sh [Terminal]
alta-database url notes      # postgresql://<role>@127.0.0.1:<port>/notes
alta-database env            # PGPASSWORD=… quand il y en a un (jamais affiché dans un terminal)
```

Donne le mot de passe à ton programme dans son environnement (`PGPASSWORD`), jamais dans un argument ni dans un fichier de ton chart.

</Step>

</Steps>

## Pièges

| À faire | À éviter |
|---|---|
| Un besoin : `"needs": { "database": {} }` | Un hôte, un port ou un rôle écrit dans le chart |
| Une base à toi, au nom de ton chart | Une table dans la base d'un autre chart ; les noms `gbrain`, `inngest`, `postgres` sont refusés |
| L'adresse lue à chaque démarrage (`alta-database url`) | Une adresse copiée dans un fichier de réglages à l'installation : le choix du propriétaire peut changer |
| Le mot de passe dans l'environnement de ton programme | Un mot de passe dans un argument, un journal ou un fichier |

L'exemple complet est `examples/chart-database/notes-store/chart.json`.

<NextSteps :items="[
  { title: 'Les besoins', text: 'Un esprit, un canal, une base de données : ce que le propriétaire lie.', link: '/fr/charts/concepts/needs', kind: 'concept' },
  { title: 'Dire comment ton chart se répare', text: 'Ce qui se passe quand une preuve ne tient plus.', link: '/fr/charts/guides/repairs', kind: 'guide' },
  { title: 'Les checks', text: 'Le check database et ses champs.', link: '/fr/reference/standards/checks', kind: 'reference' },
]" />
