---
title: Ouvrir une première pull request
type: guide
description: "Récupérer le dépôt, faire un changement, lancer les vérifications de la CI, signer une fois l'accord de licence de contributeur, et ouvrir la pull request."
---

# Ouvrir une première pull request

À la fin de cette page, un petit changement est devenu une pull request qu'un mainteneur peut fusionner : une branche, les vérifications de la CI, un accord de licence de contributeur signé, et une description à laquelle un relecteur peut se fier. Les petits correctifs viennent directement ici ; une fonction ou un changement de standard commence par une issue (voir [Comment contribuer](/fr/contribute/)).

<Prereqs time="20 minutes, surtout les vérifications">

- Node 22.18 ou plus récent, et git.
- Google Chrome, pour les tests dans le navigateur.
- zsh, pour les tests du moteur (déjà présent sur un Mac).
- Un fork du dépôt sur GitHub.

</Prereqs>

<Steps>

<Step title="Récupérer le code" id="clone">

Cloner le fork et installer les dépendances. `<you>` est l'identifiant GitHub du contributeur. Rien ici ne se connecte ni ne change la machine hors du dossier.

```sh [Terminal]
git clone https://github.com/<you>/alta.git
cd alta
npm ci
git checkout -b fix-the-thing
```

</Step>

<Step title="Faire le changement" id="change">

Garder un seul sujet. Trois règles évitent la plupart des retours sur une première pull request :

- **Le standard d'abord.** Si le changement touche ce qu'un chart, un index ou un adaptateur de runtime peut dire, lire sa page dans [Référence › Standards](/fr/reference/standards/). Un nouveau champ ou une nouvelle règle est un [changement de standard](/fr/contribute/standards).
- **Les tests utilisent des faux.** Les tests tournent avec un dossier personnel temporaire, les faux programmes du dépôt et `ALTA_SANDBOX=1`. Ne jamais écrire dans un vrai `~/.openclaw` ou `~/.config/alta`, et ne jamais affaiblir un faux pour faire passer un test.
- **Deux langues.** Un texte qu'un propriétaire ou un auteur lit existe en anglais et en français ; les mots d'une interface ne s'adressent à personne (ni « tu », ni « vous », ni « you »).

Les fichiers générés (les pages de référence de cette doc, les schémas JSON) se régénèrent, ils ne s'éditent jamais à la main : `npm run docs:gen` et `npm run alta -- schemas`. Ne pas modifier `CHANGELOG.md` : il s'écrit au moment d'une version.

</Step>

<Step title="Lancer la boucle courte pendant le travail" id="short-loop">

`check:changed` lance les voies de la CI réduites aux fichiers touchés : les types, les tests unitaires qui s'y rapportent, le contenu, la doc, les workflows, et les tests dans le navigateur qui les nomment.

```sh [Terminal]
npm run check:changed
```

La commande affiche d'abord le nombre de fichiers changés et les voies choisies, puis lance chacune. Pour voir ce plan sans rien lancer, ajouter `-- --dry-run`. La boucle courte ne remplace pas les vérifications complètes ci-dessous.

</Step>

<Step title="Lancer les vérifications complètes" id="checks">

Ce sont les vérifications que la CI lance sur chaque pull request. Les lancer avant de pousser : un relecteur demande leur sortie.

```sh [Terminal]
npm run build
npm run typecheck              # tsc : la page, core/, les paquets et le serveur (tsconfig.server.json)
npm run lint                   # ESLint : server/ et runtimes/
npx vitest run
npm run check:content
npm run docs:build
npx playwright test --trace off
zsh engine/tests/run.sh
```

| Commande | À savoir |
|---|---|
| `npm run check:content` | Lance `alta lint` sur tout le contenu du dépôt. |
| `npm run docs:build` | Échoue sur un lien mort ou une page générée pas à jour. |
| `npx playwright test --trace off` | Démarre des serveurs locaux sur les ports 8799 et en dessous. S'ils sont pris, en choisir deux libres : `ALTA_E2E_PORTS=8841,8842 npx playwright test --trace off`. |
| `zsh engine/tests/run.sh` | Les tests propres au moteur : nécessaires quand le changement touche le moteur. |

