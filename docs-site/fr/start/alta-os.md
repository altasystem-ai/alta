---
title: Installer Alta OS
type: tutorial
description: "Installe l'app Alta OS sur un Mac : télécharge-la, ouvre-la, fais son installation, et vois ce qui tourne sur la machine. La commande alta la trouve toute seule."
---

# Installer Alta OS

Alta OS est le moteur qui installe, prouve et répare les charts sur une machine. Sur un Mac, c'est une seule app de bureau, **Alta OS** : une fenêtre avec son propre serveur dedans. La commande `alta` parle à ce serveur : l'app doit donc tourner avant que tu puisses installer un chart.

<Prereqs time="10 minutes, puis l'installation à ton rythme">

- Un Mac avec une puce Apple (M1 ou plus récent).
- macOS 13 ou plus.

</Prereqs>

<Steps>

<Step title="Télécharge-la" id="telecharge-la">

Télécharge `Alta-OS-0.2.4-arm64.dmg` depuis la [version Alta OS 0.2.4](https://github.com/altasystem-ai/alta/releases/tag/v0.2.4) sur GitHub. L'app est signée avec un Developer ID et notarisée par Apple.

</Step>

<Step title="Mets-la dans Applications" id="mets-la-dans-applications">

Ouvre le DMG et fais glisser **Alta OS** sur le dossier **Applications**. Éjecte le DMG.

</Step>

<Step title="Ouvre-la" id="ouvre-la">

Ouvre **Alta OS** depuis Applications ou le Launchpad. À son premier démarrage, l'app :

1. copie le moteur qu'elle transporte dans `~/alta_system/alta-os`. Chaque commande du moteur tourne depuis cette copie, jamais depuis l'intérieur de l'app. Un dossier déjà là que l'app n'a pas fait (une copie à toi du dépôt, par exemple) est utilisé tel quel et jamais modifié ;
2. démarre son serveur sur `127.0.0.1`, sur un port libre, avec un jeton neuf ;
3. ouvre sa fenêtre sur la page **Installation**.

Si macOS refuse quand même de l'ouvrir, ouvre **Réglages Système > Confidentialité et sécurité** et clique sur **Ouvrir quand même** à côté d'Alta OS.

</Step>

<Step title="Fais l'installation" id="installation">

La page Installation liste ses étapes dans l'ordre, de la première à la dernière, avec où chacune en est (**Fait**, **Déjà en place**, **Maintenant**, **À faire**, **Plus tard**). Un clic sur l'étape marquée **Maintenant** ouvre sa carte à droite : ce qu'elle va faire, et un bouton. L'étape tourne quand on clique sur son bouton. Quand macOS a besoin du mot de passe du compte, il le demande dans sa propre fenêtre : l'app ne le voit jamais. Une étape qui échoue le dit sur sa carte ; **Ce que le programme a dit** déplie sa sortie, et **Réessayer** la relance.

| Étapes | Ce qu'elles installent |
| --- | --- |
| De **Ce que l'installation demande** à **Donner son nom à l'assistant** | Homebrew, Git, Python et Node ; le runtime OpenClaw et ses outils ; l'IA avec laquelle il réfléchit (Claude ou ChatGPT avec leur connexion, ou un modèle local avec Ollama, sans compte) ; l'agent principal et son nom. |
| De **Où la mémoire garde ses données** à **Allumer les automatisations** | Une mémoire sur le Mac (une base Postgres : quand un Postgres tourne déjà sur le Mac, l'étape demande s'il faut l'utiliser ou en installer un à part pour Alta, à côté), quatre agents avec chacun son espace de travail, le gardien qui vérifie toutes les 5 minutes que tout marche, et les automatisations. |
| **Le moteur des flows** | Le moteur des flows (Inngest, sur ce Mac seulement), qui fait avancer chaque run d'un flow étape par étape. |
| **Ce que l'équipe demande** et les étapes qui suivent | Les quatre agents comme un chart à part, avec leur modèle et l'endroit où ils joignent le propriétaire (un bot Telegram). |
| **Ce que la voix demande** et les étapes qui suivent | Un modèle de parole d'environ 550 Mo : les notes vocales sont transcrites sur le Mac. |

Pour installer ton propre chart d'agent, les étapes jusqu'à **Donner son nom à l'assistant** suffisent : elles installent le runtime, l'IA et le chart `alta-os` dont les charts d'agent ont besoin. Les suivantes peuvent attendre.

</Step>

<Step title="Regarde la page Système" id="systeme">

**Système** montre ce qui tourne sur le Mac, par type : charts, agents, skills, automatisations, connexions. Chaque ligne dit son rôle, d'où elle vient, si elle est conforme (comme installée) et si elle fonctionne. Un clic ouvre le détail à droite. Quand il reste quelque chose à faire, son action ouvre l'installation sur cette étape.

Un chart que tu installes avec `alta install` apparaît ici comme une release. La page **Flows** liste les flows du Mac et leurs runs. La page **Apps** liste les apps construites sur Alta OS, celles à venir, et comment [en ajouter une](#apps). **Alta Company**, l'espace de travail d'une équipe et de ses agents, y figure sous **Bientôt**, avec un lien vers [sa documentation](/company/fr/).

</Step>

</Steps>

## Comment la commande alta la trouve

Tant que son serveur tourne, Alta OS écrit son adresse et son jeton dans `~/.local/share/alta/server.json`, lisible par ton utilisateur seulement, et retire le fichier quand il s'arrête. `alta install`, `alta status` et les autres commandes qui ont besoin d'une machine lisent ce fichier : pas de `--server`, pas de jeton à copier. Si l'app ne tourne pas, elles disent qu'elles ne joignent aucun serveur : ouvre Alta OS et relance la commande.

## Où elle range les choses

| Où | Quoi |
| --- | --- |
| `/Applications/Alta OS.app` | L'app. |
| `~/alta_system/alta-os` | La copie du moteur depuis laquelle tourne chaque commande. |
| `~/.local/share/alta` | L'état de la machine : ses releases, les charts installés depuis un dossier (`charts/local/`), l'adresse du serveur tant qu'il tourne. |
| `~/Library/Logs/Alta OS` | Un journal par démarrage du serveur. **Help > Logs…** dans le menu de l'app ouvre le dossier. |

## Quitter et désinstaller

Quitter Alta OS (**Alta OS > Quitter Alta OS**, ou Cmd+Q) arrête son serveur et chaque programme qu'il a lancé : plus rien ne tourne, et `alta` ne joint plus la machine. Ce que l'installation a mis en place (OpenClaw, les agents, les services) continue de tourner tout seul.

Pour retirer l'app, quitte-la et mets **Alta OS** d'Applications à la Corbeille. Ses dossiers restent : `~/alta_system/alta-os`, `~/.local/share/alta` et les journaux. Supprime-les à la main seulement si tu veux aussi oublier les releases de la machine. Pour annuler ce qu'un chart a installé, lance `alta uninstall` dessus pendant que l'app est encore là.

## Depuis le dépôt

Pour travailler sur Alta OS lui-même, lance l'app depuis une copie du dépôt. Il faut Node 22.18 ou plus.

```sh [Terminal]
git clone https://github.com/altasystem-ai/alta.git
cd alta
npm install
npm run app
```

`npm run app` construit les pages et ouvre la même fenêtre. Depuis le dépôt, les boutons qui changent le Mac restent coupés : chaque étape peut être planifiée et lue, pas exécutée. Pour les allumer, sur un Mac que tu es prêt à changer :

```sh [Terminal]
npm run app -- --actions
```

`npm run app -- --demo` montre à la place une machine de démo, et ne lit rien de chez toi. Lancée depuis le dépôt, l'app utilise le dépôt lui-même : elle ne copie pas le moteur dans `~/alta_system/alta-os`.

## Ajouter une app {#apps}

Une app pour Alta OS ajoute ses propres pages à la fenêtre, à côté d'Installation, Système et Flows. Elle lit la machine par Alta OS et agit dessus avec les mêmes cartes de plan et le même accord. Une app est un dossier :

```text
mon-app/
  alta-app.json      le manifeste : son id, son nom, son résumé, sa version et ses entrées
  icon.svg           son icône (facultative)
  view/index.html    sa page, construite par le build de l'app
```

Le manifeste suit le format [alta.app/0.1 (en anglais)](/reference/advanced/specs/alta-app-0.1). `alta lint` le vérifie avec son dossier, comme un chart :

```sh [Terminal]
alta lint mon-app
```

Puis, depuis le dépôt, ouvre Alta OS avec l'app :

```sh [Terminal]
npm run app -- --app=mon-app
```

L'app apparaît sur la page **Apps** ; un clic ouvre sa page dans la fenêtre. `--app` peut être donné plusieurs fois. L'app Mac construite ne lit que les apps construites dedans.

<NextSteps :items="[
  { title: 'Démarrage rapide', text: 'Crée un chart et installe-le sur un Mac.', link: '/fr/start/quickstart', kind: 'tutorial' },
  { title: 'Installer la CLI', text: 'La commande alta, depuis npm.', link: '/fr/start/install', kind: 'tutorial' },
  { title: 'Comment marche Alta', text: 'D’un dossier sur ton disque à un agent sur une machine.', link: '/fr/start/how-it-works', kind: 'concept' },
]" />
