---
title: Si tu viens de Helm
type: guide
description: "Les Agent Charts reprennent l'idée de Helm, un paquet plus tes valeurs donne un système qui tourne, pour des agents sur la machine d'une personne. Les mêmes idées, côte à côte, et les différences."
---

# Si tu viens de Helm

Helm est un projet de la Cloud Native Computing Foundation ; Alta OS n'y est pas affilié.

Si tu connais Helm, tu connais déjà l'essentiel. Un chart plus les valeurs du propriétaire donne un agent qui tourne ; une release est un chart installé sur une machine, avec ses révisions.

| Helm | Agent Chart | Différence |
|---|---|---|
| `Chart.yaml` | `chart.json` | du JSON, un seul fichier |
| `values.yaml` + schéma | `values` | typées, demandées à l'installation, jamais un secret |
| templates | aucun | les valeurs sont référencées par nom ; la logique vit dans la liste fermée des actions |
| `dependencies` | `requires.charts` | une seule version installée à la fois |
| hooks, Jobs | `parts` | chacune planifie, applique, vérifie ; l'application attend un oui |
| sondes readiness / liveness | `proofs.ready` / `proofs.alive` | en lecture seule ; une `alive` qui échoue demande, ou lance une réparation que le propriétaire a autorisée |
| les contrôleurs réconcilient | la boucle de garde | seulement les réparations autorisées, une par une |
| RBAC | `capabilities`, `permissions` | montrées avant l'installation ; une version qui demande plus redemande |
| `helm create` | `alta chart new` | |
| `helm lint` | `alta lint` | les mêmes règles que le moteur |
| `helm package` | `alta package` | affiche l'empreinte qu'un chart publié épingle |
| `helm template` | `alta template` | |
| `helm install` / `upgrade` / `uninstall` | `alta install` / `alta upgrade` / `alta uninstall` | affiche le plan ; `--yes` le lance |
| `helm list` / `status` | `alta status` | |
| `helm repo add` / `list` / `update` / `search` | `alta repo add` / `list` / `update`, `alta search` | l'index est vérifié avec la clé publique du dépôt (`--key`) |
| `helm pull` | `alta pull` | vérifie l'archive et l'empreinte contre l'index, puis lance le lint |
| `helm rollback` / `history` | `alta rollback` / `alta status --history` | revient à une révision gardée sur cette machine ; une release épinglée (`alta chart pin`) ne change jamais |
| `helm show` | `alta chart inspect` | lit un chart sans l'installer, avec son niveau de risque |
| requests / limits | `resources` | des demandes seulement |

## Ce qui est nouveau

- **Rien ne tourne tout seul.** Chaque changement montre d'abord son plan, et ne tourne qu'après le oui du propriétaire.
- **Une étape est faite quand la machine le prouve**, pas quand un programme se termine.
- **Les secrets ne passent jamais par le chart.** Ils vont de la page du propriétaire au programme qui en a besoin.

<NextSteps :items="[
  { title: 'Ton premier chart en 5 minutes', text: 'Créer, vérifier, empaqueter, installer.', link: '/fr/charts/quickstart', kind: 'guide' },
  { title: 'Anatomie d’un chart', text: 'Chaque section, sur une page.', link: '/fr/charts/concepts/anatomy', kind: 'concept' },
  { title: 'Si tu connais Kubernetes', text: 'Tout le système dans les mots de Kubernetes, et où la comparaison s’arrête.', link: '/fr/start/kubernetes', kind: 'concept' },
]" />
