---
title: Porter un flow fait avec des agents Claude
type: guide
description: "Des sous-agents et du script qui les enchaîne à un chart qui livre un flow : chaque sous-agent devient un agent du chart, chaque appel une étape, et le run avance étape par étape sur Inngest, lancé et suivi avec alta flow."
---

# Porter un flow fait avec des agents Claude

Tu as un travail qui tourne déjà avec des agents Claude : quelques sous-agents (`.claude/agents/*.md`), et un script ou une commande qui les appelle dans l'ordre, attend une personne ici ou là, et recommence quand un contrôle dit non. Cette page en fait un **chart qui livre un flow**. Le travail est le même ; ce qui change, c'est qui le fait avancer : le moteur de flows (Inngest, sur la machine) lance chaque étape, retente un appel qui échoue, attend une personne pendant des jours sans garder un processus, et montre chaque run.

L'exemple complet est dans le dépôt, sous `examples/chart-flow/course-localization-crew/` : cinq agents et un flow qui portent un cours vidéo dans d'autres langues. Il passe `alta lint`, s'installe avec `alta install`, et ses scripts sont des bouchons à remplacer un par un.

<Prereqs time="45 minutes">

- Un Mac avec Alta OS et son Installation faite jusqu'à **Le moteur de flows** : [Installer Alta OS](/fr/start/alta-os). `alta status` liste alors `alta-os` et `flows-inngest`. Sur Linux, ou sans Alta OS : [Le faire tourner sans Alta OS](#le-faire-tourner-sans-alta-os).
- La commande `alta`, 0.9.1 ou plus : [Installer la CLI](/fr/start/install).
- Le [Démarrage rapide](/fr/start/quickstart) : `alta chart new`, `alta lint`, `alta install`.

</Prereqs>

## Ce qui devient quoi

| Avec des agents Claude | Dans le chart | Où |
| --- | --- | --- |
| Un sous-agent, `.claude/agents/translator.md` | Un agent du chart | `agents/translator/SOUL.md` (qui il est), `AGENTS.md` (comment il travaille), et son entrée dans `chart.json` |
| Le prompt écrit pour un appel | Un **brief** : la consigne d'une étape | `flows/<flow>/briefs/translate.md` |
| Le script qui enchaîne les appels | Les **étapes** du flow, liées par ce qu'elles lisent et écrivent | `flows/<flow>/flow.json` |
| `for lang in …` | `"each": "languages"` : une instance de l'étape par choix | l'étape |
| « Demande-moi avant de continuer » | Une étape faite par une personne : `"by": "human"` | l'étape |
| « Si le contrôle échoue, retraduis » | `"verdict": { "back": "<étape>" }` | l'étape qui contrôle |
| `try` / `sleep` / `retry` autour d'un appel d'API | `"retry": { "times": 2, "wait": "1m" }` | l'étape |
| Un utilitaire en Node, Python ou shell | Une étape faite par un script : `"by": "script"` | `flows/<flow>/scripts/` |
| Une clé d'API dans `.env` | Le **secret** d'un service que le flow déclare | `services` dans `flow.json`, sa valeur sur la machine |
| Un lancement du script | Un **run**, avec ses entrées, son dossier et son historique | `alta flow start` |

Une étape n'appelle jamais une autre étape. Elle dit ce qu'elle lit et ce qu'elle écrit ; le moteur la lance quand ce qu'elle lit est là.

## 1. Crée le chart

```sh [Terminal]
alta chart new course-localization-crew --kind team
```

Le dossier à obtenir :

```text [course-localization-crew/]
chart.json
agents/translator-a/SOUL.md, AGENTS.md        un dossier par agent
agents/editor/…
flows/course-localization/flow.json           le flow : le nom de son dossier est son id
flows/course-localization/briefs/translate.md une consigne par étape d'agent
flows/course-localization/scripts/avatar.mjs  un fichier par étape de script
```

## 2. Fais de chaque sous-agent un agent

Mets le corps du fichier de chaque sous-agent dans `agents/<id>/SOUL.md` : qui est l'agent et comment il juge. Garde ce qui est vrai pour chaque appel ; ce qui est dit pour un seul appel va dans un brief (étape 3). Dans `AGENTS.md`, dis comment il travaille dans un flow :

```md [agents/translator-a/AGENTS.md]
- Each message is one step of the flow: the instruction, then what to read and where to write.
- Read only the files the message names. Write only in the folders it names.
- End the answer with the line of JSON the message asks for, and nothing after it.
```

