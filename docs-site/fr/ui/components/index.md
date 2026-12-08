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
| [step-chain](/fr/ui/components/step-chain) | `<alta-step-chain>` | Les étapes d'une quête dans l'ordre : celle à faire ouverte, celles faites repliées, celles à venir visibles mais fermées. La ligne de l'étape est celle du guide, avec son nom et son avatar ; `line="plain"` la dit en simple phrase. |
| [narrator-line](/fr/ui/components/narrator-line) | `<alta-narrator-line>` | Une ligne dite par le guide, tapée lettre à lettre, avec un ton. |
| [unlock-tags](/fr/ui/components/unlock-tags) | `<alta-unlock-tags>` | Ce que finir une quête ouvre : compétences, agents, automatisations, charts, quêtes. |
| [achievement-toast](/fr/ui/components/achievement-toast) | `<alta-achievement-toast>` | Un court message quand quelque chose est prouvé ou fini. |
| [quest-rail](/fr/ui/components/quest-rail) | `<alta-quest-rail>` | Le panneau qui tient une quête à côté de la page : normal, large, plein écran ou replié ; une feuille du bas sur téléphone ; à la demande, il ne s'ouvre que quand une étape a besoin de toi. |
| [journey](/fr/ui/components/journey) | `<alta-journey>` | Les étapes d'un guide hors du jeu, dans l'ordre : faites, maintenant, à faire, ou pas utiles ici ; avec `play`, l'étape à faire se joue sous la liste (`line="plain"` passe à sa chaîne). |
| [terminal](/fr/ui/components/terminal) | `<alta-terminal>` | Ce que fait un run, comme un terminal le montre : la commande exacte avec Copier, puis sa sortie au fil de l'eau, secrets masqués. Replié par défaut. |
| [system-list](/fr/ui/components/system-list) | `<alta-system-list>` | Ce qui tourne sur cette machine (provisoire) : onglets par type avec leur nombre, lignes groupées à faire, installé, disponible et hors chart, chacune avec sa conformité et sa santé ; un tiroir au clic. |
| [system-drawer](/fr/ui/components/system-drawer) | `<alta-system-drawer>` | Le tiroir unique de la vue Système (provisoire) : un chart ou un objet, sa conformité et sa santé avec la raison, sa dernière réparation, son action, et des liens vers d'où il vient et ce qu'il contient. |
