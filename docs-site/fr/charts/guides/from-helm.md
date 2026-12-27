---
title: Venir de Helm
type: guide
description: "Lire un Agent Chart avec ce que Helm a appris : chaque fichier, champ et commande de Helm à côté de son équivalent dans alta, et ce qui diffère."
---

# Venir de Helm

À la fin de cette page, ce que Helm a appris se retrouve dans les Agent Charts : chaque fichier, champ et commande est à côté de son équivalent, avec ce qui diffère. Un chart plus les valeurs du propriétaire donne un agent qui tourne ; une release est un chart installé sur une machine, avec ses révisions.

Il n'existe pas de convertisseur pour un chart Helm : un Agent Chart n'a pas de templates. Les trois premières commandes sont le `create`, le `lint` et le `template` de Helm, et ne demandent que Node 20 et la [CLI](/fr/start/install) :

```sh [Terminal]
alta chart new my-agent --kind agent
alta lint my-agent
alta template my-agent
```

`alta lint` finit par `1 checked, 0 errors, 0 warnings`, et `alta template` affiche le plan d'installation. Rien n'est installé.

## Fichiers et champs

| Helm | Agent Chart | Différence |
|---|---|---|
| `Chart.yaml` | `chart.json` | du JSON, un seul fichier |
| `values.yaml` + schéma | `questions` | typées, demandées à l'installation, jamais un secret |
| templates | aucun | une réponse s'utilise par le nom de sa question ; les étapes sont déduites par le moteur |
| `dependencies` | `requires.charts`, dans l'extension du moteur | une seule version installée à la fois |
| hooks, Jobs | les étapes déduites, et `parts` dans l'extension du moteur | chacune planifie, applique, vérifie ; sa carte de plan vient avant son lancement |
| sondes readiness / liveness | les preuves déduites, et `checks` | en lecture seule ; quand une vérification échoue, une réparation de classe `safe` tourne et est signalée, toute autre est demandée |
| les contrôleurs réconcilient | la boucle de garde | ne lance que des réparations d'une liste fermée de sortes ; `alta repairs policy ask` la fait demander avant chacune |
| RBAC | `tools`, `deny` | montrés avant l'installation ; une version qui demande plus redemande |
| requests / limits | `resources` | des demandes seulement |

## Commandes

| Helm | alta | Différence |
|---|---|---|
| `helm create` | `alta chart new` | un squelette par sorte : agent, team, module, skill, content |
| `helm lint` | `alta lint` | les mêmes règles que le moteur |
| `helm package` | `alta package` | affiche l'empreinte à laquelle une version publiée est épinglée |
| `helm template` | `alta template` | affiche le plan d'installation, pas des fichiers rendus |
| `helm install` / `upgrade` / `uninstall` | `alta install` / `alta upgrade` / `alta uninstall` | affiche le plan ; `--yes` le lance |
| `helm list` / `status` | `alta status` | chaque release, comme installée ou non, en marche ou non |
| `helm rollback` / `history` | `alta rollback` / `alta status --history` | revient à une révision gardée sur cette machine ; `alta upgrade` saute une release épinglée avec `alta chart pin` |
| `helm show` | `alta chart inspect` | lit un chart sans l'installer, avec son niveau de risque |
| `helm repo add` / `list` / `update` / `remove` | `alta repo add` / `list` / `update` / `remove` | l'index est vérifié avec la clé publique du dépôt (`--key`) |
| `helm search repo` | `alta search` | lit les index en cache, rien sur le réseau |
| `helm pull` | `alta pull` | vérifie l'archive et l'empreinte contre l'index, puis lance le lint |
| `helm repo index` | `alta repo index`, `alta repo sign` | construit l'index d'un dépôt de charts, puis le signe |
| `helm verify` | `alta verify` | vérifie hors ligne qu'une attestation a signé cette empreinte, et qui l'a signée |

`install`, `upgrade`, `rollback`, `uninstall` et `status` parlent à Alta OS sur la machine : [Installer un chart sur un Mac](/fr/start/first-install). `chart new`, `lint`, `template` et `package` ne demandent pas Alta OS.

## Ce qui diffère

- **Un changement est d'abord un plan.** `alta install`, `upgrade`, `rollback` et `uninstall` affichent le plan ; avec `--yes`, chaque étape tourne dans l'ordre.
- **Une étape est faite quand la machine le prouve**, pas quand un programme se termine : chaque étape qui écrit a une preuve en lecture seule.
- **Les secrets ne passent jamais par le chart.** Une question ne demande jamais un secret ; une clé est tapée à sa propre étape et va au programme qui en a besoin.
- **Rien dans un chart ne tourne comme du code.** Une étape nomme un exécuteur d'une liste fermée qui vit dans le moteur.

Helm est un projet de la Cloud Native Computing Foundation ; Alta OS n'y est pas affilié.

<NextSteps :items="[
  { title: 'Démarrage rapide', text: 'Créer, vérifier et empaqueter un premier chart.', link: '/fr/start/quickstart', kind: 'tutorial' },
  { title: 'Anatomie d’un chart', text: 'Chaque champ, sur une page.', link: '/fr/charts/concepts/anatomy', kind: 'concept' },
  { title: 'En venant de Kubernetes', text: 'Tout le système dans les mots de Kubernetes, et où la comparaison s’arrête.', link: '/fr/start/kubernetes', kind: 'concept' },
]" />
