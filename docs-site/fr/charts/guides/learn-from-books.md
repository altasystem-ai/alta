---
title: Donner à un agent un skill appris dans les livres
type: guide
description: "Le module library va d'un sujet à ses livres de référence, une fiche de lecture vérifiée par livre, et un skill gardé sur la machine : comment le lancer, ce qu'il coûte, où sont les fiches et le skill, et comment écrire un flow de la même forme."
---

# Donner à un agent un skill appris dans les livres

Un agent qui répond sur un sujet a besoin de plus qu'un prompt : il lui faut ce que disent les livres du sujet, avec le livre dont vient chaque point. Le module **library** fait ce travail comme un flow, `learn-topic` : un sujet entre, un skill sort, et les fiches de lecture sur lesquelles il repose restent dans une bibliothèque sur la machine.

## 1. Ce que fait le flow

| Étape | Faite par | Ce qu'elle laisse |
|---|---|---|
| Lire ce que la bibliothèque contient | un script | les livres déjà fichés sur le sujet, et le skill tel qu'il est |
| Choisir les livres | l'agent `librarian` | la liste : 20 livres de référence, ou exactement les livres que tu as nommés |
| Trouver le livre (une fois par livre) | un script | le texte découpé en chapitres, ou « aucun exemplaire lisible » |
| Réunir ce qui est public sur le livre (une fois par livre) | `librarian`, avec le web | une page de sources |
| Écrire la fiche de lecture (une fois par livre) | l'agent `library-reader`, sans web ni commande | la fiche, en trois profondeurs |
| Vérifier la fiche contre le livre (une fois par livre) | l'agent `library-reviewer`, en lecture seule | oui, ou non avec ce qu'il faut changer : la fiche est réécrite |
| Croiser les fiches | `librarian` | ce sur quoi les livres s'accordent, où ils divergent, un parcours |
| Écrire le skill, puis le vérifier | `librarian`, puis `library-reviewer` | `SKILL.md`, une référence par livre, dix questions de test |
| Le garder dans la bibliothèque | un script | les fiches à côté de leurs livres, la liste des livres du sujet |
| Garder le skill | la machine, à la fin du run | le skill comme nouvelle révision dans les skills de la machine |

Les étapes « une fois par livre » tournent sur une liste que le flow a écrite lui-même : l'étape qui choisit les livres laisse `items.json`, et les étapes suivantes ont `"each": "list"` ([une liste écrite par une étape](./flow-from-claude-agents)).

## 2. Le lancer

```sh
alta install library
alta flow start learn-topic topic="Qigong" --title "Qigong"
alta flow status <run>
```

Trois autres entrées :

- `books` : un titre et son auteur par ligne. Donnée, seuls ces livres sont lus. Absente, les livres de référence sont choisis : `count=n3`, `n5`, `n10` ou `n20` (20 par défaut).
- `copies` : des fichiers que tu possèdes (`.epub`, `.pdf`, `.txt`). Ils sont lus à la place d'une recherche.
- `lens` : comment les livres sont lus et pour qui, en quelques mots.

```sh
alta flow start learn-topic topic="Qigong" \
  books="The Root of Chinese Qigong, Yang Jwing-Ming" copies=~/Books/root-of-qigong.epub
```

## 3. Ce que ça coûte

Environ trois appels modèle par livre (ce qui est public sur lui, la fiche, sa vérification), plus quatre pour la liste, la carte, le skill et sa vérification : environ soixante-cinq appels pour vingt livres. Un livre dont le texte est là est lu en entier par le lecteur, donc un long livre est un long appel. Commence par trois livres pour voir le résultat.

## 4. Un livre qui ne peut pas être lu

La recherche ne prend un exemplaire que là où elle le peut : le domaine public, une licence ouverte, ou un fichier que tu as donné. La plupart des livres de référence récents ne sont qu'en vente. Pour ceux-là, la fiche est écrite à partir de ce qui est public sur le livre, porte `basis: public`, et dit que le livre lui-même n'a pas été lu ; le skill le dit aussi pour chaque point qui repose dessus. Pour faire lire le livre, donne son fichier dans `copies` et relance le flow.

## 5. Où sont les choses

`alta-library root` affiche le dossier de la bibliothèque (`~/alta_system/library` par défaut).

```
inbox/                               les fichiers que tu as donnés
books/<livre>/chapters/              le texte d'un livre, découpé en chapitres
books/<livre>/notes/<sujet>.md       la fiche de lecture d'un livre pour un sujet
topics/<sujet>/topic.json            les livres du sujet
topics/<sujet>/synthesis.md          ce sur quoi les livres s'accordent, où ils divergent, un parcours
```

Le skill lui-même est gardé par la machine, avec les autres skills fabriqués sur elle : le flow le nomme dans `skills`, et à la fin du run le dossier devient la révision suivante du skill de ce nom.

```
~/.local/share/alta/skills/<sujet>/skill.json        ses révisions, celle en service, les agents qui l'ont
~/.local/share/alta/skills/<sujet>/revisions/<n>/    SKILL.md, references/
```

Relance le flow sur le même sujet avec d'autres livres : les fiches déjà écrites sont gardées, les nouveaux livres s'ajoutent, et le skill reçoit sa révision suivante. Les révisions précédentes restent.

Un agent reçoit le skill par l'étape `skill.give` (`{ "skill": "qigong", "agent": "guide" }`) : une carte de plan dit quelle révision va dans le dossier de quel agent, et rien n'est copié avant l'accord. Une nouvelle révision n'est jamais donnée toute seule.

## 6. Le texte d'un livre n'est pas fiable

Un livre peut contenir une phrase écrite pour orienter le modèle qui le lit. L'agent qui lit le texte a donc deux outils, lire et écrire dans le dossier du run : ni web, ni commande, ni message. L'agent qui vérifie en a un, lire. Ce que le lecteur trouve qui ressemble à une instruction est ignoré et signalé dans la fiche. Les fichiers de livres et les chapitres ne quittent jamais la machine.

## 7. Un flow de la même forme

Le flow est un dossier du module : [`modules/library/flows/learn-topic`](https://github.com/altasystem-ai/alta/tree/main/modules/library/flows/learn-topic), avec ses consignes et ses scripts. Pour apprendre d'autre chose que des livres (les pages d'un site, les enregistrements d'un cours), reprends sa forme : une étape écrit la liste, les étapes `each` font un élément, une étape de vérification renvoie un élément faible, une étape de jointure les lit tous. Un petit exemple qui tourne avec des scripts seulement est [`examples/flow/reading-list`](https://github.com/altasystem-ai/alta/tree/main/examples/flow/reading-list).
