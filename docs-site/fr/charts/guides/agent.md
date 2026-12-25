---
title: Empaqueter un agent
type: guide
description: "Faire du squelette de alta chart new un chart d'agent complet : besoins, valeur, agent, horaire quotidien, deux parties, preuves et réparation."
---

# Empaqueter un agent

À la fin de cette page, le squelette qu'écrit `alta chart new` est un chart d'agent complet : un point du matin qui écrit à son propriétaire chaque jour, à l'heure qu'il choisit, sur le canal qu'il a choisi. `alta lint` le valide et `alta template` affiche son plan d'installation.

<Prereqs time="20 minutes">

- Le [Démarrage rapide](/fr/start/quickstart) : `alta chart new`, `alta lint` et `alta template`.
- Pour la dernière étape seulement, Alta OS en marche sur la machine : [Installer un chart sur un Mac](/fr/start/first-install).

</Prereqs>

<Steps>

<Step title="Partir du squelette" id="skeleton">

```sh [Terminal]
alta chart new morning-brief --kind agent
```

La commande écrit `morning-brief/` avec un agent, un besoin (un esprit) et une partie. Étape à sauter si le dossier du Démarrage rapide est toujours là.

Le chart terminé est dans le dépôt, sous `examples/chart-agent/morning-brief` : chaque bloc de `chart.json` ci-dessous en est tiré. Son dossier contient :

```text
morning-brief/
  chart.json                            ce qu'il est, demande, fait
  README.md                             ce que le propriétaire lit en premier
  agents/brief/SOUL.md                  qui est l'agent
  agents/brief/IDENTITY.md              son nom et sa voix
  agents/brief/AGENTS.md                ce qu'il fait
  automations/morning-brief.message.md  sa consigne du matin
```

</Step>

<Step title="Dire ce dont il a besoin" id="needs">

Remplacer `needs` dans `chart.json` : un esprit pour penser, un canal qui peut écrire en premier (`push`), et un navigateur facultatif connecté à la boîte mail.

<!-- example: examples/chart-agent/morning-brief/chart.json#/needs -->
```json [chart.json: needs]
(drawn from the example)
```

Le chart ne nomme ni Claude ni Telegram : les choix du propriétaire sont repris, et le moteur ajoute les connexions du fournisseur lié à chaque besoin. Voir [Besoins](/fr/charts/concepts/needs).

Un canal qui doit écrire en premier ne peut être lié qu'à un fournisseur en ligne. Changer `"locality": "local-first"` en `"locality": "cloud"`, sans quoi `alta lint` refuse le chart (<ErrorRef id="chart.locality-floor" />).

</Step>

<Step title="Ajouter le choix du propriétaire" id="values">

Ajouter `values` : le propriétaire choisit une heure, demandée une fois, à l'installation.

<!-- example: examples/chart-agent/morning-brief/chart.json#/values -->
```json [chart.json: values]
(drawn from the example)
```

`pattern` refuse une réponse qui n'est pas de la forme `HH:MM`. Une valeur porte ce qui est propre au chart ; elle ne choisit jamais un fournisseur, ce qui est un besoin. Voir [Valeurs](/fr/charts/concepts/values).

</Step>

<Step title="Décrire l'agent" id="agent">

Remplacer `agents`. `"need:mind"` donne à l'agent l'esprit lié à ce besoin, `"need:channel"` son canal. `allow` est la liste entière de ses outils, et `deny` l'emporte toujours.

<!-- example: examples/chart-agent/morning-brief/chart.json#/agents -->
```json [chart.json: agents]
(drawn from the example)
```

L'id de l'agent est maintenant `brief` : ses fichiers vont dans `agents/brief/`. Déplacer le dossier et écrire le troisième fichier que liste le chart :

```sh [Terminal]
mv morning-brief/agents/morning-brief morning-brief/agents/brief
echo "Name: Brief. Role: the morning note." > morning-brief/agents/brief/IDENTITY.md
```

`wake` nomme l'automatisation de l'étape suivante : tant qu'elle n'existe pas, `alta lint` signale <ErrorRef id="chart.agent" />.

</Step>

<Step title="Lui donner un horaire" id="schedule">

Ajouter `automations`. Chaque jour, à l'heure du propriétaire, l'agent reçoit le message d'un fichier du chart. `"$hour"` est la valeur, écrite comme la chaîne entière.

<!-- example: examples/chart-agent/morning-brief/chart.json#/automations -->
```json [chart.json: automations]
(drawn from the example)
```

Écrire le fichier de message que nomme l'automatisation :

```sh [Terminal]
mkdir morning-brief/automations
echo "Write today's morning brief and send it." > morning-brief/automations/morning-brief.message.md
```

