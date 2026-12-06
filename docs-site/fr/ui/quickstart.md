---
title: "Une carte de plan en cinq minutes"
type: tutorial
description: "Une page avec une carte de plan, son accord, le run et sa preuve, d'abord avec le faux client, puis avec le serveur de la personne."
---

# Une carte de plan en cinq minutes

Une page qui montre ce qu'un run installerait, demande le oui de la personne, suit le run et dit ce que la preuve a
trouvé. D'abord avec le faux client de la bibliothèque (rien ne tourne nulle part), puis avec le serveur de la
personne.

Il te faut le dépôt et ses dépendances (`npm install`). Les paquets ne sont pas encore publiés : l'exemple les importe
depuis `packages/`.

## 1. La page

Trois éléments dans un `<alta-provider>`, qui leur donne un thème, un mode clair ou sombre et une langue :

<!-- example: examples/ui/plan-card/index.html -->
```html [examples/ui/plan-card/index.html]
(tiré de l'exemple)
```

## 2. Un run, trois vues

La carte, la progression et le badge dessinent le même run : un seul store, fait par `createRunStore`, donné à chacun
par `use(store)`. `auto: true` demande le plan tout de suite. La carte dessine son propre accord : rien ne tourne avant
le clic.

<!-- example: examples/ui/plan-card/main.ts -->
```ts [examples/ui/plan-card/main.ts]
(tiré de l'exemple)
```

## 3. Lance-le

```sh
npx vite examples/ui/plan-card
```

Ouvre l'adresse que Vite affiche. La carte liste ce qu'elle installe et ce que ça coûte ; **Install** lance le faux run ;
la progression arrive à **Done.** ; le badge dit **Proven by the machine**. La console montre `alta-plan`,
`alta-run-done` et `alta-proof`. Avec `lang="fr"` sur le `<alta-provider>`, tout est dit en français.

## 4. Avec le serveur de la personne

Sur une page servie par le serveur de la personne, le client est `createAltaClient({ token })` : les mêmes routes que
le jeu (`/api/runs/plan`, `/api/runs/run`, `/api/runs/:id`), le jeton dans l'en-tête `X-World-Token`. Ouvre l'exemple
avec `?server=1&t=<jeton>` depuis une page de ce serveur. La cible peut être un exécuteur avec ses arguments, comme
ici, ou une étape de quête : `{ quest: "core.wake", step: "base" }`, et le serveur lit lui-même les arguments de
l'étape.

Rien ne change dans la page : les mêmes éléments, les mêmes événements.

## Pour la suite

- [Thèmes](/fr/ui/theming) : la même carte à ton image.
- [Secrets](/fr/ui/secrets) : une étape qui demande une clé.
- [Tous les composants](/fr/ui/components/).
