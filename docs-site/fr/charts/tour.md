---
title: Déployer un chart d'équipe
type: tutorial
description: "Un vrai chart d'équipe, de bout en bout : deux agents, des outils MCP, des événements et deux flows. Le vérifier, lire son plan, l'empaqueter, l'installer."
---

# Déployer un chart d'équipe

À la fin de cette page, un vrai chart d'équipe est sur le disque, `alta lint` le valide, et son plan d'installation a été lu et son archive écrite. Avec une machine où Alta OS tourne, il est installé et l'un de ses flows a tourné.

Le chart est un **support client**. Toutes les heures, un agent lit les nouveaux tickets dans Linear par son serveur MCP et les trie. Chaque ticket trié devient un événement. Un flow démarre sur chaque ticket urgent : un agent prépare la réponse, un script la vérifie, le propriétaire la valide. Le vendredi, un second flow fait le bilan de la semaine.

<Prereqs time="30 minutes">

- Node 20 ou plus, et la commande `alta` : [installer la CLI](/fr/start/install).
- `git`, pour copier le dossier de l'exemple.
- Pour lire, vérifier et empaqueter (étapes 1 à 11) : rien d'autre. `alta lint` et `alta template` n'écrivent rien ; `alta package` écrit une archive à côté du dossier.
- Pour installer et faire tourner (étapes 12 et 13) : un Mac où Alta OS tourne ([Installer un chart sur un Mac](/fr/start/first-install)) avec le runtime OpenClaw, et le module `flows-inngest` installé dessus. Le module fait démarrer les flows sur les événements et aux horaires, et ne tourne que sur macOS pour l'instant.

</Prereqs>

## 1. Récupérer le dossier et le vérifier

Le chart fini est dans les exemples du dépôt. Le copier, puis le vérifier :

```sh [Terminal]
git clone https://github.com/altasystem-ai/alta.git
cp -r alta/examples/chart-team/support-desk .
alta lint support-desk
```

```text [Sortie]
ok   support-desk (chart)
     runs on: openclaw
     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]
       fix: Replace them with the commit git prints and the digest alta package prints.
       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder
ok   support-desk/flows/answer-ticket/flow.json (flow)
ok   support-desk/flows/weekly-digest/flow.json (flow)
3 checked, 0 errors, 1 warning
```

`alta lint` lit le chart et ses deux flows. L'avertissement est attendu : la `source` de l'exemple contient des zéros tant que le chart n'est pas publié depuis git ([Publier un chart](/fr/marketplace/publish)).

```text [support-desk/]
chart.json                                  ce qu'il est, demande, fait
README.md                                   pour les personnes ; jamais analysé
agents/triage/SOUL.md, AGENTS.md            l'agent de tri
agents/writer/SOUL.md, AGENTS.md            l'agent qui prépare les réponses
automations/triage-hourly.message.md        la consigne de chaque heure
flows/answer-ticket/flow.json               le flow qui démarre sur un ticket urgent
flows/answer-ticket/briefs/draft.md         la consigne de l'étape d'agent
flows/answer-ticket/scripts/check-reply.mjs le script qui vérifie la réponse
flows/weekly-digest/flow.json               le flow du vendredi
flows/weekly-digest/briefs/sum-up.md
```

Pour partir d'une équipe à soi, `alta chart new <nom> --kind team` écrit un squelette avec deux agents d'exemple. Les étapes ci-dessous sont les sections à remplir.

## Ce qu'un chart fait avec MCP

Un chart **déclare** ses serveurs MCP, et **permet** leurs outils à ses agents. Un serveur s'installe comme n'importe quelle autre partie.

