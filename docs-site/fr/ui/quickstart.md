---
title: "Démarrage rapide : une carte de plan"
type: tutorial
description: "Une page avec une carte de plan, son accord, le run et sa preuve, d'abord avec le faux client, puis avec le serveur du propriétaire."
---

# Démarrage rapide : une carte de plan

À la fin de cette page, une page dans le navigateur montre ce qu'un run installerait, demande l'accord, suit le run
et dit ce que la preuve a trouvé. Elle utilise d'abord le faux client de la bibliothèque, donc rien ne tourne nulle
part ; la dernière étape branche la même page sur le serveur du propriétaire.

<Prereqs time="5 minutes">

- Une copie du [dépôt](https://github.com/altasystem-ai/alta), avec Node 22.18 ou plus récent et `npm install` fait.
- Les paquets ne sont pas sur npm : l'exemple les importe depuis la copie du dépôt.

</Prereqs>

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

## 3. Le lancer

À la racine de la copie du dépôt :

```sh [Terminal]
npx vite examples/ui/plan-card
```

Ouvrir l'adresse que Vite affiche. Trois choses à regarder :

- La carte liste ce qu'elle installe et ce que cela coûte.
- **Install** lance le faux run ; la progression arrive à **Done.** ; le badge dit **Proven by the machine**.
- La console du navigateur montre quatre événements, dans l'ordre : `alta-plan`, `alta-agree`, `alta-run-done` et `alta-proof`.

Avec `lang="fr"` sur le `<alta-provider>`, la même page parle français. Les mots de la bibliothèque disent « tu » par
défaut ; `register="impersonal"` sur le provider ne s'adresse à personne.

## 4. Avec le serveur du propriétaire

Sur une page servie par le serveur du propriétaire, le client est `createAltaClient({ token })` : les routes de run du
serveur (`/api/runs/plan`, `/api/runs/run`, `/api/runs/:id`), le jeton dans l'en-tête `X-Alta-Token`. La cible est un
exécuteur avec ses arguments, comme ici. Construire l'exemple, puis le faire servir par le serveur à la place de sa
propre page :

```sh [Terminal]
npx vite build examples/ui/plan-card --base ./ --outDir /tmp/plan-card
node server/server.mjs --ui /tmp/plan-card --allow-setup
```

Le serveur affiche une adresse qui finit par `?t=<jeton>` : l'ouvrir en ajoutant `&server=1`. La carte est maintenant le
plan pour cette machine, et **Install** installe vraiment ce qu'elle liste. Sans `--allow-setup`, la carte dit que
l'action est désactivée sur ce serveur.

Les éléments sont les mêmes, mais le vrai client ne sait pas quelle vérification prouve un exécuteur lancé seul : le
badge reste sur **Checking…** tant que la page ne le dit pas. Donner à `createRunStore` une fonction `prove` qui répond
`"pass"`, `"fail"` ou `"unverifiable"`.

<NextSteps :items="[
  { title: 'Thèmes', text: 'La même carte avec une autre apparence : jetons, parties, classes.', link: '/fr/ui/theming', kind: 'guide' },
  { title: 'Secrets', text: 'Une étape qui demande une clé : ce que garantit le champ secret.', link: '/fr/ui/secrets', kind: 'concept' },
  { title: 'Tous les composants', text: 'Chaque élément, ses attributs, ses états, ses parties et ses événements.', link: '/fr/ui/components/', kind: 'reference' },
]" />
