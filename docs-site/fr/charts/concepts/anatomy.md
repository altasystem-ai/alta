---
title: Anatomie d'un chart
type: concept
description: "Un chart est un dossier : chart.json et les fichiers qu'il nomme. À quoi sert chaque section de chart.json, et ce que chaque sorte doit et ne doit pas contenir."
---

# Anatomie d'un chart

Un chart est un dossier qui porte le nom de son `id` : `chart.json` et les fichiers qu'il nomme (le `SOUL.md` d'un agent, le message d'une automatisation, le `SKILL.md` d'un skill). `chart.json` est le fichier que le moteur lit en premier. Les autres sont du texte donné à un agent, les fichiers d'un flow, ou des données pour une app. Installer un chart de la communauté n'en exécute aucun. Ce qu'un chart apporte et qui tourne ensuite figure sur le plan que le propriétaire accepte : les scripts d'un flow qu'il livre, listés fichier par fichier avec leur empreinte, et les serveurs MCP qu'il nomme, des paquets épinglés que le runtime démarre.

Voici un chart d'agent complet : un point du matin qui écrit à son propriétaire sur le canal que le propriétaire a choisi.

<!-- example: examples/chart-agent/morning-brief/chart.json -->
```json [morning-brief/chart.json]
(drawn from the example)
```

## Les sections

