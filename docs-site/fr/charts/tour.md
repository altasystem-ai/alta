---
title: Déploie ton premier chart avec Alta
type: tutorial
description: "Un vrai chart d'équipe, de bout en bout : deux agents, des outils MCP, des événements, deux flows (dont un qui démarre tout seul), le rythme des démarrages, l'étape d'accord, puis lint, template, package et install."
---

# Déploie ton premier chart avec Alta

[Ton premier chart en 5 minutes](/fr/charts/quickstart) montre la forme d'un chart. Ici, tu construis un chart qui travaille vraiment : un **support client**. Toutes les heures, un agent lit les nouveaux tickets dans Linear par son serveur MCP et les trie. Chaque ticket trié devient un événement. Un flow démarre sur chaque ticket urgent : un agent prépare la réponse, un script la vérifie, le propriétaire la valide. Le vendredi, un second flow fait le bilan de la semaine.

Le dossier entier est dans les exemples du dépôt, sous `examples/chart-team/support-desk/`, et passe `alta lint`.

```text [support-desk/]
chart.json                                  ce qu'il est, demande, fait
agents/triage/SOUL.md, AGENTS.md            l'agent de tri
agents/writer/SOUL.md, AGENTS.md            l'agent qui prépare les réponses
automations/triage-hourly.message.md        la consigne de chaque heure
flows/answer-ticket/flow.json               le flow qui démarre sur un ticket urgent
flows/answer-ticket/briefs/draft.md         la consigne de l'étape d'agent
flows/answer-ticket/scripts/check-reply.mjs le script qui vérifie la réponse
flows/weekly-digest/flow.json               le flow du vendredi
flows/weekly-digest/briefs/sum-up.md
```

<Prereqs time="30 minutes">

