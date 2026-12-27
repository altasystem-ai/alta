---
title: Déclarer les réparations
type: guide
description: "Ce que le moteur répare tout seul, comment surveiller un fichier ou un serveur du chart, et lire ce qui est réparé sans demander ou toujours demandé."
---

# Déclarer les réparations

À la fin de cette page, un chart surveille un fichier et un serveur à lui, a une réparation pour le serveur, et `alta template` montre quelles réparations la machine du propriétaire lance sans demander et lesquelles elle demande toujours.

Une réparation est une correction d'une liste fermée, essayée quand une preuve `alive` échoue. Sur la machine du propriétaire, la garde lance toute seule ce qui est sûr, puis le signale. Tout le reste est demandé.

<Prereqs time="10 minutes">

- Un chart avec un agent, qui passe `alta lint`. Cette page utilise le chart `morning-brief` du guide [Empaqueter un agent](/fr/charts/guides/agent).
- [Les preuves](/fr/charts/concepts/proofs) : ce à quoi répondent `installed`, `ready` et `alive`.

</Prereqs>

<Steps>

<Step title="Voir ce qui est déjà réparé" id="already">

Un agent, une automatisation, un serveur MCP ou un besoin est vérifié et réparé sans rien écrire. La fin du plan dit comment :

```sh [Terminal]
alta template morning-brief --values values.json
```

Cette page sert à ce que le moteur ne peut pas deviner : un fichier que l'agent doit garder, un serveur que le chart apporte.

</Step>

<Step title="Surveiller un fichier" id="file">

Une vérification du format court regarde un fichier, une adresse de la machine ou le retard d'une automatisation. `run` nomme l'automatisation qui peut arranger les choses :

```json [chart.json : checks]
"checks": {
  "archive": {
    "title": { "en": "The archive of the briefs is there", "fr": "L'archive des points est là" },
    "file": "~/Briefs/index.md",
    "run": "morning"
  }
}
```

Lancer une automatisation peut coûter un appel à un modèle : c'est proposé au propriétaire, jamais fait seul.

</Step>

<Step title="Dire comment savoir qu'un serveur marche encore" id="alive">

Le reste va dans l'extension du moteur. Un chart qui apporte un serveur le déclare dans `services`, avec une preuve `alive` qui le lit toutes les cinq minutes :

```json [chart.json : extensions → ai.altasystem.engine]
"services": [
  { "id": "notes", "label": { "macos": "com.example.notes", "linux": "notes" }, "port": 8123 }
],
"proofs": {
  "alive": [
    {
      "id": "notes-up",
      "title": { "en": "The notes server answers", "fr": "Le serveur de notes répond" },
      "check": { "type": "service", "id": "notes" },
      "every": "5m",
      "repair": ["restart-notes"],
      "part": "agent-morning-brief"
    }
  ]
}
```

| Champ | Ce qu'il dit |
|---|---|
| `check` | une [vérification](/fr/reference/standards/checks) en lecture seule, qui ne coûte rien : aucun appel à un modèle, aucun réseau au-delà de la machine |
| `every` | tous les combien la preuve est lue : `5m` au moins, `15m` par défaut |
| `repair` | les ids des réparations à essayer, dans l'ordre |
| `part` | l'étape que la preuve surveille : une panne que rien ne répare la propose de nouveau. Les étapes que le moteur déduit sont `agent-<agent>`, `auto-<automatisation>` et `mcp-<serveur>` |
| `title` | ce que la preuve prouve |

Ajouter `"requires": ["ai.altasystem.engine"]` à la racine de `chart.json`, puis :

```sh [Terminal]
alta lint morning-brief
```

La première ligne commence par `FAIL` : <ErrorRef id="repair.proof" />, avec le détail `restart-notes is not a repair of this chart`. L'étape suivante la déclare.

</Step>

<Step title="Déclarer la réparation" id="repair">

À côté de `proofs`, ajouter `repairs`, avec l'id que nomme la preuve :

```json [chart.json : extensions → ai.altasystem.engine]
"repairs": [
  { "id": "restart-notes", "kind": "service.restart", "args": { "id": "notes" } }
]
```

