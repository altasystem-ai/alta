---
title: Signaler une faille
type: guide
description: "Signale un problème de sécurité d'Alta OS en privé, sache ce qui se passe ensuite, et vois ce que le modèle de sécurité protège et ce qu'il ne protège pas."
---

# Signaler une faille

Un problème de sécurité se signale en privé, jamais dans une issue, une pull request ou une discussion publique. Tu vas envoyer un signalement qu'un mainteneur peut reproduire sans vrai compte, et savoir à quoi t'attendre ensuite. Plus bas, un court tour du modèle de sécurité te dit ce qui compte comme une faille ici.

<Steps>

<Step title="Ouvre un signalement privé" id="report">

Sur GitHub, ouvre l'onglet **Security** du dépôt et choisis **Report a vulnerability**. Seuls les mainteneurs le voient. Écris en anglais ou en français. Les autres façons de joindre les mainteneurs sont dans [SECURITY.md](https://github.com/altasystem-ai/alta/blob/main/SECURITY.md).

</Step>

<Step title="Dis ce qu'un attaquant peut faire" id="content">

Indique :

- ce qu'un attaquant peut faire, et ce qu'il lui faut d'abord : un chart malveillant, une page web locale, une pull request, un accès à la machine ;
- la version ou le commit, le système, et si le serveur tournait sur la machine de la personne ou hébergé ;
- les étapes pour reproduire, de préférence avec les faux programmes qu'utilisent les tests du dépôt plutôt qu'un vrai compte ;
- ce que tu attendais que le code refuse.

N'envoie jamais un vrai secret (un jeton, un mot de passe, une clé), le tien ou celui de quelqu'un. Si un secret fuit, dis où il apparaît, pas sa valeur.

</Step>

<Step title="Ce qui se passe ensuite" id="next">

Le projet est petit ; ce sont des objectifs, pas des promesses.

| Étape | Objectif |
|---|---|
| On accuse réception | 3 jours ouvrés |
| Première analyse : confirmée, ou pourquoi non | 10 jours ouvrés |
| Correctif ou contournement d'un problème confirmé, élevé ou critique | 30 jours |
| Avis public | quand un correctif est sorti, ou après 90 jours, d'accord avec toi |

Tu es cité dans l'avis, sauf si tu préfères ne pas l'être. Il n'y a pas de prime payée.

</Step>

</Steps>

## Ce qui est concerné

Le serveur local (son jeton, ses contrôles Host et Origin, ses routes, les fichiers qu'il garde et le traitement des secrets), les exécuteurs et le moteur d'exécution, l'admission des charts (le validateur, l'étape d'accord, les élargissements, les réparations et les accords permanents), la CLI `alta` et le serveur MCP auteur, l'installeur et les hooks du moteur, l'application de bureau, et les workflows de CI du dépôt.

Hors de ce dépôt : OpenClaw lui-même, les fournisseurs de modèles et les autres services auxquels un chart parle, et les charts tiers (utilise le lien de signalement du chart : voir [Signaler un chart](/fr/marketplace/report) ; un chart malveillant vaut quand même la peine de nous le dire, car le validateur aura peut-être besoin d'une nouvelle règle).

## Le modèle de sécurité, en bref

Un chart suit un chemin fixe, et chaque étape est une frontière :

1. **Le fichier du chart est une donnée non fiable.** Il est lu, jamais exécuté : pas de gabarits, pas de scripts, pas d'expressions.
2. **Le validateur** refuse tout ce qui sort des listes fermées (exécuteurs, types de vérification, routes, actions, capacités, outils). Un chart communautaire rencontre aussi des planchers : pas de liste d'exécution autorisée, pas d'outil dangereux, pas de drapeau `verified`, une source épinglée sur un commit complet et une empreinte. Le même code tourne dans `alta lint`, sur la machine et dans un dépôt de charts.
3. **L'accord.** Avant que quoi que ce soit tourne, la personne voit ce que le chart demande : capacités, permissions de chaque agent, connexions, réparations, et les services en ligne avec ce qui sort de la machine. Une nouvelle version qui demande plus redemande.
4. **Les exécuteurs** sont une liste fermée écrite dans le code : une carte de plan, le oui de la personne, une liste d'arguments fixe, et une capacité avec laquelle la personne démarre le serveur. Toutes les capacités sont coupées par défaut.
5. **Le programme** qui fait tourner l'agent (OpenClaw) applique son propre bac à sable et sa politique d'outils.

Le serveur local n'écoute que sur 127.0.0.1, vérifie un jeton aléatoire à chaque appel, le Host et l'Origin exacts, et n'écrit jamais un secret dans un journal, une URL, un fichier d'une app ou le journal d'exécution.

Ce que le modèle ne couvre pas, dit simplement : le texte d'un chart oriente un agent, et aucun validateur ne peut prouver ce qu'il lui fera faire ; la localité d'un chart est déclarée et vérifiée contre ce qu'il nomme, pas imposée sur le réseau ; l'application propre d'OpenClaw, une machine compromise et ce qu'un fournisseur de modèle voit par construction restent dehors. Le modèle complet : [SECURITY-MODEL.md](https://github.com/altasystem-ai/alta/blob/main/docs/oss/SECURITY-MODEL.md), et les menaces une par une : [THREAT-MODEL.md](https://github.com/altasystem-ai/alta/blob/main/docs/oss/THREAT-MODEL.md) (en anglais).

<NextSteps :items="[
  { title: 'Confiance', text: 'Pourquoi un chart d’un inconnu s’installe sans risque.', link: '/fr/charts/concepts/trust', kind: 'concept' },
  { title: 'Localité et services en ligne', text: 'Ce qu’un chart dit utiliser en ligne, et ce qui est vérifié.', link: '/fr/charts/concepts/locality', kind: 'concept' },
  { title: 'Signaler un chart', text: 'Un chart qui se comporte mal dans un dépôt.', link: '/fr/marketplace/report', kind: 'guide' },
]" />