- Node 20 ou plus, et la commande `alta` : [installer la CLI](/fr/start/install).
- Pour écrire et vérifier : rien d'autre. `alta lint`, `alta template` et `alta package` ne changent rien sur ta machine.
- Pour installer et faire tourner : une machine avec Alta OS ([installe l'app](/fr/start/alta-os) et fais son installation), le runtime OpenClaw (ce chart a deux agents qui se parlent), et le module `flows-inngest`, qui fait démarrer les flows sur les événements et aux horaires.

</Prereqs>

## Ce qu'un chart fait avec MCP

Un chart **déclare** ses serveurs MCP, et **autorise** leurs outils à ses agents. Un serveur s'installe comme n'importe quelle autre partie.

- Un serveur se déclare dans le champ `mcp` du chart : d'où il vient (un paquet npm ou PyPI à une version exacte, une adresse en ligne, ou un serveur d'Alta lui-même), sa configuration, et les secrets que le propriétaire doit taper. Vois [Serveurs MCP](/fr/charts/guides/mcp-servers).
- Chaque serveur devient une partie `mcp-<serveur>` : une carte de plan, l'accord du propriétaire, une preuve que le runtime le connaît, une réparation, une annulation. Un secret va de la page au coffre à secrets du runtime, jamais dans une ligne de commande ni dans un fichier du chart.
- Un outil MCP s'écrit `mcp.<serveur>.<outil>` dans les `permissions.tools.allow` d'un agent, comme n'importe quel outil Alta : `mcp.linear.list_issues`. Le runtime le traduit dans son propre nom (OpenClaw : `linear__list_issues`). Un outil qui n'est pas listé est refusé, et `alta lint` vérifie que le serveur est déclaré.
- Ce que le serveur fait sortir de la machine se déclare dans `external.services` : l'étape d'accord le montre, et `alta lint` vérifie la cohérence avec `locality`.
- `mcp.alta.event_emit` est un outil d'Alta lui-même : le serveur d'événements de la machine. Le module `flows-inngest` (0.3.0 et après) le déclare sous le nom `alta`, donc il s'installe avec le module. Il laisse un agent dire un événement sans lui donner `shell.run`.

Tu vois les limites en fin de page, dans [Ce qui manque aujourd'hui](#ce-qui-manque-aujourd-hui).

## 1. Pars du squelette

```sh [Terminal]
alta chart new support-desk --kind team
```

La commande écrit `chart.json`, un README et deux agents d'exemple. Le reste de la page remplace leur contenu.

## 2. Ce dont il a besoin

```json [chart.json]
"requires": { "charts": [
  { "id": "alta-os", "version": ">=0.1.0 <1.0.0" },
  { "id": "flows-inngest", "version": ">=0.3.0" }
] },
"mcp": {
  "linear": {
    "title": { "en": "The tickets in Linear", "fr": "Les tickets dans Linear" },
    "from": { "url": "https://mcp.linear.app/mcp" },
    "headers": { "Authorization": "Bearer secret:key" },
    "secrets": { "key": {
      "label": { "en": "A Linear API key", "fr": "Une clé d'API Linear" },
      "hint": { "en": "Linear, Settings, Security & access, Personal API keys.", "fr": "Linear, Settings, Security & access, Personal API keys." }
    } }
  }
},
"capabilities": ["ask", "install"],
"locality": "cloud",
"needs": {
  "mind": {},
  "channel": { "features": ["push"] }
},
"external": { "services": [
  { "id": "linear", "name": "Linear",
    "purpose": { "en": "Reads the new tickets through its MCP server.", "fr": "Lit les nouveaux tickets par son serveur MCP." },
    "homepage": "https://linear.app", "hosts": ["mcp.linear.app"],
    "phase": ["run"], "account": "paid", "data": ["messages", "identifiers"] }
] }
```

- **`needs`** : un esprit pour penser, un canal qui peut écrire en premier. Tu ne nommes ni Claude ni Telegram : le choix du propriétaire est repris, et les connexions viennent avec. Vois [Besoins](/fr/charts/concepts/needs).
- **`requires`** : `flows-inngest` est le moteur qui écoute les événements et les horaires. Sans lui, un flow ne démarre qu'à la main. Depuis la 0.3.0, il apporte aussi le serveur MCP `alta`.
- **`mcp`** : le serveur MCP de Linear, en ligne. Sa clé est un secret : l'en-tête dit où elle va (`Bearer secret:key`), l'étape d'installation la demande.
- **`external`** : Linear, ce qui en sort (des messages, des identifiants), et qu'il faut un compte payant. Le chart ne marche pas sans, donc `locality` vaut `cloud`.
- **`capabilities`** : ce que le serveur de la machine doit avoir le droit de faire. `alta lint` exige la liste exacte que demandent tes parties et tes réparations.

## 3. Les agents et leurs outils, MCP compris

```json [chart.json : agents]
"agents": [
  { "id": "triage",
    "name": { "en": "Triage", "fr": "Tri" },
    "summary": { "en": "Reads the new tickets and says which ones are urgent.", "fr": "Lit les nouveaux tickets et dit lesquels sont urgents." },
    "files": ["SOUL.md", "AGENTS.md"],
    "model": "need:mind",
    "channel": "need:channel",
    "permissions": {
      "tools": {
        "allow": ["mcp.linear.list_issues", "mcp.linear.get_issue", "mcp.alta.event_emit", "channel.send"],
        "deny": ["fs.write", "fs.edit", "shell.run", "web.browse"]
      },
      "channels": ["need:channel"]
    },
    "wake": ["triage-hourly"] },
  { "id": "writer",
    "name": { "en": "Writer", "fr": "Rédacteur" },
    "summary": { "en": "Drafts a reply to a ticket, never sends it.", "fr": "Prépare une réponse à un ticket, sans jamais l'envoyer." },
    "files": ["SOUL.md", "AGENTS.md"],
    "model": "need:mind",
    "permissions": {
      "tools": {
        "allow": ["fs.read", "fs.write", "mcp.linear.get_issue"],
        "deny": ["shell.run", "web.browse", "channel.send"]
      }
    } }
]
```

L'agent de tri lit Linear et dit des événements, mais n'écrit aucun fichier. Le rédacteur lit un ticket et écrit un brouillon, mais n'écrit à personne. `deny` gagne toujours sur `allow`.

Ce que l'agent fait de ses outils est dans ses propres fichiers, en texte :

```md [agents/triage/AGENTS.md]
# How Triage works

1. List the tickets created since your last run with `list_issues` of the `linear` server.
2. For each one, decide its priority: `urgent`, `normal` or `low`.
3. For each ticket, call `event_emit` of the `alta` server with the name `chart.support-desk.ticket.triaged`
   and the facts `ticket` (its id), `priority` and `customer` (the customer's id, never their name or email).
4. When a ticket is urgent, write one line to the owner on the channel.

An event holds ids, never the words of a ticket.
```

`{{owner_display}}` et `{{language}}` dans `SOUL.md` sont remplacés à l'installation (liste fermée de noms, pas de logique).

## 4. Le réveil de chaque heure

```json [chart.json : automations]
"automations": [
  { "key": "triage-hourly",
    "title": { "en": "Hourly triage", "fr": "Tri de l'heure" },
    "agent": "triage",
    "schedule": { "every": "1h" },
    "message": "automations/triage-hourly.message.md",
    "spends": "model" }
]
```

Une automatisation est créée éteinte. Une partie l'allume, après le oui du propriétaire (étape 8). `spends: "model"` dit qu'un passage peut coûter un appel au modèle : la relancer est toujours demandé.

## 5. Les événements que le chart dit

```json [chart.json : events]
"events": [
  { "name": "ticket.triaged",
    "title": { "en": "A ticket was sorted", "fr": "Un ticket a été trié" },
    "needs": ["ticket", "priority"], "may": ["customer"] },
  { "name": "reply.approved",
    "title": { "en": "A reply was approved", "fr": "Une réponse a été validée" },
    "needs": ["ticket"] }
]
```

Sur la machine, leur nom porte l'id du chart : `chart.support-desk.ticket.triaged`. La machine refuse un événement qu'aucun chart installé ne déclare, et un fait que le chart ne liste pas. Un événement porte des faits (un id, une priorité), jamais le texte d'un ticket ni un secret.

Quatre façons de le dire, toutes vérifiées de la même manière :

| D'où | Comment |
|---|---|
| Un agent | l'outil `mcp.alta.event_emit` (étape 3) |
| Une étape de flow | `emits` dans `flow.json` (étape 6) |
| Ton code Node | `emit("ticket.triaged", { ticket: "SUP-42", priority: "urgent" }, { chart: "support-desk" })` de `@altasystem/sdk/node` |
| Un terminal ou un autre langage | `flows-inngest event emit …`, ou `POST /api/events` sur le serveur de la machine |

Le détail est dans [Dire ce qui se passe avec des événements](/fr/charts/guides/emit-events).

## 6. Le flow qui réagit aux tickets urgents

Un flow est un travail en étapes faites par des agents, des scripts et des personnes. Celui-ci vit dans le dossier du chart :

```json [flows/answer-ticket/flow.json]
{
  "schema": "alta.flow/0.1",
  "id": "answer-ticket",
  "version": "0.1.0",
  "title": { "en": "Answer an urgent ticket", "fr": "Répondre à un ticket urgent" },
  "chart": "support-desk",
  "inputs": {
    "ticket": { "kind": "text", "label": { "en": "The ticket id", "fr": "L'identifiant du ticket" } }
  },
  "on": [
    { "event": "chart.support-desk.ticket.triaged",
      "when": { "priority": "urgent" },
      "inputs": { "ticket": { "from": "ticket" } },
      "key": "ticket",
      "quiet": "2m",
      "limit": { "runs": 20, "per": "1h" } }
  ],
  "steps": [
    { "id": "draft", "title": { "en": "Draft the reply", "fr": "Préparer la réponse" },
      "by": "agent", "agent": "writer", "brief": "briefs/draft.md",
      "writes": ["reply"], "tools": ["fs.read", "fs.write", "mcp.linear.get_issue"],
      "spends": "model", "timeout": "15m", "retry": { "times": 1, "wait": "30s" } },
    { "id": "check", "title": { "en": "Check the reply", "fr": "Vérifier la réponse" },
      "by": "script", "run": "scripts/check-reply.mjs", "after": ["draft"], "reads": ["reply"],
      "verdict": { "back": "draft", "max": 2 }, "timeout": "1m" },
    { "id": "approve", "title": { "en": "Approve the reply", "fr": "Valider la réponse" },
      "by": "human", "ask": "review", "to": { "en": "the owner", "fr": "le propriétaire" },
      "after": ["check"], "reads": ["reply"], "verdict": { "back": "draft", "max": 3 }, "timeout": "2d",
      "emits": [{ "event": "chart.support-desk.reply.approved", "data": { "ticket": { "from": "ticket" } } }] }
  ],
  "outputs": ["reply"]
}
```

**Le déclencheur (`on`).** Le flow démarre sur chaque `ticket.triaged` dont la priorité est `urgent`, avec l'id du ticket comme entrée. Les réglages du rythme deviennent ceux d'Inngest :

| Dans le déclencheur | Ce que ça fait | Côté Inngest |
|---|---|---|
| `"when": { "priority": "urgent" }` | seulement les événements qui ont ces faits | le filtre de la fonction |
| `"key": "ticket"` | un compte par ticket : chacun a son propre `quiet` et sa propre limite | `key: event.data.ticket` |
| `"quiet": "2m"` | un ticket trié trois fois en une minute démarre un seul run, avec le dernier événement | `debounce` |
| `"limit": { "runs": 20, "per": "1h" }` | au plus 20 démarrages par heure ; le reste attend. `"over": "drop"` les laisse tomber | `throttle` (ou `rateLimit`) |
| `"batch": { "max": 10, "wait": "60s" }` | un run pour plusieurs événements (jamais avec `quiet`) | `batchEvents` |

**Les trois étapes.** L'agent `writer` écrit `reply`. Le script lit le brouillon et rend un verdict : sur un non, l'étape `draft` tourne à nouveau avec le commentaire (deux fois au plus). Le propriétaire valide ; son non renvoie aussi au brouillon. Quand il dit oui, l'étape dit `reply.approved`. Une étape qui échoue ne dit rien, et un événement d'un run ne redémarre jamais le flow qui l'a dit.

Le script reçoit un document JSON sur son entrée et finit par une ligne de verdict :

```js [flows/answer-ticket/scripts/check-reply.mjs]
// Reads the step's JSON on stdin, checks the draft, and ends with a verdict line.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const step = JSON.parse(readFileSync(0, "utf8"));
const folder = step.reads.reply;
const file = readdirSync(folder).find(f => f.endsWith(".md"));
const text = file ? readFileSync(join(folder, file), "utf8") : "";

const problems = [];
if (!text.trim()) problems.push("the reply is empty");
if (text.length > 1500) problems.push("the reply is longer than 1500 characters");
if (/\b(api[_-]?key|password|token)\b/i.test(text)) problems.push("the reply names a secret");

console.log(JSON.stringify(problems.length
  ? { verdict: "no", comment: problems.join("; ") }
  : { verdict: "yes", note: `${text.length} characters` }));
```

Il tourne avec un argv fixe (`node scripts/check-reply.mjs`), dans le dossier du run, sans le reste de l'environnement du moteur. Un script est du code : le propriétaire l'approuve à l'installation, fichier par fichier (étape 10).

## 7. Un flow à heure fixe

Un déclencheur prend un horaire à la place d'un événement :

```json [flows/weekly-digest/flow.json : on et steps]
"on": [
  { "schedule": "0 17 * * 5", "tz": "Europe/Paris", "inputs": { "period": "the last 7 days" } }
],
"steps": [
  { "id": "sum-up", "title": { "en": "Sum up the week", "fr": "Résumer la semaine" },
    "by": "agent", "agent": "triage", "brief": "briefs/sum-up.md",
    "writes": ["digest"], "tools": ["mcp.linear.list_issues"], "spends": "model", "timeout": "20m" }
]
```

Chaque vendredi à 17 h, heure de Paris, l'agent de tri résume la semaine. Les entrées d'un horaire sont écrites dans le flow : un flow qui demande un fichier ne démarre pas à une heure. Côté Inngest, c'est un déclencheur `cron`.

## 8. Les parties, les preuves, une réparation

```json [chart.json]
"flows": ["flows/answer-ticket", "flows/weekly-digest"],
"parts": [
  { "id": "triage", "do": "agent.create", "args": { "agent": "triage" }, "requires": ["need:mind", "need:channel"],
    "undo": "archive", "proof": [{ "type": "agent", "id": "triage" }] },
  { "id": "writer", "do": "agent.create", "args": { "agent": "writer" }, "requires": ["need:mind"],
    "undo": "archive", "proof": [{ "type": "agent", "id": "writer" }] },
  { "id": "hourly", "do": "automation.enable", "args": { "key": "triage-hourly" }, "requires": ["triage"],
    "undo": "auto", "proof": [{ "type": "automation", "key": "triage-hourly", "enabled": true }] },
  { "id": "answer-flow", "do": "flow.add", "args": { "flow": "answer-ticket" }, "requires": ["writer"],
    "undo": "auto", "proof": [{ "type": "flow", "id": "answer-ticket" }] },
  { "id": "digest-flow", "do": "flow.add", "args": { "flow": "weekly-digest" }, "requires": ["triage"],
    "undo": "auto", "proof": [{ "type": "flow", "id": "weekly-digest" }] }
],
"proofs": {
  "ready": [
    { "type": "need", "id": "channel" },
    { "type": "automation", "key": "triage-hourly", "enabled": true },
    { "type": "flow", "id": "answer-ticket" }
  ],
  "alive": [
    { "id": "sorted", "title": { "en": "The triage ran this morning", "fr": "Le tri a tourné ce matin" },
      "check": { "type": "automation", "key": "triage-hourly", "ranWithinHours": 3 },
      "every": "1h", "repair": ["rerun"], "part": "hourly" }
  ]
},
"repairs": [
  { "id": "rerun", "kind": "automation.rerun", "args": { "key": "triage-hourly" } }
]
```

- Chaque partie nomme une action d'une [liste fermée](/fr/reference/standards/executors) et dit comment l'annuler. Un chart ne peut pas en ajouter.
- `flow.add` vient après les parties qui créent les agents dont le flow a besoin. Chaque flow listé dans `flows` a sa partie.
- La preuve `flow` tient tant que le flow est sur la machine, valide et approuvé tel qu'il est. Si un fichier change, elle échoue et l'accord est redemandé.
- `alive` vérifie toutes les heures que le tri a tourné dans les trois dernières heures, et propose de le relancer. Vois [dire comment ton chart se répare](/fr/charts/guides/repairs).

## 9. Vérifie

```sh [Terminal]
alta lint support-desk
```

```text [Sortie]
ok   support-desk (chart)
     runs on: openclaw
     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]
ok   support-desk/flows/answer-ticket/flow.json (flow)
ok   support-desk/flows/weekly-digest/flow.json (flow)
3 checked, 0 errors, 1 warning
```

`alta lint` lit aussi les flows : chaque flow est valide, a sa partie `flow.add`, nomme des agents du chart et des événements que le chart déclare. L'avertissement disparaît quand tu [publies depuis git](/fr/marketplace/publish).

Casse-le pour voir. Écris l'outil comme OpenClaw le nomme, `linear__list_issues` :

```text [Sortie]
error: agents[0].permissions.tools.allow[0]: permissions.tools names a tool that is not an Alta tool (a runtime's own name, such as read or exec). [chart.tool]
  detail: agents[0].permissions.tools.allow[0]: linear__list_issues is not an Alta tool: write mcp.linear.list_issues (chart.tool)
```

Ou fais dire au flow un événement que le chart ne déclare pas (`reply.sent`) :

```text [Sortie]
error: flows[0]: … [chart.flows]
  detail: flows[0]: the flow names the event chart.support-desk.reply.sent, which this chart does not declare in events (chart.flows)
```

## 10. Vois ce que l'installation fait

`alta template` lit le chart et affiche le plan, sans serveur et sans rien écrire :

```sh [Terminal]
alta template support-desk
alta template support-desk --consent
```

`--consent` affiche l'étape d'accord, celle qu'une app montre en premier. Le niveau de risque est calculé à partir de ce que le chart demande, jamais déclaré :

```text [L'étape d'accord]
« Support client » demande : 2 agents : Tri, Rédacteur ; 3 connexions ; 1 serveur MCP. Chaque changement montre sa propre carte avant de tourner.

- Support client pensera avec l'abonnement Claude · changer
- Support client enverra ses messages sur Telegram

Risque : élevé. Il peut changer cette machine ou agir seul. Les raisons sont ci-dessous.
- Des automatismes appellent un modèle en ligne tout seuls (triage-hourly), et plus que des requêtes sort de cette machine (messages, identifiers).
- Il installe des programmes sur cette machine.
- Il demande une connexion (Claude, Telegram).
- Un agent écrit sur une messagerie (Telegram).
- Un agent peut aller sur le réseau où il veut (channel.send).
- Ses agents envoient des appels d'outils à des serveurs MCP en ligne (linear: mcp.linear.app).
- Il parle à des services en ligne quand il tourne (linear, Claude, Telegram).

Outils branchés aux agents :
- Serveur MCP linear : se branche sur https://mcp.linear.app/mcp. Demande : Une clé d'API Linear (gardé dans le coffre à secrets du runtime).

A besoin de services en ligne pour marcher.
- Linear : Lit les nouveaux tickets par son serveur MCP. Il faut un compte payant. Ce qui sort de cette machine : des messages, qui est le propriétaire (un compte, une adresse).
- Claude : Il pense avec l'abonnement Claude : ce qu'on lui demande part chez Claude. Il faut un compte payant. Ce qui sort de cette machine : ce qu'on lui demande.
- Telegram : Il envoie ses messages sur Telegram. Il faut un compte. Ce qui sort de cette machine : des messages.

Toujours demandé :
- Refaire tourner triage-hourly : ça peut coûter de l'argent.
- Se reconnecter à Claude : quelqu'un doit agir.
- Reconnecter Telegram : quelqu'un doit agir.
- Appairer Telegram de nouveau : quelqu'un doit agir.
```

Le risque est élevé parce que l'agent de tri tourne seul toutes les heures avec un modèle en ligne, et que des messages sortent de la machine. Sans l'automatisation, il descend à moyen.

Pour voir sur quel runtime il tourne, `alta chart plan` en essaie un autre :

```sh [Terminal]
alta chart plan support-desk --runtime hermes
```

```text [Sortie]
runtime: none — Needs agents that talk to each other; Hermes Agent cannot connect them. (RuntimeLacks)
```

## 11. Empaquette-le

```sh [Terminal]
alta package support-desk
```

```text [Sortie]
packaged 12 files into support-desk.alta.tar
  archive sha256: …
  tree digest (the source.sha256 of a chart): …
```

L'empreinte de l'arbre est ce qu'un chart publié épingle dans `source.sha256`, avec un commit complet.

## 12. Installe-le

Sur la machine qui fait tourner Alta OS :

**a. Lis le plan, puis lance-le.**

```sh [Terminal]
alta install support-desk            # affiche le plan, ne change rien
alta install support-desk --yes      # lance chaque partie, dans l'ordre
```

Le serveur MCP `alta` vient avec le module `flows-inngest`. Puis passent les connexions (Claude, Telegram), le serveur MCP `linear`, dont l'étape demande la clé d'API Linear dans un champ mot de passe, les agents, l'automatisation et les deux flows. La carte de chaque partie `flow.add` liste chaque fichier du flow avec son empreinte, et dit ce qui le démarre (l'événement, l'horaire). Accepter, c'est approuver ces fichiers : le script et les déclencheurs tournent ensuite sans seconde question.

**b. Regarde l'état.**

```sh [Terminal]
alta status support-desk     # chaque partie, serveurs MCP compris : conforme ? fonctionne ?
flows-inngest status         # le moteur, et les flows qu'il sert
```

## 13. Fais-le tourner

Pas besoin d'attendre un vrai ticket : dis l'événement toi-même.

```sh [Terminal]
flows-inngest event emit chart.support-desk.ticket.triaged ticket=SUP-42 priority=urgent customer=c_981 --source support-desk
```

Deux minutes plus tard (`quiet`), un run de `answer-ticket` démarre. Suis-le, puis réponds à l'étape du propriétaire :

```sh [Terminal]
flows-inngest flow status                      # les runs, et celui qui attend une personne
flows-inngest flow answer <run> approve yes    # ou : no "Trop long, va à l'essentiel."
flows-inngest event list chart.support-desk    # ticket.triaged, puis reply.approved
flows-inngest dashboard                        # l'adresse de l'interface d'Inngest, run par run
```

Un non renvoie le run à l'étape `draft` avec ton commentaire. Le flow du vendredi se lance aussi à la main : `flows-inngest flow start weekly-digest period="the last 7 days"`.

Pour retirer le chart : `alta uninstall support-desk` annule chaque partie dans l'ordre inverse. Les runs restent.

## Écrire le chart avec ton agent de code

`alta mcp --author --root <dossier>` lance un serveur MCP pour ton agent de code (Claude Code, Cursor…) : il crée, écrit et vérifie des charts dans ce dossier, sans lancer de commande, sans réseau et sans écrire ailleurs. Vois [MCP](/fr/reference/mcp/).

## Ce qui manque aujourd'hui

- **Un serveur MCP qui se connecte par OAuth** n'est pas couvert : le chart donne une clé (un en-tête ou une variable). Un serveur dont la seule connexion se fait dans un navigateur s'enregistre encore à la main.
- **Seul OpenClaw installe des serveurs MCP.** Hermes Agent n’offre pas encore la capacité `mcp`.
- **`alta lint` ne connaît les outils d'un serveur MCP que si le chart les liste.** Avec `tools` dans l'entrée du serveur, un nom mal écrit (`mcp.linear.list_issue`) est une erreur ; sans, tout `mcp.<serveur>.<outil>` bien formé passe et l'erreur se voit quand l'agent tourne.
- **Un flow ne démarre tout seul qu'avec Inngest.** Le moteur local fait tourner les mêmes étapes, mais seulement quand une personne lance le run.
- **`alta template` affiche « no undo » pour `flow.add`**, alors que le standard dit que l'annulation retire le flow. À vérifier avant de s'y fier.

<NextSteps :items="[
  { title: 'Dire ce qui se passe avec des événements', text: 'Déclarer, dire depuis un agent, un flow ou du code, et régler le rythme des démarrages.', link: '/fr/charts/guides/emit-events', kind: 'guide' },
  { title: 'Livrer un flow avec ton chart', text: 'Le flow dans le dossier, sa partie, son accord.', link: '/fr/charts/guides/ship-flows', kind: 'guide' },
  { title: 'Dire ce que ton chart utilise en ligne', text: 'Déclarer un service, avec lint qui te dit ce qui manque.', link: '/fr/charts/guides/declare-services', kind: 'guide' },
  { title: 'Publier un chart', text: 'Épingler un commit, le lister dans un dépôt de charts.', link: '/fr/marketplace/publish', kind: 'guide' },
]" />
