---
title: Comment tout s'imbrique
type: concept
description: "Charts, agents, skills, automatisations, événements, flows, packages et apps : ce qui contient quoi, quoi créer et quand, et ce que chaque pièce permet."
---

# Comment tout s'imbrique

Un **chart** est le paquet qui contient tout le reste : les agents, les skills qui leur sont donnés, les automatisations qui les réveillent, les événements qu'ils disent et les flows qui y réagissent. Alta OS l'installe partie par partie, prouve chaque partie, puis le fait tourner et répare ce qui casse : le runtime fait tourner les agents, le moteur de flows fait avancer les runs. Les apps construites sur Alta OS lisent ce qui est installé et l'affichent.

<svg class="alta-diagram" viewBox="0 0 680 540" role="img" aria-labelledby="oc-title-fr">
  <title id="oc-title-fr">Comment un chart contient tout : une app lit la machine ; un chart contient agents, skills, automatisations, packages, extensions, flows et événements ; ses parties les installent sur la machine, dont le runtime fait tourner les agents et dont le moteur de flows fait avancer les runs.</title>
  <defs><marker id="oc-arrow-fr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path class="arrow" d="M0 0L10 5L0 10z"/></marker></defs>
  <rect class="box" x="10" y="8" width="660" height="56" rx="8"/>
  <text x="22" y="30">Apps construites sur Alta OS</text>
  <text class="dim" x="22" y="48">lisent le document de la machine et les extensions qu'elles connaissent</text>
  <rect class="box owner" x="10" y="90" width="430" height="440" rx="10"/>
  <text x="26" y="114">Chart : un dossier, un chart.json</text>
  <rect class="box" x="26" y="130" width="186" height="74" rx="8"/>
  <text x="38" y="152">Agent</text>
  <text class="dim" x="38" y="170">fichiers, need:mind,</text>
  <text class="dim" x="38" y="187">outils permis</text>
  <rect class="box" x="26" y="226" width="186" height="68" rx="8"/>
  <text x="38" y="248">Skill</text>
  <text class="dim" x="38" y="266">skills/&lt;slug&gt;/SKILL.md</text>
  <text class="dim" x="38" y="283">donné à un agent</text>
  <rect class="box" x="26" y="306" width="186" height="74" rx="8"/>
  <text x="38" y="328">Package</text>
  <text class="dim" x="38" y="346">commande ou serveur MCP</text>
  <text class="dim" x="38" y="363">ses outils : mcp.*</text>
  <rect class="box" x="26" y="392" width="186" height="64" rx="8"/>
  <text x="38" y="414">Extensions</text>
  <text class="dim" x="38" y="432">données pour une app</text>
  <text class="dim" x="38" y="449">jamais exécutées</text>
  <rect class="box" x="238" y="130" width="186" height="74" rx="8"/>
  <text x="250" y="152">Automatisation</text>
  <text class="dim" x="250" y="170">un horaire réveille</text>
  <text class="dim" x="250" y="187">un agent</text>
  <rect class="box" x="238" y="232" width="186" height="92" rx="8"/>
  <text x="250" y="254">Flow</text>
  <text class="dim" x="250" y="272">étapes : un agent,</text>
  <text class="dim" x="250" y="289">un script, une personne</text>
  <text class="dim" x="250" y="306">un non renvoie en arrière</text>
  <rect class="box" x="238" y="380" width="186" height="74" rx="8"/>
  <text x="250" y="402">Événements</text>
  <text class="dim" x="250" y="420">chart.&lt;id&gt;.&lt;nom&gt;</text>
  <text class="dim" x="250" y="437">des faits, pas de contenu</text>
  <rect class="box" x="26" y="466" width="398" height="50" rx="8"/>
  <text x="38" y="488">Besoins, connexions, parties, preuves, réparations</text>
  <text class="dim" x="38" y="506">plan, oui, application, vérification : sur la machine</text>
  <path class="line" d="M238 167H216" marker-end="url(#oc-arrow-fr)"/>
  <path class="line" d="M238 252H226V190H216" marker-end="url(#oc-arrow-fr)"/>
  <path class="line" d="M119 226V208" marker-end="url(#oc-arrow-fr)"/>
  <path class="line" d="M290 380V328" marker-end="url(#oc-arrow-fr)"/>
  <path class="line" d="M380 324V376" marker-end="url(#oc-arrow-fr)"/>
  <text class="dim" x="296" y="358">on : démarre</text>
  <text class="dim" x="386" y="358">emits</text>
  <rect class="box" x="460" y="90" width="210" height="440" rx="10"/>
  <text x="476" y="114">La machine : Alta OS</text>
  <rect class="box" x="476" y="130" width="178" height="74" rx="8"/>
  <text x="488" y="152">Runtime</text>
  <text class="dim" x="488" y="170">OpenClaw, Hermes…</text>
  <text class="dim" x="488" y="187">fait tourner agents, skills</text>
  <rect class="box" x="476" y="230" width="178" height="74" rx="8"/>
  <text x="488" y="252">Moteur de flows</text>
  <text class="dim" x="488" y="270">Inngest ou moteur local</text>
  <text class="dim" x="488" y="287">fait avancer les runs</text>
  <rect class="box" x="476" y="330" width="178" height="56" rx="8"/>
  <text x="488" y="352">Journal d'événements</text>
  <text class="dim" x="488" y="370">chaque événement dit</text>
  <rect class="box" x="476" y="412" width="178" height="56" rx="8"/>
  <text x="488" y="434">Document système</text>
  <text class="dim" x="488" y="452">alta.system/1</text>
  <path class="line" d="M424 491H458" marker-end="url(#oc-arrow-fr)"/>
  <path class="line" d="M654 440H664V68" marker-end="url(#oc-arrow-fr)"/>
