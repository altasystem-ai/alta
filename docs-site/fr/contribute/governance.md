---
title: Comment les décisions se prennent
type: concept
description: "Qui décide quoi dans Alta OS, comment un désaccord se règle, et comment une personne qui contribue devient mainteneur."
---

# Comment les décisions se prennent

À la fin de cette page, trois choses sont claires : qui a quel rôle, ce qui se passe en cas de désaccord, et comment devenir mainteneur. La plupart des changements avancent par consensus tacite : un mainteneur propose, et si aucun mainteneur ne s'y oppose, le changement arrive.

Alta OS est un projet jeune, porté par une entreprise ; les règles le disent simplement et laissent de la place pour grandir.

## Rôles

| Rôle | Qui | Ce qu'il fait |
|---|---|---|
| **Propriétaire** | Alta System, l'entreprise qui a lancé le projet | Nomme les premiers mainteneurs, tranche les égalités, décide des questions de licence et de marque, tient le catalogue officiel |
| **Mainteneurs** | Listés par domaine dans [MAINTAINERS.md](https://github.com/altasystem-ai/alta/blob/main/MAINTAINERS.md) | Relisent et fusionnent dans leur domaine, trient les issues, sortent les versions, accompagnent les RFC |
| **Contributeurs** | Toute personne qui ouvre une issue, une pull request ou une RFC | Proposent des changements |
| **Éditeurs** | Les auteurs de charts listés dans le store ou dans un autre dépôt de charts | Possèdent leurs charts : les mettent à jour, les retirent, font appel d'une décision de modération |
| **Modérateurs** | Les mainteneurs du registre communautaire, le dépôt de charts derrière le store | Relisent les charts proposés, fixent leur statut d'audit, retirent un chart, traitent les signalements |

## Comment une décision se prend

- **Consensus tacite.** Une proposition (une pull request, une issue) avance si aucun mainteneur ne s'y oppose dans un délai raisonnable : quelques jours pour du code, deux semaines pour un changement de standard.
- **Une objection dit ce qui la lèverait.** Les mainteneurs cherchent l'accord en public, sur l'issue ou la pull request.
- **Égalités.** Si les mainteneurs ne s'accordent pas, le propriétaire décide pour l'instant, et écrit la raison là où la discussion a eu lieu. Ce rôle d'arbitre doit passer à un petit groupe de pilotage dès qu'il y aura des mainteneurs extérieurs au propriétaire.
- **Les correctifs de sécurité** peuvent être fusionnés sans le délai habituel, et discutés après leur publication.

Un changement de standard suit son propre chemin, plus lent : voir [Proposer un changement de standard](/fr/contribute/standards).

## Relecture

Un mainteneur du domaine relit chaque pull request. Un changement du code sensible pour la sécurité (exécuteurs, connexions, code HTTP et secrets du serveur, installeur et hooks du moteur, fichiers de CI, fichier de verrouillage, faux) demande un second mainteneur. Un relecteur automatique peut commenter quand un mainteneur le demande ; il n'approuve et ne fusionne jamais.

## Devenir mainteneur

- Toute personne qui contribue bien et durablement dans un domaine peut être proposée par un mainteneur, ou demander. Les relectures comptent autant que le code.
- Les mainteneurs du domaine en discutent ; sans objection après une semaine, le propriétaire ajoute la personne aux mainteneurs et aux propriétaires du code du domaine.
- Après six mois sans activité, un mainteneur est invité à dire s'il veut rester. Chacun peut se retirer à tout moment, et figure alors parmi les anciens mainteneurs.
- Un mainteneur peut être retiré pour un manquement au [code de conduite](https://github.com/altasystem-ai/alta/blob/main/CODE_OF_CONDUCT.md) ou un abus répété du droit de fusion, par le propriétaire, après l'avoir entendu.

Les règles complètes, et comment elles changent : [GOVERNANCE.md](https://github.com/altasystem-ai/alta/blob/main/GOVERNANCE.md) (en anglais). Les changer demande une pull request, deux semaines de commentaires et l'accord du propriétaire.

<NextSteps :items="[
  { title: 'Ouvrir une première pull request', text: 'D’une branche à un changement fusionné.', link: '/fr/contribute/pull-request', kind: 'guide' },
  { title: 'Proposer un changement de standard', text: 'Le processus des RFC, étape par étape.', link: '/fr/contribute/standards', kind: 'guide' },
  { title: 'Comment les charts sont relus', text: 'Ce que vérifient les modérateurs avant qu’un chart soit installable.', link: '/fr/marketplace/review', kind: 'concept' },
]" />
