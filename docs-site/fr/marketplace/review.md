---
title: Comment les charts sont relus
type: concept
description: "Ce qui se passe entre ta pull request et la première installation : les vérifications automatiques, le statut de relecture de chaque version, et pourquoi une relecture en attente bloque toute installation."
---

# Comment les charts sont relus

Chaque version d'un chart dans un dépôt porte un statut de relecture. Tant qu'une relecture ne l'a pas fixé, la version est listée mais personne ne peut la récupérer. La relecture est un signal pour qui choisit un chart ; la protection sur sa machine reste la même pour tous les charts : des listes fermées d'actions, un plan avant tout changement, et son oui.

> **Alpha.** La marketplace est en alpha : les dépôts, le format de l'index et la relecture peuvent encore changer.

## De la pull request à l'installable

1. **Tu ouvres une pull request** qui ajoute `sources/<id du chart>.json` (ou le dossier du chart sous `charts/`), comme dans [Publier un chart](/fr/marketplace/publish).
2. **Des vérifications automatiques tournent dessus**, sans secret et sans autre réseau que le clonage de ton commit :
   - `alta lint --strict` : le schéma, les listes fermées, les règles d'un chart partageable, et le [plancher de localité](/fr/charts/concepts/locality#what-lint-can-prove) ;
   - l'empreinte : ton commit est cloné, l'empreinte du dossier est recalculée et doit être celle du pointeur ;
   - les fichiers : seulement du texte, du JSON et des images des types permis ; pas d'exécutable, pas d'archive, pas de binaire ;
   - le texte : caractères cachés ou bidirectionnels, longs blocs encodés, `curl … | sh`, consignes d'ignorer les règles ou d'envoyer des données ailleurs, adresses d'hôtes que le chart ne déclare pas comme services ;
   - pour un chart qui se dit `local` ou `local-first`, une installation contre des programmes factices, réseau coupé, dont les preuves `ready` doivent tenir (écrite, pas encore lancée).

   Un constat nomme le fichier, la ligne et la règle, jamais le texte. Seul un fichier d'un type refusé fait échouer la pull request ; un constat dans le texte met la version en `pending` jusqu'à ce qu'un modérateur tranche.
3. **Un modérateur le lit et fusionne.** Après la première fusion, tes versions suivantes passent par le même chemin.
4. **L'index est reconstruit** depuis la branche par défaut seulement, par la tâche propre au dépôt, et signé. Une pull request ne modifie jamais `index.json`.

## Les statuts {#the-statuses}

| Statut | Installable | Veut dire |
|---|---|---|
| `pass` | oui | les vérifications sont passées et un modérateur est d'accord |
| `review` | oui, affiché à côté de la version | passé, avec quelque chose qu'une personne devrait lire |
| `warn` | oui, affiché à côté de la version | passé, avec un avertissement que le dépôt veut te montrer |
| `pending` | **non** | la relecture n'est pas finie |
| `error` | **non** | la relecture n'a pas pu tourner ; bloqué jusqu'à ce qu'une relecture passe |
| `malicious` | **non** | la relecture l'a trouvé dangereux |

`alta search` dit pourquoi une version ne peut pas être installée, et `alta pull` la refuse avec la même phrase. Une version peut aussi être **retirée** plus tard, avec une raison : elle reste dans l'index pour que les machines l'apprennent, et personne ne peut la récupérer.

## Ce qu'une relecture ne fait pas

- Ce n'est pas elle qui protège une machine : un chart ne lance rien. Il nomme des actions qu'Alta OS connaît déjà, et le propriétaire voit chacune d'abord.
- Elle ne remplace pas ton jugement : le badge, les services et le plan sont devant toi avant que tu dises oui. Vois [Badges](/fr/marketplace/badges).
- Elle ne surveille pas un chart après l'installation : ce qu'un agent fait en tournant est borné par ses permissions et par le bac à sable d'OpenClaw.

## Où on en est

Les vérifications ci-dessus sont la façon dont un dépôt de charts relit. Le dépôt public de charts n'est pas encore ouvert ; un dépôt que tu [tiens toi-même](/fr/marketplace/run-a-repository) fixe les statuts dans son `moderation.json`, et tout ce que tu listes reste `pending` tant qu'il ne l'a pas fait.

<NextSteps :items="[
  { title: 'Badges', text: 'Officiel, vérifié, communauté : qui a vérifié quoi.', link: '/fr/marketplace/badges', kind: 'concept' },
  { title: 'Signaler un chart', text: 'Quand un chart est faux ou dangereux.', link: '/fr/marketplace/report', kind: 'guide' },
  { title: 'Tenir un dépôt de charts', text: 'Fixer les statuts de ton propre index.', link: '/fr/marketplace/run-a-repository', kind: 'guide' },
]" />