| Section | Ce qu'elle dit | Page |
|---|---|---|
| `schema`, `id`, `version`, `kind` | Quel standard, quel chart, quelle version (semver), quelle sorte | [plus bas](#kinds) |
| `title`, `summary`, `why`, `author`, `license`, `price` | Ce que le propriétaire lit avant tout, en anglais et en français | [confiance](/fr/charts/concepts/trust) |
| `origin`, `source` | Qui l'a fait, et le commit et l'empreinte auxquels il est épinglé | [confiance](/fr/charts/concepts/trust) |
| `publisher`, `homepage`, `keywords`, `categories`, `icon`, `previews`, `changes` | Ce qui aide une personne à trouver le chart dans un catalogue ; tout est optionnel | [référence des champs](/fr/reference/standards/chart) |
| `locality`, `external` | À quel point il a besoin du réseau une fois installé, et les services en ligne auxquels il parle | [localité](/fr/charts/concepts/locality) |
| `privacy` | Si le chart est personnel ou peut être partagé | [partage](/fr/charts/guides/share) |
| `support`, `resources` | Les systèmes où il tourne, et la plus petite machine qu'il demande | [plus bas](#support-et-ressources) |
| `requires` | Les charts sur lesquels il s'appuie, avec des plages de versions | [dépendances](/fr/charts/concepts/dependencies) |
| `capabilities` | Ce que le serveur du propriétaire doit permettre (`install`, `setup`, `ask`) | [confiance](/fr/charts/concepts/trust) |
| `needs` | Un esprit, un canal, un navigateur : nommés par leur sorte, liés à un fournisseur par le propriétaire | [besoins](/fr/charts/concepts/needs) |
| `values`, `groups` | Ce que le propriétaire choisit, et les questions posées ensemble | [valeurs](/fr/charts/concepts/values) |
| `signins` | Les comptes qui sont ceux du chart | [connexions](/fr/charts/concepts/sign-ins) |
| `agents`, `skills`, `automations`, `events`, `flows`, `mcp`, `services`, `hooks` | Ce que le chart ajoute | [comment tout s'imbrique](/fr/charts/concepts/overview) |
| `space`, `knowledge` | Où le chart s'installe, et ce qu'il lit de son espace | [espaces](/fr/charts/guides/spaces), [connaissance](/fr/charts/guides/space-knowledge) |
| `connects`, `personalize`, `output` | Ce qu'un connecteur relie, ce qu'un agent demande au propriétaire pour adapter le chart, ce que le chart produit | [connecteur](/fr/charts/guides/connector), [personnaliser](/fr/charts/guides/personalise), [sortie](/fr/charts/guides/output) |
| `parts` | Les changements, dans l'ordre, chacun avec son annulation et sa preuve | [parties](/fr/charts/concepts/parts) |
| `proofs` | Comment la machine montre qu'il est installé, prêt et toujours en vie | [preuves](/fr/charts/concepts/proofs) |
| `repairs` | Les corrections que le chart peut proposer quand une preuve échoue | [réparations](/fr/charts/concepts/repairs) |
| `package`, `runtime`, `main`, `uses`, `models` | Ce que seuls certains charts contiennent : un outil, un runtime, l'agent principal, les services d'un autre chart, des modèles locaux | [référence des champs](/fr/reference/standards/chart) |
| `extensions` | Des données pour une app, sous l'id de l'app ; vérifiées par l'app, jamais exécutées | [plus bas](#kinds) |

## Les sortes {#kinds}

`kind` est une liste fermée de neuf valeurs (<ErrorRef id="chart.kind" />). Chaque sorte a des sections qu'elle doit contenir et des sections qu'elle ne doit pas contenir.

| `kind` | Ce qu'il installe | Doit avoir | Ne doit pas avoir |
|---|---|---|---|
| `agent` | un agent | `agents` avec exactement une entrée, `proofs.ready` | |
| `team` | plusieurs agents qui travaillent ensemble | `agents` avec deux entrées ou plus, `proofs.ready` | |
| `module` | une capacité autour des agents : skills, commandes, automatisations | `parts`, `proofs.ready` | |
| `package` | un outil autonome qu'un module utilise : une commande ou un serveur MCP | `package`, `proofs.installed` | `agents`, `automations` |
| `skill` | un skill, ou quelques-uns | `skills` | `agents`, `services` |
| `system` | une couche d'Alta OS lui-même | origine `alta` | |
| `runtime` | le runtime sur lequel les agents tournent, et son adaptateur | origine `alta`, `runtime`, une partie `runtime.install`, une vérification `runtime` dans `proofs.installed`, `ready` et `alive` | `agents`, `automations`, `skills` |
| `content` | des données pour une app ou plusieurs, et rien d'autre | une extension au moins | tout ce qui agit sur la machine |
| `bundle` | plusieurs charts publiés, chacun comme sa propre instance, après un seul accord | `requires.charts` avec 2 à 12 entrées | tout contenu propre : agents, parties, valeurs, besoins, capacités (<ErrorRef id="chart.bundle" />) |

Un chart `content` porte tout dans `extensions["<id de l'app>"]`, que l'app documente et vérifie. Ses `parts` valent `[]`, ses `capabilities` valent `[]`, et il n'a ni agents, ni besoins, ni connexions, ni automatisations, ni réparations (<ErrorRef id="chart.data-only" />). Une app qui ne lit pas une extension la laisse de côté et le dit.

Un `bundle` ne porte que la liste de ses membres, et ce qu'il demande, c'est ce qu'ils demandent : [Réunir un service entier en un bundle](/fr/charts/guides/bundle).

## Les règles du dossier

- **Le nom du dossier est égal à `id`.** Les chemins dans le chart sont relatifs et ne sortent jamais du dossier (<ErrorRef id="chart.path" />).
- **Du JSON, sans commentaires.** Tout objet peut porter une chaîne `"$comment"`, qui est ignorée. Une clé que le standard ne connaît pas est refusée (<ErrorRef id="chart.unknown-key" />).
- **Chaque texte existe en anglais et en français** (<ErrorRef id="chart.texts" />).
- **Limites de taille** : `chart.json` 256 Ko, un fichier texte 256 Ko, le chart entier 20 Mo (<ErrorRef id="chart.size" />).

## Support et ressources

`support.platforms` liste les systèmes où le chart tourne (`macos`, `linux`, `windows`), au moins un. `resources` demande des cœurs, de la mémoire, du disque ou un GPU. Ce sont des demandes, pas des limites : le moteur n'isole pas les processus.

La machine du propriétaire est mesurée, jamais devinée. Un chart ou un choix trop gros pour elle est affiché grisé, avec la raison ; une ressource qui n'a pas pu être mesurée n'est jamais refusée.

<!-- example: examples/chart-agent/morning-brief/chart.json#/resources -->
```json [chart.json: resources]
(drawn from the example)
```

<NextSteps :items="[
  { title: 'Valeurs', text: 'Ce que le propriétaire choisit, et comment un chart y fait référence.', link: '/fr/charts/concepts/values', kind: 'concept' },
  { title: 'Empaqueter un agent', text: 'Écrire ces sections pour un agent, depuis un dossier vide.', link: '/fr/charts/guides/agent', kind: 'guide' },
  { title: 'Chaque champ de chart.json', text: 'La référence des champs, générée.', link: '/fr/reference/standards/chart', kind: 'reference' },
]" />
