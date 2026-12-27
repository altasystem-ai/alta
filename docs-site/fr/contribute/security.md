---
title: Signaler une faille
type: guide
description: "Signaler en privé un problème de sécurité d'Alta OS, savoir ce qui se passe ensuite, et voir ce que le modèle de sécurité protège et ce qu'il ne protège pas."
---

# Signaler une faille

À la fin de cette page, le signalement est chez les mainteneurs, écrit pour que l'un d'eux puisse le reproduire sans vrai compte, et la suite est connue. Un problème de sécurité se signale en privé, jamais dans une issue, une pull request ou une discussion publique.

Après les étapes, un court tour du modèle de sécurité dit ce qui compte comme une faille ici.

<Steps>

<Step title="Ouvrir un signalement privé" id="report">

Sur GitHub, ouvrir l'onglet **Security** du dépôt et choisir **Report a vulnerability**. Seuls les mainteneurs le voient. Écrire en anglais ou en français. L'adresse e-mail pour un signalement sans compte GitHub est dans [SECURITY.md](https://github.com/altasystem-ai/alta/blob/main/SECURITY.md).

</Step>

<Step title="Dire ce qu'un attaquant peut faire" id="content">

Indiquer :

- ce qu'un attaquant peut faire, et ce qu'il lui faut d'abord : un chart malveillant, une page web locale, une pull request, un accès à la machine ;
- la version ou le commit, le système, et si le serveur tournait sur la machine du propriétaire ou hébergé ;
- les étapes pour reproduire, de préférence avec les faux programmes qu'utilisent les tests du dépôt plutôt qu'un vrai compte ;
- ce que le code aurait dû refuser.

Ne jamais envoyer un vrai secret (un jeton, un mot de passe, une clé), le sien ou celui de quelqu'un. Si un secret fuit, dire où il apparaît, pas sa valeur.

</Step>

<Step title="Ce qui se passe ensuite" id="next">

Le projet est petit ; ce sont des objectifs, pas des promesses.

| Étape | Objectif |
|---|---|
| Accusé de réception du signalement | 3 jours ouvrés |
| Première analyse : confirmée, ou pourquoi non | 10 jours ouvrés |
| Correctif ou contournement d'un problème confirmé, élevé ou critique | 30 jours |
| Avis public | quand un correctif est sorti, ou après 90 jours, en accord avec l'auteur du signalement |

L'auteur du signalement est cité dans l'avis, sauf s'il préfère ne pas l'être. Il n'y a pas de prime payée.

</Step>

</Steps>

## Ce qui est concerné

Le serveur local (son jeton, ses contrôles Host et Origin, ses routes, les fichiers qu'il garde et le traitement des secrets), les exécuteurs et le moteur d'exécution, l'admission des charts (le validateur, l'étape d'accord, les élargissements, les réparations et les accords permanents), la CLI `alta` et le serveur MCP auteur, l'installeur et les hooks du moteur, l'application de bureau, et les workflows de CI du dépôt.

Hors de ce dépôt : OpenClaw lui-même, les fournisseurs de modèles et les autres services auxquels un chart parle, et les charts tiers du store ou d'un autre dépôt de charts. Pour ceux-là, utiliser le lien de signalement du chart : voir [Signaler un chart](/fr/marketplace/report). Un chart malveillant mérite quand même d'être signalé aux mainteneurs, car le validateur aura peut-être besoin d'une nouvelle règle.

## Le modèle de sécurité, en bref

Un chart suit un chemin fixe, et chaque étape est une frontière :

1. **Le fichier du chart est une donnée non fiable.** Il est lu, jamais exécuté : pas de gabarits, pas de scripts, pas d'expressions.
2. **Le validateur** refuse tout ce qui sort des listes fermées (exécuteurs, types de vérification, routes, actions, capacités, outils). Un chart communautaire rencontre aussi des planchers : pas de liste d'exécution autorisée, pas d'outil dangereux, pas de script. Un chart ne dit jamais qu'il a été relu ni d'où il vient : le dépôt qui le liste le dit, avec un commit complet et une empreinte. Le même code tourne dans `alta lint`, sur la machine et dans un dépôt de charts.
3. **L'accord.** Avant que quoi que ce soit tourne, le propriétaire voit ce que le chart demande : capacités, permissions de chaque agent, connexions, réparations, et les services en ligne avec ce qui sort de la machine. Une nouvelle version qui demande plus redemande.
4. **Les exécuteurs** sont une liste fermée écrite dans le code : une carte de plan, l'accord du propriétaire, une liste d'arguments fixe, et une capacité avec laquelle le propriétaire démarre le serveur. Toutes les capacités sont coupées par défaut.
5. **Le runtime** qui fait tourner l'agent, OpenClaw par exemple, applique son propre bac à sable et sa politique d'outils.

Le serveur local n'écoute que sur 127.0.0.1, vérifie un jeton aléatoire à chaque appel, le Host et l'Origin exacts, et n'écrit jamais un secret dans un journal, une URL, un fichier d'une app ou le journal d'exécution.

Ce que le modèle ne couvre pas, dit simplement : le texte d'un chart oriente un agent, et aucun validateur ne peut prouver ce qu'il lui fera faire ; la localité d'un chart est déclarée et vérifiée contre ce qu'il nomme, pas imposée sur le réseau ; l'application propre d'OpenClaw, une machine compromise et ce qu'un fournisseur de modèle voit par construction restent dehors. Le modèle complet : [SECURITY-MODEL.md](https://github.com/altasystem-ai/alta/blob/main/docs/oss/SECURITY-MODEL.md), et les menaces une par une : [THREAT-MODEL.md](https://github.com/altasystem-ai/alta/blob/main/docs/oss/THREAT-MODEL.md) (en anglais).

<NextSteps :items="[
  { title: 'Confiance', text: 'Un chart, ce sont des données : ce qu’il peut nommer, et ce que le propriétaire voit d’abord.', link: '/fr/charts/concepts/trust', kind: 'concept' },
  { title: 'Localité et services en ligne', text: 'Ce qu’un chart dit utiliser en ligne, et ce qui est vérifié.', link: '/fr/charts/concepts/locality', kind: 'concept' },
  { title: 'Signaler un chart', text: 'Un chart du store qui est faux ou dangereux.', link: '/fr/marketplace/report', kind: 'guide' },
]" />
