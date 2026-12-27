---
title: Glossaire
type: reference
description: "Les mots d'Agent Charts et d'Alta OS, en une ou deux phrases exactes chacun, avec un lien vers la page qui l'explique."
---

# Glossaire

Les mots de cette documentation. Chaque entrée dit ce que le mot veut dire ici et renvoie à la page qui l'explique. Les entrées suivent l'ordre alphabétique des mots anglais, ceux de `chart.json` et de la commande `alta`.

### Adaptateur (adapter) {#adapter}

Le code qui traduit ce que demande un chart en commandes propres à un runtime. Les adaptateurs forment une liste fermée ; aujourd'hui elle en compte deux, `openclaw` et `hermes`. Voir [Runtimes](/fr/runtimes/).

### Agent {#agent}

Une entrée de `agents` dans un chart, avec ses fichiers texte. Il liste les outils qu'il peut utiliser, et ne nomme jamais un fournisseur. Voir [Comment tout s'imbrique](/fr/charts/concepts/overview).

### Agent Chart {#agent-chart}

Un dossier versionné, `chart.json` et les fichiers qu'il nomme, qui empaquette ce qu'une personne installe sur sa propre machine : un agent, une équipe, un module, un skill ou des données pour une app. Un chart est une donnée : l'installer ne lance aucun de ses fichiers. Ce qu'il apporte et qui tourne ensuite (les scripts d'un flow, un serveur MCP qu'il nomme) figure sur le plan que le propriétaire accepte. Voir [Anatomie d'un chart](/fr/charts/concepts/anatomy).

### Automatisation (automation) {#automation}

Un horaire, un agent et un prompt : « tous les soirs à 18 h, faire ceci ». Voir [Comment tout s'imbrique](/fr/charts/concepts/overview).

### Badge {#badge}

Un badge dit qui se tient derrière un chart et qui l'a vérifié : Officiel, Vérifié ou Communauté, par exemple. Aucun badge ne dit « sûr ». Voir [Badges](/fr/marketplace/badges).

### Bundle {#bundle}

Un chart de sorte `bundle` : une liste de 2 à 12 charts publiés, installés ensemble dans un espace après un seul accord, chacun comme sa propre instance. Il n'ajoute rien lui-même, et un store le montre comme un pack. Voir [Réunir un service entier en un bundle](/fr/charts/guides/bundle).

### Capacité (capability) {#capability}

Ce que le serveur du propriétaire doit permettre pour un chart : `install`, `setup`, `ask`. La liste se déduit des étapes du chart, elle ne s'écrit jamais. Un runtime a aussi des capacités : ce qu'un chart peut lui demander, dans une liste fermée. Voir [Confiance](/fr/charts/concepts/trust) et [Runtimes](/fr/runtimes/).

### Canal (channel) {#channel}

La sorte de besoin pour l'endroit où un agent écrit à son propriétaire. Le propriétaire le lie à un fournisseur : Telegram, WhatsApp, Slack, Discord ou la boîte de réception locale. Voir [Besoins](/fr/charts/concepts/needs).

### chart.json {#chart-json}

Le seul fichier d'un chart que le moteur lit comme une structure. Les autres fichiers sont du texte donné à un agent ou des données pour une app, jamais du code que le moteur lance. Voir la [référence d'un Agent Chart](/fr/reference/standards/chart).

### Dépôt de charts (charts repository) {#charts-repository}

Un endroit qui sert un index de charts en https. Chacun peut en héberger un ; le store en est un. Voir [Comment marche le store](/fr/marketplace/).

### Type de vérification (check type) {#check-type}

Une des vérifications en lecture seule qu'une preuve peut nommer, dans une liste fermée. Une vérification ne fait que lire la machine et ne renvoie jamais une valeur lue. Voir [Types de vérification](/fr/reference/standards/checks).

### Liste fermée (closed list) {#closed-list}

Les seules valeurs qu'un champ peut nommer : les exécuteurs, les types de vérification, les sortes de réparation, les fournisseurs. Une liste fermée vit dans le code et grandit avec le standard, jamais depuis un chart. Voir [Listes fermées](/fr/reference/standards/closed-lists).

### État (condition) {#condition}

Où en est une chose sur la machine, dit avec l'un de dix mots. Une partie, une connexion, une preuve et une release entière utilisent les mêmes dix, chacun avec une raison. Voir [États](/fr/charts/concepts/conditions).

### Chart de connexion (connector) {#connector}

Un chart qui relie seulement la machine à quelque chose du propriétaire, comme une boîte mail, une tablette ou un disque, pour que les autres charts s'en servent. Il le dit avec un champ, `connects`. Voir [Faire un chart de connexion](/fr/charts/guides/connector).

### Dépendance (dependency) {#dependency}

Un chart qui doit être sur la machine avant un autre : le système de base, un module dont un agent se sert. Un chart les liste dans `requires`, avec des plages de versions. Voir [Dépendances](/fr/charts/concepts/dependencies).

### Empreinte (digest) {#digest}

Le sha256 qui identifie les fichiers du dossier d'un chart ; `alta package` l'affiche sous le nom `tree digest`. L'index d'un dépôt et l'enregistrement d'une release la portent : un fichier changé, c'est un autre chart. Voir [Calculer l'empreinte d'un chart](/fr/recipes/chart-digest).

### Événement (event) {#event}

Un fait nommé que dit un chart, `chart.<id du chart>.<nom>`. Le chart déclare ses noms et la machine refuse les autres. Voir [Comment tout s'imbrique](/fr/charts/concepts/overview).

### Exécuteur (executor) {#executor}

Une action qu'une partie peut nommer, dans une liste fermée : une commande fixe que le moteur connaît. Il montre une carte de plan et ne tourne qu'après l'accord du propriétaire. Voir [Exécuteurs](/fr/reference/standards/executors).

### Flow {#flow}

Un travail en étapes faites par des agents, des scripts et des personnes. Un flow démarre à la main, sur un événement ou à une heure. Voir [Livrer des flows et des déclencheurs](/fr/charts/guides/ship-flows).

### Accord permanent (grant) {#grant}

Le oui permanent du propriétaire pour une réparation d'un chart. Il dure tant que le propriétaire ne le retire pas, et il tombe quand une nouvelle version change cette réparation. Voir [Réparations et accords permanents](/fr/charts/concepts/repairs).

### Index {#index}

Le fichier qu'un dépôt de charts sert, `index.json` : chaque version de chaque chart, avec son empreinte, ce dont elle a besoin en ligne et son statut de relecture. Voir [Comment marche le store](/fr/marketplace/).

### Sorte (kind) {#kind}

Ce qu'un chart installe, dans une liste fermée de neuf : `agent`, `team`, `module`, `package`, `skill`, `system`, `runtime`, `content`, `bundle`. Pour la plupart des charts, elle se déduit de ce que le chart contient. Voir [Anatomie d'un chart](/fr/charts/concepts/anatomy#kinds).

### Localité (locality) {#locality}

Un mot qui dit à quel point un chart a besoin du réseau une fois installé : `local`, `local-first` ou `cloud`. Il se déduit de ce que le chart utilise. Il décrit le fonctionnement : une installation peut quand même télécharger quelque chose. Voir [Localité et services en ligne](/fr/charts/concepts/locality).

### Modèle (model) {#mind}

La sorte de besoin pour l'IA avec laquelle un agent réfléchit. Un chart dit ce que le modèle doit savoir faire, jamais lequel prendre ; le propriétaire le choisit, par exemple à un abonnement Claude ou à un modèle sur la machine. Voir [Besoins](/fr/charts/concepts/needs).

### Module {#module}

Une sorte de chart qui ajoute une capacité autour des agents : des tâches planifiées, des skills, des fichiers. Il n'a pas d'agent à lui. Voir [Empaqueter un module](/fr/charts/guides/module).

### Besoin (need) {#need}

Ce dont un chart a besoin, nommé par sorte (un modèle, un canal, un navigateur) plutôt que par produit. Le propriétaire lie chaque sorte à un fournisseur une fois, et chaque chart installé reprend ce choix. Voir [Besoins](/fr/charts/concepts/needs).

### Service en ligne (online service) {#online-service}

Un service auquel un chart parle par le réseau. Un chart liste chacun dans `external.services`, dans l'extension du moteur : qui, pourquoi, s'il faut un compte, et ce qui sort de la machine. Voir [Localité et services en ligne](/fr/charts/concepts/locality).

### Propriétaire (owner) {#owner}

La personne sur la machine de qui un chart est installé. Le propriétaire répond aux questions, lie les besoins et accepte le plan avant que rien ne change. Voir [Comment marche Alta](/fr/start/how-it-works).

### Partie (part) {#part}

Un changement sur la machine : créer un agent, activer une automatisation, installer un programme. La plupart sont déduites par le moteur ; un chart peut ajouter les siennes. Une partie nomme un exécuteur ; elle est prouvée et annulée séparément. Voir [Parties](/fr/charts/concepts/parts).

### Permission {#permission}

Ce qu'un agent peut faire : les outils qu'il peut ou ne peut jamais utiliser, les canaux où il peut écrire. `deny` gagne toujours. Voir [Confiance](/fr/charts/concepts/trust).

### Plan {#plan}

Ce que ferait une installation, dans l'ordre : les connexions, chaque partie avec son annulation, les preuves, les réparations. `alta template` et `alta install` l'affichent, et rien ne change avant l'accord du propriétaire. Voir [`alta template`](/fr/reference/cli/template).

### Carte de plan (plan card) {#plan-card}

Ce que ferait une exécution, montré avant que rien ne soit écrit : le titre, ce qui est installé ou changé, le coût, les détails. Un exécuteur ne tourne qu'après l'accord du propriétaire sur sa carte de plan. Voir [`alta-plan-card`](/fr/ui/components/plan-card).

### Projet (project) {#project}

Un dossier du propriétaire, sous git, sur lequel un espace travaille. Un chart installé une fois par projet va dans l'un d'eux. Voir [`alta project`](/fr/reference/cli/project).

### Preuve (proof) {#proof}

Une vérification en lecture seule que la machine lance, avec un rôle : `installed`, `ready` ou `alive`. Une partie est faite, et un chart marche, seulement quand une vérification lue sur la machine le dit. Voir [Preuves](/fr/charts/concepts/proofs).

### Fournisseur (provider) {#provider}

Ce à quoi un besoin est lié : Claude pour un modèle, Telegram pour un canal. Les fournisseurs forment une table fermée : un chart ne peut pas en ajouter. Voir [Besoins](/fr/charts/concepts/needs).

### Éditeur (publisher) {#publisher}

Celui qui publie un chart dans un dépôt de charts, sous l'id fait du nom de son auteur. L'index donne à chaque éditeur un niveau : `official`, `verified` ou `community`. Voir [Publier un chart](/fr/marketplace/publish).

### Question {#value}

Ce qu'un chart demande à son propriétaire : à quelle heure, quel dossier. Elle ne demande jamais un secret, et la réponse est gardée avec la release. Voir [Questions](/fr/charts/concepts/values).

### Release {#release}

L'enregistrement d'un chart installé sur une machine : sa version, ses valeurs, ses états. `alta status` montre chaque release. Voir [`alta status`](/fr/reference/cli/status).

### Réparation (repair) {#repair}

Une correction nommée, dans une liste fermée de sortes, liée à une preuve `alive`. Avec la politique par défaut de la machine, une réparation de la classe `safe` tourne toute seule et est signalée ; toute autre réparation est demandée. Voir [Réparations et accords permanents](/fr/charts/concepts/repairs).

### Révision (revision) {#revision}

Un état numéroté d'une release. Une installation est la révision 1 ; une mise à jour, un retour en arrière ou un changement de fournisseur en fait une nouvelle, et `alta status --history` les liste. Voir [`alta status`](/fr/reference/cli/status).

### Risque (risk) {#risk}

Un niveau calculé d'après ce que le chart nomme, jamais déclaré : `low`, `medium` ou `high`, avec chaque raison en mots. Ce n'est jamais le mot « sûr ». Voir [Confiance](/fr/charts/concepts/trust).

### Runtime {#runtime}

Le programme qui garde les agents en vie sur la machine : il tient leurs espaces de travail, lance leurs horaires, parle sur leurs canaux et applique leurs outils. Un chart n'en nomme jamais. Voir [Runtimes](/fr/runtimes/).

### Connexion (sign-in) {#sign-in}

Un compte ou un appareil qu'un chart relie, prouvé par une vérification en lecture seule. « Connecté » est une vérification que la machine lit, jamais une case que le propriétaire coche. Voir [Connexions](/fr/charts/concepts/sign-ins).

### Skill {#skill}

Un savoir-faire qu'un agent réutilise : un `SKILL.md` livré avec un chart, ou une référence épinglée. Le runtime l'installe et le donne à un agent. Voir [Comment tout s'imbrique](/fr/charts/concepts/overview).

### Source {#source}

D'où vient un chart publié : un dépôt git, un commit complet et l'empreinte de ses fichiers. Jamais une branche. Voir [Confiance](/fr/charts/concepts/trust).

### Espace (space) {#space}

Une partie nommée d'une machine, avec ses instances de charts, ses connexions et son lieu pour parler. Une machine en a un ou plusieurs, et le propriétaire les nomme. Voir [Installer un agent dans un espace](/fr/charts/guides/spaces).

### Store {#store}

La liste publique des charts, sur `registry.altasystem.ai`. Sur une machine, c'est le dépôt de charts nommé `alta`, que `alta` connaît dès le départ. Voir [Comment marche le store](/fr/marketplace/).

### Équipe (team) {#team}

Une sorte de chart qui installe plusieurs agents qui travaillent ensemble. Voir [Anatomie d'un chart](/fr/charts/concepts/anatomy#kinds).

### Élargissement (widening) {#widening}

Une mise à jour qui demande plus : une capacité, un outil, un canal, une connexion, une réparation, un service en ligne, un serveur MCP ou un besoin. Elle montre toujours de nouveau la première étape de l'installation et n'est jamais appliquée en arrière-plan. Voir [Confiance](/fr/charts/concepts/trust).