Déclare-le dans `chart.json`, avec les outils qu'il peut utiliser, et crée-le avec une partie :

```json [chart.json]
"needs": { "mind": { "features": ["tools"] } },
"agents": [
  { "id": "translator-a", "name": { "en": "Translator A", "fr": "Traducteur A" },
    "summary": { "en": "Translates the script, close to the source.", "fr": "Traduit le script, au plus près de la source." },
    "files": ["SOUL.md", "AGENTS.md"], "model": "need:mind",
    "permissions": { "tools": { "allow": ["fs.read", "fs.write"], "deny": ["shell.run", "web.browse"] } } }
],
"parts": [
  { "id": "translator-a", "do": "agent.create", "args": { "agent": "translator-a" }, "requires": ["need:mind"],
    "undo": "archive", "proof": [{ "type": "agent", "id": "translator-a" }] }
]
```

L'id d'un agent est son nom sur toute la machine, à côté des agents des autres charts : choisis des ids à toi (`translator-a`, pas `reviewer`).

`need:mind` est l'IA que le propriétaire a choisie dans l'Installation (Claude avec sa connexion, ChatGPT, ou un modèle local). Les agents d'un chart tournent sur le runtime de la machine ; les outils d'un sous-agent (`Read`, `Write`, `Bash`) deviennent ceux d'Alta (`fs.read`, `fs.write`, `shell.run`) : la liste est dans la [référence des charts](/fr/charts/reference). Un agent sur `need:mind` réfléchit avec cette IA : un flow écrit pour Claude donne le même travail quand le propriétaire a choisi Claude dans l'Installation, et un petit modèle local peut ne pas suivre un long brief.

Pour mettre les agents sur des modèles différents, donne à chacun un besoin à lui, épinglé à un modèle, et nomme-le sur l'agent :

```json [chart.json]
"needs": { "mind-fast": { "model": "anthropic/claude-haiku-4-5" }, "mind-deep": { "model": "anthropic/claude-sonnet-4-6" } },
"agents": [ { "id": "translator-a", "model": "need:mind-deep", … }, { "id": "translator-c", "model": "need:mind-fast", … } ]
```

Un modèle qu'aucun runtime n'offre (DeepL, Gemini, Mistral) s'appelle depuis une étape faite par un script, sa clé étant le secret d'un service (étape 4) : trois traductions par trois fournisseurs sont trois étapes de script, puis une étape d'agent qui choisit.

## 3. Fais du script des étapes

Lis le script qui enchaîne les appels, et écris une étape par appel. Trois sortes d'étape :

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

- **Une étape faite par un agent** (`"by": "agent"`). Le moteur envoie à l'agent le brief, puis la liste de ce qu'il lit et les dossiers où écrire, en chemins absolus. L'agent doit laisser un fichier dans chaque dossier de `writes`, et finir sa réponse par une ligne de JSON : `{"note": "…"}`, ou `{"verdict": "yes"}` / `{"verdict": "no", "comment": "…"}` quand l'étape a un `verdict`.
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
- `retry` retente une étape qui a échoué : donnes-en un à chaque étape d'agent et à chaque appel d'un service. `timeout` arrête une étape trop longue.

Chaque champ est dans le format [alta.flow/0.1](/reference/advanced/specs/alta-flow-0.1).

## 4. Garde le code en scripts

Une étape faite par un script lance un fichier du dossier du flow : `node` pour `.mjs` et `.js`, `python3` pour `.py`, `sh` pour `.sh`. Il reçoit un document JSON sur l'entrée standard, et écrit ses résultats en fichiers :

```js [flows/course-localization/scripts/avatar.mjs]
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const step = JSON.parse(readFileSync(0, "utf8"));
// step.item        "en"                       l'instance, quand l'étape a `each`
// step.inputs      { languages: ["en", …] }   les choix et textes du run
// step.reads       { text: "<folder>", profiles: "<file>" }
//                  la sortie d'une étape est le dossier qu'elle a écrit ; un fichier donné au départ est son chemin
// step.writes      { "avatar-video": "<folder>" }
// step.comments    ce qui a été dit quand l'étape est refaite
const text = readFileSync(join(step.reads.text, "text.md"), "utf8");
const profiles = step.reads.profiles ? JSON.parse(readFileSync(step.reads.profiles, "utf8")) : {};
const key = process.env.HEYGEN_API_KEY;        // le secret du service de l'étape, et aucun autre
// … appeler le service, attendre la vidéo …
writeFileSync(join(step.writes["avatar-video"], "avatar.mp4"), video);
console.log(JSON.stringify({ note: "avatar generated" }));   // la dernière ligne de sortie : le résultat
```

