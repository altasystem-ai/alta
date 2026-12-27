---
title: Porter un flow fait avec des agents Claude
type: guide
description: "Faire de sous-agents et du script qui les enchaîne un chart qui livre un flow : chaque sous-agent devient un agent, chaque appel une étape, avec alta flow."
---

# Porter un flow fait avec des agents Claude

À la fin de cette page, un travail qui tourne déjà avec des agents Claude est un **chart qui livre un flow** : le chart passe `alta lint`, s'installe, et ses runs se lancent et se suivent avec `alta flow`.

Le point de départ : quelques sous-agents (`.claude/agents/*.md`), et un script ou une commande qui les appelle dans l'ordre, attend une personne ici ou là, et recommence quand un contrôle dit non. Le travail reste le même ; ce qui change, c'est qui le fait avancer : le moteur de flows (Inngest, sur la machine) lance chaque étape, retente un appel qui échoue, attend une personne pendant des jours sans garder un processus, et montre chaque run.

L'exemple complet est dans le dépôt, sous `examples/chart-flow/course-localization-crew/` : cinq agents et le flow qui porte un cours vidéo dans d'autres langues. Il passe `alta lint`, s'installe avec `alta install`, et ses scripts sont des bouchons à remplacer un par un.

<Prereqs time="45 minutes">

- Un Mac avec Alta OS et son installation faite jusqu'à **Le moteur des flows** : [Installer Alta OS](/fr/start/alta-os). `alta status` liste alors `alta-os` et `flows-inngest`. Sur Linux, ou sans Alta OS : [Le faire tourner sans Alta OS](#run-it-without-alta-os).
- La commande `alta` : [Installer la CLI](/fr/start/install).
- Le [Démarrage rapide](/fr/start/quickstart) pour `alta chart new` et `alta lint`, et [Installer un chart sur un Mac](/fr/start/first-install) pour `alta install`.

</Prereqs>

## Ce qui devient quoi

| Avec des agents Claude | Dans le chart | Où |
| --- | --- | --- |
| Un sous-agent, `.claude/agents/translator.md` | Un agent du chart | `agents/translator/SOUL.md` (qui il est), `AGENTS.md` (comment il travaille), et son entrée dans `chart.json` |
| Le prompt écrit pour un appel | Un **brief** : la consigne d'une étape | `flows/<flow>/briefs/translate.md` |
| Le script qui enchaîne les appels | Les **étapes** du flow, liées par ce qu'elles lisent et écrivent | `flows/<flow>/flow.json` |
| `for lang in …` | `"each": "languages"` : une instance de l'étape par choix | l'étape |
| « Demander avant de continuer » | Une étape faite par une personne : `"by": "human"` | l'étape |
| « Si le contrôle échoue, retraduire » | `"verdict": { "back": "<étape>" }` | l'étape qui contrôle |
| `try` / `sleep` / `retry` autour d'un appel d'API | `"retry": { "times": 2, "wait": "1m" }` | l'étape |
| Un utilitaire en Node, Python ou shell | Une étape faite par un script : `"by": "script"` | `flows/<flow>/scripts/` |
| Une clé d'API dans `.env` | Le **secret** d'un service que le flow déclare | `services` dans `flow.json`, sa valeur sur la machine |
| Un lancement du script | Un **run**, avec ses entrées, son dossier et son historique | `alta flow start` |

Une étape n'appelle jamais une autre étape. Elle dit ce qu'elle lit et ce qu'elle écrit ; le moteur la lance quand ce qu'elle lit est là.

## 1. Créer le chart

```sh [Terminal]
alta chart new course-localization-crew --kind team
```

Le dossier à obtenir :

```text [course-localization-crew/]
chart.json
agents/translator-a/SOUL.md, AGENTS.md        one folder per agent
agents/editor/…
flows/course-localization/flow.json           the flow: its folder's name is its id
flows/course-localization/briefs/translate.md one instruction per agent step
flows/course-localization/scripts/avatar.mjs  one file per script step
```

## 2. Faire de chaque sous-agent un agent

Mettre le corps du fichier de chaque sous-agent dans `agents/<id>/SOUL.md` : qui est l'agent et comment il juge. Garder ce qui est vrai pour chaque appel ; ce qui est dit pour un seul appel va dans un brief (étape 3). Dans `AGENTS.md`, dire comment il travaille dans un flow :

