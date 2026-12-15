---
title: Besoins
type: concept
description: "Un chart dit qu'il a besoin d'un esprit, d'un canal ou d'un navigateur au lieu de nommer Claude, Telegram ou Chrome. Le propriétaire lie chaque sorte une fois, chaque chart le reprend, et les connexions, services et réparations viennent avec le fournisseur."
---

# Besoins

Un chart dit ce dont il a **besoin**, un esprit pour penser, un canal pour écrire à son propriétaire, un navigateur connecté à quelques sites, au lieu de nommer Claude, Telegram ou Chrome. Le propriétaire lie chaque sorte une fois, quand il prépare sa machine, et chaque chart qu'il installe reprend ce choix. L'agent ne nomme jamais son fournisseur : il pense avec `"need:mind"`, et le moteur fait le lien.

<!-- example: examples/chart-agent/morning-brief/chart.json#/needs -->
```json [chart.json : needs]
(drawn from the example)
```

## Avant et après

Le même brief du matin, écrit avec ses fournisseurs à la main :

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

Une cinquantaine de lignes en moins, et un propriétaire dont la machine pense avec un modèle sur sa machine l'installe sans aucune connexion.

## Écrire un besoin

- **La sorte vient du nom.** `mind`, `channel`, `browser`, `embeddings`, `database`, `speech` (une voix qui lit à voix haute) et `transcription` (les messages vocaux transformés en texte) sont leur propre sorte ; `mind-deep` ou `channel-alerts` prennent la sorte de leur premier mot. N'écris `"kind"` que pour un nom à toi : `"notify": { "kind": "channel" }`.
- **`{}` (ou `true`) est large** : n'importe quel fournisseur de cette sorte, et le choix du propriétaire est repris.
- **Contraint** : `accept` liste les fournisseurs permis, `features` ce que le fournisseur doit offrir. Un esprit : `tools`, `vision`, `long-context`, `json`. Un canal : `push` (il peut écrire en premier), `reply`, `files`, `voice`, `buttons`. Un navigateur : `downloads`, `uploads`, `headful` (une fenêtre sur l'écran du propriétaire).
- **Un navigateur nomme ses sites** : `"browser": { "sites": ["mail.google.com"] }`, les noms d'hôte où l'agent doit être connecté. Chacun est une étape de connexion que fait le propriétaire et un service en ligne sur l'étape d'accord ([Connecter ton agent à un site](/fr/charts/guides/browser-signin)).
- **Épinglé** : `model` met un esprit sur un seul modèle, comme `"anthropic/claude-sonnet-4-6"`.
- **Un niveau** : `tier` dit de quelle force de modèle un agent a besoin, jamais lequel : `light`, `mid`, `strong` (par défaut) ou `strongest`. L'agent reçoit ce niveau du fournisseur que le propriétaire choisit ; une équipe donne à chaque agent son propre besoin d'esprit (`"mind-reviewer": { "tier": "strong" }`, `"mind-developer": { "tier": "mid" }`). Jamais avec `model` (<ErrorRef id="chart.need-tier" />).
- `why` est facultatif : le moteur a une phrase pour chaque sorte. `prefer` ordonne les fournisseurs quand le propriétaire doit choisir. `optional: true` quand le chart marche sans. `reuse: "ask"` demande à chaque fois, même quand le propriétaire a un choix par défaut.

Laisse les valeurs par défaut de côté : pas de `"reuse": "owner"`, pas de `"optional": false`. Lint t'en avertit.

## Où un besoin est nommé

Toujours la chaîne entière `"need:<id>"` :

| Où | Veut dire |
|---|---|
| `agents[].model` | l'agent pense avec cet esprit |
| `agents[].channel`, `permissions.channels` | l'agent écrit sur ce canal |
| `parts[].requires` | la partie attend que le fournisseur soit connecté |
| une preuve `{ "type": "need", "id": "channel" }` | la vérification propre au fournisseur : Claude connecté, Telegram appairé |
| `"when": { "need": "mind", "is": ["local"] }` | seulement quand ce besoin est lié à l'un de ces fournisseurs |

Une valeur ne choisit jamais un fournisseur. Un choix « Claude ou local ? » est un besoin ; lint te le dit (<ErrorRef id="chart.need-instead" />).

## Les fournisseurs

| Fournisseur | Sorte | Sur la machine | Compte |
|---|---|---|---|
| `claude` | esprit | non : ce que tu demandes part chez Claude | un abonnement Claude payant |
| `codex` | esprit | non : ce que tu demandes part chez ChatGPT | un abonnement ChatGPT payant |
| `gemini` | esprit | non : les demandes partent vers l'API Gemini | une clé de l'API Gemini payante |
| `local` | esprit | oui ; il faut 16 Go de mémoire | aucun |
| `telegram` | canal | non : les messages passent par Telegram | un compte Telegram gratuit |
| `whatsapp` | canal | non : les messages passent par WhatsApp | un numéro WhatsApp, relié par un QR code |
| `slack` | canal | non : les messages passent par Slack | un espace Slack et une app créée dedans (deux jetons) |
| `discord` | canal | non : les messages passent par Discord | un serveur Discord et un bot créé pour lui (un jeton) |
| `inbox` | canal | oui : la boîte de réception locale, montrée sur la machine ; rien n'en sort | aucun |
| `agent-chrome` | navigateur | oui, sur un Mac : un profil Chrome à l'agent, à part de celui du propriétaire | un par site, celui du propriétaire |
| `vm-chromium` | navigateur | oui, sur une machine hébergée : le navigateur du serveur, où l'on se connecte par une vue en direct | un par site, celui du propriétaire |
| `owner-chrome` | navigateur | oui, sur un Mac : le propre Chrome du propriétaire, par une extension | un par site, celui du propriétaire |

Le moteur choisit le navigateur selon la machine. `owner-chrome` touche chaque site où le propriétaire est connecté : il n'existe que si le propriétaire l'a activé pour sa machine, il n'est jamais pris sans question sauf s'il est son choix par défaut, et l'étape d'accord dit à chaque fois ce qu'il touche. Les sites d'un navigateur sont en ligne quel que soit le navigateur qui les ouvre : un chart avec un besoin de navigateur n'est jamais local.

Chaque fournisseur apporte ses connexions, son service en ligne et sa preuve. Ses réparations (se reconnecter, rebrancher) sont portées une fois pour toute la machine par Alta OS : ton chart n'en répète aucune.

## Comment le moteur lie

Pour chaque besoin, la première règle qui s'applique :

1. Seulement les fournisseurs qui conviennent : la bonne sorte, dans `accept`, avec les `features`, que cette machine peut faire tourner, le propre Chrome du propriétaire seulement s'il l'a activé, et seulement les locaux si le propriétaire a choisi « 100 % local ».
2. Aucun ne convient : le chart est grisé avec la raison (« Demande un esprit avec vision ; aucun ne peut. »), jamais caché.
3. Un seul convient : il est pris ; le propriétaire le connecte s'il le faut.
4. Le choix du propriétaire convient : il est pris, sans question.
5. Un autre fournisseur déjà connecté convient : il est proposé, une question.
6. Rien de connecté : le propriétaire choisit, le recommandé en premier, puis le connecte.

La reprise n'est jamais silencieuse. La première étape de chaque installation le dit, une ligne par besoin :

<!-- example: docs-site/.generated/services/consent.fr.txt -->
```text [L'étape d'accord]
(drawn from the CLI)
```

« changer » choisit un autre fournisseur. Depuis un terminal, `alta install <chart> --bind mind=local` fait pareil, et `--local-only` garde chaque besoin sur la machine.

## Le runtime

Les sortes `agent` et `team` ont aussi besoin d'un **runtime**, le programme qui garde leurs agents en vie. Tu ne le nommes jamais : le runtime du propriétaire est réutilisé comme son esprit, et l'étape d'accord le dit en une ligne (« My Agent tournera sur OpenClaw »). Écrit, `needs.runtime` ne fait que restreindre le choix : `{ "runtime": { "accept": ["openclaw"], "prefer": ["openclaw"] } }`. Ce que ton chart demande au runtime est calculé depuis ce qu'il nomme : voir [Runtimes](/fr/runtimes/).

## Localité et risque

Le service en ligne d'un besoin ne s'écrit pas dans ton chart : il vient du fournisseur lié. Avant que quiconque lie, la boutique liste le chart au pire cas de ses fournisseurs, et dit « peut tourner 100 % en local » quand chaque besoin en a un local. La première étape d'une installation montre le vrai cas, pour les fournisseurs liés. Une nouvelle version qui ajoute un besoin, ou qui lui ouvre de nouveaux fournisseurs, redemande l'accord du propriétaire.

<NextSteps :items="[
  { title: 'Dire ce que ton chart utilise en ligne', text: 'Un besoin de canal au lieu d’un service, pas à pas.', link: '/fr/charts/guides/declare-services', kind: 'guide' },
  { title: 'Localité et services en ligne', text: 'Les niveaux, le plancher, et ce qui n’est pas vérifié.', link: '/fr/charts/concepts/locality', kind: 'concept' },
  { title: 'Chaque champ de chart.json', text: 'needs et ses règles.', link: '/fr/reference/standards/chart', kind: 'reference' },
]" />
