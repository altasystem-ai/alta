---
title: Installer Alta OS
type: tutorial
description: "Installe l'app Alta OS sur un Mac : télécharge-la, ouvre-la, fais son installation une étape acceptée à la fois, et vois ce qui tourne sur la machine. La commande alta la trouve toute seule."
---

# Installer Alta OS

Alta OS est le moteur qui installe, prouve et répare les charts sur une machine. Sur un Mac, c'est une seule app de bureau, **Alta OS** : une fenêtre avec son propre serveur dedans. La commande `alta` parle à ce serveur : l'app doit donc tourner avant que tu puisses installer un chart.

<Prereqs time="10 minutes, puis l'installation à ton rythme">

- Un Mac avec une puce Apple (M1 ou plus récent).
- macOS 13 ou plus.

</Prereqs>

<Steps>

<Step title="Télécharge-la" id="telecharge-la">

Télécharge `Alta-OS-0.2.0-arm64.dmg` depuis la [version Alta OS 0.2.0](https://github.com/altasystem-ai/alta/releases/tag/v0.2.0) sur GitHub. L'app est signée avec un Developer ID et notarisée par Apple.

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

La page Installation prépare le Mac par sections. Chaque section commence par ce qu'elle demande, puis montre chaque étape : ce qu'elle va faire, et un bouton. **Rien ne tourne avant que tu l'acceptes.** Quand macOS a besoin du mot de passe du compte, il le demande dans sa propre fenêtre : l'app ne le voit jamais.

| Section | Ce qu'elle installe |
| --- | --- |
| L'assistant | Homebrew, Git, Python et Node ; le runtime OpenClaw et ses outils ; l'IA avec laquelle il réfléchit (Claude, ChatGPT ou un modèle local avec Ollama), avec sa connexion ; l'agent principal et le service qui le fait tourner. |
| Mémoire et garde | Une mémoire sur le Mac (une base de données et un index de recherche, avec des embeddings locaux), quatre agents avec chacun son espace de travail, la garde qui vérifie toutes les 5 minutes que tout marche, et les automatisations. |
| Flows | Le moteur des flows (Inngest, sur ce Mac seulement), qui fait avancer chaque run d'un flow étape par étape. |
| L'équipe | Les quatre agents comme un chart à part, avec leur modèle et l'endroit où ils joignent le propriétaire. |
| Voix | Un modèle de parole d'environ 550 Mo : les notes vocales sont transcrites sur le Mac. |

Les charts de type `agent` ont besoin des premières sections (le runtime et le chart `alta-os` qu'elles installent) : fais l'installation avant d'installer ton propre agent.

</Step>

<Step title="Regarde la page Système" id="systeme">

**Système** montre ce qui tourne sur le Mac, par type : charts, agents, skills, automatisations, connexions. Chaque ligne dit son rôle, d'où elle vient, si elle est conforme (comme installée) et si elle fonctionne. Un clic ouvre le détail à droite. Quand il reste quelque chose à faire, son action ouvre l'installation sur cette étape.

Un chart que tu installes avec `alta install` apparaît ici comme une release. La page **Flows** liste les flows du Mac et leurs runs. Les apps construites sur Alta OS viennent après ces pages, sous **Apps**.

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

Pour travailler sur Alta OS lui-même, lance l'app depuis une copie du dépôt. Il faut Node 20 ou plus.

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

<NextSteps :items="[
  { title: 'D’Alta OS à ton premier chart installé', text: 'Tout le chemin, de l’app à un chart que tu changes et retires.', link: '/fr/start/developer', kind: 'tutorial' },
  { title: 'Installer la CLI', text: 'La commande alta, depuis npm.', link: '/fr/start/install', kind: 'tutorial' },
  { title: 'Comment marche Alta', text: 'D’un dossier sur ton disque à un agent sur une machine.', link: '/fr/start/how-it-works', kind: 'concept' },
]" />
