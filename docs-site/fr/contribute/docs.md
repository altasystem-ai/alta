---
title: Améliorer la doc
type: guide
description: "Lancer ce site sur sa machine, changer une page en anglais et en français, suivre les règles d'écriture, et passer les vérifications de la doc."
---

# Améliorer la doc

À la fin de cette page, une page de ce site est changée dans les deux langues, sa version anglaise vue en direct sur la machine, et passe les vérifications de la CI. La règle derrière chaque page : ce que la doc dit de lancer, quelqu'un l'a lancé, et ce qu'elle montre comme sortie est ce que la commande a affiché.

<Prereqs time="10 minutes">

- Le dépôt, installé : voir [Ouvrir une première pull request](/fr/contribute/pull-request).

</Prereqs>

<Steps>

<Step title="Lancer le site" id="dev">

Le site est construit avec VitePress, depuis le dossier `docs-site`. Le démarrer et ouvrir l'adresse qu'il affiche ; une page se recharge à chaque enregistrement.

```sh [Terminal]
npm run docs:dev
```

Le site montre les pages anglaises. Leurs jumelles françaises sont tenues à jour dans le dépôt et ne sont pas encore
publiées : ni `docs:dev` ni `docs:build` ne les sert.

Chaque page a un lien « Edit this page » en bas, qui ouvre son fichier sur GitHub.

</Step>

<Step title="Trouver le fichier" id="find">

L'adresse d'une page est son chemin : `/start/quickstart` est `docs-site/start/quickstart.md`, et sa version française est `docs-site/fr/start/quickstart.md`. Deux sortes de pages vivent là :

- **Écrites à la main** : leur en-tête dit `type: guide` (ou tutorial, concept, reference, index), sans guillemets. Ce sont elles qui se modifient.
- **Générées** : la référence de la CLI, du SDK, du MCP auteur, les composants UI, les erreurs, les champs de chaque standard et la page de dépannage. Leur en-tête dit `type: "reference"`, avec guillemets. Ne pas les modifier : changer leur source (le standard, le code, ou le générateur dans `docs-site/scripts/`), puis régénérer.

```sh [Terminal]
npm run docs:gen
```

</Step>

<Step title="Écrire la page" id="write">

Chaque page fait un seul travail et a un seul type : un tutoriel, un guide, un concept ou une référence. Sept règles valent sur chaque page :

1. **Le résultat d'abord.** La `description` (160 caractères au plus) et le paragraphe sous le titre disent ce que le lecteur a à la fin : « À la fin de cette page, … ».
2. **Un bloc à copier dès le premier écran**, pour un tutoriel ou un guide.
3. **Que des sorties réelles.** Une sortie n'est jamais tapée de mémoire. La ligne avant son bloc est un marqueur d'exemple : un commentaire HTML qui commence par `example:` et nomme un fichier (et, pour du JSON, un pointeur comme `#/parts`). Le build affiche le fichier à la place du bloc. Les sorties viennent de `docs-site/.generated/`, écrites par un générateur qui lance le vrai `alta` dans un dossier temporaire. Après une sortie, dire ce qu'il faut y regarder.
4. **Un mot par chose** : chart, valeur, besoin, connexion, partie, preuve, réparation, accord permanent, release, empreinte, catalogue, dépôt, index, éditeur, localité, propriétaire, carte de plan, store. Le [glossaire](/fr/reference/glossary) définit chacun.
5. **Une suite en bas** : le composant NextSteps, avec trois cartes au plus, vers des pages qui existent.
6. **Des jumelles en anglais et en français.** La page française est au même chemin sous `docs-site/fr/`, avec les mêmes titres dans le même ordre, les mêmes commandes, les mêmes marqueurs d'exemple et les mêmes composants.
7. **Le français ne s'adresse à personne.** Ni « tu », ni « vous » : une consigne est à l'infinitif (« Lancer la commande »), une description est impersonnelle. L'anglais dit « you ».

Écrire des phrases simples, en paragraphes de quatre lignes au plus, et prendre un tableau quand le lecteur compare. Une page sur le standard ou sur le moteur ne nomme aucune app. Une nouvelle page a aussi besoin de son entrée dans la barre latérale, `docs-site/.vitepress/nav.ts`, sinon les tests de la doc la signalent comme orpheline.

Les composants (Steps, Prereqs, Callout, NextSteps, ErrorRef) sont dans `docs-site/.vitepress/theme/components/` ; regarder une page existante du même type et la suivre.

</Step>

<Step title="Lancer les vérifications" id="checks">

`docs:build` vérifie d'abord que chaque page générée est à jour, puis construit le site et échoue sur un lien mort. Les tests vérifient que chaque page a son type et sa jumelle en français, qu'aucun mot interne ne s'est glissé, que chaque marqueur d'exemple pointe sur une vraie valeur, et que les démarrages rapides tournent toujours comme écrits.

```sh [Terminal]
npm run docs:build
npx vitest run tests/docs-site.test.ts tests/docs-snippets.test.ts
node docs-site/scripts/audit.mjs
```

La dernière commande note chaque page selon les règles ci-dessus (le résultat d'abord, un bloc à copier, des sorties réelles, une suite, une jumelle en français, un mot par chose) et affiche ce qui manque à chaque page. Lancer chaque commande que la page dit de lancer, comme le lecteur le ferait, dans un dossier temporaire.

Pendant l'écriture, `npm run check:changed` ne lance le build de la doc et le test de vocabulaire que si une page a changé.

</Step>

</Steps>

Ouvrir ensuite la pull request comme pour tout changement : [Ouvrir une première pull request](/fr/contribute/pull-request). Un changement de doc demande aussi des preuves : les vérifications ci-dessus, et une capture de la page en mode clair et sombre si son apparence a changé.

<NextSteps :items="[
  { title: 'Ouvrir une première pull request', text: 'Les vérifications, le CLA, les preuves, la relecture.', link: '/fr/contribute/pull-request', kind: 'guide' },
  { title: 'Glossaire', text: 'Le mot de chaque chose, avec sa définition.', link: '/fr/reference/glossary', kind: 'reference' },
  { title: 'Erreurs de alta lint', text: 'La page générée vers laquelle chaque message de lint renvoie.', link: '/fr/reference/errors', kind: 'reference' },
]" />