Un script `.sh` lit le même document ; sans `jq`, Node (présent sur toute machine qui fait tourner le moteur) en tire les chemins :

```sh [flows/course-localization/scripts/edit.sh]
step=$(cat)
get() { printf '%s' "$step" | node -e 'let s="";process.stdin.on("data",c=>s+=c).on("end",()=>{let v=JSON.parse(s);for(const k of process.argv[1].split("."))v=v?.[k];console.log(v??"")})' "$1"; }
out=$(get writes.video-out)
ffmpeg -y -i "$(get reads.avatar-video)/avatar.mp4" -c copy "$out/video.mp4" >&2
echo '{"note":"video edited"}'
```

Un code de sortie 0 est un succès ; tout autre code fait échouer l'étape, et son `retry` décide de la suite. Le script voit un petit environnement : `PATH`, `HOME`, le run et l'étape, et le secret de son propre service. Un secret n'est jamais écrit dans le flow. Sa valeur est une ligne `HEYGEN_API_KEY=…` dans `~/.local/state/alta/flows/secrets.env` sur la machine, un fichier que seul son propriétaire lit (`chmod 600`). `alta flow show` liste les secrets dont un flow a besoin et dit si chacun est là ; un run ne démarre pas tant qu'il en manque un.

Le service est déclaré deux fois : dans `services` de `flow.json` (ce que l'étape peut appeler, et son secret), et dans `external.services` de `chart.json` (ce que le propriétaire lit avant d'installer). Une étape nomme un service et reçoit son seul secret : une voix d'ElevenLabs puis un avatar de HeyGen font deux étapes, la seconde lisant ce que la première a écrit. Les `hosts` d'un service disent où vont ses données, pour que le propriétaire le lise ; le moteur ne bloque pas les autres hôtes.

## 5. Livre le flow dans le chart

```json [chart.json]
"requires": { "charts": [ { "id": "alta-os", "version": ">=0.5.0" }, { "id": "flows-inngest", "version": ">=0.4.0" } ] },
"flows": ["flows/course-localization"],
"parts": [
  … les parties agent.create …,
  { "id": "flow", "do": "flow.add", "args": { "flow": "course-localization" },
    "requires": ["translator-a", "translator-b", "translator-c", "editor"],
    "undo": "auto", "proof": [{ "type": "flow", "id": "course-localization" }] }
]
```

La partie `flow.add` vient après les parties qui créent les agents que le flow utilise. La suite dans [Livrer un flow avec ton chart](/fr/charts/guides/ship-flows).

## 6. Vérifie et installe

```sh [Terminal]
alta lint course-localization-crew
alta template course-localization-crew
alta install ./course-localization-crew --yes
alta status course-localization-crew
```

`alta lint` lit le chart et son flow : chaque étape nomme un agent du chart, un brief ou un script qui existe, et ce qu'elle lit est écrit par une étape ou donné en entrée. `alta install` crée les agents et ajoute le flow à la machine avec ses scripts, tels que le plan les montre.

## 7. Lance un run et suis-le

```sh [Terminal]
alta flow list
alta flow show course-localization
alta flow start course-localization languages=en,nl-be script=./lesson-1.md --title "Lesson 1"
alta flow status <run> --watch
```

`alta flow start` affiche l'id du run. Une entrée fichier prend un chemin ; une entrée à choix prend `a,b`. Le run avance sur Inngest : chaque étape est tentée, gardée et montrée dans l'interface d'Inngest, dont `alta flow status` affiche l'adresse. Dans l'app Alta OS, la page **Flows** montre le même flow, ses runs, le graphe de ses étapes et ce qui attend une personne.

Quand une étape attend une personne, `alta flow status` dit laquelle, et la commande qui y répond :

```sh [Terminal]
alta flow answer <run> text-review@en yes
alta flow answer <run> text-review@nl-be no "Use 'je', never 'u'"
```

Un non renvoie le travail à `pick` pour cette langue seulement, avec le commentaire ; l'autre langue continue.

Chaque run a son dossier, `~/.local/state/alta/flows/runs/<run>/` : `inputs/`, `work/<nom>@<item>/` (ce que les étapes ont écrit) et `logs/` (la sortie de chaque script et de chaque agent).

