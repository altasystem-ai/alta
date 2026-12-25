---
title: Un agent qui fait un tableau de bord
type: guide
description: "Laisser un agent d'un chart écrire une page de chiffres que le propriétaire ouvre dans la fenêtre : un fichier HTML et son manifeste, dans le dossier de travail de l'agent."
---

# Un agent qui fait un tableau de bord

À la fin de cette page, un agent du chart écrit un tableau de bord dans son dossier de travail et le réécrit quand ses chiffres changent. Le chart et le manifeste du tableau de bord passent `alta lint`.

Un **tableau de bord** est une page qu'un agent écrit pour montrer ce qu'il suit : des chiffres, un graphique, un tableau. Ce sont deux fichiers dans un dossier nommé `dashboards` : la page, un seul fichier HTML qui n'a besoin de rien d'autre, et un petit manifeste avec son titre. Le serveur du propriétaire liste les tableaux de bord d'un espace et montre chacun dans un cadre fermé : la page ne joint aucune adresse, et rien de la machine n'arrive à la page.

<Prereqs time="15 minutes">

- La commande `alta` : [Installer la CLI](/fr/start/install).
- Un chart d'agent, ici le dossier `reporter` : [Empaqueter un agent](/fr/charts/guides/agent).
- Pour voir le tableau de bord dans la fenêtre : une machine avec Alta OS et le chart installé dans un espace ([Installer un chart sur un Mac](/fr/start/first-install)). Les étapes ci-dessous n'en ont pas besoin.

</Prereqs>

<Steps>

<Step title="Laisser l'agent écrire des fichiers" id="tools">

Un agent fait un tableau de bord avec les outils qu'il a déjà : il écrit deux fichiers. Dans `chart.json`, l'agent a le droit d'écrire dans son dossier de travail, et rien de plus n'est nécessaire :

```json [reporter/chart.json : l'agent]
"permissions": { "tools": { "allow": ["fs.read", "fs.write", "fs.edit"], "deny": ["shell.run", "web.browse", "channel.send"] } }
```

Ces outils ne vont pas sur le réseau. Si rien d'autre dans le chart n'y va, comme dans le squelette de `alta chart new`, écrire `"locality": "local"` : avec `local-first`, `alta lint` répond <ErrorRef id="chart.locality-first" />.

Aucun outil, aucune étape et aucun champ du chart n'est propre aux tableaux de bord.

</Step>

<Step title="Dire à l'agent quoi écrire" id="instructions">

Dans les instructions de l'agent (`agents/<id>/AGENTS.md`), dire quel tableau de bord il tient, où, et quand il le réécrit :

```md [reporter/agents/reporter/AGENTS.md]
When asked for the orders of the week, or when their figures changed:

1. Read the figures in the files it is given.
2. Write the page `dashboards/orders-week.html` in its working folder: one HTML file that needs nothing else.
3. Write its manifest `dashboards/orders-week.json`.
4. To update the dashboard, write both files again with the new figures and the new date.
```

Le nom d'un tableau de bord est le nom de ses deux fichiers : une lettre minuscule, puis des minuscules, des chiffres ou `-`, 40 caractères au plus. Un dossier montre 48 tableaux de bord au plus.

</Step>

<Step title="La page : un fichier, rien à charger" id="page">

La page s'ouvre dans un cadre qui refuse tout ce qu'elle demande au réseau. La page contient donc tout ce qu'elle montre :

| Dans la page | Permis |
|---|---|
| Style et script | en ligne, dans `<style>` et `<script>` |
| Images | SVG en ligne, ou adresses `data:` |
| Une police, un script, une image ou un style à une adresse | ne se charge pas |
| Un formulaire, un lien qui quitte la page, une requête à un serveur | refusé |
| Taille | 512 Ko au plus |

La fenêtre ouvre la page avec la langue qu'elle affiche comme fragment de l'adresse, `#en` ou `#fr`, et l'apparence claire ou sombre du système lui arrive par `prefers-color-scheme`. Une page dans les deux langues n'a besoin d'aucun script :

