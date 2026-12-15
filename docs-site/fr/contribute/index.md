---
title: Comment contribuer
type: index
description: "Trouver la bonne façon d'aider : un correctif, une fonction, un changement de standard, la doc, un chart pour le store ou un signalement de sécurité."
---

# Comment contribuer

Agent Charts est un standard ouvert, et le dépôt qui le porte accueille chaque sorte d'aide : une faute corrigée, un message d'erreur plus clair, un test qui montre un bug, un nouveau champ dans un standard. Cette page dit où va chaque sorte de changement, pour que le premier message arrive au bon endroit.

## Choisir son chemin

| Pour | Commencer par | Lire |
|---|---|---|
| Corriger une faute, un lien cassé, un test qui échoue, un bug montré par un test | Une pull request, directement | [Ouvrir une première pull request](/fr/contribute/pull-request) |
| Ajouter une fonction, un exécuteur, un type de vérification, quelque chose qu'une personne verra | Une issue qui dit quel problème cela résout | [Ouvrir une issue](https://github.com/altasystem-ai/alta/issues/new?template=feature.yml) |
| Ajouter un champ, une sorte ou une règle de lint à un standard | Une issue, puis une RFC | [Proposer un changement de standard](/fr/contribute/standards) |
| Améliorer une page de cette doc | Une pull request sur la page (chaque page a un lien « Modifier cette page ») | [Améliorer la doc](/fr/contribute/docs) |
| Partager un chart (un agent, une équipe, un module, un skill) | Une pull request sur le registre communautaire, pas sur ce dépôt | [Publier un chart](/fr/marketplace/publish) |
| Signaler une faille | Un signalement privé, jamais une issue publique | [Signaler une faille](/fr/contribute/security) |

Un doute ? Ouvrir une issue et poser la question. Une question n'est jamais une mauvaise issue.

## Ce que chaque changement a en commun

- **Le standard d'abord.** Ce que le moteur, la CLI ou le serveur fait d'un chart, d'un index ou d'un adaptateur de runtime est écrit dans un standard, et vérifié par le même code partout. Si un standard peut dire ce qu'il faut, utiliser ses champs. S'il ne peut pas, changer d'abord le standard.
- **Les actions viennent d'une liste fermée.** Une action qui change la machine du propriétaire est un exécuteur d'une liste fermée : elle montre un plan, tourne après l'accord du propriétaire, et ne prend jamais une commande shell en texte.
- **Les tests utilisent des faux.** Aucun test n'écrit dans un vrai dossier personnel, ne lance un vrai installeur ni ne se connecte pour de vrai.
- **Deux langues.** Chaque texte qu'un propriétaire ou un auteur lit existe en anglais et en français, avec la même structure. Cette doc dit « you » en anglais ; son français ne s'adresse à personne (ni « tu », ni « vous », les consignes à l'infinitif). Les mots d'une interface ne s'adressent à personne dans les deux langues.
- **Un sujet par pull request**, et cinq ouvertes au plus à la fois.

Les règles complètes sont dans [CONTRIBUTING.md](https://github.com/altasystem-ai/alta/blob/main/CONTRIBUTING.md) (en anglais). Toute personne qui participe suit le [code de conduite](https://github.com/altasystem-ai/alta/blob/main/CODE_OF_CONDUCT.md).

## Sous quelle licence est un changement

| Partie | Licence |
|---|---|
| Le standard, le SDK, la CLI, les composants UI, les charts de conformité des runtimes | Apache-2.0 |
| Le moteur, le serveur, les apps, l'application de bureau | Functional Source License (FSL-1.1-ALv2) |

L'[accord de licence de contributeur](https://github.com/altasystem-ai/alta/blob/main/CLA.md), signé une fois, couvre les deux. Le partage, dossier par dossier, est dans [LICENSE](https://github.com/altasystem-ai/alta/blob/main/LICENSE).

## Trouver de l'aide

Commencer par cette doc et la [page des erreurs](/fr/reference/errors) : chaque message de `alta lint` renvoie à sa règle et à sa correction. Pour le reste, [SUPPORT.md](https://github.com/altasystem-ai/alta/blob/main/SUPPORT.md) dit où demander. Les mainteneurs répondent quand ils le peuvent, en anglais ou en français.

<NextSteps :items="[
  { title: 'Ouvrir une première pull request', text: 'Installer, lancer les vérifications, signer le CLA, ouvrir.', link: '/fr/contribute/pull-request', kind: 'guide' },
  { title: 'Proposer un changement de standard', text: 'D’une issue à une RFC acceptée.', link: '/fr/contribute/standards', kind: 'guide' },
  { title: 'Comment les décisions se prennent', text: 'Rôles, consensus tacite, devenir mainteneur.', link: '/fr/contribute/governance', kind: 'concept' },
]" />