```md [agents/translator-a/AGENTS.md]
- Each message is one step of the flow: the instruction, then what to read and where to write.
- Read only the files the message names. Write only in the folders it names.
- End the answer with the line of JSON the message asks for, and nothing after it.
```

Le déclarer dans `chart.json`, avec les fichiers de ses instructions et les outils qu'il peut utiliser. Le moteur déduit l'étape qui le crée, `agent-translator-a` :

```json [chart.json]
"needs": { "model": { "features": ["tools"] } },
"agents": {
  "translator-a": {
    "displayName": { "en": "Translator A", "fr": "Traducteur A" },
    "description": { "en": "Translates the script, close to the source.", "fr": "Traduit le script, au plus près de la source." },
    "instructions": ["agents/translator-a/SOUL.md", "agents/translator-a/AGENTS.md"],
    "tools": ["fs.write"]
  }
}
```

L'id d'un agent est son nom sur toute la machine, à côté des agents des autres charts : choisir des ids propres au chart (`translator-a`, pas `reviewer`).

`needs.model` est l'IA que le propriétaire a choisie dans l'installation (Claude, ChatGPT ou un modèle local), ou depuis dans **Réglages > Comptes** (Gemini et Antigravity aussi). Les agents d'un chart tournent sur le runtime de la machine ; les outils d'un sous-agent (`Read`, `Write`, `Bash`) deviennent ceux d'Alta (`fs.read`, que tout agent a sauf refus, `fs.write`, `shell.run`) : la liste est dans la [référence des charts](/fr/charts/reference). Un agent réfléchit avec cette IA : un flow écrit pour Claude donne le même travail quand le propriétaire a choisi Claude dans l'installation, et un petit modèle local peut ne pas suivre un long brief.

Pour mettre les agents sur des modèles différents, donner à chacun un besoin à lui, avec une `strength` (`light`, `mid`, `strong` ou `strongest`), et le nommer sur l'agent :

```json [chart.json]
"needs": { "model-fast": { "strength": "light" }, "model-deep": { "strength": "strong" } },
"agents": {
  "translator-a": { "model": "model-deep", … },
  "translator-c": { "model": "model-fast", … }
}
```

Chaque agent reçoit alors le modèle de cette force chez l'IA que le propriétaire a choisie : le chart tourne avec Claude, ChatGPT ou Gemini, sans changer. Voir [Besoins](/fr/charts/concepts/needs).

Un service qui n'est pas un modèle de la machine (DeepL, Mistral) s'appelle depuis une étape faite par un script, sa clé étant le secret d'un service (étape 4) : trois traductions par trois fournisseurs sont trois étapes de script, puis une étape d'agent qui choisit.

## 3. Faire du script des étapes

Lire le script qui enchaîne les appels, et écrire une étape par appel. Trois sortes d'étape :

```json [flows/course-localization/flow.json]
{
  "schema": "alta.flow/0.1",
  "id": "course-localization",
  "version": "0.1.0",
  "title": { "en": "Localize a video course", "fr": "Localiser un cours vidéo" },
  "chart": "course-localization-crew",
  "inputs": {
    "languages": { "kind": "choices", "label": { "en": "Target languages", "fr": "Langues cibles" },
      "choices": [ { "id": "en", "label": { "en": "English", "fr": "Anglais" } }, { "id": "nl-be", "label": { "en": "Flemish", "fr": "Flamand" } } ] },
    "script": { "kind": "file", "accept": ["md", "txt"], "label": { "en": "Script with timecodes", "fr": "Script avec timecodes" } }
  },
  "services": [
    { "id": "heygen", "title": { "en": "HeyGen (avatar and voice)", "fr": "HeyGen (avatar et voix)" }, "hosts": ["api.heygen.com"],
      "data": ["prompts", "media"], "secret": "HEYGEN_API_KEY", "spends": "service", "limit": { "atOnce": 3 } }
  ],
  "steps": [
    { "id": "translate-a", "title": { "en": "Translate, close to the source", "fr": "Traduire au plus près de la source" },
      "by": "agent", "agent": "translator-a", "brief": "briefs/translate.md", "each": "languages",
      "reads": ["script"], "writes": ["draft-a"], "tools": ["fs.read", "fs.write"],
      "spends": "model", "timeout": "30m", "retry": { "times": 2, "wait": "1m" } },

    { "id": "pick", "title": { "en": "Keep the best translation", "fr": "Garder la meilleure traduction" },
      "by": "agent", "agent": "editor", "brief": "briefs/pick.md", "each": "languages",
      "after": ["translate-a", "translate-b", "translate-c"], "reads": ["draft-a", "draft-b", "draft-c"], "writes": ["text"],
      "tools": ["fs.read", "fs.write"], "spends": "model", "timeout": "30m" },

    { "id": "text-review", "title": { "en": "Approve the texts", "fr": "Valider les textes" },
      "by": "human", "ask": "review", "each": "languages",
      "after": ["pick"], "reads": ["text"], "verdict": { "back": "pick", "max": 5 }, "timeout": "7d" },

    { "id": "avatar", "title": { "en": "Generate the avatar", "fr": "Générer l'avatar" },
      "by": "script", "run": "scripts/avatar.mjs", "service": "heygen", "each": "languages",
      "after": ["text-review"], "reads": ["text"], "writes": ["avatar-video"],
      "spends": "service", "timeout": "1h", "retry": { "times": 2, "wait": "5s" } }
  ],
  "outputs": ["avatar-video"]
}
```

