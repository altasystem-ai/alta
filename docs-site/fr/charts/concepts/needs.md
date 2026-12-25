---
title: Besoins
type: concept
description: "Un chart dit qu'il a besoin d'un esprit, d'un canal ou d'un navigateur au lieu de nommer Claude, Telegram ou Chrome. Le propriétaire lie chaque sorte une fois."
---

# Besoins

Un chart dit ce dont il a **besoin**, un esprit pour penser, un canal pour écrire à son propriétaire, un navigateur connecté à quelques sites, au lieu de nommer Claude, Telegram ou Chrome. Le propriétaire lie chaque sorte une fois, quand il prépare sa machine, et chaque chart qu'il installe reprend ce choix. L'agent ne nomme jamais son fournisseur : il pense avec `"need:mind"`, et le moteur fait le lien.

<!-- example: examples/chart-agent/morning-brief/chart.json#/needs -->
```json [chart.json : needs]
(drawn from the example)
```

## Avant et après

Le même point du matin, écrit avec ses fournisseurs à la main :

```json [avant]
"values": { "mind": { "kind": "choice", "choices": [{ "id": "claude", … }, { "id": "local", … }] } },
"signins": { "claude": { "use": "signin.cli", … }, "telegram": { … }, "telegram-pairing": { … } },
"external": { "services": [{ "id": "claude", … }, { "id": "telegram", … }] },
"agents": [{ "model": { "from": "$mind" }, "channel": { "kind": "telegram" }, … }],
"parts": [{ "id": "agent", "requires": ["signin:claude", "signin:telegram"], … }]
```

Avec des besoins :

```json [après]
"needs": { "mind": {}, "channel": { "features": ["push"] } },
"agents": [{ "model": "need:mind", "channel": "need:channel", … }],
"parts": [{ "id": "agent", "requires": ["need:mind", "need:channel"], … }]
```

Le chart est plus court, et un propriétaire dont la machine pense avec un modèle sur sa machine l'installe sans aucune connexion.

## Écrire un besoin

