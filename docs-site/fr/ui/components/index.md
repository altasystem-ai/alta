---
title: "Tous les composants"
type: "reference"
description: "Les éléments de @altasystem/ui, générés depuis le manifeste de la bibliothèque. Chacun est un Custom Element dans le DOM léger : stylise-le avec data-aui, data-state et data-part."
---

# Tous les composants

Les éléments de `@altasystem/ui`, générés depuis le manifeste de la bibliothèque. Chacun est un Custom Element dans le DOM léger : stylise-le avec `data-aui`, `data-state` et `data-part`.

| Composant | Balise | Ce que c'est |
|---|---|---|
| [provider](/fr/ui/components/provider) | `<alta-provider>` | Donne à tout ce qu'il contient un client, une langue, un thème, un mode clair ou sombre et le mouvement. Sans apparence. |
| [plan-card](/fr/ui/components/plan-card) | `<alta-plan-card>` | Ce qu'un run ferait, avant que rien ne soit écrit : le titre, ce qui s'installe ou change, le coût, les détails repliés. |
| [agreement](/fr/ui/components/agreement) | `<alta-agreement>` | Le oui de la personne à un plan, avec ce qu'il demande (une capacité, une permission, une connexion). Rien ne tourne avant. |
| [run-progress](/fr/ui/components/run-progress) | `<alta-run-progress>` | Un run en cours, puis sa fin : une barre, la dernière activité en mots, arrêter, le journal replié, les lignes d'échec. |
| [proof-badge](/fr/ui/components/proof-badge) | `<alta-proof-badge>` | Ce que la machine prouve d'une étape : en vérification, prouvée, en échec, ou sur ta parole. |
| [condition](/fr/ui/components/condition) | `<alta-condition>` | L'état d'un chart installé (prêt, dérivé, en réparation, en échec…), en point, en étiquette ou en ligne. |
| [secret-field](/fr/ui/components/secret-field) | `<alta-secret-field>` | Un champ mot de passe que la page ne peut pas lire : la valeur ne va qu'au serveur de la personne, une fois, puis s'efface. |
| [choice-group](/fr/ui/components/choice-group) | `<alta-choice-group>` | Une réponse parmi quelques-unes, chacune avec ce qu'elle demande à la machine ; une option impossible est grisée avec sa raison. |
| [resource-gate](/fr/ui/components/resource-gate) | `<alta-resource-gate>` | Ce qu'une étape demande à la machine (mémoire, disque, puce), en phrase ou en pastilles. |
| [values-form](/fr/ui/components/values-form) | `<alta-values-form>` | Les valeurs dont un run a besoin (un nom, un fuseau, une clé), vérifiées pendant la saisie. |
| [signin](/fr/ui/components/signin) | `<alta-signin>` | Une connexion à un outil : un lien, un code d'appareil, un e-mail, un secret, ou la fenêtre de l'outil. |
| [step-chain](/fr/ui/components/step-chain) | `<alta-step-chain>` | Les étapes d'une liste dans l'ordre (un plan d'installation, un flow) : celle à faire ouverte, celles faites repliées, celles à venir visibles mais fermées. La ligne de l'étape est dite par quelqu'un, avec un nom et une image (`<alta-narrator-line>`) ; `line="plain"` la dit en simple phrase. |
| [setup](/fr/ui/components/setup) | `<alta-setup>` | Toute l'installation d'une machine en quelques écrans : ses questions, ce qui sera installé et l'unique accord, l'installation avec son avancée, puis la fin. À côté, une carte de l'agent se remplit à chaque réponse. Il joue les `screens` d'un guide. |
| [terminal](/fr/ui/components/terminal) | `<alta-terminal>` | Ce que fait un run, comme un terminal le montre : la commande exacte avec Copier, puis sa sortie au fil de l'eau, secrets masqués. Replié par défaut. |
| [system-list](/fr/ui/components/system-list) | `<alta-system-list>` | Ce qui tourne sur cette machine (provisoire) : onglets par type avec leur nombre, lignes groupées à faire, installé, disponible et hors chart, chacune avec sa conformité et sa santé ; un tiroir au clic. |
| [system-drawer](/fr/ui/components/system-drawer) | `<alta-system-drawer>` | Le tiroir unique de la vue Système (provisoire) : un chart ou un objet, sa conformité et sa santé avec la raison, sa dernière réparation, son action, et des liens vers d'où il vient et ce qu'il contient. |
| [connection-list](/fr/ui/components/connection-list) | `<alta-connection-list>` | Les connexions d'une machine d'un type (provisoire) : ses canaux, ses sources ou ses comptes, connectés puis disponibles, chacun avec ce à quoi il sert, son état, qui l'a réglé, qui s'en sert et son unique action. |
| [flow-list](/fr/ui/components/flow-list) | `<alta-flow-list>` | Les flows installés sur une machine : d'abord ce qui attend une réponse, puis chaque flow avec ses étapes, son dernier run et un bouton pour le lancer. |
| [run-list](/fr/ui/components/run-list) | `<alta-run-list>` | Les runs d'un flow, une ligne chacun : état, titre, début, durée, étapes faites, qui il attend, moteur. |
| [flow-header](/fr/ui/components/flow-header) | `<alta-flow-header>` | L'en-tête de la page d'un flow : le chemin de retour, son titre et sa version, son résumé, le bouton pour le lancer, ses problèmes et fichiers à approuver. |
| [run-header](/fr/ui/components/run-header) | `<alta-run-header>` | L'en-tête de la page d'un run : le chemin de retour, son titre et son état, une ligne de faits, la page du moteur et l'annulation, les étapes faites. |
| [flow-step](/fr/ui/components/flow-step) | `<alta-flow-step>` | Le panneau d'une étape : qui la fait et son code, ou avec un run l'état de chaque élément, les commentaires, les fichiers et le formulaire de réponse. |
| [flow-start](/fr/ui/components/flow-start) | `<alta-flow-start>` | Le formulaire qui lance un run à partir des entrées du flow, avec les fichiers à lire et approuver d'abord. |
| [chart-catalog](/fr/ui/components/chart-catalog) | `<alta-chart-catalog>` |  |
| [chart-preview](/fr/ui/components/chart-preview) | `<alta-chart-preview>` |  |
| [chart-detail](/fr/ui/components/chart-detail) | `<alta-chart-detail>` |  |
