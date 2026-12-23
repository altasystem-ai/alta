---
title: Trouver pourquoi un chart ne marche pas
type: guide
description: "Passer de « ça ne marche pas » à la cause : lire la release, l'objet qui diffère et sa raison, puis relancer l'étape ou revenir en arrière."
---

# Trouver pourquoi un chart ne marche pas

À la fin de cette page, trois choses sont connues : quelle partie d'un chart installé ne va pas, pourquoi, et quelle commande la remet en ordre. Tout ici lit la machine ; seules les commandes de la dernière étape la changent.

<Prereqs time="5 minutes">

- Un chart installé sur une machine où tourne Alta OS ([Installer un chart sur un Mac](/fr/start/first-install)). Les exemples utilisent `morning-brief`.
- Un chart qui ne s'installe pas du tout : commencer par [Si quelque chose échoue](/fr/start/first-install#si-quelque-chose-echoue).

</Prereqs>

<Steps>

<Step title="Regarder toute la machine" id="machine">

```sh [Terminal]
alta status
```

La première ligne dit quand la machine a été lue. Chaque chart a ensuite deux mots, qui répondent à deux questions :

| `SYNC` : est-il comme installé ? | `HEALTH` : marche-t-il ? | Où regarder |
|---|---|---|
| `As wanted` | `Works` | rien à faire |
| `As wanted` | `Broken` | une chose dont il dépend : une connexion, un service, un modèle |
| `Not as wanted` | `Missing` | une partie ne s'est pas installée, ou a été retirée à la main |
| `Not checked yet` | `Unknown` | attendre : la garde lit la machine toutes les 5 minutes |

</Step>

<Step title="Trouver l'objet qui diffère" id="object">

```sh [Terminal]
alta status morning-brief
```

Une ligne par objet : l'agent, ses compétences, ses automatisations, ses connexions, ses preuves. Lire les lignes dont la santé n'est pas `Works`. La dernière colonne, `WHAT DIFFERS`, dit ce qui était voulu et ce qui a été vu, comme `wanted on, seen off`.

Une connexion `Broken` explique le reste : un agent dont l'IA est déconnectée n'a rien de cassé en lui-même.

</Step>

<Step title="Lire ce qui reste à faire" id="todo">

```sh [Terminal]
alta status morning-brief --todo
```

Chaque ligne est une étape à refaire, avec sa raison. Les mots entre parenthèses disent pourquoi la machine ne l'a pas faite seule : quelqu'un doit agir, ou cela coûte de l'argent. Dans l'app, la même liste est dans **Système**, page **Vue d'ensemble**, et **Reprendre** ouvre l'étape.

Les raisons forment une liste fermée, dans [États](/fr/charts/concepts/conditions).

</Step>

<Step title="Voir ce que la machine a tenté" id="repairs">

```sh [Terminal]
alta repairs log
alta repairs policy
```

La première commande liste les réparations lancées et comment chacune a fini. La seconde dit si une réparation sûre se lance seule sur cette machine. Une réparation qui a échoué plusieurs fois s'arrête, et devient une ligne de `--todo`.

</Step>

<Step title="Remettre en ordre" id="fix">

| Ce qui a été trouvé | Quoi lancer |
|---|---|
| Une connexion à renouveler | **Reprendre** dans l'app : un secret s'y tape, jamais dans une commande |
| Une partie qui ne s'est pas installée, ou retirée à la main | `alta upgrade morning-brief --yes` : relance les étapes et garde celles déjà en place |
| Il marchait avant la dernière version | `alta status --history morning-brief`, puis `alta rollback morning-brief --yes` |
| Le chart lui-même est faux | corriger le dossier, monter `version`, `alta lint morning-brief`, puis `alta upgrade ./morning-brief --yes` |
| Les réparations sont en pause | `alta repairs resume` |

Relancer ensuite `alta status morning-brief`.

</Step>

</Steps>

## Demander de l'aide avec les bons faits {#report}

`alta status --json` affiche tout le document d'état de la machine, sans aucun secret. Il nomme les agents, les charts et les comptes : le relire avant de l'envoyer à quelqu'un. Un problème du moteur va dans une [issue](https://github.com/altasystem-ai/alta/issues/new?template=bug.yml), un problème d'un chart du store à [son auteur](/fr/marketplace/report).

<NextSteps :items="[
  { title: 'Déclarer les réparations', text: 'Pour que la machine remette en ordre toute seule la prochaine fois.', link: '/fr/charts/guides/repairs', kind: 'guide' },
  { title: 'États', text: 'Les dix états et chaque raison derrière eux.', link: '/fr/charts/concepts/conditions', kind: 'concept' },
  { title: 'Dépannage', text: 'Par symptôme, et par message de alta lint.', link: '/fr/troubleshooting', kind: 'reference' },
]" />
