# Créer un univers

Standard : `alta.universe/0.1` (le pack) et `alta.art/0.1` (la direction artistique).
Référence : `docs/standards/alta-universe-0.1.md`, code `core/universe/pack.ts` et `core/universe/contract.ts`.
Exemple complet : `examples/universe/` (Loomhollow, un monde de tisserands).

## La tâche

Un univers est un **habillage** : il donne des mots, des couleurs, des textes, un guide et une direction artistique
à un monde dont les concepts ne changent jamais. Les mêmes quêtes, les mêmes entités (`core`, `agent`, `module`,
`automation`…) et les mêmes règles se jouent sous tous les univers. Un pack ne contient **que des données** : pas de
code, pas de CSS, aucune adresse.

## Les fichiers

Un pack est, pour le validateur, un seul objet JSON. Pour l'écrire, on le découpe comme un dossier d'univers
(`universes/<id>/`) plus `art.json` ; le test assemble les fichiers (il n'existe pas encore d'outil pour le faire,
GAPS G16) :

| Fichier | Champ du pack | Obligatoire |
|---|---|---|
| `universe.json` | `manifest` | oui |
| `vocabulary.json` | `vocabulary` | oui |
| `palette.json` | `palette` | oui |
| `copy/en.json`, `copy/fr.json` | `copy.en`, `copy.fr` | `en` oui |
| `art.json` | `art` | oui |
| `onboarding.json` | `onboarding` | **oui** (la page du standard dit « optionnel » : c'est faux aujourd'hui, GAPS G14) |
| `cinematics.json` | `cinematics` | non |

### 1. Le manifeste

<!-- example: examples/universe/universe.json -->
```json
{
  "id": "loomhollow",
  "order": 9,
  "name": "Loomhollow",
  "tagline": "Every mind is a tapestry.",
  "version": "0.1.0",
  "languages": ["en", "fr"],
  "fonts": { "display": "serif", "body": "rounded" },
  "distinctive": ["loomhollow", "spindle", "bobbin", "shuttlewing", "knotwork", "moth"]
}
```