`translate-b` et `translate-c` manquent dans cet extrait : chacune est `translate-a` avec son propre `id`, son `agent` et son `writes` (`draft-b`, `draft-c`). `alta lint` refuse `pick` tant qu'elles n'y sont pas.

- **Une étape faite par un agent** (`"by": "agent"`). Le moteur envoie à l'agent le brief, puis la liste de ce qu'il lit et les dossiers où écrire, en chemins absolus. L'agent doit laisser un fichier dans chaque dossier de `writes`, et finir sa réponse par une ligne de JSON : `{"note": {"en": "…", "fr": "…"}}`, ou `{"verdict": "yes"}` / `{"verdict": "no", "comment": "…"}` quand l'étape a un `verdict`.
  Un brief dit quoi faire et nomme les fichiers : ce que l'étape lit est un dossier par nom, et l'étape suivante doit savoir quel fichier ouvrir.

  ```md [flows/course-localization/briefs/translate.md]
  Translate the script into the language of this step. Keep the timecodes and the line breaks.
  Write the translation as `text.md` in the folder given for your output.
  ```

- **Une étape faite par une personne** (`"by": "human"`). Le run attend, des jours s'il le faut. `"ask": "review"` prend un oui, ou un non avec un commentaire ; `"files"` prend des fichiers ; `"text"` prend un texte.
- **Une étape faite par un script** (`"by": "script"`). Étape 4.

Une étape qui doit regarder une image ou une vidéo est un script pour l'instant : le runtime OpenClaw ne donne à ses agents aucun outil pour voir un média, donc le script découpe les images et appelle un modèle qui les voit.

Ce qui les lie :

- `reads` et `writes` nomment ce qui passe d'étape en étape. Un nom qu'aucune étape n'écrit est une entrée du run.
- `each` fait une instance de l'étape par valeur choisie : `translate-a@en`, `translate-a@nl-be`. Elles tournent côte à côte.
- `each` prend aussi ce qu'une étape précédente écrit, quand les éléments sont trouvés pendant le run (les livres d'un sujet, les pages d'un site) : `"each": "books"`, où une étape d'avant a `"writes": ["books"]` et laisse `items.json` dans ce dossier, `{ "items": [{ "id": "tao-of-health", "title": "The Tao of Health" }] }`, 100 éléments au plus. L'étape tourne alors une fois par élément, `note@tao-of-health`, et lit le dossier `books` pour savoir quel est le sien. L'exemple `examples/flow/reading-list` tourne avec des scripts seulement.
- `after` attend d'autres étapes. `when` saute une étape : `"when": { "input": "script", "is": "absent" }` ne transcrit que si aucun script n'est donné.
- `verdict.back` est la boucle : un non renvoie le travail à l'étape nommée, avec le commentaire, au plus `max` fois.
- `retry` retente une étape qui a échoué : en donner un à chaque étape d'agent et à chaque appel d'un service. `timeout` arrête une étape trop longue.

Chaque champ est dans le format [alta.flow/0.1](/reference/advanced/specs/alta-flow-0.1).

## 4. Garder le code en scripts

