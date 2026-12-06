---
title: Partage un agent
type: guide
description: "Un chart est personnel tant qu'il ne dit pas \"privacy\": \"shareable\". Ce qui change, ce que alta lint refuse alors, ta liste de mots privés, et alta package --public."
---

# Partage un agent

Chaque agent que tu crées commence à toi seul. `alta chart new` écrit `"privacy": "personal"` dans son `chart.json`, et un chart sans ce champ est personnel aussi. Un chart personnel reste dans un dépôt privé, ses horaires sont masqués quand ils sont exportés, et il n'est jamais empaqueté pour un dépôt public.

Pour partager un agent, tu le dis dans le chart, et Alta vérifie alors qu'il n'y reste rien de toi.

## 1. Dis qu'il est partageable

Dans `chart.json`, à côté de `origin` :

```json [chart.json]
"privacy": "shareable"
```

Les agents, les équipes, les modules, les paquets et les compétences peuvent le dire.

## 2. Vérifie-le

```sh [Terminal]
alta lint my-agent
```

Un chart partageable est lu en entier : chaque texte de `chart.json` et chaque fichier de son dossier (les fichiers de l'agent, ses horaires). `alta lint` refuse :

| Règle | Ce qu'elle a trouvé |
|---|---|
| <ErrorRef id="chart.privacy-secret" /> | quelque chose qui ressemble à un mot de passe ou une clé |
| <ErrorRef id="chart.privacy-token" /> | une longue chaîne en forme de jeton |
| <ErrorRef id="chart.privacy-home-path" /> | un chemin dans ton dossier personnel, comme `/Users/<nom>/notes` : écris `~/notes` |
| <ErrorRef id="chart.privacy-email" /> | une adresse e-mail (`you@example.com` passe) |
| <ErrorRef id="chart.privacy-keyword" /> | un mot de ta liste de mots privés |

Chaque problème nomme le fichier et le champ, jamais le texte trouvé.

## 3. Ta liste de mots privés

Les noms de clients, de projets ou de personnes qui ne doivent jamais quitter ta machine vont dans un fichier local, un par ligne (une expression régulière, sans tenir compte des majuscules ; `#` commence un commentaire) :

```text [~/.config/alta/privacy-keywords.txt]
# jamais dans un chart partagé
acme
project-falcon
```

`alta lint` la lit pour un chart partageable. Tu peux nommer un autre fichier avec `ALTA_PRIVACY_KEYWORDS`. Le fichier reste sur ta machine : il n'est jamais dans un chart.

## 4. Empaquette-le pour un dépôt public

```sh [Terminal]
alta package my-agent --public
```

`--public` refuse un chart personnel et dit pourquoi. Sans lui, `alta package` empaquette n'importe quel chart, pour ton usage à toi.

Ensuite, publie-le comme tout chart : [Publier un chart](/fr/marketplace/publish).

<NextSteps :items="[
  { title: 'Confiance', text: 'Ce qu’un chart peut contenir, et ce qu’il ne fait jamais.', link: '/fr/charts/concepts/trust', kind: 'concept' },
  { title: 'Publier un chart', text: 'Épingler un commit et le lister dans un dépôt.', link: '/fr/marketplace/publish', kind: 'guide' },
]" />