- `id` : minuscules, unique ; `name` : unique aussi (le validateur refuse un nom déjà pris).
- `order` : la place dans le sélecteur de mondes (le plus petit s'ouvre en premier) ; les univers livrés prennent 1 à 3.
- Seuls `universe.json`, `vocabulary.json`, `palette.json` et `copy/*.json` n'ont pas de champ `schema` ; `art.json`
  commence par `"schema": "alta.art/0.1"`, `onboarding.json` par `"schema": "alta.onboarding/0.2"`,
  `cinematics.json` par `"schema": "alta.cinematics/0.1"`.
- `fonts` : **un nom** parmi `grotesk`, `serif`, `mono`, `rounded`, jamais une police téléchargée. Les univers écrits à
  la main (`universes/*/universe.json`) mettent des piles CSS ici : leur manifeste n'est donc pas un manifeste de pack
  valide (GAPS G15).
- `distinctive` : au moins 4 mots **propres à cet univers**. Le test de pureté les interdit dans `core/`, `content/`
  et `client/`. Un mot déjà employé par ces dossiers (un « mot neutre », comme `entity` ou `module`) est refusé :
  `"x" is a neutral word`. Choisissez des mots rares.

### 2. Le vocabulaire

Un nom (`label`) et une glose facultative pour **chaque** genre d'entité et **chaque** rôle d'agent, plus `avatar`,
`level`, `xp`, `edge` (le bord du monde, où sont les appareils et les comptes) et `world`. Chaque rôle a aussi une
`creature`.

```text
{ "kinds": { "core", "agent", "module", "proposed", "automation", "automation-orphan", "device", "account",
             "interface", "market", "peer" : { "label": "…", "gloss"?: "…" } },
  "roles": { "daemon", "architect", "operator", "reviewer", "guardian" : { "label": "…", "creature": "…", "gloss"?: "…" } },
  "avatar", "level", "xp", "edge", "world" : { "label": "…", "gloss"?: "…" } }
```

<!-- example: examples/universe/vocabulary.json#/roles/operator -->
```json
{ "label": "Shuttle Wren", "creature": "wren", "gloss": "keeps the day's spindles turning" }
```

Le vocabulaire est en anglais seulement : il n'y a pas de traduction par langue des noms d'entités (les textes
traduits sont dans `copy`).

### 3. La palette

Douze couleurs `#rrggbb` : `bg`, `bg2`, `ink`, `muted`, `accent`, `ok`, `warn`, `bad`, `mock`, `panel`, `panelInk`,
`line`. Voir `examples/universe/palette.json`.

### 4. Les textes

`copy/<langue>.json` : des clés libres, une valeur texte ou liste de textes. Les clés que lisent les univers
existants : `ui.title`, `intro` (liste), `giver.<rôle>` (la réplique d'un agent qui donne une quête).

<!-- example: examples/universe/copy/fr.json#/intro -->
```json
[
  "Chaque esprit est une tapisserie.",
  "La tienne se tisse dans un creux, autour d'un métier-cœur qu'une vieille phalène ne quitte jamais.",
  "Tout est vrai ici : chaque atelier, chaque fuseau, chaque portail tourne vraiment sur ta machine."
]
```

Aucune clé n'est obligatoire : une `copy` vide passe (GAPS G17). Il faut un fichier par langue de `languages`.
Interdits dans **tous** les textes d'un pack : `http` (même dans une phrase, GAPS G29), `<`, `url(`, `javascript:`.

### 5. La direction artistique

`art.json` décrit, sans code, ce que dessine le moteur paramétrique (lot W) :

```text
{ "schema": "alta.art/0.1",
  "ground": { "style": "…", "colors": ["…"], "particles"?: { "shape": "…", "count": 0-1500, "drift": [x, y] (-50 à 50), "twinkle"?: true } },
  "core": <glyphe>, "avatar": <glyphe>,
  "agents": { "architect", "operator", "reviewer", "guardian" : <glyphe> },
  "kinds":  { "module", "proposed", "automation", "automation-orphan", "device", "account", "interface", "market", "peer" : <glyphe> },
  "links":  { "flow", "cycle", "control" : { "style": "…", "width": 0.5-8, "color": "…" } },
  "light"?: { "vignette"?: 0-1, "fog"?: 0-1 } }
```

- `ground.style` : `void`, `gradient`, `bands`, `grid`, `noise` ; 1 à 6 `colors` ; `particles.shape` : `dot`,
  `streak`, `flake`, `bubble`, `leaf`, `ember` ;
- un **glyphe** pour `core`, `avatar`, chaque agent (sauf `daemon`, qui est le `core`) et chaque genre d'entité (sauf
  `core` et `agent`) : tous sont obligatoires ;
- `links.*.style` : `line`, `dash`, `dots`, `wave` ;
- `color`, `fill`, `stroke`, `colors` : une clé de la palette ou `#rrggbb`.

Un glyphe :

<!-- example: examples/universe/art.json#/core -->
```json
{ "shape": "ring", "size": 72, "fill": "accent", "stroke": "ink", "glow": 0.6, "spin": 0.1, "layers": [{ "shape": "star", "size": 40, "fill": "ink", "sides": 8 }] }
```

`shape` parmi `orb`, `ring`, `poly`, `star`, `crystal`, `blob`, `spire`, `shell`, `leaf`, `flame`, `drop`, `gear` ;
`size` de 8 à 120 ; `fill` et `stroke` : une clé de la palette ou `#rrggbb` ; `sides` 3 à 12 ; `glow` 0 à 1 ;
`spin`, `wobble` de -1 à 1 ; au plus 3 `layers`, sur un seul niveau.

### 6. Le guide et les scènes

`onboarding.json` reprend **les mêmes battements et les mêmes quêtes** que le guide neutre (`content/onboarding.json`) :
seuls les textes changent. Ces battements sont : `hello` (say), `get`, `install`, `launch` (la porte locale : quêtes
`core.get`, `core.install`, `core.launch` avec `auto: "app-open"`), `arrive` (la porte du cloud : quête `core.arrive`
avec `auto: "hosted"`), `wake` (quête `core.wake`, étapes `film`, puis celles que le chart alta-os
génère : `consent`, `need-mind`, `signin-need-<fournisseur>`, `value-name`, `part-main`…), `team` (visite de `core.team` : un arrêt par agent `agent:<rôle>`), `next` (say, `host: "local"`,
`track: "core.voice"`) et `next-hosted` (say, `host: "hosted"`, `track: "core.mail"`). Le guide ne joue que les
battements du mode courant. **Le validateur ne vérifie pas** cette ressemblance (GAPS G23) : il vérifie
seulement que les quêtes nommées existent. La forme est celle du guide 3. `cinematics.json` suit le guide 4.

## La validation

1. Posez le dossier sous `examples/<nom>/` (avec `art.json`), puis `npx vitest run tests/examples.test.ts`.
2. Messages fréquents :
   - `vocabulary.kinds.peer missing` : il manque un genre ;
   - `art.kinds.peer: glyph missing`, `art.core.size 8 to 120` ;
   - `"entity" is a neutral word: …` : le mot est déjà dans le code neutre, prenez-en un autre ;
   - `copy.en.intro[1]: no address, markup or url() in a pack` : un texte contient `http` ou `<` ;
   - `id or name already used by another universe` ;
   - `onboarding: beats missing` : le guide manque (voir plus haut).
3. Le test vérifie aussi que le pack devient un univers jouable (`universeFromPack`, puis `checkUniverse`).
