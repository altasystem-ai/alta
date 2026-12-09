---
title: "Composants UI"
type: index
description: "Les pièces dont le jeu se sert pour montrer une étape qui agit sur une machine : carte de plan, accord, run, preuve, connexion, champ secret, panneau de quête."
---

# Composants UI

`@altasystem/ui` rassemble les pièces dont le jeu se sert pour montrer une étape qui agit sur une machine : la carte
de plan (« voici ce qui va s'installer »), le oui de la personne, le run en cours, la preuve, une connexion, un secret
tapé sans risque, et le panneau qui tient toute une quête. Toute page servie par le serveur de la personne peut s'en
servir : un tableau de bord, une page de store d'un chart, un panneau d'administration.

Deux paquets :

| Paquet | Ce qu'il contient |
|---|---|
| `@altasystem/ui-core` | Les flux sans DOM (plan → accord → run → preuve, connexions, choix, valeurs), le client du serveur de la personne (`createAltaClient`), les textes en anglais et en français, et un faux client pour les tests (`@altasystem/ui-core/testing`). |
| `@altasystem/ui` | Les éléments : des Custom Elements dans le DOM léger, stylés par des jetons, avec deux thèmes (`galaxy`, celui du jeu, et `alta`, clair et sombre) et un préréglage Tailwind. |

Les deux sont privés pour l'instant : ils sont dans le dépôt, sous `packages/ui-core` et `packages/ui`.

## Trois façons de s'en servir

1. **Tels quels.** Importe les éléments et un thème, mets `<alta-plan-card quest="…" step="…">` dans la page. La
   carte planifie, l'accord demande, le run montre sa progression, la preuve dit si ça a marché.
   [Démarrage](/fr/ui/quickstart).
2. **À ton image.** Change les jetons, stylise les parties et les états en CSS ou en Tailwind, donne des classes par
   partie. [Thèmes](/fr/ui/theming).
3. **Autour de ton propre balisage.** Prends seulement les flux de `@altasystem/ui-core` et dessine-les toi-même :
   les règles (rien ne tourne avant un oui, un secret ne va qu'au serveur de la personne) restent celles des flux.

## Ce qui ne change jamais

- Rien ne tourne sur la machine avant que la personne accepte une carte de plan.
- Un secret se tape dans `<alta-secret-field>`, que la page ne peut pas lire ; il part une fois, dans le corps d'une
  seule requête, vers le serveur de la personne, puis s'efface. [Secrets](/fr/ui/secrets).
- Une étape n'est verte que quand sa preuve passe (ou, sans preuve, sur la parole de la personne, dite comme telle).

## Pour la suite

- [Démarrage](/fr/ui/quickstart) : une carte de plan sur une page en cinq minutes.
- [Thèmes](/fr/ui/theming) : jetons, parties et états, classes, Tailwind.
- [Secrets](/fr/ui/secrets) : les garanties du champ secret, et leurs limites.
- [Le panneau de quête](https://world.altasystem.ai/docs/fr/ui/rail) : `<alta-quest-rail>`, comme le jeu s'en sert.
- [Tous les composants](/fr/ui/components/) et [tous les jetons](/fr/ui/tokens).
