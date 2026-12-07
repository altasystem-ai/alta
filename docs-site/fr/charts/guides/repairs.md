---
title: Laisser le propriétaire autoriser une réparation
type: guide
description: "Ajoute une preuve alive et une réparation à un chart ; le propriétaire l'autorise une fois, voit chaque usage dans le journal, et la retire en une commande."
---

# Laisser le propriétaire autoriser une réparation

Un chart peut dire comment savoir qu'il marche encore, et quoi essayer quand ce n'est plus le cas. Le propriétaire décide, réparation par réparation, lesquelles peuvent tourner sans demander.

## 1. Dis comment savoir qu'il marche encore

Une preuve `alive` est lue à intervalles. Celle-ci vérifie toutes les heures que le brief du matin a tourné dans les 26 dernières heures, et nomme la réparation à essayer.

<!-- example: examples/chart-agent/morning-brief/chart.json#/proofs/alive/0 -->
```json [chart.json: proofs.alive]
(drawn from the example)
```

## 2. Déclare la réparation

<!-- example: examples/chart-agent/morning-brief/chart.json#/repairs/0 -->
```json [chart.json: repairs]
(drawn from the example)
```

La sorte vient d'une [liste fermée](/fr/charts/concepts/repairs#les-sortes) ; ses arguments ne nomment que ce que le chart déclare, jamais une valeur ni un secret. `alta lint` vérifie les deux.

Cette sorte, `automation.rerun`, est toujours demandée : un lancement peut coûter un appel à un modèle. Redémarrer un service que le chart possède (`service.restart`), télécharger un modèle (`model.pull`) et rétablir le runtime (`runtime.recover`, fait par l'adaptateur du [runtime](/fr/runtimes/) sur lequel tourne le chart) peuvent être autorisés d'avance.

## 3. Ce que voit le propriétaire

La machine a une politique de réparation. En `auto` (par défaut), une réparation sûre (un redémarrage, un téléchargement de modèle, un rétablissement du runtime) se fait seule et est signalée ; toutes les autres sont demandées. En `ask`, chaque réparation est demandée, sauf celles que le propriétaire a autorisées d'avance. Une partie peut dire `"repair": "ask"` pour être plus prudente que la machine.

À l'installation, le plan liste les réparations du chart, chacune avec une case décochée quand elle peut être autorisée. Plus tard, depuis un terminal :

```sh [Terminal]
alta repairs policy
alta repairs policy ask
alta repairs list
alta repairs grant alta-os restart-ollama
alta repairs log
alta repairs revoke alta-os restart-ollama
alta repairs pause
alta repairs resume
```

Chaque commande passe par le serveur de la machine, avec son jeton dans `WORLD_TOKEN`. `alta repairs policy auto|ask` écrit la ligne `repair` de `~/.config/alta/system.toml` et rien d'autre ; `alta repairs list` montre la classe de chaque réparation et la politique qui s'y applique. Une autorisation tient jusqu'à ce qu'elle soit retirée ; une nouvelle version du chart qui change la réparation l'annule.

## 4. Ce qui se passe sur la machine

La boucle de garde lit les preuves toutes les 5 minutes. Quand l'une échoue, elle lance une réparation que la politique permet (une réparation sûre en `auto`, une réparation autorisée en `ask`) seulement si l'interrupteur de la machine est allumé (`allow_repair = true` dans `~/.config/alta/system.toml`, montré par `alta repairs policy`), puis relit la preuve. Tout le reste est demandé. Chaque décision est une ligne du journal.

<NextSteps :items="[
  { title: 'Réparations et autorisations', text: 'Attentes, plafonds, abandon, qui fait quoi.', link: '/fr/charts/concepts/repairs', kind: 'concept' },
  { title: 'alta repairs', text: 'Chaque sous-commande et option.', link: '/fr/reference/cli/repairs', kind: 'reference' },
]" />