Pour tout ce qu'une personne voit, le regarder dans un navigateur. Pour tout ce que la doc dit de faire, le faire comme le lecteur le ferait.

</Step>

<Step title="Signer l'accord de licence de contributeur, une fois" id="sign-off">

Avant la fusion d'une première pull request, lire l'[accord de licence de contributeur](https://github.com/altasystem-ai/alta/blob/main/CLA.md) et le signer : l'auteur garde son droit d'auteur et donne à Alta System les droits de distribuer le changement sous les licences du dépôt. Signer, c'est une entrée dans `.github/cla/signatures.json`, ajoutée dans la pull request. Seule une empreinte de l'e-mail des commits est gardée, jamais l'adresse :

```sh [Terminal]
node scripts/ci/check-cla.mjs --hash "$(git config user.email)"
```

La commande affiche une ligne de 64 caractères. L'écrire comme `email_sha256` dans l'entrée, avec `login` (l'identifiant GitHub), `"kind": "individual"`, `"version": "1.0"` et `date` (le jour, au format `YYYY-MM-DD`).

La vérification `cla` refuse une pull request dont un commit vient d'une personne qui n'a pas signé ; elle est coupée aujourd'hui, et l'entrée fait quand même partie d'une première pull request. Pour une contribution au nom d'une entreprise, celle-ci signe une fois l'accord d'entreprise pour ses employés.

</Step>

<Step title="Ouvrir la pull request" id="open">

Pousser la branche sur le fork et ouvrir la pull request vers `main`. Le modèle demande cinq choses :

1. **Quel problème cela résout**, et l'issue que cela ferme (`Closes #123`).
2. **Ce qui a changé**, en quelques lignes.
3. **Les preuves** : les commandes lancées et la fin de ce qu'elles ont affiché ; une capture d'écran pour tout ce qu'une personne voit ; le niveau auquel le changement a été essayé (codé, essayé sur les faux programmes, ouvert sur une vraie machine, mené au bout sur une vraie machine) et ce qui n'a pas été essayé. Seul le dernier niveau permet d'écrire « marche » ou « vérifié » dans une pull request.
4. **Le standard** lu, et si l'un d'eux a changé.
5. **L'accord de licence de contributeur** : la case qui dit qu'il est signé.

Si un paquet publié a changé (le SDK, les composants UI, la CLI), ajouter un changeset avec `npm run changeset` ; la CI le rappelle quand il manque.

</Step>

</Steps>

## Et après

Un mainteneur du domaine relit (voir [Comment les décisions se prennent](/fr/contribute/governance)). Un changement du code sensible pour la sécurité (les exécuteurs, les connexions, le code HTTP et secrets du serveur, l'installeur et les hooks du moteur, les fichiers de CI, le fichier de verrouillage, les faux) demande un second mainteneur. Un relecteur automatique peut commenter quand un mainteneur le demande : il conseille, il n'approuve et ne fusionne jamais. Les pull requests sont fusionnées en un seul commit (squash).

Un changement écrit avec un assistant IA est le bienvenu, avec la même exigence : son auteur a lu chaque ligne, et les preuves montrent les vérifications qu'il a lancées lui-même. Les règles que suit un agent de code dans le dépôt sont dans [AGENTS.md](https://github.com/altasystem-ai/alta/blob/main/AGENTS.md) (en anglais).

<NextSteps :items="[
  { title: 'Améliorer la doc', text: 'Comment ce site est construit, et les vérifications d’un changement de doc.', link: '/fr/contribute/docs', kind: 'guide' },
  { title: 'Proposer un changement de standard', text: 'Un nouveau champ ou une nouvelle règle commence par une RFC.', link: '/fr/contribute/standards', kind: 'guide' },
  { title: 'Erreurs de alta lint', text: 'Chaque règle, avec sa correction.', link: '/fr/reference/errors', kind: 'reference' },
]" />
