---
title: Localité et services en ligne
type: concept
description: "Un mot dit à quel point un chart a besoin du réseau une fois installé, et une liste dit quels services en ligne, pourquoi, et ce qui sort de la machine."
---

# Localité et services en ligne

À quel point un chart a besoin du réseau une fois installé se dit en un mot, sa localité, avec les services en ligne derrière : qui, pourquoi, s'il faut un compte, et ce qui sort de la machine. Le mot sert à filtrer, et la liste se lit avant d'installer.

**Le moteur calcule les deux** depuis le modèle, le canal, les outils et les serveurs MCP du chart. Un auteur n'écrit un service que quand le moteur ne peut pas le voir, dans `extensions["ai.altasystem.engine"].external` ; et `locality`, au même endroit, que pour promettre un niveau.

## Les trois niveaux

| `locality` | Promesse | Dans la liste des services |
|---|---|---|
| `local` | une fois installé, il marche réseau coupé, et n'en a jamais besoin | aucun service utilisé en tournant |
| `local-first` | tout ce qu'il doit faire marche hors ligne ; quelques extras utilisent le réseau | chaque service utilisé en tournant est facultatif (`"required": false`) |
| `cloud` | il ne marche pas sans les services qu'il liste | au moins un service obligatoire utilisé en tournant : la liste **est** ce dont il a besoin |

Les niveaux décrivent le **fonctionnement**. L'installation peut quand même télécharger quelque chose : c'est un service avec `"phase": ["install"]`, et ça ne rend pas un chart `cloud`.

Un chart de contenu ne contient que des données : il est local par construction et ne dit ni l'une ni l'autre clé (<ErrorRef id="chart.locality" />).

## Un service

<!-- example: docs-site/.generated/services/external.json -->
```json [chart.json : extensions → ai.altasystem.engine]
(drawn from the example)
```

