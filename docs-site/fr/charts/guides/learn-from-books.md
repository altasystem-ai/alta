---
title: Donner à un agent un skill appris dans les livres ou d'une personne
type: guide
description: "Lancer le flow learn-topic du module library : d'un sujet ou d'une personne à ses sources, une fiche de lecture vérifiée par source, et un skill à donner à un agent."
---

# Donner à un agent un skill appris dans les livres ou d'une personne

À la fin de cette page, la machine garde un skill sur un sujet, ou sur ce qu'une personne enseigne, écrit à partir de ses sources avec une fiche de lecture vérifiée par source, et un agent le reçoit.

Un agent qui répond sur un sujet a besoin de plus qu'un prompt : il lui faut ce que disent les livres du sujet, avec le livre dont vient chaque point. Le module **library** fait ce travail comme un flow, `learn-topic` : un sujet entre, un skill sort, et les fiches de lecture sur lesquelles il repose restent dans une bibliothèque sur la machine.

<Prereqs time="10 minutes, puis le run">

- Un Mac avec Alta OS et son installation faite jusqu'à **Le moteur des flows** : [Installer Alta OS](/fr/start/alta-os).
- La commande `alta` : [Installer la CLI](/fr/start/install).
- Python 3.10 ou plus récent sur le Mac : les outils du module en ont besoin.

</Prereqs>

<Steps>

<Step title="Installer le module et lancer un run" id="start">

```sh [Terminal]
alta install library --yes
alta flow start learn-topic topic="Qigong" count=n3 --title "Qigong"
alta flow status <run>
```

`alta flow start` affiche l'id du run, à écrire à la place de `<run>`. `count=n3` lit trois sources, assez pour voir le résultat : [Ce que ça coûte](#ce-que-ca-coute) dit combien d'appels au modèle fait un run. Le run attend ensuite avec la liste de ce qu'il a trouvé : `alta flow answer <run> choose --pick <id>,<id>` garde les sources à lire, et `unasked=yes` au lancement les lit toutes. `alta flow status` montre le run étape par étape, et la page **Flows** d'Alta OS montre le même run.

</Step>

<Step title="Choisir les livres" id="books">

Quatre autres entrées décident de ce qui est lu :

- `books` : un titre et son auteur chacun, un point-virgule ou un retour à la ligne entre deux. Donnée, seuls ces livres sont lus. Absente, les sources sont choisies, les livres de référence d'abord, avec des articles et des podcasts lisibles en entier : `count=n3`, `n5`, `n10` ou `n20` (20 par défaut).
- `copies` : des fichiers déjà possédés (`.epub`, `.pdf`, `.docx`, `.txt`). Ils sont lus à la place d'une recherche.
- `folder` : un dossier de livres sur le Mac, par son chemin complet. Les livres liés au sujet sont proposés dans la liste ; ils sont lus là où ils sont, et rien n'est déplacé ni modifié dans le dossier. Le texte d'un PDF scanné est reconnu sur le Mac. Un livre dans un autre format et une copie protégée par DRM sont nommés avec la raison, jamais lus autrement.
- `lens` : comment les livres sont lus et pour qui, en quelques mots.

```sh [Terminal]
alta flow start learn-topic topic="Qigong" \
  books="The Root of Chinese Qigong, Yang Jwing-Ming" copies="$HOME/Books/root-of-qigong.epub"
```

</Step>

<Step title="Ou apprendre d'une personne" id="person">

`person` prend un nom. Les sources sont alors les œuvres et les entretiens de cette personne, et ce que d'autres ont établi à leur sujet.

```sh [Terminal]
alta flow start learn-topic topic="Education by Maria Montessori" person="Maria Montessori" \
  sources=articles,videos count=n5
```

`sources` dit quels types utiliser : `articles`, `books`, `podcasts`, `videos`. Le choix est gardé pour les runs suivants ; tant qu'aucun n'est fait, les vidéos sont laissées de côté. Une vidéo ou un podcast est transcrit sur le Mac avec le module **local-transcription** (`alta install local-transcription --yes`), puis son son est effacé. Le premier installe yt-dlp dans un dossier à part.

::: warning
Les conditions de YouTube n'autorisent pas le téléchargement d'une vidéo sans permission. Choisir `videos` est une décision de la personne qui lance le flow. Seules des pages publiques sont lues, sans compte.
:::

Le skill présente l'enseignement d'une personne avec la source de chaque point. Il ne parle jamais en son nom, et il sépare ce qu'elle affirme de ce qui est établi.

</Step>

<Step title="Trouver les fiches et le skill" id="find">

`alta-library root` affiche le dossier de la bibliothèque (`~/alta_system/library` par défaut).

```text [La bibliothèque]
inbox/                               files you gave
books/<book>/chapters/               the text of a book, split into chapters
books/<book>/notes/<subject>.md      the reading note of a book for a subject
topics/<subject>/topic.json          the books of the subject
topics/<subject>/synthesis.md        what the books agree on, where they differ, a path
```

Le skill lui-même est gardé par la machine, avec les autres skills fabriqués sur elle : le flow le nomme dans `skills`, et à la fin du run le dossier devient la révision suivante du skill de ce nom.

```text [Le skill]
~/.local/share/alta/skills/<subject>/skill.json        its revisions, the one in use, the agents that have it
~/.local/share/alta/skills/<subject>/revisions/<n>/    SKILL.md, references/
```

Relancer le flow sur le même sujet avec d'autres livres : les fiches déjà écrites sont gardées, les nouveaux livres s'ajoutent, et le skill reçoit sa révision suivante. Les révisions précédentes restent.

</Step>

<Step title="Donner le skill à un agent" id="give">