Une étape faite par un script lance un fichier du dossier du flow : `node` pour `.mjs` et `.js`, `python3` pour `.py`, `sh` pour `.sh`. Il reçoit un document JSON sur l'entrée standard, et écrit ses résultats en fichiers :

```js [flows/course-localization/scripts/avatar.mjs]
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const step = JSON.parse(readFileSync(0, "utf8"));
// step.item        "en"                       the instance, when the step has `each`
// step.inputs      { languages: ["en", …] }   the choices and texts of the run
// step.reads       { text: "<folder>", profiles: "<file>" }
//                  a step's output is the folder it wrote; a file given at start is the file's path
// step.writes      { "avatar-video": "<folder>" }
// step.comments    what was said when the step is done again
const text = readFileSync(join(step.reads.text, "text.md"), "utf8");
const profiles = step.reads.profiles ? JSON.parse(readFileSync(step.reads.profiles, "utf8")) : {};
const key = process.env.HEYGEN_API_KEY;        // the secret of the step's service, and no other
// … call the service, wait for the video …
writeFileSync(join(step.writes["avatar-video"], "avatar.mp4"), video);
console.log(JSON.stringify({ note: { en: "avatar generated", fr: "avatar généré" } }));   // the last line of output: the outcome
```

Un script `.sh` lit le même document ; sans `jq`, Node (présent sur toute machine qui fait tourner le moteur) en tire les chemins :

```sh [flows/course-localization/scripts/edit.sh]
step=$(cat)
get() { printf '%s' "$step" | node -e 'let s="";process.stdin.on("data",c=>s+=c).on("end",()=>{let v=JSON.parse(s);for(const k of process.argv[1].split("."))v=v?.[k];console.log(v??"")})' "$1"; }
out=$(get writes.video-out)
ffmpeg -y -i "$(get reads.avatar-video)/avatar.mp4" -c copy "$out/video.mp4" >&2
echo '{"note":{"en":"video edited","fr":"vidéo montée"}}'
```

Un code de sortie 0 est un succès ; tout autre code fait échouer l'étape, et son `retry` décide de la suite. La raison que l'on lit est la dernière ligne, `{"error": {"en": "…", "fr": "…"}}`, ou la fin de ce que le script a écrit sur sa sortie d'erreur. Le script voit un petit environnement : `PATH`, `HOME`, le run et l'étape, et le secret de son propre service. Un secret n'est jamais écrit dans le flow. Sa valeur est une ligne `HEYGEN_API_KEY=…` dans `~/.local/state/alta/flows/secrets.env` sur la machine, un fichier que seul son propriétaire lit (`chmod 600`). `alta flow show` liste les secrets dont un flow a besoin et dit si chacun est là ; un run ne démarre pas tant qu'il en manque un.

Le service est déclaré deux fois : dans `services` de `flow.json` (ce que l'étape peut appeler, et son secret), et dans `external.services` de `chart.json` (ce que le propriétaire lit avant d'installer). Une étape nomme un service et reçoit son seul secret : une voix d'ElevenLabs puis un avatar de HeyGen font deux étapes, la seconde lisant ce que la première a écrit. Les `hosts` d'un service disent où vont ses données, pour que le propriétaire le lise ; le moteur ne bloque pas les autres hôtes.

## 5. Livrer le flow dans le chart

```json [chart.json : extensions → ai.altasystem.engine]
"requires": { "charts": [ { "id": "alta-os", "version": ">=0.5.0" }, { "id": "flows-inngest", "version": ">=0.4.0" } ] },
"flows": ["flows/course-localization"],
"parts": [
  { "id": "flow", "do": "flow.add", "args": { "flow": "course-localization" }, "last": true,
    "requires": ["agent-translator-a", "agent-translator-b", "agent-translator-c", "agent-editor"],
    "undo": "auto", "proof": [{ "type": "flow", "id": "course-localization" }] }
]
```

Tout cela va dans l'extension du moteur, avec `"requires": ["ai.altasystem.engine"]` à la racine de `chart.json`. `"last": true` place la partie après les étapes qui créent les agents.

Chaque secret du flow demande aussi une connexion, `flow.secret`, pour que le propriétaire donne la clé à l'installation du chart. Sans elle, `alta lint` répond <ErrorRef id="chart.flow-secret" />. Le service dans `external.services` la nomme avec `"signin": "heygen"`.

