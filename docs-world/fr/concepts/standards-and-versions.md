---
title: "Standards et versions"
type: concept
description: "Chaque fichier de contenu nomme son standard et sa version ; les anciens fichiers marchent toujours, et un champ nouveau n'est refusé que là où la version du fichier ne l'a pas."
---

# Standards et versions

Chaque fichier de contenu dit quel standard il suit, et dans quelle version, dans son champ `schema`. Le jeu lit toutes les versions qu'il a publiées : un fichier qui a passé `alta lint` une fois continue de marcher.

<svg class="alta-diagram" viewBox="0 0 480 268" role="img" aria-labelledby="sv-title-fr">
  <title id="sv-title-fr">Les versions du standard des quêtes : un fichier 0.1 est lu comme 0.2, un fichier 0.2 se joue tel quel, un fichier 0.3 peut utiliser les nouveaux champs. Les trois se jouent dans le même jeu.</title>
  <defs><marker id="sv-arrow-fr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path class="arrow" d="M0 0L10 5L0 10z"/></marker></defs>
  <rect class="box" x="20" y="8" width="134" height="92" rx="10"/>
  <text x="34" y="36">0.1</text><text class="dim" x="34" y="60">lu comme 0.2,</text><text class="dim" x="34" y="80">sans changement</text>
  <rect class="box" x="173" y="8" width="134" height="92" rx="10"/>
  <text x="187" y="36">0.2</text><text class="dim" x="187" y="60">types et</text><text class="dim" x="187" y="80">cycles</text>
  <rect class="box player" x="326" y="8" width="134" height="92" rx="10"/>
  <text x="340" y="36">0.3 (actuelle)</text><text class="dim" x="340" y="60">champs, human,</text><text class="dim" x="340" y="80">vérifications</text>
  <path class="line" d="M87 100V160" marker-end="url(#sv-arrow-fr)"/>
  <path class="line" d="M240 100V160" marker-end="url(#sv-arrow-fr)"/>
  <path class="line" d="M393 100V160" marker-end="url(#sv-arrow-fr)"/>
  <rect class="box" x="20" y="164" width="440" height="92" rx="10"/>
  <text x="40" y="194">Le même jeu</text><text class="dim" x="40" y="218">chaque fichier vérifié par sa propre version ;</text><text class="dim" x="40" y="238">un champ plus récent que sa version est refusé</text>
</svg>

## Un standard par sorte de fichier

Les quêtes, l'onboarding, les cinématiques, les univers et les charts du store ont chacun leur standard : `alta.quests`, `alta.onboarding`, `alta.cinematics`, `alta.universe`, `alta.chart`. Un fichier commence par son nom et sa version, par exemple `"schema": "alta.quests/0.3"`. Cette ligne dit à `alta lint` quelles règles appliquer, et à ton éditeur quel JSON Schema utiliser pour compléter.

## Les anciens fichiers marchent toujours

Quand un standard grandit, la nouvelle version ne fait qu'ajouter. Un fichier d'une version plus ancienne est lu tel quel, et se joue comme avant : un fichier de jeu 0.1 est lu comme 0.2, et chaque champ ajouté par 0.3 est facultatif. Rien de ce que tu as publié n'est à réécrire quand Alta avance.

## Un champ nouveau demande la nouvelle version

Un fichier est vérifié par la version qu'il déclare. Si un pack de quêtes dit `alta.quests/0.2` et utilise `inputs`, arrivé en 0.3, `alta lint` le refuse et te dit de déclarer 0.3. Un vieux jeu ne rencontre ainsi jamais un champ qu'il ne comprend pas, et la ligne de version reste honnête. Un fragment est vérifié par sa propre version, quelle que soit celle du jeu qu'il rejoint.

## Les listes fermées grandissent avec le standard

Les sortes d'étape, les types de vérification, les exécuteurs et les sortes de champ sont des listes fermées. Elles grandissent dans le code, jamais depuis un fichier : celles du protocole dans une nouvelle version de son standard, celles du jeu (la sorte d'étape `mission`, les types de vérification `entity`, `world`, `mission`, `seen` et `item`) enregistrées par le jeu dans son code. Un pack ne peut pas ajouter son propre exécuteur, son propre type de vérification ni sa propre sorte d'étape. Quand il t'en faut un qui n'existe pas, c'est le standard qui change, documenté et vérifié pour tout le monde.

## Ce que ça implique pour toi

- Commence chaque fichier par sa ligne `schema` ; `alta world new` l'écrit pour toi, dans la version actuelle.
- Passe un fichier à la nouvelle version seulement quand il te faut un nouveau champ.
- Lis `alta help --json` (`standards`) ou `alta schemas` pour voir chaque version que ton `alta` connaît.

<NextSteps :items="[
  { title: 'Les standards', text: 'Quel fichier pour quoi, et chaque champ.', link: 'https://docs.altasystem.ai/fr/reference/standards/', kind: 'reference' },
  { title: 'alta schemas', text: 'Chaque option de la commande.', link: 'https://docs.altasystem.ai/fr/reference/cli/schemas', kind: 'reference' },
  { title: 'Erreurs', text: 'Chaque problème de alta lint, avec sa correction.', link: 'https://docs.altasystem.ai/fr/reference/errors', kind: 'reference' },
]" />
