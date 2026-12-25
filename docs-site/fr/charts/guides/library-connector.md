---
title: Écrire un connecteur de livres
type: tutorial
description: "Apprendre une nouvelle source de livres à library-fetch, du fichier vide au premier livre, ou confier ce travail à un agent avec un prompt à copier."
---

# Écrire un connecteur de livres

À la fin de cette page, un fichier Python d'environ soixante-quinze lignes cherche dans une bibliothèque en ligne, lit la licence de chaque livre et range un premier livre sur la machine. Un [prompt à copier](#prompt) confie le même travail à un agent de code, pour une autre source.

Le module **library** trouve ses livres avec une commande, `library-fetch`. Chaque source qu'elle connaît est un **connecteur** : un fichier, avec une classe. Le connecteur cherche et télécharge ; `library-fetch` fait le reste : le classement, le contrôle de la licence, l'emplacement du fichier, les limites d'achat.

```sh [Terminal]
library-fetch new-connector wolne_lektury
```

L'exemple est [Wolne Lektury](https://wolnelektury.pl), une bibliothèque polonaise de livres du domaine public ou sous licence libre. Ce connecteur n'est pas un [chart de connexion](/fr/charts/guides/connector), qui relie la machine à un service.

<Prereqs time="30 minutes">

- Python 3.10 ou plus récent, et git. Un Mac ou Linux.
- Un peu de Python : une classe, une requête HTTP.

</Prereqs>

## Choisir une source

Répondre à ces questions avant d'écrire du code. Pour Wolne Lektury, les réponses sont dans ses pages, liées ici.

