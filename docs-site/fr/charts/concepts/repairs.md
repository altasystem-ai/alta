---
title: Réparations et accords permanents
type: concept
description: "Les corrections qu'un chart peut proposer dans une liste fermée, le oui donné d'avance par le propriétaire, et comment la boucle de garde les essaie."
---

# Réparations et accords permanents

Une réparation est une correction nommée pour le jour où une preuve `alive` d'un chart échoue : relancer un service, télécharger de nouveau un modèle. Les réparations existent pour qu'une machine remette en place ce qui a cassé sans attendre son propriétaire, et sans qu'un chart puisse faire plus que ce que la liste fermée permet.

Le moteur répare ce qu'il a mis en place sans rien à écrire : un agent, une automatisation, un serveur MCP. Un chart ajoute les siennes dans `extensions["ai.altasystem.engine"].repairs`.

Avec la politique `auto` de la machine (par défaut, `alta repairs policy`), la garde répare toute seule, puis signale, une réparation de la classe `safe` ; toute autre réparation est demandée. Avec `ask`, chaque réparation est demandée, tant que le propriétaire ne l'a pas permise d'avance. Ce oui donné d'avance est un **accord permanent**.

<!-- example: docs-site/.generated/charts/alta-os.json#/extensions/ai.altasystem.engine/repairs -->
```json [chart.json d'alta-os : repairs]
(drawn from the CLI)
```

## Les sortes

<!--@include: @/.generated/charts/repair-kinds.fr.txt-->

Se reconnecter, appairer un appareil, appliquer de nouveau une partie ou tout ce qui demande plus de droits ne peut jamais être permis d'avance.

Une chose revient sans réparation déclarée. Avec `auto`, quand un skill ou une automatisation qu'une partie a créé manque, la garde applique de nouveau cette partie toute seule, une fois en 24 heures. Une automatisation qui appelle un modèle est demandée, tout comme ce qui a été modifié et non retiré.

## Un accord permanent

- **Explicite.** Une réparation à la fois, avec `alta repairs grant <chart> <repair>`. Rien n'est accordé au départ, y compris pour les charts d'Alta. Le `suggest` d'un chart dit seulement que son auteur conseille l'accord : il ne donne rien.
- **Limité.** Une réparation d'un chart. Si une nouvelle version change cette réparation ou sa cible, l'accord tombe et le propriétaire est prévenu.
- **Seulement les sortes sûres.** Seule une réparation de la classe `safe` peut recevoir un accord permanent. Avec `auto`, elle tourne déjà toute seule : un accord compte donc avec `ask`.
- **N'expire jamais** tant que le propriétaire ne le retire pas : `alta repairs revoke <chart> <repair>`. `alta repairs pause` arrête toutes les réparations automatiques d'un coup ; `alta repairs resume` les relance.
- **Journalisé.** Chaque usage et chaque refus est une ligne du journal du Gardien (`alta repairs log`) : aucune valeur, aucune sortie du programme.
- **Interrupteur de la machine.** La garde ne lance une réparation que si `~/.config/alta/system.toml` dit `allow_repair = true`. L'installeur l'écrit, sur un Mac comme sur une machine hébergée ; `allow_repair = false` éteint chaque réparation automatique et n'est jamais écrasé. `alta repairs policy` le montre, lu dans ce fichier. Sans lui, chaque réparation est demandée.

## Un incident

1. La preuve échoue `grace` fois de suite : un incident s'ouvre.
2. La première réparation permise de la liste de la preuve (sûre avec `auto`, couverte par un accord avec `ask`) tourne tout de suite. Si la preuve échoue encore, elle tourne à nouveau après 1 minute au moins, puis après 5 minutes de plus au moins : la garde décide à ses passages, toutes les cinq minutes.
3. Puis la réparation suivante de la liste, de la même façon.
4. La preuve passe : l'incident se ferme. Seule la preuve décide, jamais le code de sortie du programme.
5. Plus rien à essayer : la garde abandonne. Le journal dit `gave-up`, la preuve est montrée dégradée avec la raison `RepairGaveUp`, et la question est posée une fois au propriétaire. Ensuite chaque réparation est essayée une fois de plus toutes les 6 heures, tant que la preuve échoue : le propriétaire est peut-être absent, et ce qui gênait a pu disparaître. Le propriétaire peut aussi la demander tout de suite avec `alta repairs again <chart> <repair>`.

Trois limites arrêtent les réparations automatiques jusqu'à ce que le propriétaire regarde :

| Limite | Valeur |
|---|---|
| Plafond par jour | 6 lancements d'une réparation d'un chart en 24 heures ; 3 pour `runtime.settings` et `disk.clean`, 2 pour `runtime.rollback`, 1 pour `automation.rerun` |
| Preuve qui clignote | 3 incidents de la même preuve en 24 heures : cette preuve n'est plus réparée automatiquement (`RepairFlapping`) |
| Disjoncteur | 20 lancements automatiques sur la machine en 24 heures : chaque réparation automatique est mise en pause (`RepairsPaused`) |

## Qui fait quoi

| Qui | Fait |
|---|---|
| La boucle de garde | Lit les preuves, décide, ne lance que les réparations permises, écrit le journal. Un script, sans modèle ; elle marche quand les agents sont à l'arrêt. |
| Le Gardien | Dit au propriétaire ce qui a été réparé, demande pour le reste, peut suggérer un accord permanent. Il n'en donne jamais et ne lance jamais de réparation. |
| Le propriétaire | Donne, voit et retire chaque accord permanent. |

<NextSteps :items="[
  { title: 'Déclarer les réparations', text: 'Surveiller un fichier ou un serveur, et ajouter une réparation.', link: '/fr/charts/guides/repairs', kind: 'guide' },
  { title: 'États', text: 'Les états où une partie, une preuve et une release peuvent être.', link: '/fr/charts/concepts/conditions', kind: 'concept' },
  { title: 'alta repairs', text: 'La commande, ses sous-commandes et ses options.', link: '/fr/reference/cli/repairs', kind: 'reference' },
]" />
