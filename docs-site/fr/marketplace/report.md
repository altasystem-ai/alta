---
title: Signaler un chart
type: guide
description: "Dis à un dépôt qu'un chart est faux, trompeur ou dangereux : trouve où il reçoit les signalements, quoi envoyer, ce qui se passe ensuite, et quand signaler en privé."
---

# Signaler un chart

Chaque dépôt de charts dit où il reçoit les signalements. Tu envoies ce que tu as vu, avec l'id et la version du chart ; un modérateur peut retirer une version, et les machines refusent alors de la récupérer. Un problème de sécurité se signale en privé, jamais dans un signalement public.

> **Alpha.** La marketplace est en alpha : les dépôts, le format de l'index et la relecture peuvent encore changer.

<Prereqs time="5 minutes">

- Le dépôt d'où vient le chart a été ajouté sur ta machine et mis à jour une fois ([Ajouter un dépôt](/fr/marketplace/add-a-repository)).

</Prereqs>

<Steps>

<Step title="Est-ce un problème de sécurité ?" id="private">

Si le chart peut nuire à la machine ou aux données de quelqu'un (il contacte des hôtes qu'il ne déclare pas, son texte dit à un agent d'envoyer des données ailleurs, il essaie de contourner une vérification), **ne le signale pas en public** : n'importe qui pourrait s'en servir avant qu'il soit retiré. Signale-le en privé à ceux qui tiennent le dépôt. Pour une faille d'Alta OS lui-même (une vérification qui laisse passer quelque chose), suis [Signaler une faille](/fr/contribute/security).

</Step>

<Step title="Trouve où le dépôt reçoit les signalements" id="where">

Chaque index porte l'adresse de signalement de son dépôt dans `repo.report`. Lis-la dans l'index que ta machine a récupéré :

```sh [Terminal]
node -e 'console.log(require(process.argv[1]).repo.report)' ~/.cache/alta/repos/community/index.json
```

Pour le dépôt d'exemple, ça affiche `https://charts.example.org/report`.

</Step>

<Step title="Dis ce que tu as vu" id="what">

Mets :

- l'id et la version du chart, et le nom du dépôt (`alta search <id> --json` les donne) ;
- ce que tu attendais et ce qui s'est passé, avec des mots simples ;
- où c'est : un champ de `chart.json`, un fichier du chart, une étape de son installation ;
- pour un résumé trompeur, la phrase et ce que le chart fait vraiment.

Ne colle jamais un mot de passe, un jeton ou un message personnel dans un signalement, même si le chart l'a demandé.

</Step>

</Steps>

## Ce qui se passe ensuite

- Un modérateur lit le signalement. Une version dangereuse est retirée d'abord et discutée ensuite ; les règles du dépôt disent à quelle vitesse il répond.
- Une version retirée reste dans l'index, avec sa date et sa raison, pour que les machines l'apprennent. `alta search` la montre comme non installable, et `alta pull` la refuse avec cette raison.
- Un chart que tu as déjà installé n'est pas enlevé dans ton dos : c'est toi qui décides. `alta uninstall <chart>` défait chacune de ses parties, dans l'ordre inverse.
- Dans le dépôt public de charts, l'éditeur est prévenu et peut faire appel une fois, auprès d'un autre modérateur.

<NextSteps :items="[
  { title: 'Comment les charts sont relus', text: 'Ce qui est vérifié avant qu’un chart soit listé.', link: '/fr/marketplace/review', kind: 'concept' },
  { title: 'Badges', text: 'Retiré et obsolète, et ce qu’ils veulent dire.', link: '/fr/marketplace/badges', kind: 'concept' },
  { title: 'alta uninstall', text: 'Défaire un chart, partie par partie.', link: '/fr/reference/cli/uninstall', kind: 'reference' },
]" />