Quand une étape échoue, `alta flow status <run>` dit laquelle et pourquoi. Tout l'échange est dans `logs/` du run : le message reçu par chaque agent et sa réponse, la sortie de chaque script. Une fois la cause réglée (un service revenu), `alta flow retry <run>` reprend le run à l'étape qui a échoué : ce qui est fait reste fait, donc un avatar déjà généré n'est pas payé deux fois. Une langue qui échoue ne retient que ses propres étapes suivantes : les autres langues continuent et leurs relectures attendent toujours une réponse. `retry` marche tout de suite, pendant que les autres attendent, et ne reprend que ce qui a échoué. Un run fait tourner sa propre copie du flow, vérifiée avant chaque étape : un script corrigé après coup ne l'atteint pas. Avec la commande du moteur, `npx alta-flow retry <run> --flow <dossier>` donne au run le flow corrigé une fois ce dossier approuvé (même id, mêmes étapes ; `--flow <id du flow>` prend la copie ajoutée à la machine), y compris pendant que les autres langues attendent ; sinon, lancer un nouveau run.

## Le faire tourner sans Alta OS

Sur Linux, ou sur un Mac sans Alta OS, le même flow tourne avec la commande du moteur, `alta-flow`, et Claude Code fait les étapes d'agent : pas de runtime, pas d'`alta install`. Il faut Node 22.18 ou plus récent (le moteur lit son TypeScript directement), la commande `claude` connectée, et un clone du dépôt, où `npx alta-flow` lance la commande. Mets côte à côte le clone, le chart et les fichiers du cours :

```sh [Terminal]
mkdir altacross && cd altacross     # mets ici les fichiers du cours : cours.mp4, cours.zip, lecon-1.md
git clone https://github.com/altasystem-ai/alta && (cd alta && npm ci)
cp -R alta/examples/chart-flow/course-localization-crew .      # ton chart, ici l'exemple
cd alta
export ALTA_FLOW_AGENTS=claude
F=../course-localization-crew/flows/course-localization
npx alta-flow check $F
npx alta-flow approve $F
mkdir -p ~/.local/state/alta/flows && echo 'HEYGEN_API_KEY=stub' >> ~/.local/state/alta/flows/secrets.env && chmod 600 ~/.local/state/alta/flows/secrets.env
npx alta-flow start $F languages=en,nl-be video=../cours.mp4 scorm=../cours.zip script=../lecon-1.md profiles=../course-localization-crew/profiles.json --engine local
npx alta-flow status <run> --watch       # depuis un autre terminal
npx alta-flow answer <run> text-review@en yes
```