| Question | Wolne Lektury |
|---|---|
| Qu'est-ce qui lui donne le droit de distribuer les livres ? | Le domaine public, ou une licence libre : ses [règles d'utilisation](https://wolnelektury.pl/info/zasady-wykorzystania/) le disent, et permettent le téléchargement |
| Y a-t-il une API ou un flux documenté ? | Une [API JSON](https://wolnelektury.pl/api/), et un flux OPDS déclaré dans son [fichier OpenSearch](https://wolnelektury.pl/static/opensearch.xml) |
| Son `robots.txt` laisse-t-il ces adresses ouvertes ? | [Oui](https://wolnelektury.pl/robots.txt) : `/api/` et `/opds/` ne sont pas dans sa liste |
| Où est la licence de chaque livre ? | Dans l'en-tête du fichier source du livre |

Les règles du module valent pour tous les connecteurs :

- **Une licence par livre.** Un livre dont la licence n'est pas connue est listé, jamais téléchargé.
- **Aucun achat sans accord.** `get` refuse tout livre payant. Un achat passe par `library-fetch buy`, avec un prix maximal, un plafond mensuel et l'accord du propriétaire.
- **Un DRM n'est jamais retiré.** Un fichier protégé est gardé tel quel, marqué `drm: true`, pour une liseuse qui sait l'ouvrir.
- **Une page protégée n'est jamais contournée** : ni connexion, ni paiement, ni captcha, ni blocage.

Une source qui n'a pas le droit de distribuer ses livres ne reçoit pas de connecteur. Une source sans API ni flux non plus : les fichiers déjà possédés se déposent dans le dossier `inbox/` de la bibliothèque, où la recherche regarde déjà.

## L'écrire

<Steps>

<Step title="Préparer un dossier pour les essais" id="setup">

Les quatre variables tiennent les essais à l'écart de la vraie bibliothèque. Elles sont à redéfinir dans chaque nouveau terminal, avec la ligne `activate`.

```sh [Terminal]
git clone https://github.com/altasystem-ai/alta.git ~/alta
mkdir -p ~/connector-dev/library && cd ~/connector-dev
python3 -m venv venv && . venv/bin/activate
pip install -r ~/alta/modules/library-tools/requirements.txt

export PATH=~/alta/modules/library-tools/bin:$PATH
export ALTA_LIBRARY_CHANNELS_DIR=~/connector-dev/channels
export ALTA_LIBRARY_CONFIG=~/connector-dev/config.yaml
export ALTA_LIBRARY_ROOT=~/connector-dev/library
export ALTA_LIBRARY_STATE=~/connector-dev/state
```

</Step>

<Step title="Créer le fichier" id="create">

```sh [Terminal]
library-fetch new-connector wolne_lektury
```

<!-- example: examples/library-connector/output/new-connector.txt -->
```text [Sortie]
(drawn from the example)
```

Le fichier est un connecteur qui marche déjà et lit un dossier local. Seul son propriétaire peut y écrire : un fichier que d'autres peuvent modifier n'est pas chargé.

</Step>

<Step title="Écrire le connecteur" id="write">

Remplacer tout le contenu de `~/connector-dev/channels/wolne_lektury.py` par ceci :

<!-- example: examples/library-connector/wolne_lektury.py -->
```python [~/connector-dev/channels/wolne_lektury.py]
(drawn from the example)
```

Le rôle de chaque méthode :

| Méthode | Son rôle | Ici |
|---|---|---|
| `available()` | Est-il prêt ? Jamais de réseau | Toujours : aucune clé à définir |
| `health()` | La source répond-elle ? Une petite requête | Lit le fichier OpenSearch |
| `search(query)` | Une liste de candidats, chacun construit avec `cand()` | Interroge le flux OPDS, puis lit la notice de chaque livre |
| `from_id(id)` | Un candidat à partir de son id, sans recherche | Lit la notice |
| `fetch(candidate, dest)` | Écrit **un** fichier dans `dest`, renvoie son chemin | Télécharge l'EPUB avec `download()` |

Deux choix dépendent de la source :

- **La requête.** `library-fetch` envoie `"<titre> <auteur>"`, et ce flux ne compare que les titres. La recherche retire donc les derniers mots un par un, en quatre requêtes au plus.
- **La licence.** `licence()` la lit pour chaque livre. Quand elle manque, ou n'est pas ouverte, le livre est renvoyé avec `downloadable=False` et une note.

</Step>

<Step title="Le vérifier" id="contract">

`contract` compare le fichier à ce que `library-fetch` attend, sans réseau :

```sh [Terminal]
library-fetch contract channels/wolne_lektury.py
```

<!-- example: examples/library-connector/output/contract.txt -->
```text [Sortie]
(drawn from the example)
```

Puis en vrai : une recherche, un contrôle de chaque candidat et un téléchargement dans un dossier temporaire.

```sh [Terminal]
library-fetch contract channels/wolne_lektury.py --live \
  --query "Studnia i wahadło Edgar Allan Poe" --fetch
```

<!-- example: examples/library-connector/output/contract-live.txt -->
```text [Sortie]
(drawn from the example)
```

La dernière ligne compte les contrôles. Une ligne qui commence par `FAIL` dit ce qu'il faut corriger.

</Step>

<Step title="L'activer" id="enable">

Un connecteur ne sert que si la configuration le nomme. Écrire ce fichier :

```yaml [~/connector-dev/config.yaml]
enabled: [wolne_lektury]          # the order here is the search order
wolne_lektury: {limit: 3}         # this section reaches the connector as self.cfg
```

```sh [Terminal]
library-fetch check
library-fetch channels | grep wolne_lektury
```

<!-- example: examples/library-connector/output/channels.txt -->
```text [Sortie de channels]
(drawn from the example)
```

`check` lit la configuration et charge chaque connecteur. `channels` demande aussi à la source si elle répond.

</Step>

<Step title="Récupérer un premier livre" id="fetch">

```sh [Terminal]
library-fetch search "Studnia i wahadło Edgar Allan Poe"
```

<!-- example: examples/library-connector/output/search.txt -->
```text [Sortie]
(drawn from the example)
```

Deux traductions, chacune avec sa licence. Prendre la seconde par son id ; `--topic` est le sujet sous lequel le livre est rangé.

```sh [Terminal]
library-fetch get wolne_lektury:studnia-i-wahadlo --topic poe
```

<!-- example: examples/library-connector/output/get.txt -->
```text [Sortie]
(drawn from the example)
```

Le livre est dans la bibliothèque, avec à côté un `source.json` qui garde sa provenance et sa licence :

<!-- example: examples/library-connector/output/source.json -->
```json [source.json]
(drawn from the example)
```

Pour obtenir aussi le texte découpé en chapitres, lancer `alta-library get "Studnia i wahadło Edgar Allan Poe" --topic poe`. C'est la commande que lance le flow [learn-topic](/fr/charts/guides/learn-from-books).

</Step>

</Steps>

## Ajouter une clé

Wolne Lektury n'en demande pas. Pour une source qui donne une clé d'API, écrire dans la configuration le **nom** de la variable d'environnement qui la contient, jamais la clé :

```yaml [config.yaml]
my_catalog: {api_key_env: MY_CATALOG_KEY}
```

```python [my_catalog.py]
def key(self):
    return os.environ.get(self.cfg.get("api_key_env") or "")

def available(self):
    if self.key():
        return True, "key found"
    return False, f"no key: set {self.cfg.get('api_key_env') or 'my_catalog.api_key_env in the config'}"
```

Sans la clé, le connecteur est ignoré et la raison s'affiche. `library-fetch check` échoue s'il trouve une clé écrite dans la configuration. Sur un Mac, la clé peut rester dans le Trousseau : `api_key_keychain` nomme l'élément, comme dans le connecteur [`google_books`](https://github.com/altasystem-ai/alta/blob/main/modules/library-tools/library_fetch/channels/google_books.py).

## Le tester sans réseau

Une source change ou tombe en panne. Un test hors ligne, avec des réponses enregistrées à la place du réseau, dit si le code fait toujours son travail. Celui de cet exemple vérifie un livre trouvé, un livre sans licence ouverte, un livre en avant-première et une recherche vide :

```sh [Terminal]
cd ~/alta
PYTHONPATH=modules/library-tools python3 -m unittest \
  examples/library-connector/test_wolne_lektury.py
```

La dernière ligne est `OK`. Copier [le fichier](https://github.com/altasystem-ai/alta/blob/main/examples/library-connector/test_wolne_lektury.py) et y mettre les réponses enregistrées de l'autre source.

## S'en servir pour de vrai

Copier le connecteur dans les connecteurs privés, depuis un nouveau terminal où les quatre variables ne sont pas définies :

```sh [Terminal]
mkdir -p ~/.config/alta/library-channels.d
install -m 600 ~/connector-dev/channels/wolne_lektury.py ~/.config/alta/library-channels.d/
```

Ajouter ensuite `wolne_lektury` à la liste `enabled` de `~/.config/alta/library-channels.yaml`, puis lancer `library-fetch check`. Les commandes `library-fetch` et `alta-library` viennent avec le module : `alta install library --yes`.

## Le demander à un agent {#prompt}

Copier ce prompt dans un agent de code qui peut lancer des commandes, et écrire la source voulue en haut. L'agent vérifie d'abord que la source a le droit de distribuer ses livres, et s'arrête si ce n'est pas le cas.

<!-- example: examples/library-connector/prompt.md -->
```text [Prompt]
(drawn from the example)
```

Lire le code avant d'activer le connecteur : il s'exécute sur la machine avec les droits de son propriétaire. Lancer ensuite `library-fetch contract` soi-même.

## Le partager

Un connecteur pour une source publique, utile à d'autres, peut rejoindre le module. Celui qui dépend d'un compte personnel reste dans le dossier privé. Dans une pull request :

1. Déplacer le fichier dans `modules/library-tools/library_fetch/channels/`, et ajouter son nom à `ALL` dans `__init__.py`, dans le même dossier.
2. Ajouter son test hors ligne à `library_fetch/selftest.py`, sur le modèle de `t_gutenberg`.
3. Ajouter les hôtes qu'il contacte à `external.services` (`book-sources`) dans `modules/library/chart.json`.
4. Lancer les tests du module, puis le contrat en vrai :

```sh [Terminal]
cd ~/alta/modules/library-tools
python3 -m unittest discover tests
library-fetch contract library_fetch/channels/wolne_lektury.py --live \
  --query "Studnia i wahadło Edgar Allan Poe" --fetch
```

Dans la description, donner le lien vers les conditions de la source, dire où se lit la licence de chaque livre et coller la fin de ce que les tests ont affiché. Le reste est dans [Ouvrir une première pull request](/fr/contribute/pull-request).

## Quand ça ne marche pas

| Ce qui s'affiche | Que faire |
|---|---|
| `unknown channel`, ou le connecteur n'est pas listé | Le nom dans `enabled`, le nom du fichier et `name` dans la classe doivent être les mêmes |
| `not owned by the user or …` | `chmod 600` sur le fichier |
| `search failed` avec 429 ou 503 | La source est occupée. Attendre, et envoyer moins de requêtes |
| `downloaded file is html, not a book` | L'adresse mène à une page, pas au fichier |
| `DRM-protected, not decrypted` sur un livre ouvert | L'EPUB contient un `META-INF/encryption.xml`, parfois pour ses seules polices. Le fichier est gardé, sans chapitres : prendre un autre format si la source en a un |

Les boutiques payantes, chaque champ d'un candidat et la liste de contrôle complète sont dans la référence, [CONNECTORS.md](https://github.com/altasystem-ai/alta/blob/main/modules/library-tools/docs/CONNECTORS.md).

<NextSteps :items="[
  { title: 'Donner à un agent un skill appris dans les livres', text: 'Le flow qui lit les livres trouvés par un connecteur.', link: '/fr/charts/guides/learn-from-books', kind: 'guide' },
  { title: 'Ouvrir une première pull request', text: 'Les contrôles, le CLA, les preuves, la relecture.', link: '/fr/contribute/pull-request', kind: 'guide' },
  { title: 'Utiliser avec un agent IA', text: 'Donner à un agent de code cette doc et les outils d’Alta.', link: '/fr/start/agents', kind: 'guide' },
]" />
