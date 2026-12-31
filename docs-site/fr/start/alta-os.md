---
title: Installer Alta OS
type: tutorial
description: "Installer l'app Alta OS sur un Mac : la télécharger, l'ouvrir, faire son installation, voir ce qui tourne. La commande alta la trouve toute seule."
---

# Installer Alta OS

À la fin de cette page, l'app Alta OS tourne sur le Mac, son installation est faite, et la commande `alta` la trouve.

Alta OS est le moteur qui installe, prouve et répare les charts sur une machine. Sur un Mac, c'est une seule app de bureau, **Alta OS** : une fenêtre avec son propre serveur dedans. La commande `alta` parle à ce serveur : l'app doit donc tourner avant l'installation d'un chart.

<Prereqs time="10 minutes, puis l'installation : 20 minutes à 1 heure">

- Un Mac avec une puce Apple (M1 ou plus récent).
- macOS 13 ou plus. L'app OpenClaw s'ajoute à partir de macOS 26.2 ; avant, sa commande et sa Gateway font le travail
  sans elle.

</Prereqs>

<Steps>

<Step title="La télécharger" id="download">

Vérifier d'abord que le Mac peut la faire tourner :

```sh [Terminal]
uname -m
sw_vers -productVersion
```

La première ligne doit dire `arm64` (puce Apple), la seconde 13 ou plus.

