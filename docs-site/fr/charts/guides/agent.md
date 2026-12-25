---
title: Empaqueter un agent
type: guide
description: "Faire du squelette d'alta chart new un chart d'agent complet : ses instructions, ses outils, un canal, deux questions, un horaire quotidien et une vérification."
---

# Empaqueter un agent

À la fin de cette page, le squelette qu'écrit `alta chart new` est un chart d'agent complet : un point du matin qui écrit à son propriétaire chaque jour, à l'heure qu'il choisit, sur le canal qu'il a choisi. `alta lint` l'accepte et `alta template` affiche son plan d'installation.

<Prereqs time="10 minutes">

- Le [Démarrage rapide](/fr/start/quickstart) : `alta chart new`, `alta lint` et `alta template`.
- Pour la dernière étape seulement, Alta OS qui tourne sur la machine : [Installer un chart sur un Mac](/fr/start/first-install).

</Prereqs>

<Steps>

<Step title="Partir du squelette" id="skeleton">

```sh [Terminal]
alta chart new morning-brief --kind agent
```

La commande écrit un dossier avec deux fichiers qui comptent : `chart.json`, et `AGENTS.md`, ce qui est dit à l'agent. Passer cette étape si le dossier du démarrage rapide est toujours là.

</Step>

<Step title="Dire qui est l'agent" id="instructions">

Remplacer le texte de `AGENTS.md` :

```md [morning-brief/AGENTS.md]
You are Brief. You write one short message a day, never more than ten lines.
You say where each piece of news comes from. When a site does not answer, you say so and go on.
You answer in {{language}}.
```

`{{language}}` devient la langue du propriétaire. Les autres marques sont `{{owner}}`, `{{timezone}}` et `{{answers.<question>}}`.

</Step>

<Step title="Lui donner des outils" id="agent">

Un agent peut lire ses propres fichiers et utiliser ses plugins. Tout le reste est listé dans `tools`. Celui-ci cherche sur le web :

```json [chart.json : agent]
"agent": {
  "instructions": "AGENTS.md",
  "tools": ["web.search", "web.fetch"]
}
```

Les noms forment une [liste fermée (en anglais)](/reference/advanced/specs/alta-chart-0.2#tools), la même sur chaque runtime. Pour les outils d'un serveur MCP : [Donner des outils MCP à un agent](/fr/charts/guides/mcp-servers).

</Step>

<Step title="Dire ce dont il a besoin" id="needs">

Pour écrire à son propriétaire, l'agent a besoin d'un canal qui peut écrire en premier (`push`) :

```json [chart.json : needs]
"needs": {
  "channel": { "features": ["push"] }
}
```

Le chart ne nomme ni Telegram ni un modèle : les choix du propriétaire sont repris, et le moteur ajoute les connexions. Voir [Besoins](/fr/charts/concepts/needs).

</Step>

<Step title="Demander au propriétaire" id="values">

Deux questions. L'heure a un `default` : elle est montrée avec « changer » et n'est pas demandée ; la ville est demandée.

```json [chart.json : questions]
"questions": {
  "hour": {
    "ask": { "en": "At what time?", "fr": "À quelle heure ?" },
    "type": "time",
    "default": "07:30"
  },
  "city": {
    "ask": { "en": "The weather of which city?", "fr": "La météo de quelle ville ?" },
    "type": "text"
  }
}
```

Une question porte ce qui est propre au chart. Elle ne demande jamais un mot de passe, et ne choisit jamais un fournisseur. Voir [Questions](/fr/charts/concepts/values).

</Step>

<Step title="Le planifier" id="schedule">

Chaque jour à l'heure du propriétaire, l'agent reçoit le prompt. Dans `chart.json` une réponse s'écrit `"$hour"`, la chaîne entière ; dans un texte que l'agent lit, elle s'écrit `{{answers.city}}`.

```json [chart.json : automations]
"automations": {
  "morning": {
    "title": { "en": "Morning brief", "fr": "Point du matin" },
    "schedule": { "daily": "$hour" },
    "prompt": "Write today's brief: the weather in {{answers.city}}, then the three main news. Send it on the channel."
  }
}
```

Chaque exécution est une conversation nouvelle, et rien n'est envoyé tout seul : le prompt dit « Send it on the channel ». Pour aller plus loin : [Planifier un agent](/fr/charts/guides/automations).

</Step>

<Step title="Dire quand il est en retard" id="proofs">

Le moteur vérifie déjà que l'agent est là, que l'automatisation est allumée et qu'elle a tourné à l'heure, et remet ce qui disparaît. Une vérification en dit plus, ici qu'un point en retard d'une heure est déjà un problème :

```json [chart.json : checks]
"checks": {
  "went-out": {
    "title": { "en": "The morning brief went out", "fr": "Le point du matin est parti" },
    "automation": "morning",
    "late": "1h"
  }
}
```

</Step>

<Step title="Le vérifier et lire le plan" id="lint">

```sh [Terminal]
alta lint morning-brief
```

La première ligne commence par `ok` et la dernière dit `1 checked, 0 errors, 0 warnings`.

Afficher ensuite le plan d'installation avec les réponses d'un propriétaire :

```sh [Terminal]
echo '{ "hour": "06:45", "city": "Lyon" }' > values.json
alta template morning-brief --values values.json --bind mind=local
```

`--bind` choisit un fournisseur pour un besoin, comme le « changer » du propriétaire. Le plan montre les réponses sous `values`, et sous `parts` les étapes que le moteur a déduites : `agent-morning-brief`, puis `auto-morning`, chacune avec son annulation. Rien n'est installé.

</Step>

<Step title="L'installer" id="install">

Avec Alta OS qui tourne sur la machine :

```sh [Terminal]
alta install ./morning-brief --values values.json
```

Le `./` compte : `morning-brief` seul est lu comme le nom d'un chart du catalogue, pas comme ce dossier. `alta install` affiche le plan ; avec `--yes`, chaque étape tourne dans l'ordre et sa preuve est montrée. `alta status morning-brief` lit ensuite l'état de la release.

Une connexion qui demande un code, comme l'appairage avec une messagerie, arrête la commande : la terminer dans l'app, puis lancer le reste avec `alta upgrade morning-brief --yes`, qui garde les parties déjà en place.

</Step>

</Steps>

## Si alta lint refuse le chart

Chaque problème nomme le champ, dit ce qui n'y va pas et comment le corriger.

| Ce qu'il dit | Correction |
|---|---|
| `there is no field …` (<ErrorRef id="chart.core" />) | corriger le nom : le message liste les champs de cet endroit |
| un fichier absent (<ErrorRef id="chart.core" />) | écrire le fichier, ou corriger son chemin depuis le dossier du chart |
| `… is not a question of this chart` (<ErrorRef id="chart.core" />) | ajouter la question, ou corriger la marque |

Les autres erreurs courantes, avant et après : [Dépannage](/fr/troubleshooting).

<NextSteps :items="[
  { title: 'Empaqueter une compétence', text: 'Un savoir-faire que l\'agent ouvre quand une tâche l\'appelle.', link: '/fr/charts/guides/skill', kind: 'guide' },
  { title: 'Publier un chart', text: 'Épingler un commit et le lister dans un dépôt.', link: '/fr/marketplace/publish', kind: 'guide' },
  { title: 'Anatomie d\'un chart', text: 'Chaque champ, sur une seule page.', link: '/fr/charts/concepts/anatomy', kind: 'concept' },
]" />