```json [chart.json : extensions → ai.altasystem.engine]
"signins": {
  "heygen": { "use": "flow.secret", "args": { "name": "HEYGEN_API_KEY", "label": "HeyGen" },
    "proof": { "type": "flow-secret", "name": "HEYGEN_API_KEY" },
    "why": { "en": "A HeyGen API key, paid by use: the avatar and its voice are generated there.", "fr": "Une clé d'API HeyGen, payée à l'usage : l'avatar et sa voix y sont générés." } }
}
```

La suite dans [Livrer des flows et des déclencheurs](/fr/charts/guides/ship-flows).

## 6. Vérifier et installer

```sh [Terminal]
alta lint course-localization-crew
alta template course-localization-crew
alta install ./course-localization-crew --yes
alta status course-localization-crew
```

`alta lint` lit le chart et son flow : chaque étape nomme un agent du chart, un brief ou un script qui existe, et ce qu'elle lit est écrit par une étape ou donné en entrée. `alta install` crée les agents et ajoute le flow à la machine avec ses scripts, tels que le plan les montre. La commande ne prend pas la clé : elle s'arrête à la connexion `heygen` quand la clé n'est pas encore sur la machine. Donner la clé dans l'app, puis lancer `alta upgrade course-localization-crew --yes`.

## 7. Lancer un run et le suivre

```sh [Terminal]
alta flow list
alta flow show course-localization
alta flow start course-localization languages=en,nl-be script=./lesson-1.md --title "Lesson 1"
alta flow status <run> --watch
```

`alta flow start` affiche l'id du run. Une entrée fichier prend un chemin ; une entrée à choix prend `a,b`. L'exemple du dépôt exige aussi `video=` et `scorm=` : `alta flow show` liste les entrées. Le run avance sur Inngest : chaque étape est tentée, gardée et montrée dans l'interface d'Inngest, dont `alta flow status` affiche l'adresse. Dans l'app Alta OS, la page **Flows** montre le même flow, ses runs, le graphe de ses étapes et ce qui attend une personne.

Quand une étape attend une personne, `alta flow status` dit laquelle, et la commande qui y répond :

```sh [Terminal]
alta flow answer <run> text-review@en yes
alta flow answer <run> text-review@nl-be no "Use 'je', never 'u'"
```

Un non renvoie le travail à `pick` pour cette langue seulement, avec le commentaire ; l'autre langue continue.

Chaque run a son dossier, `~/.local/state/alta/flows/runs/<run>/` : `inputs/`, `work/<nom>@<item>/` (ce que les étapes ont écrit) et `logs/` (la sortie de chaque script et de chaque agent).

Quand une étape échoue, `alta flow status <run>` dit laquelle et pourquoi. Tout ce qui s'est dit est dans `logs/` du run : le message reçu par chaque agent et sa réponse, la sortie de chaque script.

- **Reprendre le run.** Une fois la cause réglée (un service revenu), `alta flow retry <run>` reprend le run à l'étape qui a échoué. Ce qui est fait reste fait, donc un avatar déjà généré n'est pas payé deux fois.
- **Une langue échoue seule.** Une langue qui échoue ne retient que ses propres étapes suivantes : les autres langues continuent et leurs relectures attendent toujours une réponse. `retry` marche tout de suite, pendant que les autres attendent, et ne reprend que ce qui a échoué.
- **Un script corrigé.** Un run fait tourner sa propre copie du flow, vérifiée avant chaque étape : un script corrigé après coup ne l'atteint pas. Avec la commande du moteur, `npx alta-flow retry <run> --flow <dossier>` donne au run le flow corrigé une fois ce dossier approuvé (même id, mêmes étapes ; `--flow <id du flow>` prend la copie ajoutée à la machine), y compris pendant que les autres langues attendent. Sinon, lancer un nouveau run.

## Le faire tourner sans Alta OS {#run-it-without-alta-os}

Sur Linux, ou sur un Mac sans Alta OS, le même flow tourne avec la commande du moteur, `alta-flow`, et Claude Code fait les étapes d'agent : pas de runtime, pas d'`alta install`. Il faut trois choses :

- Node 22.18 ou plus récent (le moteur lit son TypeScript directement).
- La commande `claude`, connectée.
- Un clone du dépôt, où `npx alta-flow` lance la commande.

