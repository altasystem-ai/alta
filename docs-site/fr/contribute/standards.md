---
title: Proposer un changement de standard
type: guide
description: "Mener une idée de nouveau champ, de nouvelle sorte ou de nouvelle règle de lint d'une issue à une RFC acceptée, avec son implémentation, ses exemples et sa doc."
---

# Proposer un changement de standard

À la fin de cette page, le chemin est connu pour transformer « le format ne sait pas dire cela » en un changement accepté : une issue avec un vrai exemple, une RFC que chacun peut commenter, et l'implémentation qui arrive avec.

Les standards (`alta.chart`, `alta.runtime`, l'index, ...) sont un contrat avec chaque auteur et chaque programme qui lit leurs fichiers : ils changent plus lentement que le code, et en public.

## Quand il faut une RFC

- un nouveau champ, une nouvelle sorte, valeur ou règle dans un standard ;
- une nouvelle entrée dans une liste fermée : un exécuteur, un type de vérification, une route, une action ;
- une nouvelle chaîne de schéma, ou un changement de ce qu'une version veut dire ;
- tout ce qui rend invalide demain un fichier valide aujourd'hui.

Pas besoin de RFC pour un correctif qui aligne le code sur la page de son standard, pour un message d'erreur plus clair, ou pour la doc : ouvrir une [pull request](/fr/contribute/pull-request).

<Steps>

<Step title="Ouvrir une issue" id="issue">

Utiliser le [formulaire Standard change](https://github.com/altasystem-ai/alta/issues/new?template=standard-change.yml). Il demande quel standard, ce qui ne peut pas s'exprimer aujourd'hui, et le changement envisagé. Le plus utile à donner est un vrai exemple : le chart ou le fichier qu'il s'agissait d'écrire, et pourquoi les champs existants ne suffisent pas.

</Step>

<Step title="Écrire la RFC" id="write">

Quand un mainteneur est d'accord que l'idée mérite d'être écrite, copier le modèle dans un nouveau fichier et ouvrir une pull request avec. Garder le numéro `0000` : un mainteneur donne son numéro à la RFC quand elle est acceptée pour les commentaires.

```sh [Terminal]
cp rfcs/0000-template.md rfcs/0000-my-change.md
```

Le modèle demande le problème (avec le fichier qu'il s'agissait d'écrire), la proposition telle qu'elle apparaîtrait sur la page du standard, chaque nouvelle règle de `alta lint` avec son id, son niveau et sa correction, la compatibilité, la sécurité et la vie privée, comment l'étape d'accord et la doc la montrent en anglais et en français, et les autres options écartées.

</Step>

<Step title="La discuter" id="comment">

La période de commentaires dure au moins deux semaines à partir du moment où un mainteneur marque la RFC prête pour les commentaires. Changer le texte au fil de la discussion, et dire en bas ce qui a changé. L'état est la première ligne de l'en-tête de la RFC : `draft`, `comment`, `accepted`, `implemented`, `declined` ou `withdrawn`.

</Step>

<Step title="La faire arriver avec son implémentation" id="implement">

Avant qu'une RFC soit fusionnée comme acceptée, tout ce sur quoi compte un lecteur du standard existe :

1. la page du standard, à jour ;
2. le validateur, et la règle dans le SDK avec sa correction et son ancre sur la [page des erreurs](/fr/reference/errors) ;
3. le schéma JSON (`npm run alta -- schemas`) et la référence générée (`npm run docs:gen`) ;
4. des exemples dans `examples/`, y compris des formes qui doivent être refusées quand cela aide ;
5. la règle de version respectée : un nouveau champ facultatif s'ajoute et tient dans une version mineure ; tout ce qui peut casser un lecteur attend la prochaine version majeure de ce standard.

L'implémentation peut être dans la même pull request ou dans une pull request liée.

</Step>

</Steps>

## Comment la décision se prend

Les mainteneurs du standard décident par consensus tacite : si personne ne s'oppose après la période de commentaires, la RFC avance ; une objection doit dire ce qui la lèverait. Pour l'instant, le propriétaire du projet tranche les égalités et écrit pourquoi (voir [Comment les décisions se prennent](/fr/contribute/governance)). Une RFC refusée est fusionnée aussi, avec sa raison, pour que l'idée ne se perde pas.

Les listes fermées ne grandissent que de cette façon, dans du code relu. Un fichier téléchargé n'ajoute jamais un exécuteur, un type de vérification, une route ni une action.

Le processus complet, et la liste de chaque RFC avec son état : [rfcs/README.md](https://github.com/altasystem-ai/alta/blob/main/rfcs/README.md) (en anglais). Un exemple de RFC en commentaires : [localité et services externes](https://github.com/altasystem-ai/alta/blob/main/rfcs/0001-locality-and-external-services.md).

<NextSteps :items="[
  { title: 'Quel fichier pour quoi', text: 'Chaque standard, son fichier et la commande qui le crée.', link: '/fr/reference/standards/', kind: 'reference' },
  { title: 'Comment les décisions se prennent', text: 'Consensus tacite, et qui tranche.', link: '/fr/contribute/governance', kind: 'concept' },
  { title: 'Ouvrir une première pull request', text: 'Les vérifications que l’implémentation doit passer.', link: '/fr/contribute/pull-request', kind: 'guide' },
]" />