</svg>


Il y a trois couches : le protocole (Agent Charts), le moteur (Alta OS) et les apps construites sur le moteur. Chaque couche ne connaît qu'elle-même et celles du dessous : un chart ne nomme donc jamais une app.

## Chaque pièce en une ligne

| Pièce | Ce que c'est | Où ça vit | Ce que ça permet |
|---|---|---|---|
| Chart | Un dossier versionné qu'un propriétaire installe, avec un `kind` fermé : `agent`, `team`, `module`, `package`, `skill`, `system`, `runtime`, `content`, `bundle` | `chart.json` | Installer, prouver, réparer et retirer d'un bloc |
| Agent | Une entrée de `agents` et ses fichiers texte. Il nomme un besoin (`need:mind`), jamais un fournisseur, et liste les outils qu'il peut utiliser | `agents/<id>/` | Un assistant qui répond et agit dans ses permissions |
| Skill | Un `SKILL.md` livré avec le chart, ou une référence épinglée (version, sha256). Le runtime l'installe et le donne à un agent | `skills/<slug>/SKILL.md` | Réutiliser un savoir-faire sans recopier les instructions |
| Automatisation | Un horaire, un agent, un message. Créée éteinte ; une partie `automation.enable` l'allume | `automations` dans `chart.json`, son message dans `automations/<key>.message.md` | « Tous les soirs à 18 h, faire ceci » |
| Événement | Un fait nommé, `chart.<id du chart>.<nom>` avec ses faits. Le chart déclare ses noms ; la machine refuse les autres | `events` dans `chart.json` | Réagir à ce qui se passe, sans relier les pièces entre elles |
| Flow | Un travail en étapes faites par un agent, un script ou une personne, où un non renvoie en arrière. Démarre à la main, sur un événement ou à une heure | `flows/<id>/flow.json` | Un processus suivi run par run, avec la validation d'une personne |
| Package | Un outil autonome qu'un module utilise : une commande, un serveur MCP. Ses outils arrivent à un agent sous la forme `mcp.<serveur>.<outil>` | `package` | Donner des outils aux agents sans code dans le chart |
| Besoins, connexions | Ce dont le chart a besoin (un esprit, un canal, un navigateur, un runtime) et les comptes qu'il connecte. Le propriétaire lie chaque sorte une fois | `needs`, `signins` | Un chart qui tourne sur n'importe quelle machine |
| Parties, preuves, réparations | Chaque partie fait un plan, attend un oui, applique, puis vérifie par une preuve en lecture seule. Une réparation est un correctif nommé d'une liste fermée | `parts`, `proofs`, `repairs` | Savoir à tout moment si c'est installé, prêt et vivant |
| Extension | Des données pour une app, sous `extensions["<id de l'app>"]`. Vérifiées par l'app, jamais exécutées, n'élargissent jamais le chart | `extensions/<id de l'app>/` | Une app montre plus d'un chart que son plan d'installation |
| App | Construite sur Alta OS et montrée dans sa fenêtre. Elle enregistre ses formats, validateurs et routes dans son code, et lit le document de la machine (`alta.system/1`) | `alta-app.json` dans le dossier de l'app ([alta.app/0.1](/reference/advanced/specs/alta-app-0.1), en anglais) et le code de l'app | De nouvelles vues sur la même machine |

## Quoi créer, et quand

Partir du besoin, pas du format. Un même chart peut contenir plusieurs de ces pièces.