Mettre côte à côte le clone, le chart et les fichiers du cours :

```sh [Terminal]
mkdir altacross && cd altacross     # put the course's files here: course.mp4, course.zip, lesson-1.md
git clone https://github.com/altasystem-ai/alta && (cd alta && npm ci)
cp -R alta/examples/chart-flow/course-localization-crew .      # your chart, here the example
cd alta
export ALTA_FLOW_AGENTS=claude
F=../course-localization-crew/flows/course-localization
npx alta-flow check $F
npx alta-flow approve $F
mkdir -p ~/.local/state/alta/flows && echo 'HEYGEN_API_KEY=stub' >> ~/.local/state/alta/flows/secrets.env && chmod 600 ~/.local/state/alta/flows/secrets.env
npx alta-flow start $F languages=en,nl-be video=../course.mp4 scorm=../course.zip script=../lesson-1.md profiles=../course-localization-crew/profiles.json --engine local
npx alta-flow status <run> --watch       # from another terminal
npx alta-flow answer <run> text-review@en yes
```

Ce que font les commandes :

- **Les entrées.** Un chemin donné en entrée se lit depuis le dossier où tourne la commande (ici `alta/`), et le fichier est copié dans le run : cloné sans coût sur APFS (Mac), Btrfs ou XFS, copié en entier sur ext4.
- **Les profils.** Le `profiles.json` de l'exemple contient un objet par langue (`avatar`, `voice`, `address`, `variant`, `words`) : les agents le lisent tel quel et le script d'avatar y prend l'avatar et la voix, donc les champs sont au choix de l'auteur. Sans `profiles`, la première étape de chaque langue demande son profil à une personne (`npx alta-flow answer <run> profile@en --text "…"`).
- **Le secret.** La ligne du secret sert au script d'avatar factice de l'exemple : toute valeur convient, la vraie est la clé HeyGen de l'auteur.
- **La variable.** Chaque terminal qui lance `start`, `answer` ou `retry` sur le moteur local a besoin de `ALTA_FLOW_AGENTS=claude` : ces commandes font les étapes qui suivent. Sans elle, `check` et `start` le disent tout de suite.
- **Après un plantage.** `npx alta-flow resume` reprend les runs locaux (une étape qui tournait tourne à nouveau).

Ce que reçoit Claude Code :

- **Un appel par étape.** Chaque étape d'agent est un `claude -p` dans le dossier du run, avec les seuls outils de l'étape et aucun réglage, serveur MCP ou hook du Claude Code de la machine. Ses outils de fichiers restent dans le dossier du run.
- **L'agent du chart.** Son `SOUL.md` et son `AGENTS.md` passent en tête du message. Ses outils sont les `tools` de l'étape (fichiers, shell et web) : un outil d'un serveur MCP n'est pas donné à Claude Code, et `check` refuse une telle étape.
- **Son modèle.** Celui que son besoin épingle, un modèle `anthropic/`. `check` refuse un agent épinglé à un autre fournisseur : Claude Code ne fait tourner que des modèles Claude. Un besoin qui n'a qu'un `tier` n'épingle rien : l'agent tourne alors sur le modèle par défaut de Claude Code.
- **Un petit environnement.** Seulement ce qui sert à joindre son modèle : `ANTHROPIC_*`, les `CLAUDE_*` de sa connexion, de son fournisseur et de ses limites, le proxy, et d'autres avec `ALTA_FLOW_AGENT_ENV=NAME,…`. Une clé de service ou un jeton de la machine n'atteint jamais un agent.
- **Une limite.** Les étapes d'agent de l'exemple nomment le service `claude`, dont le `limit.atOnce` de 4 garde au plus quatre `claude -p` en même temps sur tous les runs, donc dix langues ne lancent jamais trente agents d'un coup.

`--engine local` fait les étapes dans la commande en cours : `start`, puis chaque `answer`, ne rendent la main qu'une fois que le run attend de nouveau une personne, se termine ou échoue. Cela convient pour essayer un flow ; avec des étapes de 10 à 30 minutes, le terminal reste bloqué. Pour le vrai travail, le faire tourner sur Inngest : chaque run survit à un redémarrage, attend une personne des jours sans garder de processus, et s'affiche dans un tableau de bord.

