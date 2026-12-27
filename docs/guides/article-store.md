# Créer une chart pour le store

Standard : `alta.chart/0.2` (la chart) et `alta.catalog/0.2` (le catalogue). Référence :
`docs/standards/alta-chart-0.2.md`, code `core/charts/chart.ts` et `core/charts/catalog.ts`.
Exemples complets : `examples/chart-data/evening-pack/` (un pack de quêtes, données seules),
`examples/chart-agent/teaser-editor/` (un agent métier payant, de bout en bout), `examples/catalog.json`.

## La tâche

Une chart est ce que le joueur ajoute à son monde depuis le store : un agent, une équipe, un module, une compétence,
un pack de quêtes, un univers, un objet cosmétique. Elle **déclare** ce qu'elle fait ; elle ne contient jamais de
code exécuté. Ses parts ne nomment que des exécuteurs d'une liste fermée, chacun avec une carte de plan et l'accord
du joueur.

## Les fichiers

Une chart est un dossier : `chart.json`, plus les fichiers qu'il nomme (les textes de ses agents, par exemple). Le
dossier porte le nom du chart (`name`).

### 1. La fiche

`name` (minuscules, 2 à 41 caractères), `version` à trois nombres, `displayName`, `description`, `author`, `license`.
Dans `extensions["ai.altasystem.store"]` : `why`, facultatif, et `price` (`free` ou `paid` : **le montant est dans le
catalogue, jamais dans la chart**).

### 2. Les systèmes

`platforms` liste les systèmes : `macos`, `linux`, `windows`. Pour en dire plus, `support` dans
`extensions["ai.altasystem.engine"]` le remplace :

<!-- example: examples/chart-agent/teaser-editor/chart.json#/extensions/ai.altasystem.engine/support -->
```json
{
  "platforms": [
    { "os": "macos", "arch": ["arm64"], "min": "14" },
    { "os": "linux", "arch": ["x64", "arm64"] }
  ],
  "hosted": "limited",
  "notes": {
    "linux": { "en": "On a hosted machine, rushes are uploaded to that machine first.", "fr": "Sur une machine hébergée, les rushes sont d'abord envoyés sur cette machine." }
  }
}
```

`hosted` : `ok` (exige `linux` et aucun besoin local), `limited` (exige une note `linux`), `no`.

### 3. L'agent et ce qu'il fait

`agents` déclare l'agent : son nom, ses instructions, son modèle, ses outils. `automations` dit ce qu'il fait tout seul,
et `checks` ce qu'il faut surveiller :

<!-- example: examples/chart-agent/teaser-editor/chart.json#/automations -->
```json
{
  "watch": {
    "title": {
      "en": "Watch the rushes",
      "fr": "Surveiller les rushes"
    },
    "schedule": {
      "every": "15m"
    },
    "prompt": {
      "file": "automations/teaser-editor-watch.message.md"
    }
  }
}
```

Le moteur en déduit les étapes de l'installation, leur ordre, ce qui défait chacune et la vérification en lecture seule
qui prouve qu'elle tient : `alta template` les affiche. Une chart de données (`kind` `content` dans l'extension du
moteur) n'a aucune étape.

### 4. Ce qui apparaît dans le monde

`extensions["alta.world"].spawn.entity` est l'entité
neutre que chaque univers nomme avec son propre vocabulaire. `scene`, au même endroit : la scène d'apparition (une scène du guide 4),
jouée quand la chart arrive.

### 5. Les quêtes de la chart

`extensions["alta.world"].quests` (l'extension Alta World de la chart) : soit une branche entière (`examples/chart-data/evening-pack/`, branche `evening-pack`), soit un fragment
`alta.quests/0.2` qui ajoute des quêtes à une branche existante (le monteur vidéo ajoute à `core`). Dans les deux cas
**l'`uid` de chaque quête porte l'id de la chart** : `evening-pack.review`, `core.teaser-editor.first-cut`.

La première quête doit produire un **premier résultat métier**, prouvé par la machine :

<!-- example: examples/chart-agent/teaser-editor/chart.json#/extensions/alta.world/quests/quests/0/steps/2 -->
```json
{
  "id": "cut",
  "kind": "mission",
  "title": { "en": "Send the editor to cut a teaser", "fr": "Envoie le monteur faire un teaser" },
  "mission": {
    "agent": "operator",
    "brief": { "en": "Cut a 30-second teaser from the clips in my rushes folder. Keep the best moments.", "fr": "Monte un teaser de 30 secondes à partir des clips de mon dossier de rushes. Garde les meilleurs moments." },
    "target": "module:teaser-editor"
  }
}
```

La mission part vers l'opérateur : seuls les cinq agents de base reçoivent des missions pour l'instant (GAPS G09).

### 6. Le catalogue

Le jeu lit un catalogue, pas les charts une par une. Une entrée donne l'empreinte du dossier de la chart
(`alta package`), son chemin et le prix :

<!-- example: examples/catalog.json#/charts/2 -->
```json
{ "id": "teaser-editor", "version": "0.2.0", "kind": "agent", "price": "paid", "amount": 9, "currency": "EUR", "sha256": "acd8deb1afcd6b38cd59c776f130b9971c95c337e3950fd3731011906958e2be", "path": "chart-agent/teaser-editor", "origin": "alta" }
```

Le montant de l'exemple est un **substitut** : les prix sont une décision du propriétaire. Un catalogue distant doit
être signé (`signature`) ; une chart de la communauté n'est jamais installée par défaut et porte sa `source`.

## La validation

1. `node tools/cli/bin/alta.mjs lint examples/chart-agent/teaser-editor` : la chart, ses fichiers et ses quêtes contre
   le jeu réel ; `npx vitest run tests/examples.test.ts` vérifie aussi le catalogue (`checkCatalog`).
2. Chaque problème nomme son champ, sa règle et la page de l'erreur (`chart.part-executor`, `chart.data-only`,
   `world.quest-uid`, `support.hosted`…).