`"spends": "model"` dit qu'un lancement peut coûter un appel à un modèle. Une automatisation est créée éteinte : une partie l'allume.

</Step>

<Step title="Lister les parties, dans l'ordre" id="parts">

Remplacer `parts`. Chaque partie nomme un exécuteur de la [liste fermée](/fr/reference/standards/executors), ce qu'elle attend, comment elle s'annule, et la vérification en lecture seule qui la prouve.

<!-- example: examples/chart-agent/morning-brief/chart.json#/parts -->
```json [chart.json: parts]
(drawn from the example)
```

`agent` attend que l'esprit et le canal soient connectés ; `schedule` attend `agent`. `"undo": "archive"` déplace l'agent dans l'archive, et `"undo": "auto"` éteint l'automatisation. Voir [Parties](/fr/charts/concepts/parts).

</Step>

<Step title="Le prouver, et proposer une réparation" id="proofs">

Remplacer `proofs`. `ready` tient quand le canal marche et que l'horaire est allumé : `{ "type": "need", "id": "channel" }` est la preuve du fournisseur lié, quel qu'il soit. `alive` vérifie toutes les heures que le point est parti dans les 26 dernières heures.

<!-- example: examples/chart-agent/morning-brief/chart.json#/proofs -->
```json [chart.json: proofs]
(drawn from the example)
```

La preuve `alive` nomme une réparation, `rerun`. La déclarer dans `repairs` :

<!-- example: examples/chart-agent/morning-brief/chart.json#/repairs -->
```json [chart.json: repairs]
(drawn from the example)
```

Relancer une automatisation demande la capacité `ask` : écrire `"capabilities": ["ask", "install"]`. Comment une réparation est lancée ou demandée : [Déclarer les réparations](/fr/charts/guides/repairs).

</Step>

<Step title="Le vérifier et lire le plan" id="lint">

```sh [Terminal]
alta lint morning-brief
```

La première ligne commence par `ok` et la dernière dit `1 checked, 0 errors, 1 warning`. L'avertissement est la `source` provisoire, remplie à la [publication](/fr/marketplace/publish).

Afficher ensuite le plan d'installation avec les réponses d'un propriétaire :

```sh [Terminal]
echo '{ "hour": "06:45" }' > values.json
alta template morning-brief --values values.json --bind mind=local
```

`--bind` choisit un fournisseur pour un besoin, comme le « changer » du propriétaire. Le plan montre `hour = "06:45"` sous `values`, les parties `agent` et `schedule` avec leur annulation, et `Run morning-brief again` sous `Always asked`. Rien n'est installé.

</Step>

<Step title="L'installer" id="install">

Avec Alta OS en marche sur la machine :

```sh [Terminal]
alta install ./morning-brief --values values.json
```

Le `./` compte : un `morning-brief` seul est lu comme l'id d'un chart du catalogue, pas comme ce dossier. `alta install` affiche le plan ; avec `--yes`, chaque partie tourne dans l'ordre et ses preuves sont montrées. `alta status morning-brief` lit ensuite l'état de la release.

Une connexion qui demande un code, comme l'appairage avec une messagerie, arrête la commande : la terminer dans l'app, puis lancer le reste avec `alta upgrade morning-brief --yes`, qui garde les parties déjà en place.

</Step>

</Steps>

## Si alta lint refuse le chart

`alta lint morning-brief --json` donne le message complet du validateur pour chaque problème, avec le champ concerné.

| Règle | Cause sur cette page | Correction |
|---|---|---|
| <ErrorRef id="chart.locality-floor" /> | `locality` dit encore `local-first` | `"locality": "cloud"` |
| <ErrorRef id="chart.agent" /> | un fichier de `files` n'est pas dans `agents/brief/`, ou `wake` nomme une automatisation pas encore déclarée | déplacer le dossier, écrire `IDENTITY.md`, ajouter `automations` |
| <ErrorRef id="chart.automation" /> | `automations/morning-brief.message.md` manque | écrire le fichier |
| <ErrorRef id="repair.proof" /> | la preuve `alive` nomme `rerun` et `repairs` manque | ajouter `repairs` |
| <ErrorRef id="chart.capabilities" /> | `capabilities` n'a pas `ask` | `"capabilities": ["ask", "install"]` |

<NextSteps :items="[
  { title: 'Déclarer les réparations', text: 'Ce qui est réparé sans demander, et ce qui est toujours demandé.', link: '/fr/charts/guides/repairs', kind: 'guide' },
  { title: 'Publier un chart', text: 'Épingler un commit et le lister dans un dépôt.', link: '/fr/marketplace/publish', kind: 'guide' },
  { title: 'Anatomie d’un chart', text: 'Chaque section, sur une page.', link: '/fr/charts/concepts/anatomy', kind: 'concept' },
]" />
