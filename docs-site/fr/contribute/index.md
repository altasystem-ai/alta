---
title: Comment contribuer
type: index
description: "Trouve la bonne façon d'aider Alta OS : un correctif, une fonction, un changement de standard, la doc, un chart ou un signalement de sécurité."
---

# Comment contribuer

Alta OS est libre, et chaque aide compte : une faute corrigée, un message d'erreur plus clair, un test qui montre un bug, un nouveau champ dans un standard. Cette page te dit où va chaque sorte de changement, pour que ton premier message arrive au bon endroit.

## Choisis ton chemin

| Tu veux | Commence par | Lis |
|---|---|---|
| Corriger une faute, un lien cassé, un test qui échoue, un bug que tu montres par un test | Une pull request, directement | [Ta première pull request](/fr/contribute/pull-request) |
| Ajouter une fonction, un exécuteur, un type de vérification, quelque chose qu'une personne verra | Une issue qui dit quel problème ça résout | [Ouvrir une issue](https://github.com/altasystem-ai/alta/issues/new?template=feature.yml) |
| Ajouter un champ, une sorte ou une règle de lint à un standard | Une issue, puis une RFC | [Proposer un changement de standard](/fr/contribute/standards) |
| Améliorer une page de cette doc | Une pull request sur la page (chaque page a un lien « Modifier cette page ») | [Améliorer la doc](/fr/contribute/docs) |
| Partager un chart que tu as fait (un agent, un module, un skill) | Le dépôt de charts, pas celui-ci | [Publier un chart](/fr/marketplace/publish) |
| Signaler une faille | Un signalement privé, jamais une issue publique | [Signaler une faille](/fr/contribute/security) |

Pas sûr ? Ouvre une issue et pose ta question. Une question n'est jamais une mauvaise issue.

## Ce que chaque changement a en commun

- **Le standard d'abord.** Ce que le moteur, la CLI ou le serveur fait d'un chart, d'un index ou d'un adaptateur de runtime est écrit dans un standard, et vérifié par le même code partout. Si un standard peut dire ce dont tu as besoin, utilise ses champs. S'il ne peut pas, change d'abord le standard.
- **Les actions viennent d'une liste fermée.** Une action qui change la machine d'une personne est un exécuteur d'une liste fermée : elle montre un plan, tourne après l'accord de la personne, et ne prend jamais une commande shell en texte.
- **Les tests utilisent des faux.** Aucun test n'écrit dans un vrai dossier personnel, ne lance un vrai installeur ni ne se connecte pour de vrai.
- **Deux langues.** Chaque texte qu'un propriétaire ou un auteur lit existe en anglais et en français. Le français de cette doc dit « tu » ; les mots d'une interface ne s'adressent à personne (ni « tu », ni « vous »).
- **Un sujet par pull request**, et cinq ouvertes au plus à la fois.

Les règles complètes sont dans [CONTRIBUTING.md](https://github.com/altasystem-ai/alta/blob/main/CONTRIBUTING.md) (en anglais). Toute personne qui participe suit le [code de conduite](https://github.com/altasystem-ai/alta/blob/main/CODE_OF_CONDUCT.md).

## Trouver de l'aide

Commence par cette doc et la [page des erreurs](/fr/reference/errors) : chaque message de `alta lint` renvoie à sa règle et à sa correction. Pour le reste, [SUPPORT.md](https://github.com/altasystem-ai/alta/blob/main/SUPPORT.md) dit où demander. Les mainteneurs répondent quand ils le peuvent, en anglais ou en français.

<NextSteps :items="[
  { title: 'Ta première pull request', text: 'Installer, lancer les vérifications, signer, ouvrir.', link: '/fr/contribute/pull-request', kind: 'guide' },
  { title: 'Proposer un changement de standard', text: 'D’une issue à une RFC acceptée.', link: '/fr/contribute/standards', kind: 'guide' },
  { title: 'Comment les décisions se prennent', text: 'Rôles, consensus tacite, devenir mainteneur.', link: '/fr/contribute/governance', kind: 'concept' },
]" />
