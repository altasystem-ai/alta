---
title: "Ajoute une connexion à ta quête"
type: guide
aside: true
outline: [2, 2]
description: Fais connecter le joueur à un outil (Claude, ChatGPT, GitHub…) depuis son propre navigateur, prouve-le, et continue. Cinq modèles, une commande.
---

# Ajoute une connexion à ta quête

Une étape de connexion connecte le joueur à la ligne de commande d'un outil (Claude Code, Codex, GitHub CLI…) **depuis le navigateur qu'il a sous les yeux**, même quand le jeu tourne sur une autre machine (une VM, un serveur). Le jeu lance la connexion de l'outil, montre son lien dans la page, reprend ce que le joueur doit donner (un code, un jeton), et prouve la connexion en interrogeant l'outil lui-même. Ton pack ne déclare que des données : les programmes, leurs arguments et les hôtes vers lesquels un lien peut pointer sont une liste fermée, dans le code du jeu.

## Démarrage : 30 secondes {#quickstart}

Crée une quête avec une étape de connexion toute prête, puis vérifie-la.

```sh [Terminal]
alta world new signin my-sign-in --template link-code
alta lint my-sign-in
```

<!-- example: docs-site/.generated/signin/new.txt -->
```text [Sortie]
(tiré de la CLI)
```

<!-- example: docs-site/.generated/signin/check.txt -->
```text [Sortie]
(tiré de la CLI)
```

C'est une connexion complète : l'étape, son action et sa preuve. Change les textes, ou choisis un autre modèle plus bas avec `--template`, et un autre outil avec `--tool`.

## Choisis un modèle {#templates}