- Un serveur se déclare dans le champ `mcp` du chart : d'où il vient (un paquet npm ou PyPI à une version exacte, ou une adresse en ligne), sa configuration, et les secrets que le propriétaire doit taper. Voir [Installer des serveurs MCP](/fr/charts/guides/mcp-servers).
- Chaque serveur devient une partie `mcp-<serveur>` : une carte de plan, l'accord du propriétaire, une preuve que le runtime le connaît, une réparation, une annulation. Un secret va de la page au coffre à secrets du runtime, jamais dans une ligne de commande ni dans un fichier du chart.
- Un outil MCP s'écrit `mcp.<serveur>.<outil>` dans les `permissions.tools.allow` d'un agent, comme n'importe quel outil Alta : `mcp.linear.list_issues`. Le runtime le traduit dans son propre nom (OpenClaw : `linear__list_issues`). Un outil qui n'est pas listé est refusé, et `alta lint` vérifie que le serveur est déclaré.
- Ce que le serveur fait sortir de la machine se déclare dans `external.services` : l'étape d'accord le montre, et `alta lint` le vérifie contre `locality`.
- `mcp.alta.event_emit` est un outil du serveur MCP d'Alta lui-même, qu'aucun chart ne déclare. Un chart dont les agents permettent l'un de ses outils reçoit une partie générée, `alta`, placée avant toutes les autres : elle relie ce serveur aux agents du chart. L'outil laisse un agent dire un événement sans `shell.run`.