`kind` vient d'une [liste fermée](/fr/charts/concepts/repairs#les-sortes). `args` ne nomme que ce que le chart déclare, ici son service, en valeurs littérales : jamais une réponse, jamais un secret. Ajouter un `title` quand les mots de la sorte ne suffisent pas.

`alta lint morning-brief` commence maintenant par `ok` et compte `0 errors`.

</Step>

<Step title="Lire ce que voit le propriétaire" id="owner">

L'étape d'accord dit en un bloc ce que le chart répare tout seul et ce qui est toujours demandé. `alta template` affiche le même bloc à la fin du plan, en anglais, et n'installe rien :

```text [alta template]
repairs (policy auto, the default):
  Fixed without asking, and reported:
  - Restart Notes
  Always asked:
  - Run morning-brief-morning again: it may cost money.
  - Sign in to Claude again: a person must act.
  - Reconnect Telegram: a person must act.
  - Pair Telegram again: a person must act.
```

Les trois dernières lignes viennent des fournisseurs liés aux besoins, ici Claude et Telegram, et changent avec eux : un chart ne les écrit pas.

`alta template --json` donne chaque réparation avec sa `class`, `alone` (elle tourne toute seule) et `asked` (pourquoi non).

</Step>

</Steps>

## Quelles réparations tournent sans demander {#classes}

Chaque sorte a une classe, fixée dans le moteur. Un chart ne peut pas la changer :

