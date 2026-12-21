---
title: Installer un agent dans un espace
type: guide
description: "Choisir si un chart s'installe dans chaque espace ou une fois par machine, donner un rôle à ses agents, et partager une connexion avec les charts de l'espace."
---

# Installer un agent dans un espace

À la fin de cette page, le chart dit où il s'installe sur une machine qui a plusieurs espaces : une fois dans chaque espace ou une fois par machine, avec le rôle que tiennent ses agents et les connexions de l'espace qu'il utilise. `alta lint` vérifie chaque champ de cette page, sans Alta OS sur la machine.

Une machine a un ou plusieurs **espaces** : des parties nommées, chacune avec ses instances de charts, ses connexions et son lieu pour parler. Le propriétaire les nomme ; le chart ne sait jamais à quoi sert un espace.

<Prereqs time="15 minutes">

- La commande `alta` : [Installer la CLI](/fr/start/install).
- Un chart d'agent : celui du [Démarrage rapide](/fr/start/quickstart), ou un nouveau, créé avec la première commande ci-dessous.

</Prereqs>

```sh [Terminal]
alta chart new social-posts --kind agent
alta lint social-posts
```

<Steps>

<Step title="Choisir la portée" id="scope">

Un chart d'agent ou d'équipe s'installe dans un espace par défaut : chaque espace a sa propre instance, avec ses propres valeurs, ses propres connexions et ses propres agents. Toute autre sorte de chart s'installe une fois par machine. Écrire le champ quand le défaut ne convient pas :

```json [chart.json : space]
"space": { "scope": "machine" }
```

- Un chart `system`, `runtime`, `package` ou `skill` s'installe toujours une fois par machine, comme un chart qui liste des `services` ou des `hooks` : avec `"scope": "space"`, `alta lint` signale <ErrorRef id="chart.space" />.
- Un chart dont les agents ont droit à la mémoire de la machine (`mcp.gbrain.*`) est de la portée machine par défaut. Avec `"scope": "space"`, il est refusé, parce que ce que la mémoire de la machine contient a été écrit par les agents de tous les espaces : <ErrorRef id="chart.space-cross" />.
- Un chart `module` ou `content` peut aussi dire `"scope": "project"` : il s'installe une fois par projet d'un espace, et ne déclare aucun agent. Il peut déclarer des automatisations : chacune nomme un rôle de l'espace comme agent (`"agent": "role:lead"`, avec `lead` dans `requires`), et une partie `automation.enable` la crée dans le projet. L'exemple `examples/chart-module/project-review` en est un ; sinon, `alta lint` signale <ErrorRef id="chart.project-scope" />.
- Une nouvelle version ne change pas la portée : le propriétaire retire le chart, puis installe le nouveau.

</Step>

<Step title="Donner un rôle à un agent" id="role">

Un rôle est un mot que le chart donne à l'un de ses agents dans son espace. `lead` est le seul mot qui a un sens : l'agent responsable, qui parle pour l'espace au propriétaire. Tout autre mot appartient à l'auteur, pour qu'un autre chart puisse compter dessus. La valeur est l'id d'un agent du chart, ici `director` :

```json [chart.json : space]
"space": { "roles": { "lead": "director" } }
```

Un chart qui a besoin du rôle d'un autre chart du même espace le dit dans `requires`. Il attend, grisé dans le catalogue, qu'un chart de l'espace tienne ce rôle :

```json [chart.json : space]
"space": { "roles": { "marketing": "writer" }, "requires": ["lead"] }
```

Un rôle est tenu par un agent d'un espace au plus, et un agent tient un rôle au plus. `alta lint` signale <ErrorRef id="chart.space" /> pour plus de quatre rôles, pour le rôle `member` (chaque agent d'un espace qui n'est pas son responsable en est un membre), pour un rôle donné à un agent que le chart n'a pas, ou pour un rôle listé dans `requires` que le chart donne lui-même.

Deux choses à savoir avant de choisir `lead` :

- Dans l'espace `default`, l'agent principal de la machine peut déjà tenir `lead`. Un chart qui donne `lead` à l'un de ses agents y est alors refusé (`RoleTaken`), sauf s'il ajoute `"main": "lead"` : dans cet espace, son agent est l'agent principal.
- Un agent qui a un autre rôle et peut écrire au propriétaire (`channel.send`) reçoit l'avertissement <ErrorRef id="chart.owner-channel" />. Le responsable parle au propriétaire ; un membre demande par une étape de flow faite par une personne.