Télécharger ensuite le `.dmg` de la [dernière version](https://github.com/altasystem-ai/alta/releases/latest) sur GitHub. L'app est signée avec un Developer ID et notarisée par Apple.

</Step>

<Step title="La mettre dans Applications" id="move-it">

Ouvrir le DMG et faire glisser **Alta OS** sur le dossier **Applications**. Éjecter le DMG.

</Step>

<Step title="L'ouvrir" id="open-it">

Ouvrir **Alta OS** depuis Applications ou le Launchpad. À son premier démarrage, l'app :

1. copie le moteur qu'elle transporte dans `~/alta_system/alta-os`. Chaque commande du moteur tourne depuis cette copie, jamais depuis l'intérieur de l'app. Un dossier déjà là que l'app n'a pas fait (une copie personnelle du dépôt, par exemple) est utilisé tel quel et jamais modifié ;
2. démarre son serveur sur `127.0.0.1`, sur un port libre, avec un jeton neuf ;
3. ouvre sa fenêtre sur la page **Installation**, la seule page du menu tant que l'installation n'est pas finie.

Si macOS refuse quand même de l'ouvrir, ouvrir **Réglages Système > Confidentialité et sécurité** et cliquer sur **Ouvrir quand même** à côté d'Alta OS.

</Step>

<Step title="Faire l'installation" id="setup">

**Commencer** lance l'installation : quelques questions, puis une seule installation.

| Écran | Ce qu'il demande |
| --- | --- |
| Quel agent installer sur ce Mac ? | OpenClaw aujourd'hui. Les autres, Hermes d'abord, sont annoncés par **Bientôt**. |
| Avec quelle IA doit-il réfléchir ? | Un abonnement Claude, un abonnement ChatGPT, ou un modèle qui tourne sur le Mac avec Ollama, sans connexion à faire. La connexion vient juste après la réponse, dans le navigateur ; Claude Code ou Codex, qui la fait, est d'abord téléchargé s'il manque. |
| Choisir sa mémoire | gbrain, et où sa recherche travaille : sur le Mac (proposé à partir de 16 Go de mémoire) ou en ligne avec une clé OpenAI ou Voyage AI, demandée juste après. Avec OpenAI, une option ajoute le classement des résultats par Voyage AI, désactivée au départ. Quand une base Postgres tourne déjà sur le Mac, l'écran demande s'il faut l'utiliser ou en installer une séparée. |
| Les présentations | Le nom de l'agent, et le nom qu'il donne à son propriétaire. |
| Prêt à installer | Chaque programme par son nom, avec sa taille et sa durée. Les messages vocaux, Google Chrome et Obsidian, et Tailscale ont un interrupteur. |

**Installer** vaut accord pour toute la liste. L'installation avance ensuite seule et montre où elle en est. Elle ne s'arrête que si quelque chose est nécessaire, et dit quoi : le plus souvent le mot de passe du Mac, que macOS demande dans sa propre fenêtre (l'app ne le voit jamais). Quand la fenêtre est en arrière-plan, une notification le signale.

Une étape qui échoue est relancée seule trois fois, puis attend avec un bouton **Réessayer maintenant**. **Voir le détail** donne ce que chaque programme a écrit. L'app peut être quittée pendant l'installation : elle reprend au même endroit la fois suivante.

À la fin, le bouton **Dire bonjour à**, suivi du nom de l'agent, ouvre une conversation avec l'agent dans le navigateur. Sur la même page, **Relier Telegram, WhatsApp, Slack ou Discord** ouvre **Canaux**, dans Réglages, pour écrire à l'agent depuis un téléphone.

</Step>

<Step title="Regarder le menu et les Réglages" id="settings">

Tant que l'installation n'est pas finie, le menu ne contient qu'**Installation**. Une fois finie, Installation quitte le menu et la fenêtre s'ouvre sur **Accueil** : les sessions qui attendent une réponse, les décisions en attente, les sessions en cours, l'activité récente, et un champ pour démarrer une session. Le menu liste alors **Nouvelle session**, **Accueil**, **Tableaux de bord**, **Automatisations** (ce que les agents font seuls, l'heure où chacune tourne, en liste ou sur les jours d'une semaine, et un formulaire pour en créer une, dans l'espace de travail ou dans un projet), **Mémoire**, **Équipe**, les projets et les sessions les plus récents de l'espace de travail affiché, autant que la fenêtre en laisse la place, et en bas **Réglages**, avec une pastille qui compte ce qui reste à faire. Chaque partie a ses pages en onglets, en haut : **Programmées** et **Flows** dans Automatisations, les documents de l'espace de travail dans Mémoire, **Agents**, **Compétences** et **Ajouter** (les charts) dans Équipe. **Réglages** en a sept :

| Page | Ce qu'elle montre |
| --- | --- |
| À faire | Ce qui reste à faire, chacun avec un bouton qui ouvre l'installation sur cette étape ; les quatre réglages d'un coup d'œil ; combien d'agents, de charts et d'objets tournent, avec un lien vers chaque objet. |
| Canaux | Les messageries où sont les agents (Telegram, WhatsApp, Slack, Discord), connectées ou disponibles. Les agents y lisent les messages qui leur sont envoyés, et y répondent. |
| Notifications | Quand un message alerte. Les agents écrivent toujours dans leurs canaux ; le mode en cours dit ce qui alerte tout de suite, ce qui attend le prochain brief, et à quelles heures viennent les briefs. **Normal**, **Deep focus**, **Vacances** et **Offline** sont prêts, d'autres se composent, et une semaine peut les répartir. Ce qui compte s'écrit en mots simples, avec des règles exactes au besoin ; chaque message montre pourquoi il a alerté ou non, et peut être corrigé. Quand aucun modèle ne peut juger un message, il alerte, et la page le dit. Un mode peut désigner qui prend d'abord ce qui compte, l'un après l'autre : un agent, puis une personne dans un groupe Telegram, qui répond d'un bouton et ne reçoit que ce qui peut lui être transmis. Réglé à temps, le message attend le brief avec ce qui a été fait ; sinon, il alerte. Telegram et Discord reçoivent les autres sans son ; WhatsApp et Slack ne le peuvent pas. Les alertes et les briefs vont au canal d'alerte de Ce Mac : sans lui, tout alerte. Le mode en cours est toujours dans le menu, au-dessus de l'espace de travail. |
| Sources | Ce que les agents lisent et où ils envoient ce qu'ils produisent (courrier et agenda, une tablette, un disque), avec **Lire** et **Envoyer**. |
| Comptes | Les IA avec lesquelles les agents pensent, parlent et écoutent : à gauche, celles qui sont connectées et celles qui sont disponibles ; à droite, celle qui est choisie, avec ses comptes dans leur ordre d'utilisation. |
| Ce Mac | La version d'Alta OS et ses mises à jour, la langue, comment la garde répare et où elle envoie les alertes, ce que le serveur a le droit de faire, la [sauvegarde](#backup), le [redémarrage après une coupure de courant](#power-cut), et la première installation avec un lien vers ses étapes. |
| Apps | Les apps construites sur Alta OS, celles à venir, et comment [en ajouter une](#apps). |

Sur Canaux, Sources et Comptes, chaque ligne dit son état, si elle a été réglée à l'installation, à la main ou apportée par un chart, et quels charts s'en servent. Une ligne qu'un chart apporte ouvre ce chart (**Gérer**), ou le tiroir qui l'ajoute (**Connecter**). **Ajouter une source** et **Ajouter un compte** listent ce que le Mac peut encore prendre, chacun avec ce qui l'ajoute.

Une IA peut avoir plusieurs comptes, par exemple deux abonnements Claude. **Ajouter un autre compte …** en ajoute un, et les flèches règlent l'ordre. Les agents utilisent le premier ; quand il atteint sa limite, ils passent au suivant et la tâche continue, puis ils reviennent au premier dès que sa limite est levée. Il faut un runtime qui garde plusieurs comptes : OpenClaw le fait, Hermes Agent non.

**Utiliser** sur un fournisseur dans **Ajouter un compte**, ou **Changer** sur une ligne de **Qui fait quoi** dans Ce Mac (les parties du Mac : un modèle local, un navigateur, une base de données), ouvre un tiroir : les fournisseurs que le Mac peut prendre (ceux qu'il ne peut pas sont grisés avec la raison, l'actuel marqué), puis ce qui change : les agents qui suivent le choix par défaut, ceux qui gardent le leur, et où part désormais ce qui leur est demandé. Un seul bouton applique le changement ; chacun de ces agents reçoit alors une nouvelle révision avec le nouveau fournisseur, et un fournisseur pas encore connecté se connecte juste après. Même chose depuis un terminal : `alta system bind mind gemini` montre le plan, `--yes` l'applique. **Changer** sur un agent de **Un agent à part** ouvre le changement propre à son chart. Une source qu'un autre chart utilise encore ne peut pas être retirée : sa page dit quels charts s'en servent.

**Ajouter**, dans Équipe, a trois onglets : **Découvrir** (ce qui peut s'ajouter), **Ajoutés** (ce qui est sur le Mac, avec son état) et **Mises à jour** (une version plus récente attend). Chaque carte dit ce que le chart utilise : un nom coché est déjà connecté dans Réglages, un nom en pointillés se connecte pendant l'ajout du chart, puis reste dans Réglages. Le tiroir qui ajoute un chart dit la même chose sous **Ce qu'il utilise**, avant son unique bouton.

**Tout voir, objet par objet** sur À faire liste ce qui tourne sur le Mac, par type : charts, agents, skills, automatisations, connexions. Chaque ligne dit son rôle, d'où elle vient, si elle est conforme (comme installée) et si elle fonctionne. Un clic ouvre le détail à droite.

Un chart installé avec `alta install` apparaît ici comme une release. **Flows**, dans Automatisations, liste les flows du Mac et leurs runs. **Apps**, dans Réglages, liste les apps construites sur Alta OS, celles à venir, et comment [en ajouter une](#apps). **Alta Company**, l'espace de travail d'une équipe et de ses agents, y figure sous **Bientôt**, avec un lien vers [sa documentation](/company/fr/).

</Step>

</Steps>

## Comment la commande alta la trouve

Tant que son serveur tourne, Alta OS écrit son adresse et son jeton dans `~/.local/share/alta/server.json`, lisible par l'utilisateur de la session seulement, et retire le fichier quand il s'arrête. `alta install`, `alta status` et les autres commandes qui ont besoin d'une machine lisent ce fichier : pas de `--server`, pas de jeton à copier. Pour vérifier que `alta` trouve l'app :

```sh [Terminal]
alta status
```

La première ligne dit quand la machine a été lue pour la dernière fois. Si l'app ne tourne pas, la commande dit `no server of this machine is running` : ouvrir Alta OS et la relancer.

## Où elle range les choses

| Où | Quoi |
| --- | --- |
| `/Applications/Alta OS.app` | L'app. |
| `~/alta_system/alta-os` | La copie du moteur depuis laquelle tourne chaque commande. |
| `~/.local/share/alta` | L'état de la machine : ses releases, les charts installés depuis un dossier (`charts/local/`), l'adresse du serveur tant qu'il tourne. |
| `~/Library/Logs/Alta OS` | Un journal par démarrage du serveur. **Help > Logs…** dans le menu de l'app ouvre le dossier. |

## Sauvegarde {#backup}

Un disque branché au Mac suffit. **Réglages > Ce Mac > Sauvegarde** liste les disques qui peuvent l'accueillir : **Utiliser** l'un d'eux, et Alta OS crée un mot de passe dans le Trousseau du Mac, un dossier sur le disque, puis sauvegarde chaque nuit à 1 h. Rien n'est effacé sur le disque.

La sauvegarde contient la mémoire, les réglages et les bases de données d'Alta OS, chiffrés. La section dit l'âge de la dernière, si le disque est branché, et si une récupération a été vérifiée, ce qui se fait chaque vendredi. **Sauvegarder maintenant** et **Vérifier maintenant** font l'un ou l'autre tout de suite, et **Désactiver** arrête celle de chaque nuit.

Le mot de passe est le seul moyen de lire la sauvegarde : une copie a sa place dans un gestionnaire de mots de passe, ailleurs que sur ce Mac. Dans l'app Trousseaux d'accès, il s'appelle `alta-backup-restic`.

## Redémarrer après une coupure de courant {#power-cut}

Facultatif. Un Mac allumé toute la journée pour ses agents peut revenir seul après une coupure de courant. **Réglages > Ce Mac > Redémarrage après une coupure de courant** montre quatre réglages de macOS tels qu'ils sont, et ouvre le bon endroit pour changer chacun :

| Réglage | Voulu | Où il se change |
| --- | --- | --- |
| Démarrer après une panne de courant | Activé | Réglages Système, **Énergie**. Un portable ne l'a pas : il continue sur sa batterie. |
| FileVault | Désactivé | Réglages Système, **Confidentialité et sécurité**. Tant qu'il est activé, le Mac attend un mot de passe au démarrage, avant d'ouvrir quoi que ce soit. |
| Ouverture de session automatique | Activée, pour le compte des agents | Réglages Système, **Utilisateurs et groupes**. macOS la propose une fois FileVault désactivé. |
| Alta OS s'ouvre avec la session | Activé | Le bouton **Activer**, sur la page. |

Les Réglages Système demandent eux-mêmes le mot de passe du Mac. Alta OS ne le demande jamais et ne le voit jamais.

::: warning
Avec FileVault désactivé, toute personne qui a le Mac en main peut lire son contenu. Avec l'ouverture de session automatique, quiconque l'allume est dans la session. À choisir pour un Mac qui reste en lieu sûr, pas pour un portable qui voyage.
:::

Aucune autre app n'a besoin de s'ouvrir avec la session : les agents tournent seuls dès que la session est ouverte. Alta OS ajoute sa page et les outils qu'elle leur donne.

### Retenir les mises à jour de macOS {#macos-updates}

Une nouvelle version de macOS peut s'installer seule et redémarrer le Mac à n'importe quelle heure. Juste en dessous, **Mises à jour de macOS** retient les nouvelles versions jusqu'à ce qu'une personne les installe, ou les laisse de nouveau à macOS. macOS demande le mot de passe d'un administrateur dans sa propre fenêtre. Les correctifs de sécurité restent automatiques dans les deux cas. Sur un Mac où personne n'a jamais choisi, macOS n'écrit rien à lire : la page dit **Inconnu**.

Tant qu'elles sont retenues, les installer à la main de temps en temps, dans les Réglages Système, **Général > Mise à jour de logiciels**.

## Quitter et désinstaller

Quitter Alta OS (**Alta OS > Quitter Alta OS**, ou Cmd+Q) arrête son serveur et chaque programme qu'il a lancé : plus rien ne tourne, et `alta` ne joint plus la machine. Ce que l'installation a mis en place (OpenClaw, les agents, les services) continue de tourner tout seul.

Pour retirer l'app, la quitter et mettre **Alta OS** d'Applications à la Corbeille. Ses dossiers restent : `~/alta_system/alta-os`, `~/.local/share/alta` et les journaux. Les supprimer à la main seulement pour oublier aussi les releases de la machine. Pour annuler ce qu'un chart a installé, lancer `alta uninstall` dessus pendant que l'app est encore là.

## Depuis le dépôt

Pour travailler sur Alta OS lui-même, lancer l'app depuis une copie du dépôt. Il faut Node 22.18 ou plus.

```sh [Terminal]
git clone https://github.com/altasystem-ai/alta.git
cd alta
npm install
npm run app
```

`npm run app` construit les pages et ouvre la même fenêtre. Depuis le dépôt, les boutons qui changent le Mac restent coupés : chaque étape peut être planifiée et lue, pas exécutée. Pour les allumer, sur un Mac prêt à être changé :

```sh [Terminal]
npm run app -- --actions
```

`npm run app -- --demo` montre à la place une machine de démo, et ne lit rien de la vraie machine. Lancée depuis le dépôt, l'app utilise le dépôt lui-même : elle ne copie pas le moteur dans `~/alta_system/alta-os`.

## Ajouter une app {#apps}

Une app pour Alta OS ajoute ses propres pages à la fenêtre. Elle lit la machine par Alta OS et agit dessus avec les mêmes cartes de plan. Une app est un dossier :

```text
my-app/
  alta-app.json      le manifeste : son id, son nom, son résumé, sa version et ses entrées
  icon.svg           son icône (facultative)
  view/index.html    sa page, construite par le build de l'app
```

Le manifeste suit le format [alta.app/0.1 (en anglais)](/reference/advanced/specs/alta-app-0.1). `alta lint` le vérifie avec son dossier, comme un chart :

```sh [Terminal]
alta lint my-app
```

Puis, depuis le dépôt, ouvrir Alta OS avec l'app :

```sh [Terminal]
npm run app -- --app=my-app
```

L'app apparaît dans Réglages, onglet **Apps** ; un clic ouvre sa page dans la fenêtre. `--app` peut être donné plusieurs fois. L'app Mac construite ne lit que les apps construites dedans.

<NextSteps :items="[
  { title: 'Démarrage rapide', text: 'Un premier chart en 5 minutes, avec la CLI seule.', link: '/fr/start/quickstart', kind: 'tutorial' },
  { title: 'Installer un chart sur un Mac', text: 'Installer le chart du démarrage rapide par l’app.', link: '/fr/start/first-install', kind: 'tutorial' },
  { title: 'Comment marche Alta', text: 'D’un dossier sur un disque à un agent sur une machine.', link: '/fr/start/how-it-works', kind: 'concept' },
]" />