```html [dashboards/orders-week.html]
<style>
  main { display: none; }
  main:target, body:not(:has(main:target)) main#en { display: block; }
  @media (prefers-color-scheme: dark) { body { background: #0a0a09; color: #f5f1e8; } }
</style>
<main id="en"><h1>Orders of the week</h1> … </main>
<main id="fr"><h1>Commandes de la semaine</h1> … </main>
```

Un script de la page tourne sans accès au serveur, à la fenêtre ni à aucune donnée enregistrée : il peut dessiner et calculer à partir de ce que la page contient, et rien d'autre. Une page ne contient jamais de secret.

</Step>

<Step title="Le manifeste" id="manifest">

```json [dashboards/orders-week.json]
{
  "schema": "alta.dashboard/0.1",
  "title": { "en": "Orders of the week", "fr": "Commandes de la semaine" },
  "updatedAt": "2026-12-21T08:00:00Z"
}
```

- `title` est une ligne de 80 caractères au plus : une chaîne, ou `{ en, fr }`.
- `updatedAt` dit quand les chiffres ont été écrits pour la dernière fois. Sans lui, la date du fichier de la page est affichée.
- `agent` (`"<chart>/<agent>"`) sert à un tableau de bord écrit dans le dossier d'un projet, où plusieurs agents travaillent : il nomme celui qui l'a fait. Dans le dossier de travail d'un agent, le tableau de bord est celui de cet agent.

Un manifeste avec une autre clé, ou un titre trop long, est <ErrorRef id="dashboard.field" />, et le tableau de bord n'est pas listé.

</Step>

<Step title="Vérifier le chart et le manifeste" id="check">

```sh [Terminal]
alta lint reporter dashboards/orders-week.json
```

`alta lint` affiche `ok   reporter (chart)`, `ok   dashboards/orders-week.json (dashboard)`, et une dernière ligne qui commence par `2 checked, 0 errors`.

</Step>

</Steps>

## Ce que voit le propriétaire

La page **Tableaux de bord** de la fenêtre montre les tableaux de bord de l'espace courant en cartes, avec leur agent, leur projet et la date de leur mise à jour. Une carte ouvre le tableau de bord en grand.

Un tableau de bord auquel il manque un de ses deux fichiers, qui est trop gros, ou dont le manifeste ne passe pas, est laissé hors de la liste.

## Sur la machine

- Le serveur lit `dashboards/` directement dans le dossier de travail de chaque agent de l'espace, dans le dossier de chacun de ses projets, et dans le dossier propre de chaque chart qui y a un agent (`~/.local/share/alta/spaces/<espace>/charts/<chart>/`), où une étape de script d'un flow peut en écrire un. Un lien n'est jamais suivi.
- `GET /api/dashboards?space=<id>` les liste. Chaque page est servie à une adresse qui lui est propre, avec une politique qui fait du cadre une origine à part : aucune requête, aucun formulaire, aucune navigation de la fenêtre.
- Un tableau de bord est une donnée que l'agent a écrite, montrée telle quelle. Le serveur n'en exécute rien.

Le chart et le tableau de bord de cette page sont dans le dépôt : [`examples/dashboards`](https://github.com/altasystem-ai/alta/tree/main/examples/dashboards).

<NextSteps :items="[
  { title: 'Installer un agent dans un espace', text: 'Où un agent travaille, et avec qui.', link: '/fr/charts/guides/spaces', kind: 'guide' },
  { title: 'Partager ce que sait un espace', text: 'Ce que les agents d\'un espace lisent et écrivent ensemble.', link: '/fr/charts/guides/space-knowledge', kind: 'guide' },
  { title: 'alta.dashboard/0.1', text: 'Le format : les deux fichiers, la liste, le cadre (en anglais).', link: '/reference/advanced/specs/alta-dashboard-0.1', kind: 'reference' },
]" />
