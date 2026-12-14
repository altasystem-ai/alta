---
title: Réparations et autorisations permanentes
type: concept
description: "Les corrections qu'un chart peut proposer dans une liste fermée, le oui permanent du propriétaire pour chacune, et comment la boucle de garde les essaie, attend et abandonne."
---

# Réparations et autorisations permanentes

Quand une preuve `alive` échoue, un chart peut proposer des réparations d'une liste fermée. Avec la politique `auto` de la machine (par défaut, `alta repairs policy`), la garde répare toute seule, puis signale, une réparation de la classe `safe` ; toute autre réparation est demandée. Avec `ask`, chaque réparation est demandée, tant que le propriétaire ne l'a pas autorisée d'avance. Ce oui permanent est une **autorisation**.

<!-- example: docs-site/.generated/charts/alta-os.json#/repairs -->
```json [chart.json d'alta-os : repairs]
(drawn from the CLI)
```

## Les sortes

<!--@include: @/.generated/charts/repair-kinds.fr.txt-->

Se reconnecter, appairer un appareil, rappliquer une partie ou tout ce qui demande plus de droits ne peut jamais être autorisé d'avance.

## Une autorisation

- **Explicite.** Une case par réparation, décochée, sur le plan d'installation ou plus tard avec `alta repairs grant <chart> <repair>`. Toutes les cases partent décochées, y compris pour les charts d'Alta. Le `suggest` d'un chart ajoute seulement les mots « suggérée par l'auteur ».
- **Limitée.** Une réparation d'un chart. Si une nouvelle version change cette réparation ou sa cible, l'autorisation tombe et le propriétaire est prévenu.
- **N'expire jamais** tant que le propriétaire ne la retire pas : `alta repairs revoke <chart> <repair>`. `alta repairs pause` arrête toutes les réparations automatiques d'un coup ; `alta repairs resume` les relance.
- **Journalisée.** Chaque usage et chaque refus est une ligne du journal du Gardien (`alta repairs log`) : aucune valeur, aucune sortie du programme.
- **Interrupteur de la machine.** La garde ne lance une réparation que si `~/.config/alta/system.toml` dit `allow_repair = true`. L'installeur l'écrit, sur un Mac comme sur une machine hébergée ; `allow_repair = false` éteint chaque réparation automatique et n'est jamais écrasé. `alta repairs policy` le montre, lu dans ce fichier. Sans lui, chaque réparation est demandée.

## Un incident

1. La preuve échoue `grace` fois de suite : un incident s'ouvre.
2. La première réparation permise de la liste de la preuve (sûre avec `auto`, autorisée avec `ask`) tourne tout de suite ; si la preuve échoue encore, à nouveau 1 minute plus tard, puis 5 minutes après.
3. Puis la réparation suivante de la liste, de la même façon.
4. La preuve passe : l'incident se ferme. Seule la preuve décide, jamais le code de sortie du programme.
5. Plus rien à essayer : la release est `Drifted` avec la raison `RepairGaveUp`, et on demande une fois au propriétaire.

Des plafonds par jour et une preuve qui clignote (trois incidents dans la journée), comptés tous deux par instance de chart, et un disjoncteur pour toute la machine arrêtent les réparations automatiques jusqu'à ce que le propriétaire regarde.

## Qui fait quoi

| Qui | Fait |
|---|---|
| La boucle de garde | Lit les preuves, décide, ne lance que les réparations permises, écrit le journal. Un script, sans modèle ; elle marche quand les agents sont à l'arrêt. |
| Le Gardien | Dit au propriétaire ce qui a été réparé, demande pour le reste, peut suggérer une autorisation. Il n'en donne jamais et ne lance jamais de réparation. |
| Le propriétaire | Donne, voit et retire chaque autorisation. |

<NextSteps :items="[
  { title: 'Dire comment ton chart se répare', text: 'Ajouter une preuve alive et une réparation à un chart.', link: '/fr/charts/guides/repairs', kind: 'guide' },
  { title: 'alta repairs', text: 'La commande, ses sous-commandes et ses options.', link: '/fr/reference/cli/repairs', kind: 'reference' },
]" />
