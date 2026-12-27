---
title: Partager un agent
type: guide
description: "Rendre partageable un chart personnel : le dire dans chart.json, laisser alta lint vérifier qu'il n'y reste rien de personnel, puis l'empaqueter."
---

# Partager un agent

À la fin de cette page, un chart dit `"privacy": "shareable"`, `alta lint` a vérifié qu'il n'y reste rien de personnel, et `alta package --public` a écrit son archive.

Chaque agent commence par n'appartenir qu'à son auteur. Un chart qui n'en dit rien est personnel. Un chart personnel reste dans un dépôt privé, ses horaires sont masqués quand ils sont exportés, et il n'est jamais empaqueté pour un dépôt public.

<Prereqs time="10 minutes">

- Un chart d'agent qui passe `alta lint` : celui du [Démarrage rapide](/fr/start/quickstart), ou un nouveau, créé avec `alta chart new my-agent --kind agent`.

</Prereqs>

<Steps>

<Step title="Dire qu'il est partageable" id="shareable">

Ce qu'une bibliothèque lit d'un chart va dans son extension, `ai.altasystem.store`. L'ajouter à `chart.json` :

```json [chart.json]
"extensions": {
  "ai.altasystem.store": { "privacy": "shareable" }
}
```

Les charts d'agent, d'équipe, de module, de paquet et de skill peuvent le dire. Sur une autre sorte, `alta lint` signale <ErrorRef id="chart.privacy" />.

</Step>

<Step title="Lister les mots privés" id="keywords">

Cette étape est facultative. Les noms de clients, de projets ou de personnes qui ne doivent jamais quitter la machine vont dans un fichier local, un par ligne. Une ligne est une expression régulière, sans tenir compte des majuscules ; `#` commence un commentaire.

```text [~/.config/alta/privacy-keywords.txt]
# jamais dans un chart partagé
acme
project-falcon
```

`alta lint` lit ce fichier pour un chart partageable. Un autre fichier peut être nommé avec `ALTA_PRIVACY_KEYWORDS`. Le fichier reste sur la machine : il n'est jamais dans un chart.

</Step>

<Step title="Le vérifier" id="lint">

```sh [Terminal]
alta lint my-agent
```

Un chart partageable est lu en entier : chaque texte de `chart.json` et chaque fichier texte de son dossier (les fichiers de l'agent, ses horaires). `alta lint` refuse :

| Règle | Ce qu'elle a trouvé | Correction |
|---|---|---|
| <ErrorRef id="chart.privacy-secret" /> | quelque chose qui ressemble à un mot de passe ou à une clé | le retirer : un secret va dans une connexion |
| <ErrorRef id="chart.privacy-token" /> | une longue chaîne en forme de jeton | la retirer |
| <ErrorRef id="chart.privacy-home-path" /> | un chemin dans un dossier personnel, comme `/Users/<nom>/notes` | écrire `~/notes` |
| <ErrorRef id="chart.privacy-email" /> | une adresse e-mail | la retirer, ou écrire `you@example.com` |
| <ErrorRef id="chart.privacy-keyword" /> | un mot de la liste de mots privés | retirer ce qui est personnel |

Chaque problème nomme le fichier et le champ, jamais le texte trouvé. Quand il ne reste rien, la première ligne de la sortie commence par `ok`.

</Step>

<Step title="L'empaqueter pour un dépôt public" id="package">

```sh [Terminal]
alta package my-agent --public
```

La commande vérifie le chart, écrit `my-agent.alta.tar` et affiche le sha256 de l'archive et l'empreinte de l'arbre, celle à laquelle une version publiée est épinglée.

Sur un chart personnel, `--public` n'écrit rien, affiche `not packaged: this chart is personal` avec ce qu'il faut changer, et sort avec le code 1. Sans `--public`, `alta package` empaquette n'importe quel chart, pour un usage personnel.

</Step>

</Steps>

Le publier ensuite comme tout chart : [Publier un chart](/fr/marketplace/publish).

<NextSteps :items="[
  { title: 'Publier un chart', text: 'Épingler un commit et le lister dans un dépôt.', link: '/fr/marketplace/publish', kind: 'guide' },
  { title: 'Confiance', text: 'Ce qu’un chart peut contenir, et ce qu’il ne fait jamais.', link: '/fr/charts/concepts/trust', kind: 'concept' },
  { title: 'alta package', text: 'Ses options et sa sortie.', link: '/fr/reference/cli/package', kind: 'reference' },
]" />
