# Créer une cinématique et une mission

Standards : `alta.cinematics/0.1` et les missions. Références : `docs/standards/alta-cinematics-0.1.md`,
`docs/standards/missions.md` ; code `core/cinematics/cinematics.ts`, `core/missions/missions.ts`.
Exemples complets : `examples/cinematics/cinematics.json`, `examples/mission/`.

## Partie 1 : une cinématique

### La tâche

Une scène se joue à l'entrée d'un monde (la bande-annonce), au début ou à la fin d'une quête, à la fin d'un type de
quête (toute réparation, toute quotidienne), ou quand un article du store apparaît. On peut **toujours** la passer :
passer affiche son récapitulatif en texte, pour que le joueur sache ce qui vient de se faire. Une scène vue ne se
rejoue plus d'elle-même.

### Les fichiers

`cinematics.json` dans le dossier d'un univers (ou d'un pack), et `content/cinematics.json` pour le repli neutre.

- `scenes` : les scènes, par id ;
- `trailer` : l'id de la bande-annonce ;
- `quests` : par `uid` de quête, `intro` et `outro` ;
- `types` : par type de quête, la scène de fin par défaut ;
- `items` : par id d'article, la scène d'apparition.

Une scène a toujours un `title` et un `recap` (une liste de textes). Elle se joue, dans l'ordre de préférence : sa
`video` (chemin servi `/…` ou `https://`), sinon sa `page` (chemin de la même origine, dans un cadre), sinon ses
`shots` (joués par le moteur du jeu), sinon son `recap` en carte narrée.

<!-- example: examples/cinematics/cinematics.json#/scenes/tidy-intro -->
```json
{
  "title": { "en": "Too many downloads", "fr": "Trop de téléchargements" },
  "recap": [{ "en": "The guardian proposes a rule for old downloads.", "fr": "Le gardien propose une règle pour les vieux téléchargements." }],
  "shots": [
    { "kind": "pan", "dur": 2, "to": "agent:guardian", "zoom": 1.6 },
    { "kind": "line", "dur": 4, "who": "guardian", "text": { "en": "Your downloads pile up. Let's choose a rule.", "fr": "Tes téléchargements s'entassent. Choisissons une règle." } }
  ]
}
```

Les plans (`shots`), chacun avec une durée `dur` de 0 à 30 s, une scène faisant 120 s au plus :

| `kind` | Champs | Effet |
|---|---|---|
| `card` | `title?`, `text?` (au moins un) | un carton |
| `pan` | `to` : id d'entité, `centre`, `edge` ou `wide` ; `zoom` 0,3 à 3 | la caméra se déplace |
| `line` | `text`, `who?` (un rôle d'agent) | une réplique avec le portrait de l'agent |
| `fx` | `name` : `burst`, `flash`, `rings`, `letterbox` | un effet |
| `reveal` | `entity` | une entité apparaît |

Un genre de plan nouveau se dessine par une fonctionnalité du client (`registerShot`), mais le validateur ne connaît
que ces cinq.

Les renvois :

<!-- example: examples/cinematics/cinematics.json#/quests -->
```json
{
  "core.tidy-downloads": { "intro": "tidy-intro", "outro": "tidy-outro" },
  "focus.quiet-hours": { "outro": "quiet-outro" }
}
```

La scène de fin d'une quête est, dans l'ordre : son `outro`, sinon l'ancienne table `cutscenes` d'un guide 0.1, sinon
la scène de son type. Pour un article, deux endroits existent : `item.scene` dans l'article et `items.<id>` dans les
cinématiques de l'univers ; lequel gagne n'est pas écrit (GAPS G26).

### La validation

`checkCinematics(c, uids)` : chaque renvoi nomme une scène, chaque `uid` une quête connue (les quêtes que vos
exemples ajoutent comptent : le test valide contre le jeu réel plus tous les exemples), chaque type un type de quête.
Messages fréquents : `trailer: unknown scene x`, `scene x: recap needed (what is read when skipped)`,
`scene x shot 2: dur must be 0 to 30 s`, `scene x: video must be a served path or https`. Un `pan` vers une entité
qui n'existe pas n'est pas vu (le test ne passe pas la liste des entités).

## Partie 2 : une mission

### La tâche

Sur une étape, le joueur choisit un agent, relit ses instructions et l'envoie ; l'agent part sur la carte, puis
revient avec sa réponse. Le retour de l'agent **prouve** l'étape. Le texte part sur l'entrée standard de
`openclaw agent`, jamais en argument (exécuteur `agent.message`, macOS et Linux).

### Les fichiers

Une étape `kind: "mission"` dans une quête :

<!-- example: examples/mission/quest.fragment.json#/quests/0/steps/0 -->
```json
{
  "id": "errand",
  "kind": "mission",
  "title": { "en": "Ask for today's three most important mails", "fr": "Demande les trois mails les plus importants du jour" },
  "mission": {
    "agent": "operator",
    "brief": { "en": "Read today's mail and tell me the three that matter most, one line each.", "fr": "Lis le courrier du jour et dis-moi les trois qui comptent le plus, une ligne chacun." },
    "editable": true,
    "target": "module:google"
  }
}
```

- `mission.brief` est obligatoire ; `agent` vaut par défaut le `giver` de la quête ; `editable` (vrai par défaut)
  laisse le joueur réécrire les instructions ; `target` est l'entité vers laquelle l'agent part sur la carte.
- Les agents possibles : `daemon`, `architect`, `operator`, `reviewer`, `guardian`. Un agent acheté au store ne peut
  pas encore recevoir de mission (GAPS G09).
- Une étape `mission` compte comme « prouvée par la machine » : elle suffit pour une quête quotidienne ou répétable.
- Elle ne tourne pas sous Windows ; le validateur ne le signale pas si la quête déclare Windows (GAPS G21).

Ce que le client envoie (`POST /api/missions`), validé par `checkMissionRequest` :

<!-- example: examples/mission/requests.json#/0 -->
```json
{
  "agent": "operator",
  "text": "Read today's mail and tell me the three that matter most, one line each.",
  "quest": "core.first-errand",
  "step": "errand",
  "target": "module:google"
}
```

Le texte fait 4 000 caractères au plus ; une réponse est coupée à 8 000 ; une mission sans retour après 10 minutes
échoue. `examples/mission/missions.json` montre deux missions sur la même étape : la dernière gagne
(`missionsByKey`) et prouve l'étape.

### La validation

`checkFragment` pour la quête, `checkMissionRequest` pour chaque requête de `requests.json`. Messages :
`x/y: a mission step needs mission.brief`, `x/y: mission only on a mission step`, `unknown agent`,
`text needed`, `target must be an entity id`. **Non vu** par `checkGame` : un `mission.agent` inconnu, une `target`
mal formée (GAPS G07).
