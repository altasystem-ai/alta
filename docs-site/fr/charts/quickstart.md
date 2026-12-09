---
title: Ton premier chart en 5 minutes
type: tutorial
description: "Crée un Agent Chart, vérifie-le, empaquette-le et lis le plan que son installation affiche. Rien n'est changé sur ta machine."
---

# Ton premier chart en 5 minutes

Tu vas empaqueter un petit agent. À la fin, tu as un dossier, un `alta lint` propre, une archive avec son empreinte, et le plan que le propriétaire voit avant que quoi que ce soit soit installé. Rien n'est changé sur ta machine.

<Prereqs time="5 minutes">

- Node 20 ou plus.
- La commande `alta` : [installer la CLI](/fr/start/install).

</Prereqs>

<Steps>

<Step title="Crée le chart" id="cree-le-chart">

`alta chart new` écrit un dossier : `chart.json`, un README, et les fichiers de l'agent sous `agents/<id>/`.

```sh [Terminal]
alta chart new morning-brief --kind agent
```

<!-- example: docs-site/.generated/chart-quickstart/new.txt -->
```text [Sortie]
(drawn from the CLI)
```

</Step>

<Step title="Lis chart.json" id="lis-le">

<!-- example: docs-site/.generated/chart-quickstart/chart.json -->
```json [morning-brief/chart.json]
(drawn from the CLI)
```

Six choses à remarquer :

- **`needs`** dit que l'agent a besoin d'un esprit. Il ne dit pas lequel : le choix du propriétaire (Claude, ChatGPT, un modèle sur la machine) est repris, et les comptes à connecter viennent avec. Vois [Besoins](/fr/charts/concepts/needs).
- **`agents`** dit ce que l'agent peut faire : lire et envoyer des messages, jamais écrire de fichier ni lancer de programme.
- **`parts`**, ce sont les changements, dans l'ordre. Chacun nomme une action d'une [liste fermée](/fr/reference/standards/executors), et dit comment l'annuler.
- **`"need:mind"`** est une référence à ce besoin. C'est la chaîne entière : un chart n'a pas de templates.
- **`locality`** dit ce dont l'agent a besoin en ligne : `local-first`, parce que l'esprit peut être sur la machine, et l'outil `message` peut aller sur le réseau. Vois [Localité et services en ligne](/fr/charts/concepts/locality).
- **`"privacy": "personal"`** garde l'agent à toi. Pour le partager, mets `"shareable"` : vois [Partage un agent](/fr/charts/guides/share).

</Step>

<Step title="Vérifie-le" id="verifie-le">

`alta lint` applique les mêmes règles que le moteur. Un chart qui passe ici est un chart que le moteur accepte. L'avertissement est normal : la `source` se remplit quand tu [publies depuis git](/fr/marketplace/publish).

```sh [Terminal]
alta lint morning-brief
```

<!-- example: docs-site/.generated/chart-quickstart/lint.txt -->
```text [Sortie]
(drawn from the CLI)
```

Maintenant, casse-le. Dans `chart.json`, remplace `"do": "agent.create"` par `"do": "shell.run"` et relance :

<!-- example: docs-site/.generated/chart-quickstart/lint-broken.txt -->
```text [Sortie]
(drawn from the CLI)
```

Un chart ne peut pas ajouter d'action : il ne peut qu'en nommer une livrée avec Alta OS (<ErrorRef id="chart.part-executor" />). Chaque problème affiche sa règle, la correction et un lien. Remets la ligne.

</Step>

<Step title="Vois ce que fait l'installation" id="vois-le-plan">

`alta template` lit le chart avec les valeurs du propriétaire et affiche ce qu'une installation ferait. Il n'a besoin d'aucun serveur et n'écrit rien.

```sh [Terminal]
alta template morning-brief
```

<!-- example: docs-site/.generated/chart-quickstart/template.txt -->
```text [Sortie]
(drawn from the CLI)
```

</Step>

<Step title="Empaquette-le" id="empaquette-le">

`alta package` vérifie, puis écrit une archive reproductible. L'empreinte de l'arbre est ce qu'un chart publié épingle dans `source.sha256`.

```sh [Terminal]
alta package morning-brief
```

<!-- example: docs-site/.generated/chart-quickstart/package.txt -->
```text [Sortie]
(drawn from the CLI)
```

</Step>

<Step title="Installe-le" id="installe-le">

Sur une machine qui fait tourner Alta OS, `alta install` demande le plan au serveur de cette machine. Sans `--yes`, il l'affiche seulement : les valeurs, les connexions, chaque partie avec la façon de l'annuler, et les preuves. Avec `--yes`, chaque partie tourne comme prévu, dans l'ordre, et rien d'autre.

```sh [Terminal]
alta install morning-brief
```

<!-- example: docs-site/.generated/chart-quickstart/install.txt -->
```text [Sortie]
(drawn from the CLI)
```

Dans une app construite sur Alta OS, ce même plan s'affiche en étapes. La première est le oui de la personne : un niveau de risque calculé d'après ce que le chart demande, avec chaque raison, puis à quel fournisseur chaque besoin est lié, avec « changer », et ce dont le chart a besoin en ligne :

<!-- example: docs-site/.generated/chart-quickstart/consent.fr.txt -->
```text [L'étape d'accord]
(drawn from the CLI)
```

Ensuite, `alta status` montre chaque release de la machine, conforme ou non et qui fonctionne ou non, et `alta uninstall` annule chaque partie dans l'ordre inverse.

</Step>

</Steps>

## Ce que tu as construit

- Un dossier que n'importe qui peut installer, sur un Mac ou sur un serveur sans écran.
- Une installation où chaque changement attend un oui, et où chaque étape est prouvée.

<NextSteps :items="[
  { title: 'Anatomie d’un chart', text: 'Chaque section de chart.json, sur une page.', link: '/fr/charts/concepts/anatomy', kind: 'concept' },
  { title: 'Empaqueter un agent', text: 'Un vrai agent, avec une connexion, un horaire et une réparation.', link: '/fr/charts/guides/agent', kind: 'guide' },
  { title: 'Dire ce que ton chart utilise en ligne', text: 'Déclarer un service, avec lint qui te dit ce qui manque.', link: '/fr/charts/guides/declare-services', kind: 'guide' },
  { title: 'Publier un chart', text: 'Épingler un commit, le lister dans un dépôt de charts.', link: '/fr/marketplace/publish', kind: 'guide' },
]" />
