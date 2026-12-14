---
title: Installer un agent dans un espace
type: guide
description: "Dis si ton chart s'installe dans chaque espace d'une machine ou une fois par machine, donne à ses agents un rôle dans leur espace, et partage une connexion avec les autres charts de l'espace."
---

# Installer un agent dans un espace

Une machine a un ou plusieurs **espaces** : des parties nommées, chacune avec ses instances de charts, ses connexions et son lieu pour parler. Le propriétaire les nomme ; ton chart ne sait jamais à quoi sert un espace. Ton chart dit s'il s'installe une fois dans chaque espace ou une fois par machine, quel rôle ses agents tiennent dans leur espace, et quelles connexions de l'espace il utilise. Le standard est [alta.spaces/0.1](/reference/advanced/specs/alta-spaces-0.1), et le champ est `space` d'[alta.chart/0.1](/reference/advanced/specs/alta-chart-0.1).

## 1. Choisis la portée

Un chart d'agent ou d'équipe s'installe dans un espace par défaut : chaque espace a sa propre instance, avec ses propres valeurs, ses propres connexions et ses propres agents. Tout autre type s'installe une fois par machine. Dis-le quand le défaut ne convient pas :

```json [chart.json : space]
"space": { "scope": "machine" }
```

- Un chart `system`, `runtime`, `package` ou `skill` s'installe toujours une fois par machine.
- Un chart qui liste des `services` ou des `hooks`, ou dont les agents ont droit à la mémoire de la machine (`mcp.gbrain.*`), est de la portée machine par défaut. Avec `"scope": "space"`, `alta lint` le refuse : ce que la mémoire de la machine contient a été écrit par les agents de tous les espaces (`chart.space-cross`).
- Une nouvelle version ne change pas la portée : le propriétaire retire le chart, puis installe le nouveau.

## 2. Donne un rôle à un agent

Un rôle est un mot que ton chart donne à l'un de ses agents dans son espace. `lead` est le seul mot qui a un sens : l'agent qui parle pour l'espace au propriétaire. Tout autre mot est le tien, pour qu'un autre chart puisse compter dessus.

```json [chart.json : space]
"space": { "roles": { "lead": "director" } }
```

Un chart qui a besoin du rôle d'un autre chart du même espace le dit dans `requires`. Il attend, grisé dans le catalogue, qu'un chart de l'espace tienne ce rôle :

```json [chart.json : space]
"space": { "roles": { "marketing": "writer" }, "requires": ["lead"] }
```

Un rôle est tenu par un agent d'un espace au plus, et un agent tient un rôle au plus. Un chart donne quatre rôles au plus, et jamais `member` : chaque agent d'un espace qui n'est pas son lead en est un membre.

## 3. Partage une connexion avec l'espace

Un serveur MCP que ton chart déclare avec `"share": "space"` est enregistré une fois pour tout l'espace, ses secrets demandés une fois :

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

Un autre chart de l'espace l'utilise avec `uses`, et ses agents nomment ses outils comme s'il déclarait le serveur :

```json [chart.json : space]
"space": { "uses": ["mcp:posts"] }
```

Sans chart de l'espace qui le déclare, le chart qui l'utilise attend (`ConnectionMissing`). Seul un chart installé dans un espace partage un serveur.

## 4. Écris des noms que le moteur sait distinguer

Dans un espace autre que `default`, le moteur connaît ton agent sous le nom `<espace>--<id>` : `atelier-nord--writer`. Ton chart écrit toujours ses propres ids ; la machine donne au moteur ses noms. Donc un id d'agent, une clé d'automatisation, un id de serveur MCP, un rôle ou un id de flow ne contient jamais `--` (`chart.name-dash`), et aucun id de serveur MCP ne commence par `alta-`, les noms du serveur propre à la machine pour chaque instance (`chart.mcp-alta`).

Les fichiers d'un agent peuvent dire quel espace ils servent, avec deux marques de rendu : `{{space}}` (son id) et `{{space_title}}` (le nom que le propriétaire lui donne).

```md [agents/director/SOUL.md]
The agent that speaks for {{space_title}} to {{owner_display}}.
```

## 5. Vérifie le chart

```sh [Terminal]
alta lint ./social-posts
```

`alta lint` vérifie le champ `space` (`chart.space`), ce qu'une portée interdit (`chart.space-cross`) et les noms (`chart.name-dash`). Un rôle, un besoin, une utilisation ou un serveur partagé ajouté dans une nouvelle version est redemandé quand le propriétaire met à jour. Les exemples `examples/chart-agent/space-lead` et `examples/chart-agent/social-posts` sont deux charts d'un même espace : un lead qui partage un serveur, et un membre qui a besoin du lead et utilise le serveur.
