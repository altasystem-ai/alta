---
title: Signaler un chart
type: guide
description: "Dire au store ou à un autre dépôt de charts qu'un chart est faux ou dangereux : où signaler, quoi envoyer, ce qui se passe ensuite, quand rester en privé."
---

# Signaler un chart

À la fin de cette page, le signalement est devant un modérateur du dépôt de charts d'où vient le chart, avec ce qu'il lui faut pour agir. Un modérateur peut retirer une version ; les machines refusent alors de la récupérer. Un problème de sécurité se signale en privé, jamais dans un signalement public.

> **Alpha.** Le store est en alpha : les dépôts de charts, le format de l'index et la relecture peuvent encore changer.

<Prereqs time="5 minutes">

- L'id du chart et sa version, tels que `alta search` les affiche.
- Pour un chart du store : un compte GitHub, pour remplir le formulaire de signalement du registre communautaire.
- Pour un chart d'un autre dépôt de charts : ce dépôt ajouté sur la machine et mis à jour une fois ([Ajouter un dépôt](/fr/marketplace/add-a-repository)).

</Prereqs>

<Steps>

<Step title="Décider si le signalement est public" id="private">

Si le chart peut nuire à la machine ou aux données de quelqu'un (il contacte des hôtes qu'il ne déclare pas, son texte dit à un agent d'envoyer des données ailleurs, il essaie de contourner une vérification), **ne pas le décrire en public** : n'importe qui pourrait s'en servir avant qu'il soit retiré.

| Le problème est dans | Le signaler |
|---|---|
| Un chart du store | En privé : l'onglet **Security** du registre communautaire, puis **Report a vulnerability**. Seuls les modérateurs le lisent. |
| Un chart d'un autre dépôt de charts | En privé, à ceux qui tiennent ce dépôt. |
| Alta OS lui-même (une vérification qui laisse passer quelque chose) | [Signaler une faille](/fr/contribute/security). |

Tout le reste est un signalement public : un chart qui ne fait pas ce que dit son résumé, un service qu'il ne déclare pas, un nom trompeur.

</Step>

<Step title="Trouver où le dépôt reçoit les signalements" id="where">

Chaque index porte l'adresse de signalement de son dépôt dans `repo.report`. La lire dans l'index que la machine a récupéré. Pour le store, le dépôt s'appelle `alta` :

```sh [Terminal]
node -e 'console.log(require(process.argv[1]).repo.report)' ~/.cache/alta/repos/alta/index.json
```

Pour le store, la commande affiche l'adresse du [formulaire « Report a chart »](https://github.com/altasystem-ai/registry/issues/new?template=report-chart.yml) du registre communautaire. Pour un autre dépôt, remplacer `alta` par son nom dans `alta repo list`.

Si la commande répond `Cannot find module`, l'index n'a jamais été récupéré : lancer d'abord `alta repo update alta`.

</Step>

<Step title="Dire ce qui a été vu" id="what">

Le formulaire du store demande :

- **Chart id** et **Version**. Laisser la version vide quand toutes les versions sont concernées. `alta search <id> --json` donne les deux, avec le nom du dépôt.
- **What is wrong**, dans une liste : un comportement dangereux ou caché, un usage du réseau que le chart ne déclare pas, des données personnelles ou un secret, un chart qui se fait passer pour quelqu'un d'autre, un problème de licence, un chart qui ne marche pas comme le dit son résumé ou qui demande plus que nécessaire, une demande de l'auteur sur son propre chart (déprécier, renommer, retirer), autre chose.
- **What you saw** : quel fichier, quelle étape, ce qui s'est passé. Décrire une consigne dangereuse ; la citer en entier n'est pas nécessaire.

Ne jamais coller un mot de passe, un jeton ou un message personnel dans un signalement, même si le chart l'a demandé.

</Step>

</Steps>

## Ce qui se passe ensuite dans le store

Les règles sont celles du registre communautaire, écrites dans son [MODERATION.md](https://github.com/altasystem-ai/registry/blob/main/MODERATION.md) (en anglais) :

1. Un modérateur lit chaque signalement dans un délai d'un jour ouvré.
2. Un contenu dangereux est retiré d'abord et discuté ensuite. Un retrait nomme les versions et donne une raison.
3. Une version retirée reste dans l'index, pour que les machines l'apprennent à leur prochain `alta repo update`. `alta search` la montre comme non installable, et `alta pull` la refuse avec la raison, avant de télécharger quoi que ce soit.
4. Rien n'est enlevé d'une machine. Un chart déjà installé reste jusqu'à ce que son propriétaire lance `alta uninstall <chart>`, qui défait chacune de ses parties dans l'ordre inverse.
5. L'éditeur est prévenu, avec la raison, et peut faire appel une fois dans les 30 jours. Un autre modérateur décide.

Un autre dépôt de charts fixe ses propres règles et ses propres délais.

<NextSteps :items="[
  { title: 'Comment les charts sont relus', text: 'Ce qui est vérifié avant qu’un chart soit listé.', link: '/fr/marketplace/review', kind: 'concept' },
  { title: 'Badges', text: 'Retiré et obsolète, et ce qu’ils veulent dire.', link: '/fr/marketplace/badges', kind: 'concept' },
  { title: 'alta uninstall', text: 'Défaire un chart, partie par partie.', link: '/fr/reference/cli/uninstall', kind: 'reference' },
]" />