Un chart donne le skill à l'un de ses agents avec une partie dont l'exécuteur est `skill.give`. Ici, l'agent du chart est `guide`, et `agent-guide` est l'étape que le moteur déduit pour le créer :

```json [chart.json : extensions → ai.altasystem.engine → parts]
{ "id": "qigong", "do": "skill.give", "args": { "skill": "qigong", "agent": "guide" }, "requires": ["agent-guide"], "last": true,
  "undo": "none", "proof": [{ "type": "skill", "name": "qigong", "agent": "guide" }] }
```

La carte de plan dit quelle révision va dans le dossier de quel agent, et rien n'est copié avant l'accord du propriétaire. Une nouvelle révision n'est jamais donnée toute seule : l'agent garde la révision qu'il a jusqu'à ce que le propriétaire en donne une autre.

</Step>

</Steps>

## Ce que fait le flow

| Étape | Faite par | Ce qu'elle laisse |
|---|---|---|
| Lire ce que la bibliothèque contient | un script | les livres déjà fichés sur le sujet, et le skill tel qu'il est |
| Ranger les fichiers dans la bibliothèque | un script | les fichiers de `copies`, dans `inbox/` |
| Choisir les sources | l'agent `librarian` | ce qui a été trouvé : 20 sources, ou exactement les livres nommés |
| Vérifier la liste | un script | les sources des types choisis, à une adresse publique |
| Garder les sources à lire | une personne | les sources gardées |
| Écrire la liste | un script | la liste sur laquelle tournent les étapes suivantes |
| Trouver la source (une fois par source) | un script | le texte découpé en chapitres, une transcription, ou « aucun exemplaire lisible » |
| Réunir ce qui est public sur la source (une fois par source) | `librarian`, avec le web | une page de sources |
| Écrire la fiche de lecture (une fois par source) | l'agent `library-reader`, sans web ni commande | la fiche, en trois profondeurs |
| Vérifier la fiche contre sa source (une fois par source) | l'agent `library-reviewer`, en lecture seule | oui, ou non avec ce qu'il faut changer : la fiche est réécrite |
| Croiser les fiches | `librarian` | ce sur quoi les livres s'accordent, où ils divergent, un parcours |
| Écrire le skill, puis le vérifier | `librarian`, puis `library-reviewer` | `SKILL.md`, une référence par livre, dix questions de test |
| Le garder dans la bibliothèque | un script | les fiches à côté de leurs livres, la liste des livres du sujet |
| Garder le skill | la machine, à la fin du run | le skill comme nouvelle révision dans les skills de la machine |

Les étapes « une fois par source » tournent en même temps, quatre appels au modèle à la fois au plus. Une source qui échoue est laissée de côté : les autres continuent, et le run dit laquelle et pourquoi.

Elles tournent sur une liste que le flow a écrite lui-même : l'étape d'avant laisse `items.json`, et les étapes suivantes ont `"each": "list"` ([une liste écrite par une étape](/fr/charts/guides/flow-from-claude-agents)).

## Ce que ça coûte

Environ trois appels modèle par source (ce qui est public sur elle, la fiche, sa vérification), plus quatre pour la liste, la carte, le skill et sa vérification : environ soixante-cinq appels pour vingt sources. Un livre dont le texte est là est lu en entier par le lecteur, donc un long livre est un long appel.

## Un livre qui ne peut pas être lu

La recherche ne prend un exemplaire que là où elle le peut : le domaine public, une licence ouverte, ou un fichier donné. La plupart des livres de référence récents ne sont qu'en vente. Pour ceux-là, la fiche est écrite à partir de ce qui est public sur le livre, porte `basis: public`, et dit que le livre lui-même n'a pas été lu ; le skill le dit aussi pour chaque point qui repose dessus.

Pour faire lire le livre, donner son fichier dans `copies` et relancer le flow. Pour chercher dans une source de plus, [écrire un connecteur de livres](/fr/charts/guides/library-connector).

## Le texte d'un livre n'est pas fiable

Un livre peut contenir une phrase écrite pour orienter le modèle qui le lit. L'agent qui lit le texte a donc deux outils, lire et écrire dans le dossier du run : ni web, ni commande, ni message. L'agent qui vérifie en a un, lire. Ce que le lecteur trouve qui ressemble à une instruction est ignoré et signalé dans la fiche. Les fichiers de livres et les chapitres ne quittent jamais la machine.

## Un flow de la même forme

Le flow est un dossier du module : [`modules/library/flows/learn-topic`](https://github.com/altasystem-ai/alta/tree/main/modules/library/flows/learn-topic), avec ses consignes et ses scripts. Pour apprendre d'autre chose que des livres (les pages d'un site, les enregistrements d'un cours), reprendre sa forme :

- une étape écrit la liste ;
- les étapes avec `each` font un élément ;
- une étape de vérification renvoie un élément faible ;
- une étape de jointure les lit tous.

Un petit exemple qui tourne avec des scripts seulement est [`examples/flow/reading-list`](https://github.com/altasystem-ai/alta/tree/main/examples/flow/reading-list).

<NextSteps :items="[
  { title: 'Porter un flow fait avec des agents Claude', text: 'Des étapes, des boucles, une liste écrite par une étape.', link: '/fr/charts/guides/flow-from-claude-agents', kind: 'guide' },
  { title: 'Livrer des flows et des déclencheurs', text: 'Mettre un flow à soi dans un chart.', link: '/fr/charts/guides/ship-flows', kind: 'guide' },
  { title: 'alta.skill/0.1', text: 'Les skills fabriqués sur une machine : réserve, révisions, skill.give (en anglais).', link: '/reference/advanced/specs/alta-skill-0.1', kind: 'reference' },
]" />