</Step>

<Step title="Partager une connexion avec l'espace" id="share">

Un serveur MCP que le chart déclare avec `"share": "space"` est enregistré une fois pour tout l'espace, ses secrets demandés une fois :

```json [chart.json : mcp]
"posts": {
  "title": { "en": "The posts calendar of the space", "fr": "Le calendrier des publications de l'espace" },
  "from": { "url": "https://mcp.example.com/posts" },
  "headers": { "Authorization": "Bearer secret:key" },
  "secrets": { "key": { "label": { "en": "Key of the posts calendar", "fr": "Clé du calendrier des publications" } } },
  "tools": ["list_posts", "plan_post"],
  "share": "space"
}
```

Un serveur joint à une adresse est un service en ligne. Le déclarer dans `external.services` et écrire `"locality": "cloud"`, comme le montre [Déclarer les services en ligne](/fr/charts/guides/declare-services) : sans cela, `alta lint` signale <ErrorRef id="external.undeclared" /> et <ErrorRef id="chart.locality-floor" />.

Un autre chart de l'espace utilise le serveur avec `uses`, et ses agents nomment ses outils (`mcp.posts.list_posts`) comme s'il déclarait le serveur :

```json [chart.json : space]
"space": { "uses": ["mcp:posts"] }
```

Sans chart de l'espace qui le déclare, le chart qui l'utilise attend (`ConnectionMissing`). Seul un chart installé dans un espace partage un serveur : `share` dans un chart de la portée machine est refusé avec <ErrorRef id="chart.space-cross" />.

</Step>

<Step title="Écrire des noms que le runtime sait distinguer" id="names">

Dans un espace autre que `default`, le runtime connaît l'agent sous le nom `<espace>--<id>` : `atelier-nord--writer`. Le chart écrit toujours ses propres ids ; la machine donne au runtime ses noms. Deux règles en découlent :

- Un id d'agent, une clé d'automatisation, un id de serveur MCP, un rôle ou un id de flow ne contient jamais `--` : <ErrorRef id="chart.name-dash" />.
- Aucun id de serveur MCP ne commence par `alta-`, les noms du serveur propre à la machine pour chaque instance : <ErrorRef id="chart.mcp-alta" />.

Les fichiers d'un agent peuvent dire quel espace ils servent, avec deux marques de rendu : `{{space}}` (son id) et `{{space_title}}` (le nom que le propriétaire lui donne).

```md [agents/director/SOUL.md]
The agent that speaks for {{space_title}} to {{owner_display}}.
```

</Step>

<Step title="Vérifier le chart" id="check">

```sh [Terminal]
alta lint social-posts
```

La première ligne dit `ok   social-posts (chart)` et la dernière compte `0 errors`. Un chart créé avec `alta chart new` garde un avertissement, `chart.source-placeholder`, tant que sa `source` n'est pas remplie. Sur une erreur, la ligne nomme le champ et la règle, et la [page des erreurs](/fr/reference/errors) donne la correction.

</Step>

</Steps>

Un rôle, un besoin, une utilisation ou un serveur partagé ajouté dans une nouvelle version est redemandé quand le propriétaire met à jour.

Le dépôt contient deux charts d'un même espace : [`space-lead`](https://github.com/altasystem-ai/alta/tree/main/examples/chart-agent/space-lead), un responsable qui partage un serveur, et [`social-posts`](https://github.com/altasystem-ai/alta/tree/main/examples/chart-agent/social-posts), un membre qui a besoin du responsable et utilise le serveur.

<NextSteps :items="[
  { title: 'Partager ce que sait un espace', text: 'Des blocs de savoir que les charts d\'un espace lisent et écrivent.', link: '/fr/charts/guides/space-knowledge', kind: 'guide' },
  { title: 'Des agents qui se parlent', text: 'Des échanges entre les agents d\'un espace, par rôle.', link: '/fr/charts/guides/agent-threads', kind: 'guide' },
  { title: 'alta.spaces/0.1', text: 'Le standard : espaces, instances, rôles et refus (en anglais).', link: '/reference/advanced/specs/alta-spaces-0.1', kind: 'reference' },
]" />
