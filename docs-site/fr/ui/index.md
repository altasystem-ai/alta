---
title: "Composants UI"
type: index
description: "Les pièces dont une app se sert pour montrer une étape qui agit sur une machine : carte de plan, accord, run, preuve, connexion, champ secret."
---

# Composants UI

`@altasystem/ui` rassemble les pièces dont une app construite sur Alta OS se sert pour montrer une étape qui agit sur
une machine : la carte de plan (« voici ce qui va s'installer »), l'accord du propriétaire, le run en cours, la
preuve, une connexion et un secret tapé sans risque. Toute page servie par le serveur du propriétaire peut s'en
servir : un tableau de bord, la page d'un chart, une page de réglages.

Deux paquets :

| Paquet | Ce qu'il contient |
|---|---|
| `@altasystem/ui-core` | Les flux sans DOM (plan → accord → run → preuve, connexions, choix, valeurs), le client du serveur du propriétaire (`createAltaClient`), les textes en anglais et en français, et un faux client pour les tests (`@altasystem/ui-core/testing`). |
| `@altasystem/ui` | Les éléments : des Custom Elements dans le DOM léger, stylés par des jetons, avec deux thèmes (`galaxy`, sombre avec un accent chaud, et `alta`, clair et sombre) et un préréglage Tailwind. |

Les deux partagent une version, 0.7.0 aujourd'hui, sous licence Apache-2.0. Aucun n'est sur npm aujourd'hui : une page s'en sert depuis
une copie du dépôt, où ils sont `packages/ui-core` et `packages/ui`.

## Trois façons de s'en servir

1. **Tels quels.** Importer les éléments et un thème, mettre `<alta-plan-card executor="…">` dans la page. La
   carte planifie, l'accord demande, le run montre sa progression, la preuve dit si cela a marché.
   [Démarrage rapide](/fr/ui/quickstart).
2. **Avec une autre apparence.** Changer les jetons, styliser les parties et les états en CSS ou en Tailwind, donner
   des classes par partie. [Thèmes](/fr/ui/theming).
3. **Autour d'un autre balisage.** Prendre seulement les flux de `@altasystem/ui-core` et les dessiner soi-même :
   les règles (rien ne tourne avant l'accord du propriétaire, un secret ne va qu'à son serveur) restent celles des
   flux.

## Ce qui ne change jamais

- Rien ne tourne sur la machine avant que le propriétaire accepte une carte de plan.
- Un secret se tape dans `<alta-secret-field>`, que la page ne peut pas lire ; il ne va qu'au serveur du propriétaire,
  dans le corps d'une requête, et s'efface une fois l'accord donné. [Secrets](/fr/ui/secrets).
- Une étape n'est verte que quand sa preuve passe (ou, sans preuve, sur la parole du propriétaire, dite comme telle).

## Pour la suite

- [Démarrage rapide](/fr/ui/quickstart) : une carte de plan sur une page, avec un faux client.
- [Thèmes](/fr/ui/theming) : jetons, parties et états, classes, Tailwind.
- [Secrets](/fr/ui/secrets) : les garanties du champ secret, et leurs limites.
- [Tous les composants](/fr/ui/components/) et [tous les jetons](/fr/ui/tokens).
