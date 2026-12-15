# Créer une variante d'onboarding pour un axe

Standard : `alta.onboarding/0.2`. Référence : `docs/standards/alta-onboarding-0.2.md`, code
`core/onboarding/onboarding.ts`. Axes : PLAN-V4 §2.2 et §2.3.
Exemples complets : `examples/axes/<axe>/` (`onboarding.<axe>.json` et `axis.json`) pour `play`, `agent`, `fleet`,
`open`, `store`, `cockpit` ; les parties impossibles aujourd'hui sont dans `examples/_wanted/axes/`.

## La tâche

Le guide (l'onboarding) mène le joueur de « bonjour » à sa première vraie quête. Chaque axe marketing amène des
joueurs différents : le même jeu leur est présenté autrement. **Les quêtes réelles ne changent jamais** ; la variante
change l'univers, les répliques, l'ordre de présentation, la première quête suivie.

| Axe | Univers | Ton de la variante |
|---|---|---|
| `play` | `ember` | long et narratif, aucun mot technique |
| `agent` | `space` | trois répliques, puis la première quête ; chrono visible |
| `fleet` | `space` + surcouche `team` | « recrute ton équipe » |
| `open` | `claw` + surcouche `dual` | technique : chaque étape montre sa vérification |
| `store` | `space`, caméra sur l'article acheté | installer l'article, puis sa première quête |
| `cockpit` | `space` | un scan de la machine, puis les réparations |

**Signalé :** l'univers `ember` n'a pas de `onboarding.json` aujourd'hui ; il retombe sur le guide neutre. La
variante `play` (`examples/axes/play/onboarding.play.json`) est donc aussi le premier guide propre à `ember` (GAPS G34).

## Les fichiers

### 1. Le guide

Une liste de **battements** (`beats`). Trois genres :

- `say` : le narrateur parle (une réplique ou une liste) ;
- `quest` : une quête du jeu, jouée dans le guide ; `steps` donne une réplique par étape (clé = `id` de l'étape) et
  peut demander une saisie (`input`) ;
- `tour` : la caméra va d'entité en entité (`stops`, chaque arrêt peut cocher une étape avec `tick`).

<!-- example: examples/axes/agent/onboarding.agent.json#/beats/0 -->
```json
{
  "id": "hi",
  "kind": "say",
  "say": [
    { "en": "Hi. I'm your agent, and I already run.", "fr": "Salut. Je suis ton agent, et je tourne déjà." },
    { "en": "Three steps and I can answer you.", "fr": "Trois étapes et je peux te répondre." },
    { "en": "The clock is running. Let's go.", "fr": "Le chrono tourne. On y va." }
  ]
}
```

Le jeu a **deux portes**, prouvées par le jeu lui-même (ONBOARDING-V2 §4) : la porte locale (`core.get`,
`core.install`, `core.launch`, leurs battements portent `auto: "app-open"`) et la porte du cloud (`core.arrive`, son
battement porte `auto: "hosted"`). `auto` implique son hôte : le guide ne joue que les battements de la porte du mode
courant, et un même fichier sert en local comme dans un monde hébergé. Une variante écrit donc les deux portes ; un
battement peut aussi porter `host` (`local`, `hosted`, `hosted-free`, `hosted-paid`) pour une réplique propre à un mode.
Le validateur refuse une quête ou un `track` qui ne peut pas se jouer dans un mode où le battement est joué.

<!-- example: examples/axes/play/onboarding.play.json#/beats/4 -->
```json
{ "id": "gate", "kind": "quest", "quest": "core.arrive", "auto": "hosted", "say": { "en": "The realm lit up for you.", "fr": "Le royaume s'est allumé pour toi." } }
```

Une étape et sa réplique une fois faite (`{name}` reprend le nom que l'étape `part-main` vient de donner ; le champ du
nom est celui de l'étape `value-name`, générée par la charte `alta-os`). Dans toute réplique, `{owner}` reprend le nom du
propriétaire, la réponse de l'étape `value-display-name` ; les deux sont relus à chaque réplique :

<!-- example: examples/axes/play/onboarding.play.json#/beats/5/steps/part-main -->
```json
{ "sayDone": { "en": "{name}… The Wyrm repeats it, and its eyes open.", "fr": "{name}… Le Wyrm le répète, et ses yeux s'ouvrent." } }
```

Une étape peut aussi jouer une scène (`cutscene`, l'id d'une scène de `cinematics.json`) ou montrer une carte de plan
(`setup`). Un battement peut attendre sa preuve (`wait: "done"`) ou repartir dès que le run démarre
(`wait: "started"`). Le dernier battement peut nommer la quête à suivre ensuite (`track`).

### 2. La fiche de l'axe

`axis.json` reprend la forme prévue par PLAN-V4 §3 (`AxisDef`). **Elle n'a pas encore de validateur** : le test
emploie un remplaçant local, en attendant `core/axes/` (lot P0c.1, GAPS G02).

<!-- example: examples/axes/agent/axis.json -->
```json
{
  "id": "agent",
  "universe": "space",
  "onboarding": "agent",
  "trailer": "trailer-short",
  "track": "core.wake",
  "hud": { "timer": "to-first-reply" }
}
```

Le fichier de la variante s'appellera `universes/<univers>/onboarding.<variante>.json`, avec repli sur
`universes/<univers>/onboarding.json`, puis `content/onboarding.<variante>.json`, puis `content/onboarding.json`
(PLAN-V4 §3). Aujourd'hui le client ne charge que `onboarding.json` : une variante n'est pas encore jouable (GAPS G01).
Les exemples restent donc dans `examples/axes/`.

### 3. Ce qui varie par axe, et ce qui ne s'exprime pas encore

| Besoin (PLAN-V4 §2.3) | Aujourd'hui | Forme souhaitée |
|---|---|---|
| répliques, ordre, ton | oui, dans la variante | |
| première quête suivie | `track` sur un battement **et** `track` dans `axis.json` : lequel gagne n'est pas dit (G13) | |
| chrono dans le HUD (`agent`) | dans `axis.json` (`hud.timer`), sans validateur | G02 |
| caméra sur l'article (`store`) | dans `axis.json` (`focus: "item"`) ; un arrêt de visite ne peut viser que l'id écrit en dur (`module:teaser-editor`) | `_wanted/axes/store.item-first.onboarding.json`, G04 |
| première quête de l'article (`store`) | l'`uid` écrit en dur ; il n'existe que si l'article est fusionné dans le jeu (G24) | `track: "item.first"`, G04 |
| faire « le minimum » de `core.wake` | impossible : un battement joue toute la quête | `only: [...]`, G04 |
| scan de la machine (`cockpit`) | une réplique figée, sans données | battement `scan`, `_wanted/axes/cockpit.scan.onboarding.json`, G03 |
| première réparation (`cockpit`) | impossible : leurs `uid` sont générés | `track: "repair.first"`, G04 |
| choisir sa première recrue (`fleet`) | une réplique seulement | battement `pick`, `_wanted/axes/fleet.pick-hire.onboarding.json`, G03 |
| surcouche de vocabulaire (`fleet`, `open`) | aucun contrat | `alta.overlay/0.1`, `_wanted/axes/fleet.vocabulary.team.json`, G05 |
| montrer la vérification de chaque étape (`open`) | une réplique qui la décrit | `showCheck`, `_wanted/axes/open.show-checks.onboarding.json`, G03 |
| choisir l'univers dès le premier écran (`open`) | non | `chooseUniverse`, G03 |
| nommer son personnage (`play`) | une saisie n'existe que sur l'étape d'une quête | `input` sur un `say`, `_wanted/axes/play.name-wanderer.onboarding.json`, G11 |
| aucun mot technique (`play`) | les répliques oui ; les **titres des quêtes** jouées gardent `Terminal`, `Setup`, `Daemon`… | textes de quêtes par univers ou surcouche, G06 |

## La validation

1. `npx vitest run tests/examples.test.ts` : chaque `onboarding*.json` passe `checkOnboarding` contre le jeu réel
   plus les quêtes de tous les exemples ; chaque `axis.json` passe le validateur provisoire.
2. Messages fréquents :
   - `wake: unknown quest core.wak` : `quest` ou `track` ne nomme pas une quête du jeu ;
   - `team: a tour needs stops` ;
   - `get: the proof hosted needs 0.2` : déclarez `alta.onboarding/0.2` ;
   - `get: core.get cannot be played hosted-free` : la porte locale porte `auto: "app-open"`, la porte du cloud est
     `core.arrive` ;
   - `onward: tracks core.voice, which cannot be played hosted-paid` : suivez une quête jouable partout, ou mettez
     `host` sur le battement ;
   - `x.film: unknown scene trailer` : la scène n'est pas dans les cinématiques passées au validateur.
3. Avec le jeu (`alta lint`, ou le test), le validateur refuse une clé de `steps` ou un `tick` qui n'est pas une étape
   de la quête. Il **ne voit pas** encore (G23) un `walk` qui ne mène nulle part, un `say` vide, un `narrator` inconnu.
   Relisez-les.