| Champ | Dit |
|---|---|
| `id`, `name` | le service, et son nom de marque (60 caractères au plus) |
| `purpose` | pourquoi le chart lui parle, une phrase que le propriétaire lit |
| `homepage` | optionnel : son adresse https |
| `hosts` | les noms d'hôtes qu'il contacte (`api.telegram.org`), de 1 à 16 ; un `*.` en tête permis, pas d'adresse, pas de port, pas de chemin |
| `phase` | `run`, `install`, ou les deux |
| `required` | `false` pour un extra facultatif ; `true` par défaut |
| `account` | `none`, `free` ou `paid` : faut-il un compte au propriétaire |
| `signin` | la connexion du chart qui relie ce compte |
| `data` | ce qui sort de la machine en tournant : `prompts`, `files`, `messages`, `contacts`, `calendar`, `audio`, `images`, `location`, `identifiers`, `usage`, `browsing`, ou `none` |
| `when` | seulement pour certaines réponses à une question (ou quand un besoin est lié à un fournisseur d'une liste) |

Un chart liste 24 services au plus. Une clé ou un mot de passe n'apparaît jamais ici : la liste nomme un compte, et un identifiant arrive sur la machine par une [connexion](/fr/charts/concepts/sign-ins).

## Un modèle et un canal sont des besoins

Claude, ChatGPT ou Telegram ne s'écrivent jamais dans `external` : un modèle et un canal sont des [besoins](/fr/charts/concepts/needs), et le service vient du fournisseur que le propriétaire lie. Le niveau d'un chart couvre ses services fixes ; le niveau d'une installation ajoute les fournisseurs liés. Avant que quiconque lie, le store liste le pire cas parmi les fournisseurs que chaque besoin peut prendre, et dit « peut tourner 100 % en local » quand chaque besoin en a un local.

## Ça dépend des choix du propriétaire

Un service avec un `when` ne compte que pour cette réponse. Le niveau d'un chart vaut pour ses réponses par défaut ; le niveau d'une installation vient des réponses de son propriétaire et des fournisseurs liés à ses besoins.

## Ce que lint peut prouver {#what-lint-can-prove}

Lint ne peut pas tout lire : le texte d'un skill peut dire à un agent d'ouvrir n'importe quelle page web. Il calcule un **plancher** d'après ce que le chart nomme dans les listes fermées, et refuse un chart qui se dit plus local que ce plancher, avec la raison pour chaque champ :

| Ce que le chart nomme | Effet |
|---|---|
| une partie ou une réparation dont l'action contacte le réseau | en tournant, `cloud` pour une partie, `local-first` pour une réparation ; seulement pour installer, aucun effet sur le niveau ; dans les deux cas, un service doit couvrir ses hôtes |
| un serveur MCP | `cloud` pour une adresse en ligne ; aucun effet pour un paquet, téléchargé à l'installation ; un service doit couvrir ses hôtes |
| une connexion dont l'outil contacte le réseau | `cloud` si elle est obligatoire, `local-first` si elle est facultative ; un service doit la couvrir |
| le modèle d'un agent chez un fournisseur qui n'est pas local | `cloud` (`local-first` pour un modèle de repli) ; un service doit le couvrir |
| un besoin dont tous les fournisseurs sont en ligne | `cloud` ; un besoin optionnel ne compte pour rien tant qu'il n'est pas lié ; son service est généré |
| les `sites` d'un besoin de navigateur | `cloud` (`local-first` si le besoin est optionnel) ; un service par site est généré |
| le canal d'un agent (Telegram, Slack…) | `cloud` ; un service doit couvrir ses hôtes |
| un outil qui contacte le réseau là où l'agent choisit (`web.browse`, `web.search`, `web.fetch`, `channel.send`, `media.make`, `phone.act`) | au moins `local-first` : le chart ne peut pas être `local` |

Dans un chart qui écrit `external` ou ses propres étapes, chaque usage du réseau que lint voit doit être couvert par un service de même phase et de mêmes hôtes (<ErrorRef id="external.undeclared" />), et un chart ne peut pas se dire plus local que le plancher (<ErrorRef id="chart.locality-floor" />).

## Ce qui n'est pas vérifié

Rien n'impose `locality` pendant que le chart tourne. C'est une déclaration vérifiée contre ce que le chart nomme, pas un pare-feu : ce qu'un agent contacte en tournant est borné par ses permissions et par le bac à sable du [runtime](/fr/runtimes/) sur lequel il tourne. Un dépôt peut tester plus : un chart qui se dit `local` peut être installé contre des programmes factices, réseau coupé, et ses preuves doivent tenir ([Comment les charts sont relus](/fr/marketplace/review)).

## Où cela se voit

- Dans la recherche : `alta search --locality local` liste ce qui marche hors ligne ([Trouver et installer un chart](/fr/marketplace/find-and-install)).
- À l'étape d'accord, la première étape de chaque installation, avant que rien ne change. Pour le chart du [guide](/fr/charts/guides/declare-services), elle dit :

<!-- example: docs-site/.generated/services/consent.fr.txt -->
```text [L'étape d'accord]
(drawn from the CLI)
```

Une nouvelle version qui ajoute un service, un hôte, un type de données, rend un service obligatoire, ou va vers `cloud` redemande au propriétaire. Une réparation ou une mise à jour en arrière-plan ne l'élargit jamais.

<NextSteps :items="[
  { title: 'Besoins', text: 'Un modèle, un canal : ce que le propriétaire lie.', link: '/fr/charts/concepts/needs', kind: 'concept' },
  { title: 'Déclarer les services en ligne', text: 'Déclarer un service, pas à pas, avec lint qui dit ce qui manque.', link: '/fr/charts/guides/declare-services', kind: 'guide' },
  { title: 'Chaque champ de chart.json', text: 'locality, external et leurs règles.', link: '/fr/reference/standards/chart#online-services', kind: 'reference' },
]" />