Un chemin donné en entrée se lit depuis le dossier où tourne la commande (ici `alta/`), et le fichier est copié dans le run : cloné sans coût sur APFS (Mac), Btrfs ou XFS, copié en entier sur ext4. Le `profiles.json` de l'exemple contient un objet par langue (`avatar`, `voice`, `address`, `variant`, `words`) : les agents le lisent tel quel et le script d'avatar y prend l'avatar et la voix, donc les champs sont à ton choix. Sans `profiles`, la première étape de chaque langue demande son profil à une personne (`npx alta-flow answer <run> profile@en --text "…"`). La ligne du secret sert au script d'avatar factice de l'exemple : toute valeur convient, la vraie est ta clé HeyGen. Chaque terminal qui lance `start`, `answer` ou `retry` sur le moteur local a besoin de `ALTA_FLOW_AGENTS=claude` : ces commandes font les étapes qui suivent ; sans lui, `check` et `start` le disent tout de suite. Après un plantage, `npx alta-flow resume` reprend les runs locaux (une étape qui tournait tourne à nouveau). Chaque étape d'agent est un `claude -p` dans le dossier du run, avec les seuls outils de l'étape et aucun réglage, serveur MCP ou hook du Claude Code de la machine ; ses outils de fichiers restent dans le dossier du run. L'agent est celui du chart où se trouve le flow : son `SOUL.md` et son `AGENTS.md` passent en tête du message, ses outils sont les `tools` de l'étape (fichiers, shell et web : un outil d'un serveur MCP n'est pas donné à Claude Code, et `check` refuse une telle étape), et son modèle est celui que son besoin épingle (un modèle `anthropic/` ; `check` refuse un agent épinglé à un autre fournisseur, Claude Code ne fait tourner que des modèles Claude). Claude Code ne reçoit de l'environnement que ce qui sert à joindre son modèle (`ANTHROPIC_*`, les `CLAUDE_*` de sa connexion, de son fournisseur et de ses limites, le proxy ; d'autres avec `ALTA_FLOW_AGENT_ENV=NOM,…`) : une clé de service ou un jeton de la machine n'atteint jamais un agent. Les étapes d'agent de l'exemple nomment le service `claude`, dont le `limit.atOnce` de 4 garde au plus quatre `claude -p` en même temps sur tous les runs, donc dix langues ne lancent jamais trente agents d'un coup.

`--engine local` fait les étapes dans la commande en cours : `start`, puis chaque `answer`, ne rendent la main qu'une fois que le run attend de nouveau une personne, se termine ou échoue. C'est bien pour essayer un flow ; avec des étapes de 10 à 30 minutes, cela bloque le terminal. Pour le vrai travail, fais-le tourner sur Inngest : chaque run survit à un redémarrage, attend une personne des jours sans garder de processus, et s'affiche dans un tableau de bord.

```sh [Terminal]
(cd runners/inngest && npm ci)
DO_NOT_TRACK=1 npx --yes inngest-cli@1.53.0 dev --host 127.0.0.1 --no-discovery -u http://127.0.0.1:3939/api/inngest &
INNGEST_DEV=1 ALTA_FLOW_AGENTS=claude node runners/inngest/worker.mjs $F &
npx alta-flow start $F languages=en video=../cours.mp4 scorm=../cours.zip profiles=../course-localization-crew/profiles.json --engine inngest
```

Le tableau de bord est sur http://127.0.0.1:8288, et `npx alta-flow status <run>` affiche la page du run. `--host 127.0.0.1` le garde sur cette machine. Sur un serveur, suis `runners/inngest/README.md` plutôt que les commandes ci-dessus : `inngest start` avec son Redis au lieu d'`inngest dev` (qui garde les runs en mémoire), et un worker qui sert les flows ajoutés avec `npx alta-flow add`. Les `support.platforms` et `requires` du chart servent à `alta install` ; `alta-flow` ne les lit pas. Donne à Claude Code une clé d'API (`ANTHROPIC_API_KEY`, dans l'environnement du worker) plutôt qu'une connexion. Sur un serveur Linux, `runners/inngest/systemd/` contient deux services utilisateur qui gardent Inngest et le worker en marche et les démarrent avec la machine ; `runners/inngest/README.md` montre comment les installer.

## 8. Change-le

Change un brief, un script ou une étape, monte `version` dans `chart.json` (et dans `flow.json`), puis :

```sh [Terminal]
alta lint course-localization-crew
alta upgrade ./course-localization-crew --yes
```

La mise à niveau réécrit les agents dont les fichiers ont changé, et remplace le flow sur la machine ; son plan marque chaque partie gardée, changée, nouvelle ou retirée. Une partie que la nouvelle version n'a plus est listée, pas défaite : `alta uninstall` puis `alta install` la retire. Un run déjà lancé garde le flow avec lequel il a démarré ; le run suivant prend le nouveau.

Sans Alta OS, la commande du moteur fait la même chose, depuis le clone, dans cet ordre (le flow servi ne s'arrête jamais) :

```sh [Terminal]
npx alta-flow approve ../course-localization-crew/flows/course-localization
npx alta-flow add ../course-localization-crew/flows/course-localization
npx alta-flow retry <run> --flow course-localization     # un run déjà lancé le prend aussi
```

## 9. Réagis à ce qui se passe

Chaque run dit ce qui se passe sous forme d'événements : une étape a échoué, un agent a refusé, un run est fini. Un
second flow du chart démarre tout seul sur l'un d'eux, par exemple un agent qui lit chaque refus et écrit quoi changer.
L'exemple le livre sous le nom `refusal-review` ; [Émettre des événements](/fr/charts/guides/emit-events#_5-demarre-un-flow-sur-ce-que-dit-le-moteur) montre comment.

## Confie-le à un agent de code

Ton agent de code peut faire ce portage. Donne-lui la doc et les contrôles ([Avec un agent IA](/fr/start/agents)) :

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
  { title: 'Livrer un flow avec ton chart', text: 'Lancer un flow sur un événement du chart, ou à heure fixe.', link: '/fr/charts/guides/ship-flows', kind: 'guide' },
  { title: 'alta flow', text: 'Lancer, suivre et répondre aux runs depuis un terminal.', link: '/fr/reference/cli/flow', kind: 'reference' },
  { title: 'alta.flow/0.1', text: 'Le format d\'un flow : entrées, étapes, verdicts, services, runs.', link: '/reference/advanced/specs/alta-flow-0.1', kind: 'reference' },
]" />
