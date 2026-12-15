---
title: Ta première pull request
type: guide
description: "Récupère le dépôt, fais un changement, lance les vérifications que lance un relecteur, signe une fois l'accord de licence de contributeur et ouvre une pull request qui sera fusionnée."
---

# Ta première pull request

Tu vas amener un petit changement de ta machine jusqu'à une pull request fusionnée : une branche, les mêmes vérifications que la CI, un accord de licence de contributeur signé, et une description à laquelle un relecteur peut se fier. Les petits correctifs viennent directement ici ; une fonction ou un changement de standard commence par une issue (voir [Comment contribuer](/fr/contribute/)).

<Prereqs time="20 minutes, surtout les vérifications">

- Node 20 ou plus récent, et git.
- Google Chrome, pour les tests dans le navigateur.
- Sur un Mac, zsh (déjà là), pour les tests du moteur.
- Un fork du dépôt sur GitHub.

</Prereqs>

<Steps>

<Step title="Récupère le code" id="clone">

Clone ton fork et installe les dépendances. Rien ici ne se connecte ni ne change ta machine hors du dossier.

```sh [Terminal]
git clone https://github.com/<you>/alta.git
cd alta
npm install
git checkout -b fix-the-thing
```

</Step>

<Step title="Fais le changement" id="change">

Garde un seul sujet. Trois règles évitent la plupart des retours sur une première pull request :

- **Le standard d'abord.** Si ton changement touche ce qu'un chart, un index ou un adaptateur de runtime peut dire, lis sa page dans [Référence › Standards](/fr/reference/standards/). Un nouveau champ ou une nouvelle règle est un [changement de standard](/fr/contribute/standards).
- **Les tests utilisent des faux.** Les tests tournent avec un dossier personnel temporaire, les faux programmes du dépôt et `ALTA_SANDBOX=1`. N'écris jamais dans un vrai `~/.openclaw` ou `~/.config/alta`, et n'affaiblis jamais un faux pour faire passer un test.
- **Deux langues.** Un texte qu'un propriétaire ou un auteur lit existe en anglais et en français ; les mots d'une interface ne s'adressent à personne (ni « tu », ni « vous »).

Les fichiers générés (les pages de référence de cette doc, les schémas JSON) se régénèrent, ils ne s'éditent jamais à la main : `npm run docs:gen`. Ne modifie pas `CHANGELOG.md` : il s'écrit au moment d'une version.

</Step>

<Step title="Lance les vérifications" id="checks">

Ce sont les vérifications que lance la CI. Lance-les avant de pousser : un relecteur te demandera leur sortie.

```sh [Terminal]
npm run build
npm run typecheck              # tsc : la page, core/, les paquets et le serveur (tsconfig.server.json)
npm run lint                   # ESLint : server/ et runtimes/
npx vitest run
npm run check:content
npm run docs:build
zsh engine/tests/run.sh
npx playwright test --trace off
```

`check:content` lance `alta lint` sur chaque fichier du dépôt ; `docs:build` échoue sur un lien mort ou une page générée pas à jour. Les tests dans le navigateur démarrent deux serveurs locaux : si leurs ports sont pris, choisis-en deux libres avec `ALTA_E2E_PORTS=8841,8842 npx playwright test --trace off`.

</Step>

<Step title="Signe l'accord de licence de contributeur, une fois" id="sign-off">

Avant que ta première pull request soit fusionnée, lis l'[accord de licence de contributeur](https://github.com/altasystem-ai/alta/blob/main/CLA.md) et signe-le : tu gardes ton droit d'auteur et tu donnes à Alta System les droits de distribuer ton changement sous les licences du dépôt. Signer, c'est une entrée dans `.github/cla/signatures.json`, ajoutée dans ta pull request. Seule une empreinte de l'e-mail de tes commits est gardée, jamais l'adresse :

```sh [Terminal]
node scripts/ci/check-cla.mjs --hash "$(git config user.email)"
```

Écris la valeur affichée comme `email_sha256` dans ton entrée, avec ton identifiant GitHub, `"kind": "individual"`, `"version": "1.0"` et la date. Une vérification refuse une pull request dont un commit vient d'une personne qui n'a pas signé. Tu contribues pour une entreprise ? Elle signe une fois l'accord d'entreprise pour ses employés.

</Step>

<Step title="Ouvre la pull request" id="open">

Pousse la branche et ouvre la pull request sur GitHub. Le modèle demande cinq choses :

1. **Quel problème ça résout**, et l'issue que ça ferme (`Closes #123`).
2. **Ce qui a changé**, en quelques lignes.
3. **Les preuves** : les commandes que tu as lancées et la fin de ce qu'elles ont affiché ; une capture d'écran pour tout ce qu'une personne voit.
4. **Le standard** que tu as lu, et si tu en as changé un.
5. **L'accord de licence de contributeur** : la case qui dit que tu l'as signé.

Si tu as changé un paquet publié (le SDK, les composants UI, la CLI), ajoute un changeset avec `npm run changeset` ; la CI te le rappelle.

</Step>

</Steps>

## Et après

Un mainteneur du domaine relit (voir [Comment les décisions se prennent](/fr/contribute/governance)). Un changement du code sensible pour la sécurité (les exécuteurs, les connexions, le code HTTP et secrets du serveur, l'installeur du moteur, les fichiers de CI, le fichier de verrouillage, les faux) demande un second mainteneur. Un relecteur automatique peut commenter quand un mainteneur le demande : il conseille, il n'approuve et ne fusionne jamais. Les pull requests sont fusionnées en un seul commit (squash).

Écrit avec un assistant IA ? Bienvenu, avec la même exigence : tu es l'auteur, tu as lu chaque ligne, et les preuves montrent les vérifications que tu as lancées toi-même.

<NextSteps :items="[
  { title: 'Améliorer la doc', text: 'Comment ce site est construit, et les vérifications d’un changement de doc.', link: '/fr/contribute/docs', kind: 'guide' },
  { title: 'Proposer un changement de standard', text: 'Un nouveau champ ou une nouvelle règle commence par une RFC.', link: '/fr/contribute/standards', kind: 'guide' },
  { title: 'Erreurs de alta lint', text: 'Chaque règle, avec sa correction.', link: '/fr/reference/errors', kind: 'reference' },
]" />