| Le besoin | Ce qu'il faut créer |
|---|---|
| Un assistant qui répond | Un chart de sorte `agent` avec un agent |
| Plusieurs agents qui se passent le travail | Un chart de sorte `team` |
| Un savoir-faire qu'un agent réutilise | Un skill, dans le chart de l'agent, ou dans un chart de sorte `skill` quand plusieurs charts s'en servent |
| Une tâche à heure fixe pour un agent | Une automatisation, et une partie qui l'allume |
| Un travail en étapes, avec la relecture d'une personne ou des scripts | Un flow livré dans le chart, et une partie `flow.add` ([guide](/fr/charts/guides/ship-flows)) |
| Réagir à ce qui vient de se passer | Déclarer l'événement dans `events`, puis `on` dans le flow ([guide](/fr/charts/guides/emit-events)) |
| Un outil ou un serveur MCP autonome | Un chart de sorte `package` |
| Des données pour une app, sans rien installer | Un chart de sorte `content` avec une extension |

## Automatisation ou flow

Une **automatisation** réveille un seul agent à une heure donnée avec un message. Rien n'est suivi au-delà de sa réponse.

Un **flow** suit un travail de bout en bout : plusieurs étapes, des fichiers qui passent de l'une à l'autre, une personne qui dit oui ou non, un run gardé sur disque. Il démarre à la main, sur un événement ou à une heure (`on`).

Démarrer sur un événement ou à une heure demande un moteur de flows qui écoute : Inngest, que le module `flows-inngest` installe. Sur le moteur local, une personne démarre chaque run.

## Agent, skill, outil

L'**agent** est celui qui travaille. Le **skill** est ce qu'il sait faire, en texte. L'**outil** est ce qu'il a le droit de faire : un outil Alta (`fs.read`, `channel.send`) ou l'outil d'un serveur MCP (`mcp.<serveur>.<outil>`). Un outil absent de `allow` n'existe pas pour lui, et `deny` gagne toujours.

## Un exemple complet : le chart d'équipe `studio`

Il est dans le dépôt, dans `examples/chart-team/studio` : deux agents, une automatisation, deux événements, un flow.

```text [studio/]
chart.json                      kind: team, needs: { mind }
agents/writer/SOUL.md, AGENTS.md
agents/editor/SOUL.md, AGENTS.md
automations/studio-review.message.md
flows/review-draft/flow.json
flows/review-draft/briefs/notes.md
```

À l'installation :

1. Le besoin `mind` est lié au fournisseur déjà choisi par le propriétaire, et le runtime à celui de la machine.
2. Chaque partie montre son plan : `writer` et `editor` (`agent.create`), `review` (`automation.enable`), `review-flow` (`flow.add`). La carte de `review-flow` liste chaque fichier du flow avec son sha256 et l'événement qui le démarre ; un seul oui les approuve.
3. Les preuves passent : les agents existent, l'automatisation est allumée, le flow est sur la machine et approuvé tel quel.

Au travail :

1. Un brouillon est prêt : l'événement `chart.studio.draft.ready` est émis avec le fichier du brouillon, par exemple avec `flows-inngest event emit`.
2. Le flow `review-draft` démarre : l'editor écrit ses notes, puis le propriétaire les valide. Un non renvoie les notes à l'editor, trois fois au plus.
3. La validation dit `chart.studio.review.done`. En semaine à 18 h, l'automatisation réveille l'editor pour la relecture du soir.

## Les règles qui tiennent l'ensemble

- **Des données, pas du code.** Un chart et un flow sont du JSON : aucun gabarit, aucune boucle. Les scripts d'un flow ne tournent qu'une fois approuvés, fichier par fichier.
- **Des listes fermées.** Exécuteurs, types de vérification, sortes de réparation et catalogue d'événements s'ajoutent dans le code, jamais par un fichier téléchargé.
- **Chaque écriture a un plan.** Une partie montre sa carte de plan avant de changer quoi que ce soit. Une nouvelle version qui élargit ce que le chart peut faire redemande.
- **Le protocole ne connaît aucune app.** Un chart ne nomme jamais une app. Ce qu'une app montre d'un chart passe par son extension, que l'app vérifie.

<NextSteps :items="[
  { title: 'Anatomie d\'un chart', text: 'chart.json, section par section, sur un vrai chart d\'agent.', link: '/fr/charts/concepts/anatomy', kind: 'concept' },
  { title: 'Déployer un chart d\'équipe', text: 'Construire une équipe avec des outils MCP, des événements et des flows, pas à pas.', link: '/fr/charts/tour', kind: 'tutorial' },
  { title: 'Runtimes', text: 'Ce qui fait tourner les agents, et comment un chart est associé à l\'un d\'eux.', link: '/fr/runtimes/', kind: 'concept' },
]" />