```sh [Terminal]
(cd runners/inngest && npm ci)
DO_NOT_TRACK=1 npx --yes inngest-cli@1.53.0 dev --host 127.0.0.1 --no-discovery -u http://127.0.0.1:3939/api/inngest &
INNGEST_DEV=1 ALTA_FLOW_AGENTS=claude node runners/inngest/worker.mjs $F &
npx alta-flow start $F languages=en video=../course.mp4 scorm=../course.zip profiles=../course-localization-crew/profiles.json --engine inngest
```

Le tableau de bord est sur http://127.0.0.1:8288, et `npx alta-flow status <run>` affiche la page du run. `--host 127.0.0.1` le garde sur cette machine. Les `support.platforms` et `requires` du chart servent à `alta install` ; `alta-flow` ne les lit pas.

Sur un serveur, suivre `runners/inngest/README.md` plutôt que les commandes ci-dessus :

- `inngest start` avec son Redis au lieu d'`inngest dev` (qui garde les runs en mémoire), et un worker qui sert les flows ajoutés avec `npx alta-flow add`.
- Une clé d'API pour Claude Code (`ANTHROPIC_API_KEY`, dans l'environnement du worker) plutôt qu'une connexion.
- Sur Linux, `runners/inngest/systemd/` contient deux services utilisateur qui gardent Inngest et le worker en marche et les démarrent avec la machine.

## 8. Le changer

Changer un brief, un script ou une étape, monter `version` dans `chart.json` (et dans `flow.json`), puis :

```sh [Terminal]
alta lint course-localization-crew
alta upgrade ./course-localization-crew --yes
```

La mise à niveau réécrit les agents dont les fichiers ont changé, et remplace le flow sur la machine ; son plan marque chaque partie gardée, changée, nouvelle ou retirée. Ce qu'avait fait une partie que la nouvelle version n'a plus est retiré par la mise à niveau, avec une étape à elle ; une partie qui ne peut pas être défaite reste, et le plan le dit. Un run déjà lancé garde le flow avec lequel il a démarré ; le run suivant prend le nouveau.

Sans Alta OS, la commande du moteur fait la même chose, depuis le clone, dans cet ordre (le flow servi ne s'arrête jamais) :

```sh [Terminal]
npx alta-flow approve ../course-localization-crew/flows/course-localization
npx alta-flow add ../course-localization-crew/flows/course-localization
npx alta-flow retry <run> --flow course-localization     # a run already going takes it too
```

## 9. Réagir à ce qui se passe

Chaque run dit ce qui se passe sous forme d'événements : une étape a échoué, un agent a refusé, un run est fini. Un second flow du chart démarre tout seul sur l'un d'eux, par exemple un agent qui lit chaque refus et écrit quoi changer. L'exemple le livre sous le nom `refusal-review` ; [Émettre des événements](/fr/charts/guides/emit-events#engine-events) montre comment.

## Le confier à un agent de code

Un agent de code peut faire ce portage. Lui donner la doc et les contrôles ([Avec un agent IA](/fr/start/agents)) :

```text [Prompt]
Read https://docs.altasystem.ai/llms.txt, then
https://docs.altasystem.ai/charts/guides/flow-from-claude-agents.md
and https://docs.altasystem.ai/reference/advanced/specs/alta-flow-0.1.md.
Port the flow in ./claude-version (subagents in .claude/agents,
chained by run.sh) to a chart in ./course-localization-crew that
ships one flow. Run `alta lint course-localization-crew` after every
change and fix every problem. Then install it, start a run with
`alta flow start`, follow it with `alta flow status`, and fix what
fails until the run ends.
```

Pour tout retirer : `alta uninstall course-localization-crew --yes` archive les agents et retire les flows de la machine. Les runs restent, chacun dans son dossier.

<NextSteps :items="[
  { title: 'Livrer des flows et des déclencheurs', text: 'Lancer un flow sur un événement du chart, ou à heure fixe.', link: '/fr/charts/guides/ship-flows', kind: 'guide' },
  { title: 'alta flow', text: 'Lancer, suivre et répondre aux runs depuis un terminal.', link: '/fr/reference/cli/flow', kind: 'reference' },
  { title: 'alta.flow/0.1', text: 'Le format d\'un flow : entrées, étapes, verdicts, services, runs.', link: '/reference/advanced/specs/alta-flow-0.1', kind: 'reference' },
]" />
