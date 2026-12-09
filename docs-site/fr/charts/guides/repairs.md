---
title: Dire comment ton chart se répare
type: guide
description: "Ajoute une preuve alive et une réparation à un chart : ce qui est sûr est réparé sans demander et signalé, le reste est toujours demandé, et le propriétaire voit les deux à l'installation."
---

# Dire comment ton chart se répare

Un chart peut dire comment savoir qu'il marche encore, et quoi essayer quand ce n'est plus le cas. Sur la machine du propriétaire, la garde répare toute seule ce qui est sûr, puis dit ce qu'elle a fait ; tout le reste est demandé. Le propriétaire lit les deux à l'installation, avant de dire oui.

## 1. Dis comment savoir qu'il marche encore

Une preuve `alive` est lue à intervalles. Celle-ci, tirée du chart d'Alta, vérifie toutes les 5 minutes que le service Ollama tourne, nomme la réparation à essayer, et nomme la partie qu'elle surveille.

<!-- example: docs-site/.generated/charts/alta-os.json#/proofs/alive/0 -->
```json [chart.json d'alta-os : proofs.alive]
(drawn from the CLI)
```

`part` dit quelle partie du chart la preuve surveille : une panne que la garde ne sait pas réparer propose de refaire l'étape de cette partie.

## 2. Déclare la réparation

<!-- example: docs-site/.generated/charts/alta-os.json#/repairs/0 -->
```json [chart.json d'alta-os : repairs]
(drawn from the CLI)
```

La sorte vient d'une [liste fermée](/fr/charts/concepts/repairs#les-sortes) ; ses arguments ne nomment que ce que le chart déclare, jamais une valeur ni un secret. `alta lint` vérifie les deux. Donne-lui un `title` en anglais et en français quand les mots de la sorte ne suffisent pas.

Chaque sorte a une classe, dans le code ; un chart ne peut pas la changer :

| Classe | Quoi | Tourne toute seule |
|---|---|---|
| `safe` | remet en place ce que le chart possède, rien à taper, rien à payer, rien d'effacé : relancer un service qu'il possède (`service.restart`), retélécharger son modèle (`model.pull`), remettre le runtime en marche (`runtime.recover`) | oui, puis signalée |
| `person` | quelqu'un doit taper, choisir ou regarder : se reconnecter, appairer un appareil, appliquer une partie de nouveau | jamais : demandée |
| `money` | peut coûter de l'argent ou un appel à un modèle : refaire tourner un automatisme (`automation.rerun`) | jamais : demandée |
| `data` | efface ou écrase les données du propriétaire | jamais : demandée |

## 3. Garde une partie demandée

Une partie réglée à la main peut être plus prudente que la machine, jamais moins. Avec `"repair": "ask"` sur la partie, chaque réparation d'une preuve qui la nomme est demandée, même une réparation sûre :

```json [chart.json : parts]
{ "id": "schedule", "do": "automation.enable", "args": { "key": "morning-brief" }, "requires": ["agent"], "repair": "ask" }
```

## 4. Ce que voit le propriétaire à l'installation

L'étape d'accord le dit en un bloc, dans la langue du propriétaire :

```text [étape d'accord]
Réparé sans demander, et signalé :
- Relancer Ollama
Toujours demandé :
- Refaire tourner morning-brief : ça peut coûter de l'argent.
```

`alta template` affiche le même bloc (en anglais), et `alta template --json` donne chaque réparation avec sa `class`, `alone` (elle tourne toute seule) et `asked` (pourquoi non) :

```sh [Terminal]
alta template ./mon-chart
```

## 5. Ce qui se passe sur la machine

L'installeur allume la réparation automatique : il écrit `allow_repair = true` dans `~/.config/alta/system.toml`, sur un Mac comme sur une machine hébergée. Toutes les 5 minutes, la garde lit les preuves. Quand l'une échoue, elle lance la première réparation sûre de la liste de la preuve et relit la preuve : trois essais par réparation, puis la suivante, puis elle abandonne et demande. Seule la preuve qui passe de nouveau compte comme réparé. Chaque réparation, chaque question et chaque arrêt est une ligne du journal.

Le propriétaire garde le dernier mot :

```sh [Terminal]
alta repairs policy          # la politique et l'interrupteur de la machine
alta repairs policy ask      # demander avant chaque réparation
alta repairs list            # les réparations de chaque chart installé
alta repairs pause           # arrêter tout de suite chaque réparation automatique
alta repairs resume
alta repairs log             # ce qui a été réparé, demandé ou abandonné
```

`alta repairs policy ask` écrit `repair = "ask"` dans `system.toml` (cette ligne et rien d'autre) et demande avant chaque réparation ; `alta repairs grant <chart> <réparation>` laisse alors une réparation sûre tourner sans question. `allow_repair = false` éteint la réparation automatique ; l'installeur n'écrit jamais par-dessus.

<NextSteps :items="[
  { title: 'Réparations et autorisations', text: 'Classes, attentes, plafonds, abandon, qui fait quoi.', link: '/fr/charts/concepts/repairs', kind: 'concept' },
  { title: 'alta repairs', text: 'Chaque sous-commande et option.', link: '/fr/reference/cli/repairs', kind: 'reference' },
]" />