| Modèle | Ce que fait le joueur | Outils qui le proposent |
|---|---|---|
| [`link-code`](#link-code) | Ouvre un lien dans son navigateur, se connecte, recolle dans la page le code affiché. | `claude` |
| [`device-code`](#device-code) | Ouvre un lien et y tape un code court affiché dans la page. Rien à coller. | `codex`, `gh` |
| [`email-link`](#email-link) | Confirme un e-mail dans son navigateur. Rien à coller. | `practice` |
| [`secret`](#secret) | Tape un jeton dans un champ mot de passe de la carte. | `codex`, `gh` |
| [`tool-browser`](#tool-browser) | Se connecte par la fenêtre Terminal et le navigateur de l'outil, sur son propre Mac. | `claude`, `codex`, `gh` |

La liste complète des outils, de leurs parcours et de leurs hôtes est dans la référence : [outils de connexion](https://docs.altasystem.ai/fr/reference/standards/executors#signin-tools). `practice` est un programme d'entraînement pour les exemples et les tests : il ne connecte jamais à un vrai compte.

## Lien et code à coller {#link-code}

L'outil affiche un lien de connexion et attend un code. Le jeu montre le lien comme un bouton qui ouvre un nouvel onglet du navigateur du joueur, et un champ pour le code. Claude Code se connecte ainsi.

<!-- example: docs-site/.generated/signin/link-code.json#/quests/0/steps/0 -->
```json [quests.json]
(tiré de la CLI)
```

![L'étape en cours : « Open the Claude sign-in page », puis « Paste the code Claude gives you » et « Send the code »](/shots/signin-claude-link-code.png)

- Le lien n'est montré que s'il est en `https`, sans utilisateur ni port, et pointe vers un hôte de `hosts`, lui-même pris parmi les hôtes de l'outil. Tout autre lien arrête l'action.
- Le code est un secret : un champ mot de passe, envoyé une fois au serveur du joueur, écrit sur l'entrée standard du programme, jamais journalisé ni sauvegardé, jamais renvoyé à la page. Le champ est vidé après chaque envoi.
- Un code coupé, ou une adresse web à la place du code, est dit en une phrase et le champ reste. Un code refusé ou expiré termine l'action avec **Réessayer**, pour un nouveau lien.

## Code d'appareil {#device-code}

L'outil affiche un lien et un code court. Le joueur ouvre le lien et y tape le code ; l'outil le voit tout seul. Codex (`codex login --device-auth`) et GitHub CLI se connectent ainsi.

<!-- example: docs-site/.generated/signin/device-code.json#/quests/0/steps/0 -->
```json [quests.json]
(tiré de la CLI)
```

![Un bouton de lien, puis le code WXYZ-1234 avec Copier, et « rien à coller ici »](/shots/signin-practice-device-code.png)

- La page montre le lien (vérifié comme plus haut) et le code, jamais rien d'autre de ce qu'affiche l'outil.
- Rien ne repart de la page : l'action se termine quand l'outil dit que c'est fait, puis la preuve est lue.
- Codex demande d'abord d'activer la connexion par appareil dans les réglages ChatGPT du joueur.

## Lien par e-mail {#email-link}

L'outil envoie un e-mail et attend. Le joueur confirme dans son navigateur ; l'outil le voit tout seul.

<!-- example: docs-site/.generated/signin/email-link.json#/quests/0/steps/0 -->
```json [quests.json]
(tiré de la CLI)
```

![Une ligne qui dit d'ouvrir l'e-mail, et un bouton « Open the page »](/shots/signin-practice-email-link.png)

- Si l'outil donne une page à ouvrir, elle est vérifiée avec `hosts` comme tout lien.
- Seul le programme `practice` propose ce parcours aujourd'hui : un vrai outil le rejoint quand le jeu l'ajoute à sa liste.

## Mot de passe ou jeton {#secret}

Le joueur tape un jeton dans un champ mot de passe de la carte. Il part avec l'accord vers le serveur du joueur, puis vers l'entrée standard de l'outil, et il est effacé.

<!-- example: docs-site/.generated/signin/secret.json#/quests/0/steps/0 -->
```json [quests.json]
(tiré de la CLI)
```

![Un champ mot de passe « Your Alta Practice token » et « Sign in »](/shots/signin-practice-secret.png)

- `token` doit nommer une entrée `secret` de l'étape : jamais une valeur écrite dans le pack.
- Le jeton n'est jamais dans la ligne de commande, une URL, un journal, la sauvegarde ou le journal de l'action, et jamais renvoyé à la page.
- Un jeton refusé termine l'action avec une phrase et **Réessayer**.

## La connexion de l'outil lui-même, sur le Mac du joueur {#tool-browser}

L'outil lance sa propre connexion dans une fenêtre Terminal du Mac du joueur, et y ouvre le navigateur. Ne l'utilise que pour une étape jouée sur le Mac du joueur, avec un écran : `"host": "local"`.

<!-- example: docs-site/.generated/signin/tool-browser.json#/quests/0/steps/0 -->
```json [quests.json]
(tiré de la CLI)
```

![La carte : une fenêtre Terminal qui lance la connexion de l'outil](/shots/signin-practice-tool-browser.png)

- Rien ne passe par le jeu : le joueur tape dans la fenêtre de l'outil.
- Sur un Mac avec un écran, les autres modèles proposent aussi **Utiliser plutôt une fenêtre Terminal sur ce Mac**. Dans un monde hébergé ou sur un serveur, seule la page est proposée.

## La preuve {#proof}

Chaque modèle prouve la connexion avec une vérification `signin` du même outil. Elle lance la commande d'état de l'outil (`claude auth status`, `gh auth status`…) et lit seulement si le joueur est connecté : jamais un jeton, un e-mail ou un nom de compte. Une étape dont l'action se termine sans la preuve n'est pas faite.

```json [quests.json]
"check": { "type": "signin", "tool": "gh" }
```

`mind` (`claude` ou `codex`) est encore lu, pour les packs écrits avant `tool`.

## Ce que le jeu garantit {#guarantees}

- **Des commandes constantes.** Le programme et ses arguments viennent de la liste du jeu pour cet outil et ce parcours, jamais de ton pack. Les parcours dans la page n'ouvrent jamais le navigateur de la machine du jeu.
- **Des liens vérifiés.** Un lien n'arrive dans la page que s'il est en `https` et si son hôte est dans `hosts` de l'étape et dans la liste de l'outil.
- **Les secrets restent sur le serveur du joueur.** Un code ou un jeton va de la page au serveur du joueur (un jeton d'accès et l'adresse exacte sont vérifiés, HTTPS quand il est hébergé), puis à l'entrée standard du programme. Rien d'autre ne le garde.
- **Une durée bornée.** Une connexion qui attend trop longtemps se termine toute seule avec une phrase ; **Annuler** la termine tout de suite.

## Lance les exemples {#examples}

`examples/signin/practice.fragment.json` contient une quête par modèle, jouée avec le programme `practice`. Les tests de bout en bout du dépôt les jouent toutes les cinq et prennent les captures de cette page.

```sh [Terminal]
alta lint examples/signin/practice.fragment.json
```

```text [Sortie]
ok   examples/signin/practice.fragment.json (quests)
1 checked, 0 errors, 0 warnings
```

## Ensuite, branche le moteur sur l'esprit {#connect}

Être connecté à Claude ou à ChatGPT ne suffit pas pour que le moteur (OpenClaw, aujourd'hui) pense avec. Ajoute une étape avec `runtime.bind`, le `bind` du moteur, avec `kind: "mind"` et le fournisseur (`claude` ou `codex`), prouvée par une vérification `model`. Un chart n'en a pas besoin : un besoin d'esprit relié à Claude ou ChatGPT génère cette étape lui-même.

```json [quests.json]
{
  "id": "connect",
  "kind": "action",
  "title": { "en": "Let it think with your ChatGPT subscription", "fr": "Fais-le penser avec ton abonnement ChatGPT" },
  "host": "local",
  "run": { "do": "runtime.bind", "args": { "kind": "mind", "provider": "codex" } },
  "check": { "type": "model", "mind": "codex" }
}
```

Quand une étape plus tôt laisse le joueur choisir un esprit, montre chaque connexion pour son choix seulement : `"when": { "answer": "answers.wake.mind", "equals": "codex" }`.

## Quand alta lint refuse {#errors}

| Règle | Ce que ça veut dire |
|---|---|
| <ErrorRef id="signin.tool" /> | L'outil n'est pas dans la liste du jeu. |
| <ErrorRef id="signin.flow" /> | L'outil ne propose pas ce parcours. |
| <ErrorRef id="signin.hosts" /> | Un parcours à lien sans `hosts`, un hôte que l'outil n'utilise pas, ou `hosts` sur un parcours sans lien. |
| <ErrorRef id="signin.token" /> | `secret` sans entrée secrète, ou un jeton sur un autre parcours. |
| <ErrorRef id="signin.proof" /> | L'étape n'a pas de vérification `signin` du même outil. |
| <ErrorRef id="check.signin" /> | La vérification ne nomme aucun outil, ou à la fois `tool` et `mind`. |

<NextSteps :items="[
  { title: 'signin.cli dans la référence', text: 'Chaque argument, et la table des outils.', link: 'https://docs.altasystem.ai/fr/reference/standards/executors#signin-tools', kind: 'reference' },
  { title: 'Faire agir une étape', text: 'Les autres exécuteurs, et la carte.', link: '/fr/guides/quests/run-actions', kind: 'guide' },
  { title: 'Prouver une étape', text: 'Toutes les vérifications en lecture seule.', link: '/fr/guides/quests/prove-with-checks', kind: 'guide' },
]" />