Les limites sont en fin de page, dans [Ce qui manque aujourd'hui](#ce-qui-manque-aujourd-hui).

## 2. Ce dont il a besoin

Ouvrir `support-desk/chart.json`. Cinq sections disent ce dont le chart a besoin avant de faire quoi que ce soit.

<!-- example: examples/chart-team/support-desk/chart.json#/requires -->
```json [chart.json : requires]
(drawn from the example)
```

`alta-os` est le système de base. `flows-inngest` est le moteur qui écoute les événements et les horaires : sans lui, un flow ne démarre qu'à la main.

<!-- example: examples/chart-team/support-desk/chart.json#/mcp -->
```json [chart.json : mcp]
(drawn from the example)
```

Le serveur MCP de Linear, en ligne. Sa clé est un secret : l'en-tête dit où elle va (`Bearer secret:key`), et l'étape d'installation la demande.

<!-- example: examples/chart-team/support-desk/chart.json#/needs -->
```json [chart.json : needs]
(drawn from the example)
```

Un esprit pour penser, et un canal qui peut écrire en premier. Le chart ne nomme ni Claude ni Telegram : le choix du propriétaire est repris, et les connexions viennent avec. Voir [Besoins](/fr/charts/concepts/needs).

<!-- example: examples/chart-team/support-desk/chart.json#/external -->
```json [chart.json : external]
(drawn from the example)
```

Linear, ce qui sort de la machine (des messages, des identifiants), et qu'il faut un compte payant. Le chart ne marche pas sans : il dit donc `"locality": "cloud"`.

La cinquième section tient en une ligne : `"capabilities": ["ask", "install"]`, ce que le serveur de la machine doit avoir le droit de faire. `alta lint` exige la liste exacte que demandent les parties et les réparations (<ErrorRef id="chart.capabilities" />).

## 3. Les agents et leurs outils, MCP compris

<!-- example: examples/chart-team/support-desk/chart.json#/agents -->
```json [chart.json : agents]
(drawn from the example)
```

L'agent de tri lit Linear et dit des événements, mais n'écrit aucun fichier. Le rédacteur lit un ticket et écrit un brouillon, mais n'écrit à personne. `deny` gagne toujours sur `allow`.

Ce que l'agent fait de ses outils est dans ses propres fichiers, en texte :

<!-- example: examples/chart-team/support-desk/agents/triage/AGENTS.md -->
```md [agents/triage/AGENTS.md]
(drawn from the example)
```

`{{owner_display}}` dans `SOUL.md` est remplacé à l'installation : une marque d'une liste fermée de noms, sans logique.

## 4. Le réveil de chaque heure

<!-- example: examples/chart-team/support-desk/chart.json#/automations -->
```json [chart.json : automations]
(drawn from the example)
```

Une automatisation est créée éteinte. Une partie l'allume, après le oui du propriétaire (étape 8). `spends: "model"` dit qu'un passage peut coûter un appel au modèle : la relancer est toujours demandé.

## 5. Les événements que le chart dit

<!-- example: examples/chart-team/support-desk/chart.json#/events -->
```json [chart.json : events]
(drawn from the example)
```

Sur la machine, leur nom porte l'id du chart : `chart.support-desk.ticket.triaged`. La machine refuse un événement qu'aucun chart installé ne déclare, et un fait que le chart ne liste pas. Un événement porte des faits (un id, une priorité), jamais le texte d'un ticket ni un secret.

Quatre façons de le dire, toutes vérifiées de la même manière :

| D'où | Comment |
|---|---|
| Un agent | l'outil `mcp.alta.event_emit` (étape 3) |
| Une étape de flow | `emits` dans `flow.json` (étape 6) |
| Du code Node | `emit("ticket.triaged", { ticket: "SUP-42", priority: "urgent" }, { chart: "support-desk" })` de `@altasystem/sdk/node` |
| Un terminal ou un autre langage | `flows-inngest event emit …`, ou `POST /api/events` sur le serveur de la machine |

Le détail est dans [Émettre des événements](/fr/charts/guides/emit-events).

## 6. Le flow qui réagit aux tickets urgents

Un flow est un travail en étapes faites par des agents, des scripts et des personnes. Celui-ci vit dans le dossier du chart :

<!-- example: examples/chart-team/support-desk/flows/answer-ticket/flow.json -->
```json [flows/answer-ticket/flow.json]
(drawn from the example)
```

**Le déclencheur (`on`).** Le flow démarre sur chaque `ticket.triaged` dont la priorité est `urgent`, avec l'id du ticket comme entrée. Les réglages du rythme deviennent ceux d'Inngest :

| Dans le déclencheur | Ce que ça fait | Côté Inngest |
|---|---|---|
| `"when": { "priority": "urgent" }` | seulement les événements qui ont ces faits | le filtre de la fonction |
| `"key": "ticket"` | un compte par ticket : chacun a son propre `quiet` et sa propre limite | `key: event.data.ticket` |
| `"quiet": "2m"` | un ticket trié trois fois en une minute démarre un seul run, avec le dernier événement | `debounce` |
| `"limit": { "runs": 20, "per": "1h" }` | au plus 20 démarrages par heure ; le reste attend. `"over": "drop"` les laisse tomber | `throttle` (ou `rateLimit`) |
| `"batch": { "max": 10, "wait": "60s" }` | un run pour plusieurs événements (jamais avec `quiet`) ; pas utilisé ici | `batchEvents` |

**Les trois étapes.** L'agent `writer` écrit `reply`. Le script lit le brouillon et rend un verdict : sur un non, l'étape `draft` tourne à nouveau avec le commentaire (deux fois au plus). Le propriétaire valide ; son non renvoie aussi au brouillon. Quand il dit oui, l'étape dit `reply.approved`. Une étape qui échoue ne dit rien, et un événement d'un run ne redémarre jamais le flow qui l'a dit.

Le script reçoit un document JSON sur son entrée et finit par une ligne de verdict :

<!-- example: examples/chart-team/support-desk/flows/answer-ticket/scripts/check-reply.mjs -->
```js [flows/answer-ticket/scripts/check-reply.mjs]
(drawn from the example)
```

Il tourne avec un argv fixe (`node scripts/check-reply.mjs`), dans le dossier du run, sans le reste de l'environnement du moteur. Un script est du code : le propriétaire l'approuve à l'installation, fichier par fichier (étape 12).

## 7. Un flow à heure fixe

Un déclencheur prend un horaire à la place d'un événement :

<!-- example: examples/chart-team/support-desk/flows/weekly-digest/flow.json#/on -->
```json [flows/weekly-digest/flow.json : on]
(drawn from the example)
```

<!-- example: examples/chart-team/support-desk/flows/weekly-digest/flow.json#/steps -->
```json [flows/weekly-digest/flow.json : steps]
(drawn from the example)
```

Chaque vendredi à 17 h, heure de Paris, l'agent de tri résume la semaine. Les entrées d'un horaire sont écrites dans le flow : un flow qui demande un fichier ne démarre pas à une heure. Côté Inngest, c'est un déclencheur `cron`.

## 8. Les parties, les preuves, une réparation

Le chart liste ses deux flows en une ligne, `"flows": ["flows/answer-ticket", "flows/weekly-digest"]`, puis dit ce qui change sur la machine :

<!-- example: examples/chart-team/support-desk/chart.json#/parts -->
```json [chart.json : parts]
(drawn from the example)
```

- Chaque partie nomme une action d'une [liste fermée](/fr/reference/standards/executors) et dit comment l'annuler. Un chart ne peut pas en ajouter.
- `flow.add` vient après les parties qui créent les agents dont le flow a besoin. Chaque flow listé dans `flows` a sa partie.

<!-- example: examples/chart-team/support-desk/chart.json#/proofs -->
```json [chart.json : proofs]
(drawn from the example)
```

- La preuve `flow` tient tant que le flow est sur la machine, valide et approuvé tel qu'il est. Si un fichier change, elle échoue et l'accord est redemandé.
- `alive` vérifie toutes les heures que le tri a tourné dans les trois dernières heures, et nomme la réparation à proposer.

<!-- example: examples/chart-team/support-desk/chart.json#/repairs -->
```json [chart.json : repairs]
(drawn from the example)
```

Relancer le tri peut coûter un appel au modèle : cette réparation est donc toujours demandée. Voir [Déclarer les réparations](/fr/charts/guides/repairs).

## 9. Le casser pour voir ce que dit lint

`alta lint` est déjà passé à l'étape 1. Deux erreurs montrent ce qu'il attrape. D'abord, dans `chart.json`, écrire un outil de l'agent de tri comme OpenClaw le nomme : `linear__get_issue` à la place de `mcp.linear.get_issue`.

```sh [Terminal]
alta lint support-desk
```

```text [Sortie]
FAIL support-desk (chart)
     runs on: openclaw (without agents[0].permissions.tools.allow[1])
     error: agents[0].permissions.tools.allow[1]: permissions.tools names a tool that is not an Alta tool (a runtime's own name, such as read or exec), or names a knowledge tool or thread.open or thread.read by its MCP name (mcp.alta.knowledge_read, mcp.alta.thread_open). [chart.tool]
       detail: agents[0].permissions.tools.allow[1]: linear__get_issue is not an Alta tool: write mcp.linear.get_issue (chart.tool)
       fix: Write the Alta tool: fs.read, fs.write, shell.run, web.browse, channel.send, agent.send, knowledge.read, thread.open, mcp.<server>.<tool>… (alta-runtime §6); never mcp.alta.knowledge_read or mcp.alta.thread_open, which are the Alta tools knowledge.read and thread.open. The message names the one to write.
       docs: https://docs.altasystem.ai/reference/errors#chart-tool
     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]
       fix: Replace them with the commit git prints and the digest alta package prints.
       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder
ok   support-desk/flows/answer-ticket/flow.json (flow)
ok   support-desk/flows/weekly-digest/flow.json (flow)
3 checked, 1 error, 1 warning
```

La ligne `detail` nomme l'outil à écrire. Remettre `mcp.linear.get_issue`, puis faire dire à la dernière étape de `flows/answer-ticket/flow.json` un événement que le chart ne déclare pas : `chart.support-desk.reply.sent`.

```text [Sortie]
FAIL support-desk (chart)
     runs on: openclaw
     error: flows[0]: A flow the chart ships is malformed: its folder is not flows/<flow id>, its flow.json is missing or not valid, it names another chart, no part flow.add adds it, it names an event of the chart that events does not declare, or an agent step needs a tool its agent's permissions.tools refuses. [chart.flows]
       detail: flows[0]: the flow names the event chart.support-desk.reply.sent, which this chart does not declare in events (chart.flows)
       fix: List the folder in flows, keep a valid flow.json in it, add a part { "do": "flow.add", "args": { "flow": "<flow id>" } }, and give each agent the tools its steps need.
       docs: https://docs.altasystem.ai/reference/errors#chart-flows
     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]
       fix: Replace them with the commit git prints and the digest alta package prints.
       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder
ok   support-desk/flows/answer-ticket/flow.json (flow)
ok   support-desk/flows/weekly-digest/flow.json (flow)
3 checked, 1 error, 1 warning
```

Remettre `chart.support-desk.reply.approved` : `alta lint support-desk` finit de nouveau par `0 errors`.

## 10. Voir ce que l'installation fait

`alta template` lit le chart et affiche le plan, sans serveur et sans rien écrire :

```sh [Terminal]
alta template support-desk
alta template support-desk --consent
```

`--consent` affiche l'étape d'accord, celle qu'une app montre en premier. Le niveau de risque est calculé à partir de ce que le chart demande, jamais déclaré. Le terminal l'affiche en anglais ; voici le même texte en français, celui qu'une app montre (`consent.title.fr` et `consent.text.fr` dans la sortie de `--json`) :

```text [L'étape d'accord]
Ce que ça demande

Demandé par « Support client » : 2 agents : Tri, Rédacteur ; 3 connexions ; 1 serveur MCP. Chaque changement montre sa propre carte avant de tourner.

- Réflexion avec l'abonnement Claude, un modèle fort · changer
- Messages envoyés sur Telegram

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

Le risque est élevé parce que l'agent de tri tourne seul toutes les heures avec un modèle en ligne, et que plus que des requêtes sort de la machine. Sans machine à lire, `alta template` montre chaque besoin avec le premier fournisseur qui convient : Claude pour l'esprit, et Telegram, le seul canal qui peut écrire en premier.

Pour voir sur quel runtime il tourne, `alta chart plan` en essaie un autre. Ses trois premières lignes le disent :

```sh [Terminal]
alta chart plan support-desk --runtime hermes | head -3
```

```text [Sortie]
support-desk 0.1.0 (team) on local: installable
runtime: none — Needs agents that talk to each other; Hermes Agent cannot connect them. (RuntimeLacks)
  requires: agent.persistent, agent.files, schedule, channel, mcp, multi-agent, permissions.tools
```

## 11. L'empaqueter

```sh [Terminal]
alta package support-desk
```

```text [Sortie]
packaged 12 files into ./support-desk.alta.tar (24064 bytes)
  archive sha256: 20a4b102659419893e70acfb6d540c05fa8d228dd4393e4ee47989943563a8fa
  tree digest (the source.sha256 of a chart): 01a693d6df9d0187796b5a53981bf592166731cd638821ba9488d4c45c6af980
  source block (the commit and the address come from `alta publish`):
    {
      "git": "https://<your repository>",
      "commit": "<full commit of the push>",
      "sha256": "01a693d6df9d0187796b5a53981bf592166731cd638821ba9488d4c45c6af980"
    }
```

L'empreinte de l'arbre (`tree digest`) est ce qu'un chart publié épingle dans `source.sha256`, avec un commit complet. Elle ne dépend que des fichiers du dossier : une copie inchangée de l'exemple donne la même. La commande affiche le chemin complet de l'archive ; il est raccourci en `./` ici.

## 12. L'installer

Sur le Mac où Alta OS tourne :

**a. Lire le plan, puis le lancer.**

```sh [Terminal]
alta install ./support-desk          # copie le dossier pour le serveur, affiche le plan, n'installe rien
alta install ./support-desk --yes    # lance chaque partie, dans l'ordre
```

Écrire `./support-desk` : un simple `support-desk` est lu comme l'id d'un chart d'un catalogue, pas comme ce dossier.

Le plan liste les charts requis, les connexions des fournisseurs liés (Claude, Telegram), puis les parties : `alta`, qui relie le serveur MCP d'Alta, le serveur MCP `linear`, les agents, l'automatisation et les deux flows. La carte de chaque partie `flow.add` liste chaque fichier du flow avec son empreinte, et dit ce qui le démarre (l'événement, l'horaire). Accepter, c'est approuver ces fichiers : le script et les déclencheurs tournent ensuite sans seconde question.

La commande ne prend ni secret ni code. À une étape qui en demande un (ici la clé d'API Linear du serveur `linear`, et la connexion d'un fournisseur quand il n'est pas encore connecté), elle s'arrête et dit de le donner dans l'app. Le taper dans le champ de mot de passe de l'app, puis relancer la commande : les étapes déjà faites répondent `already there`.

**b. Regarder l'état.**

```sh [Terminal]
alta status support-desk     # chaque partie, serveurs MCP compris : conforme ? fonctionne ?
flows-inngest status         # le moteur, et les flows qu'il sert
```

## 13. Le faire tourner

Pas besoin d'attendre un vrai ticket : l'événement peut être dit à la main.

```sh [Terminal]
flows-inngest event emit chart.support-desk.ticket.triaged ticket=SUP-42 priority=urgent customer=c_981 --source support-desk
```

Deux minutes plus tard (`quiet`), un run de `answer-ticket` démarre. Le suivre, puis répondre à l'étape du propriétaire :

```sh [Terminal]
alta flow runs                                 # les runs, et celui qui attend une personne
alta flow answer <run> approve yes             # ou : no "Trop long, aller à l'essentiel."
flows-inngest event list chart.support-desk    # ticket.triaged, puis reply.approved
flows-inngest dashboard                        # l'adresse de l'interface d'Inngest, run par run
```

Un non renvoie le run à l'étape `draft` avec le commentaire. Le flow du vendredi se lance aussi à la main : `alta flow start weekly-digest period="the last 7 days"`.

Pour retirer le chart : `alta uninstall support-desk` annule chaque partie dans l'ordre inverse. Les runs restent.

## Écrire le chart avec un agent de code

`alta mcp --author --root <dossier>` lance un serveur MCP pour un agent de code (Claude Code, Cursor…) : il crée, écrit et vérifie des charts dans ce dossier, sans lancer de commande, sans réseau et sans écrire ailleurs. Il n'est pas encore dans le paquet npm : il se lance depuis un clone du dépôt. Voir [Utiliser avec un agent IA](/fr/start/agents).

## Si quelque chose échoue

| Ce qui s'affiche | Pourquoi | Quoi faire |
|---|---|---|
| `[chart.tool]` | un outil est écrit avec le nom propre au runtime | écrire `mcp.<serveur>.<outil>` (<ErrorRef id="chart.tool" />) |
| `[chart.flows]` | un flow nomme un événement que le chart ne déclare pas, ou n'a pas sa partie `flow.add` | lire la ligne `detail` (<ErrorRef id="chart.flows" />) |
| `runtime: none` … `(RuntimeLacks)` | le runtime ne peut pas relier deux agents | l'installer sur une machine dont le runtime est OpenClaw |
| `alta install` s'arrête à un chart requis | `flows-inngest` n'est pas sur la machine | installer d'abord le module, puis relancer la commande |
| l'événement est dit et aucun run ne démarre | aucun moteur n'écoute : le moteur local ne démarre un flow qu'à la main | `flows-inngest status` |

## Ce qui manque aujourd'hui

- **Un serveur MCP qui se connecte par OAuth** n'est pas couvert : le chart donne une clé (un en-tête ou une variable). Un serveur dont la seule connexion se fait dans un navigateur s'enregistre encore à la main.
- **`alta lint` ne connaît les outils d'un serveur MCP que si le chart les liste.** Avec `tools` dans l'entrée du serveur, un nom mal écrit (`mcp.linear.list_issue`) est une erreur (<ErrorRef id="chart.mcp-tool" />) ; sans, tout `mcp.<serveur>.<outil>` bien formé passe et l'erreur se voit quand l'agent tourne.
- **Un flow ne démarre tout seul qu'avec Inngest.** Le moteur local fait tourner les mêmes étapes, mais seulement quand une personne lance le run. Le module `flows-inngest` ne tourne que sur macOS pour l'instant.
- **Une équipe demande un runtime qui relie ses agents.** Aujourd'hui, c'est OpenClaw : `alta lint` dit `runs on: openclaw` pour ce chart.

<NextSteps :items="[
  { title: 'Émettre des événements', text: 'Déclarer un événement, le dire depuis un agent, un flow ou du code, et régler le rythme des démarrages.', link: '/fr/charts/guides/emit-events', kind: 'guide' },
  { title: 'Livrer des flows et des déclencheurs', text: 'Le flow dans le dossier, sa partie, son accord.', link: '/fr/charts/guides/ship-flows', kind: 'guide' },
  { title: 'Publier un chart', text: 'Épingler un commit, le lister dans un dépôt de charts.', link: '/fr/marketplace/publish', kind: 'guide' },
]" />