- **La sorte vient du nom.** `mind`, `channel`, `browser`, `embeddings`, `rerank` (qui classe ce que la recherche de la mémoire trouve), `database`, `speech` (une voix qui lit à voix haute) et `transcription` (les messages vocaux transformés en texte) sont leur propre sorte ; `mind-deep` ou `channel-alerts` prennent la sorte de leur premier mot. `"kind"` ne s'écrit que pour un nom libre : `"notify": { "kind": "channel" }`.
- **`{}` (ou `true`) est large** : n'importe quel fournisseur de cette sorte, et le choix du propriétaire est repris.
- **Contraint** : `accept` liste les fournisseurs permis, `features` ce que le fournisseur doit offrir. Un esprit : `tools`, `vision`, `long-context`, `json`. Un canal : `push` (il peut écrire en premier), `reply`, `files`, `voice`, `buttons`. Un navigateur : `downloads`, `uploads`, `headful` (une fenêtre sur l'écran du propriétaire). Une base de données : `vector`.
- **Un navigateur nomme ses sites** : `"browser": { "sites": ["mail.google.com"] }`, les noms d'hôte où l'agent doit être connecté, huit au plus (<ErrorRef id="chart.need-sites" />). Chacun est une étape de connexion que fait le propriétaire et un service en ligne sur l'étape d'accord ([Connecter un agent à un site](/fr/charts/guides/browser-signin)).
- **Épinglé** : `model` met un esprit sur un seul modèle, comme `"anthropic/claude-sonnet-5-5"`. Il exclut `accept`.
- **Un niveau** : `tier` dit de quelle force de modèle un agent a besoin, jamais lequel : `light`, `mid`, `strong` (par défaut) ou `strongest`. L'agent reçoit ce niveau du fournisseur que le propriétaire choisit (pour `strong`, le modèle déjà réglé sur la machine quand il est de ce fournisseur) ; une équipe donne à chaque agent son propre besoin d'esprit (`"mind-reviewer": { "tier": "strong" }`, `"mind-developer": { "tier": "mid" }`). Jamais avec `model` (<ErrorRef id="chart.need-tier" />).
- `why` est facultatif : le moteur a une phrase pour chaque sorte. `optional: true` quand le chart marche sans : un besoin optionnel ne demande aucune connexion à lui seul. `reuse: "ask"` demande à chaque fois, même quand le propriétaire a un choix par défaut.
- **Deux fournisseurs qui doivent différer** : `apart` nomme un autre besoin du chart, de la même sorte, et ce besoin ne va jamais avec le fournisseur de celui-là : `"mind-second": { "optional": true, "apart": "mind" }` est un second esprit d'un autre fournisseur que le premier. Un besoin optionnel tenu à part n'est lié que lorsque le propriétaire choisit son fournisseur (<ErrorRef id="chart.need-apart" />).
- **`prefer` recommande, `default` décide.** `prefer` ordonne les fournisseurs quand le propriétaire doit choisir. `default` nomme un fournisseur qui est lié sans question quand le propriétaire n'a pas de choix par défaut de cette sorte.

Laisser les valeurs par défaut de côté : pas de `"reuse": "owner"`, pas de `"optional": false`. Lint en avertit (<ErrorRef id="chart.need-default" />).

### Demandé avec les mots du chart

Un besoin pose sa question avec les mots du moteur. Quand la question appartient au chart (« Un brief audio aussi ? »), l'écrire comme une valeur à choix et nommer cette valeur dans le besoin :

```json
"values": { "audio-channel": { "kind": "choice", "label": { "en": "An audio brief too?", "fr": "Un brief audio aussi ?" }, "default": "none",
  "choices": [ { "id": "none", "label": { "en": "No audio brief", "fr": "Pas de brief audio" } },
               { "id": "telegram", "label": { "en": "Telegram", "fr": "Telegram" } } ] } },
"needs": { "channel": { "from": "$audio-channel" } }
```

Chaque choix est `none` ou un fournisseur de la table ci-dessous. Le fournisseur choisi apporte ses connexions et son service en ligne ; les autres n'apportent rien. La réponse est une valeur : elle se lit `$audio-channel`. Cela vaut pour un canal, une voix, une transcription et des embeddings (<ErrorRef id="chart.need-from" />).

## Où un besoin est nommé

Toujours la chaîne entière `"need:<id>"` :

| Où | Veut dire |
|---|---|
| `agents[].model` | l'agent pense avec cet esprit |
| `agents[].channel`, `permissions.channels` | l'agent écrit sur ce canal |
| `parts[].requires` | la partie attend que le fournisseur soit connecté |
| une preuve `{ "type": "need", "id": "channel" }` | la vérification propre au fournisseur : Claude connecté, Telegram appairé |
| `"when": { "need": "mind", "is": ["local"] }` | seulement quand ce besoin est lié à l'un de ces fournisseurs |

Une valeur ne choisit jamais un fournisseur. Un choix « Claude ou local ? » est un besoin ; lint le dit (<ErrorRef id="chart.need-instead" />).

## Les fournisseurs

| Fournisseur | Sorte | Sur la machine | Compte |
|---|---|---|---|
| `claude` | esprit | non : ce qui est demandé part chez Claude | un abonnement Claude payant |
| `codex` | esprit | non : ce qui est demandé part chez ChatGPT | un abonnement ChatGPT payant |
| `gemini` | esprit | non : les demandes partent vers l'API Gemini | une clé de l'API Gemini payante |
| `antigravity` | esprit | non : les demandes partent vers Google Antigravity | un compte Google, connecté avec la ligne de commande Antigravity de Google |
| `local` | esprit | oui ; il faut 16 Go de mémoire et 10 Go de disque | aucun |
| `telegram` | canal | non : les messages passent par Telegram | un compte Telegram gratuit |
| `whatsapp` | canal | non : les messages passent par WhatsApp | un numéro WhatsApp, relié par un QR code |
| `slack` | canal | non : les messages passent par Slack | un espace Slack et une app créée dedans (deux jetons) |
| `discord` | canal | non : les messages passent par Discord | un serveur Discord et un bot créé pour lui (un jeton) |
| `inbox` | canal | oui : la boîte de réception locale, montrée sur la machine ; rien n'en sort | aucun |
| `agent-chrome` | navigateur | oui, sur un Mac : un profil Chrome à l'agent, à part de celui du propriétaire | un par site, celui du propriétaire |
| `vm-chromium` | navigateur | oui, sur une machine hébergée : le navigateur du serveur, où la connexion se fait par une vue en direct | un par site, celui du propriétaire |
| `owner-chrome` | navigateur | oui, sur un Mac : le propre Chrome du propriétaire, par une extension | un par site, celui du propriétaire |
| `ollama` | embeddings | oui ; il faut 16 Go de mémoire et 6 Go de disque | aucun |
| `openai` | embeddings | non : le texte à indexer part vers l'API OpenAI | une clé de l'API OpenAI payante |
| `voyage` | embeddings | non : le texte à indexer part chez Voyage AI | une clé de l'API Voyage AI payante |
| `memory-order` | rerank | oui : la mémoire garde son propre ordre, rien n'est envoyé | aucun |
| `voyage-rerank` | rerank | non : chaque recherche et les extraits à classer partent chez Voyage AI | la même clé d'API Voyage AI |
| `postgres-own` | base de données | oui : un Postgres propre à Alta | aucun |
| `postgres-existing` | base de données | oui : le Postgres déjà présent sur la machine ; une base y est ajoutée, rien d'autre n'y est modifié | son mot de passe, seulement quand ce Postgres refuse l'utilisateur du propriétaire |
| `qwen3-tts` | voix | oui : le chart `local-voice` l'installe ; il faut 16 Go de mémoire et 4 Go de disque | aucun |
| `openai-speech` | voix | non : le texte à lire part vers l'API OpenAI | une clé de l'API OpenAI payante |
| `elevenlabs-speech` | voix | non : le texte à lire part chez ElevenLabs | une clé de l'API ElevenLabs |
| `whisper` | transcription | oui : le chart `local-transcription` l'installe ; il faut 600 Mo de disque | aucun |
| `openai-transcription` | transcription | non : l'enregistrement part vers l'API OpenAI | une clé de l'API OpenAI payante |

Le moteur choisit le navigateur selon la machine. `owner-chrome` touche chaque site où le propriétaire est connecté : il n'existe que si le propriétaire l'a activé pour sa machine, il n'est jamais pris sans question sauf s'il est son choix par défaut, et l'étape d'accord dit à chaque fois ce qu'il touche. Les sites d'un navigateur sont en ligne quel que soit le navigateur qui les ouvre : un chart avec un besoin de navigateur n'est jamais local.

Cette table est fermée : un chart ne peut pas ajouter de fournisseur. Chaque fournisseur apporte ses connexions, son service en ligne et sa preuve. Ses réparations (se reconnecter, rebrancher) sont portées une fois pour toute la machine par Alta OS : le chart n'en répète aucune.

## Comment le moteur lie

Pour chaque besoin, la première règle qui s'applique :

1. Seulement les fournisseurs qui conviennent : la bonne sorte, dans `accept`, avec les `features`, que cette machine peut faire tourner, le propre Chrome du propriétaire seulement s'il l'a activé, et seulement les locaux si le propriétaire a choisi « 100 % local ».
2. Aucun ne convient : le chart est grisé avec la raison (« Demande un esprit avec vision ; aucun ne peut. »), jamais caché. Un besoin optionnel est laissé de côté à la place.
3. Un seul convient : il est pris ; le propriétaire le connecte s'il le faut.
4. Le choix du propriétaire convient : il est pris, sans question. À défaut, le `default` du chart est pris de la même façon.
5. Un autre fournisseur déjà connecté convient : il est proposé, une question.
6. Rien de connecté : le propriétaire choisit, le recommandé en premier, puis le connecte.

La reprise n'est jamais silencieuse. La première étape de chaque installation le dit, une ligne par besoin :

<!-- example: docs-site/.generated/services/consent.fr.txt -->
```text [L'étape d'accord]
(drawn from the CLI)
```

« changer » choisit un autre fournisseur. Depuis un terminal, `alta install <chart> --bind mind=local` fait pareil, et `--local-only` garde chaque besoin sur la machine.

## Le runtime

Les sortes `agent` et `team` ont aussi besoin d'un **runtime**, le programme qui garde leurs agents en vie. Il n'est jamais nommé : le runtime du propriétaire est réutilisé comme son esprit, et `alta template` le dit en une ligne (`runtime: Morning Brief will run on OpenClaw (openclaw)`). Écrit, `needs.runtime` ne fait que restreindre le choix : `{ "runtime": { "accept": ["openclaw"], "prefer": ["openclaw"] } }`. Ce que le chart demande au runtime est calculé depuis ce qu'il nomme : voir [Runtimes](/fr/runtimes/).

## Localité et risque

Le service en ligne d'un besoin ne s'écrit pas dans le chart : il vient du fournisseur lié. Avant que quiconque lie, le store liste le chart au pire cas de ses fournisseurs, et dit « peut tourner 100 % en local » quand chaque besoin en a un local. La première étape d'une installation montre le vrai cas, pour les fournisseurs liés. Une nouvelle version qui ajoute un besoin, ou qui lui ouvre de nouveaux fournisseurs, redemande au propriétaire.

<NextSteps :items="[
  { title: 'Déclarer les services en ligne', text: 'Un besoin de canal au lieu d\'un service, pas à pas.', link: '/fr/charts/guides/declare-services', kind: 'guide' },
  { title: 'Localité et services en ligne', text: 'Les niveaux, le plancher, et ce qui n\'est pas vérifié.', link: '/fr/charts/concepts/locality', kind: 'concept' },
  { title: 'Chaque champ de chart.json', text: 'needs et ses règles.', link: '/fr/reference/standards/chart#need', kind: 'reference' },
]" />