| Classe | Quoi | Tourne toute seule |
|---|---|---|
| `safe` | remet en place ce que le chart possède, rien à taper, rien à payer, rien d'effacé de ce qui est au propriétaire : relancer un service qu'il possède (`service.restart`), retélécharger son modèle (`model.pull`), remettre le runtime en marche (`runtime.recover`), remettre les règles du moteur dans les consignes de l'agent principal (`instructions.restore`), donner leur nouveau texte aux automatisations d'Alta (`automations.follow`), relier de nouveau Alta au runtime (`runtime.link`), revenir à la dernière version du runtime qui marchait (`runtime.rollback`), rendre au runtime les derniers réglages qu'il savait lire (`runtime.settings`), retirer les fichiers temporaires et les caches que les programmes refont quand le disque est presque plein (`disk.clean`), relancer un canal qui a abandonné après une coupure d'Internet (`channel.reconnect`) | oui, puis signalée |
| `person` | quelqu'un doit taper, choisir ou regarder : se reconnecter, appairer un appareil, appliquer une partie de nouveau | jamais : demandée |
| `money` | peut coûter de l'argent ou un appel à un modèle : refaire tourner une automatisation (`automation.rerun`) | jamais : demandée |
| `data` | efface ou écrase les données du propriétaire (aucune sorte de la liste n'a encore cette classe) | jamais : demandée |

Une réparation `safe` ressemble à celle-ci, tirée du chart d'Alta. La preuve vérifie toutes les 5 minutes que le service Ollama tourne, tant que le besoin d'embeddings est lié à Ollama (`when`). La réparation relance ce service, que le chart possède :

<!-- example: docs-site/.generated/charts/alta-os.json#/extensions/ai.altasystem.engine/proofs/alive/1 -->
```json [chart.json d'alta-os : proofs.alive]
(drawn from the CLI)
```

<!-- example: docs-site/.generated/charts/alta-os.json#/extensions/ai.altasystem.engine/repairs/1 -->
```json [chart.json d'alta-os : repairs]
(drawn from the CLI)
```

Dans le bloc de `alta template`, une réparation `safe` est listée sous `Fixed without asking, and reported:`. `suggest` n'y change rien : avec la politique `ask`, il ajoute les mots « suggérée par l'auteur » à côté de la case que le propriétaire peut cocher.

## Garder une partie demandée {#ask}

Une partie peut être plus prudente que la machine, jamais moins. Avec `"repair": "ask"` sur une partie que le chart écrit, chaque réparation d'une preuve qui la nomme est demandée, même une réparation sûre :

```json [chart.json : extensions → ai.altasystem.engine → parts]
{ "id": "notes-db", "do": "database.create", "args": { "name": "notes", "database": "need:database" }, "requires": ["need:database"], "undo": "none", "repair": "ask", "proof": [{ "type": "database", "provider": "need:database", "name": "notes" }] }
```

Une réparation `safe` de cette preuve passe alors sous `Always asked:`, avec les mots `its part is always asked`. Toute autre valeur que `"ask"` est refusée (<ErrorRef id="chart.part-repair" />).

## Ce qui se passe sur la machine du propriétaire

L'installeur d'Alta OS allume la réparation automatique : il écrit `allow_repair = true` dans `~/.config/alta/system.toml`, sur un Mac comme sur une machine hébergée, et n'écrit jamais par-dessus une valeur déjà là.

Une tâche de garde tourne toutes les 5 minutes et lit chaque preuve `alive` à sa propre période. Après deux échecs de suite, un incident s'ouvre. La garde lance la première réparation permise de la liste de la preuve et relit la preuve : trois essais par réparation, puis la suivante, puis elle abandonne et demande au propriétaire.

Une chose revient sans réparation déclarée : une compétence ou une automatisation créée par une partie et qui manque est remise une fois par 24 heures ([Réparations et accords permanents](/fr/charts/concepts/repairs)).

Seule la preuve qui passe de nouveau compte comme réparé. Chaque réparation, chaque question et chaque arrêt est une ligne du journal.

Le propriétaire règle le reste avec `alta repairs`, sur une machine où [Alta OS](/fr/start/alta-os) tourne :

| Commande | Ce qu'elle fait |
|---|---|
| `alta repairs policy` | montre la politique et l'interrupteur de la machine |
| `alta repairs policy ask` | demande avant chaque réparation : écrit `repair = "ask"` dans `system.toml`, cette ligne et rien d'autre |
| `alta repairs list` | liste les réparations de chaque chart installé, avec la classe de chacune |
| `alta repairs grant <chart> <repair>` | avec `ask`, laisse une réparation `safe` tourner sans question ; `alta repairs revoke` retire cet accord |
| `alta repairs again <chart> <repair>` | relance une réparation qui s'est arrêtée, sans attendre le lendemain ; les pages de Système ont le même bouton |
| `alta repairs pause`, `alta repairs resume` | arrête tout de suite chaque réparation automatique, les relance |
| `alta repairs log` | montre ce qui a été réparé, demandé ou abandonné |

`allow_repair = false` dans `system.toml` éteint la réparation automatique.

## Si alta lint refuse le chart

`alta lint morning-brief --json` donne le message complet du validateur pour chaque problème.

| Règle | Ce qu'elle a trouvé | Correction |
|---|---|---|
| <ErrorRef id="repair.proof" /> | une preuve `alive` nomme une réparation que le chart ne déclare pas | la déclarer dans `repairs`, ou corriger l'id |
| <ErrorRef id="repair.kind" /> | une sorte qui n'est pas dans la liste fermée | choisir une des sortes qu'affiche la ligne de détail |
| <ErrorRef id="repair.target" /> | `args` nomme une automatisation, un service ou un modèle que ce chart ne déclare pas | en nommer un que le chart déclare |
| <ErrorRef id="repair.args" /> | une réponse, comme `$hour`, ou un secret dans `args` | écrire une valeur littérale |
| <ErrorRef id="chart.alive-every" /> | `every` sous `5m`, ou qui n'est pas une durée | écrire `5m` ou plus |
| <ErrorRef id="chart.alive-part" /> | `part` ne nomme aucune partie du chart ; avec des réparations et sans `part`, un avertissement | nommer la partie que la preuve surveille |

<NextSteps :items="[
  { title: 'Réparations et accords permanents', text: 'Classes, attentes, plafonds, abandon, qui fait quoi.', link: '/fr/charts/concepts/repairs', kind: 'concept' },
  { title: 'Preuves', text: 'installed, ready et alive, et les règles de chacune.', link: '/fr/charts/concepts/proofs', kind: 'concept' },
  { title: 'alta repairs', text: 'Chaque sous-commande et option.', link: '/fr/reference/cli/repairs', kind: 'reference' },
]" />
