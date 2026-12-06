---
title: Améliorer la doc
type: guide
description: "Lance ce site sur ta machine, change une page en anglais et en français, et passe les vérifications qui gardent chaque commande et chaque sortie vraies."
---

# Améliorer la doc

Tu vas changer une page de ce site et la voir en direct, dans les deux langues, avec les mêmes vérifications que la CI. La règle derrière chaque page : ce que la doc dit de lancer, quelqu'un l'a lancé, et ce qu'elle montre comme sortie est ce que la commande a affiché.

<Prereqs time="10 minutes">

- Le dépôt, installé : voir [Ta première pull request](/fr/contribute/pull-request).

</Prereqs>

<Steps>

<Step title="Lance le site" id="dev">

Le site est construit avec VitePress, depuis le dossier `docs-site`. Démarre-le et ouvre l'adresse qu'il affiche ; une page se recharge quand tu l'enregistres.

```sh [Terminal]
npm run docs:dev
```

Chaque page a un lien « Modifier cette page » en bas, qui ouvre son fichier sur GitHub.

</Step>

<Step title="Trouve le fichier" id="find">

L'adresse d'une page est son chemin : `/charts/quickstart` est `docs-site/charts/quickstart.md`, et sa version française est `docs-site/fr/charts/quickstart.md`. Deux sortes de pages vivent là :

- **Écrites à la main** : leur en-tête dit `type: guide` (ou tutorial, concept, reference, index), sans guillemets. Modifie-les.
- **Générées** : la référence de la CLI, du SDK, du MCP auteur, les erreurs, les champs de chaque standard et la page de dépannage. Leur en-tête dit `type: "reference"`, avec guillemets. Ne les modifie pas : change leur source (le standard, le code, ou le générateur dans `docs-site/scripts/`), puis régénère.

```sh [Terminal]
npm run docs:gen
```

</Step>

<Step title="Écris la page" id="write">

Chaque page fait un seul travail, et se lit de la même façon :

1. **Le résultat d'abord** : la `description` de l'en-tête et le paragraphe sous le titre disent ce que le lecteur aura à la fin.
2. **Un bloc à copier dès le premier écran** pour un tutoriel ou un guide.
3. **Que des sorties réelles.** Un bloc de code n'est jamais tapé de mémoire : la ligne d'avant est un marqueur d'exemple, un commentaire HTML qui commence par `example:` et nomme un fichier (et, pour du JSON, un pointeur comme `#/parts`). Le build affiche le fichier, ou la partie que le pointeur nomme, à la place du bloc. Les sorties viennent de `docs-site/.generated/`, écrites par un générateur qui lance le vrai `alta` dans un dossier temporaire.
4. **Une suite en bas** : le composant NextSteps, avec trois cartes au plus.
5. **Anglais et français**, même structure, mêmes commandes ; le français dit « tu ». Une nouvelle page a aussi besoin de son entrée dans la barre latérale, `docs-site/.vitepress/nav.ts`, sinon les tests de la doc la signalent comme orpheline.

Un mot pour une chose : chart, valeur, connexion, partie, preuve, réparation, accord permanent, release, dépôt, index, éditeur, localité. Les composants (Steps, Prereqs, Callout, NextSteps, ErrorRef) sont dans `docs-site/.vitepress/theme/components/` ; regarde une page existante du même type et suis-la.

</Step>

<Step title="Lance les vérifications" id="checks">

`docs:build` vérifie d'abord que chaque page générée est à jour, puis construit le site et échoue sur un lien mort. Les tests vérifient que chaque page a son type et sa jumelle en français, qu'aucun mot interne ne s'est glissé, que chaque marqueur d'exemple pointe sur une vraie valeur, et que les démarrages rapides tournent toujours comme écrits.

```sh [Terminal]
npm run docs:build
npx vitest run tests/docs-site.test.ts tests/docs-snippets.test.ts
node docs-site/scripts/audit.mjs
```

La dernière commande note chaque page selon la liste ci-dessus (le résultat d'abord, un bloc à copier, des sorties réelles, une suite, le français, un mot par chose) et affiche ce qui manque à chaque page. Lance chaque commande que ta page dit de lancer, comme le lecteur le ferait, dans un dossier temporaire.

</Step>

</Steps>

Ouvre ensuite la pull request comme pour tout changement : [Ta première pull request](/fr/contribute/pull-request). Un changement de doc demande aussi des preuves : les vérifications ci-dessus, et une capture de la page en mode clair et sombre si tu as changé son apparence.

<NextSteps :items="[
  { title: 'Ta première pull request', text: 'Signature, preuves, relecture.', link: '/fr/contribute/pull-request', kind: 'guide' },
  { title: 'Erreurs de alta lint', text: 'La page générée vers laquelle chaque message de lint renvoie.', link: '/fr/reference/errors', kind: 'reference' },
  { title: 'Comment contribuer', text: 'Où va chaque sorte de changement.', link: '/fr/contribute/', kind: 'guide' },
]" />
