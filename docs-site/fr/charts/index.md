---
title: Agent Charts
type: index
description: "Un Agent Chart est un dossier qui dit ce dont un agent a besoin. Les sortes de chart, ce qu'un chart déclare, et la page par où commencer pour chaque tâche."
---

# Agent Charts

Un Agent Chart est un dossier avec un `chart.json` qui dit ce dont un agent a besoin : qui il est, quand il travaille, ses outils, ce qu'il faut demander à son propriétaire. Alta OS le lit, l'installe, prouve qu'il marche, et répare ce qui casse.

Un chart est fait de données, et il est court : quatre champs et un agent suffisent. Le format est un standard ouvert, `alta.chart/0.2` (Apache-2.0), en alpha. Il s'appuie sur [Agent Plugins](https://agent-plugins.org), le format ouvert des compétences et des outils.

```sh [Terminal]
alta chart new morning-brief --kind agent
alta lint morning-brief
alta template morning-brief
```

La première commande écrit le dossier, la deuxième le vérifie avec les règles du moteur, la troisième affiche ce que son installation ferait. Aucune ne change la machine ni ne demande Alta OS : le [Démarrage rapide](/fr/start/quickstart) les lance en cinq minutes.

## Par où commencer

| Pour… | Commencer par |
|---|---|
| Écrire un premier chart et le vérifier, sur toute machine avec Node 20 | [Démarrage rapide](/fr/start/quickstart) |
| Installer un chart sur un Mac et le voir marcher | [Installer un chart sur un Mac](/fr/start/first-install) |
| Voir comment charts, agents, skills, automatisations et flows s'assemblent | [Comment tout s'imbrique](/fr/charts/concepts/overview) |
| Lire `chart.json` champ par champ | [Anatomie d'un chart](/fr/charts/concepts/anatomy) |
| Empaqueter un agent, avec une connexion et un horaire | [Empaqueter un agent](/fr/charts/guides/agent) |
| Donner à un agent une compétence à lui | [Empaqueter une compétence](/fr/charts/guides/skill) |
| Faire agir un agent à une heure donnée | [Planifier un agent](/fr/charts/guides/automations) |
| Construire une équipe avec des outils MCP, des événements et des flows | [Déployer un chart d'équipe](/fr/charts/tour) |
| Venir de Helm | [Venir de Helm](/fr/charts/guides/from-helm) |
| Trouver un chart publié par quelqu'un | [Trouver et installer un chart](/fr/marketplace/find-and-install) |
| Publier un chart | [Publier un chart](/fr/marketplace/publish) |
| Comprendre pourquoi un chart installé ne marche pas | [Trouver pourquoi un chart ne marche pas](/fr/charts/guides/diagnose) |
| Chercher un champ, une commande ou une règle de lint | [Référence des Agent Charts](/fr/charts/reference) |
| Chercher un mot | [Glossaire](/fr/reference/glossary) |

## Les sortes de chart

La sorte est déduite de ce que le chart contient. `alta chart new --kind` écrit un squelette pour cinq d'entre elles.

| Sorte | Ce qu'elle installe | Squelette |
|---|---|---|
| `agent` | un agent | oui (par défaut) |
| `team` | plusieurs agents qui travaillent ensemble | oui |
| `module` | une capacité autour des agents : automatisations, services | oui |
| `skill` | des compétences et des outils MCP pour un agent déjà là | oui |
| `content` | des données pour une app et rien d'autre : rien d'exécuté sur la machine | oui |
| `bundle` | plusieurs charts publiés en une installation, chacun comme sa propre instance : un service entier | non |
| `package` | un outil autonome qu'un module utilise : une commande ou un serveur MCP | non |
| `system`, `runtime` | une couche d'Alta OS lui-même, et le programme qui fait tourner les agents ; réservé aux charts d'Alta | non |

Ce que chaque sorte doit contenir et ne doit pas contenir : [Anatomie d'un chart](/fr/charts/concepts/anatomy#kinds). Un bundle, pas à pas : [Réunir un service entier en un bundle](/fr/charts/guides/bundle).

## Un seul fichier à lire

Voici tout le `chart.json` que `alta chart new` écrit : un nom, une phrase, et un agent avec ses instructions. Les étapes qui créent l'agent, la preuve qu'il est là et ce qui le remet en place sont déduites par le moteur.

<!-- example: docs-site/.generated/chart-quickstart/chart.json -->
```json [morning-brief/chart.json]
(drawn from the CLI)
```

[Chaque champ, expliqué →](/fr/charts/concepts/anatomy)

## Ce qu'un chart déclare

Les questions et les besoins font partie du format court. Le reste va dans l'[extension du moteur](/fr/charts/concepts/anatomy#extensions), pour les charts qui en demandent plus.

| Section | Ce que c'est |
|---|---|
| [Questions](/fr/charts/concepts/values) | Ce que le propriétaire choisit : une heure, un dossier. Jamais un secret, jamais un fournisseur. |
| [Besoins](/fr/charts/concepts/needs) | Un modèle, un canal, un navigateur : le chart nomme la sorte, le propriétaire lie le fournisseur une fois. |
| [Connexions](/fr/charts/concepts/sign-ins) | Les comptes qui sont ceux du chart, connectés dans le navigateur du propriétaire. |
| [Parties](/fr/charts/concepts/parts) | Les étapes de l'installation. Le moteur les déduit ; un chart peut ajouter les siennes, d'une liste fermée. |
| [Dépendances](/fr/charts/concepts/dependencies) | Les charts sur lesquels il s'appuie, et les services qui lui appartiennent. |
| [Localité](/fr/charts/concepts/locality) | À quel point il a besoin du réseau une fois installé, et de quels services en ligne. |

## Comment un chart continue de marcher

| Page | Ce qu'elle explique |
|---|---|
| [Preuves](/fr/charts/concepts/proofs) | Installé, prêt, en vie : des vérifications en lecture seule, qui ne renvoient jamais de secret. |
| [Réparations et accords permanents](/fr/charts/concepts/repairs) | Les corrections qu'un chart peut proposer, celles qui tournent sans demander et celles qui sont demandées. |
| [États](/fr/charts/concepts/conditions) | Les dix états d'une partie, d'une preuve et d'une release. |
| [Confiance](/fr/charts/concepts/trust) | Ce qu'un chart peut demander à une machine, et ce qu'il ne peut jamais demander. |

## Ce qu'un chart peut faire sur une machine

- **Les actions viennent d'une liste fermée.** Un chart nomme des actions livrées avec Alta OS et ne peut pas en ajouter. Le seul code qu'il peut porter est celui des scripts d'un flow, qui tournent une fois approuvés par le propriétaire, fichier par fichier.
- **Un plan avant chaque changement.** `alta install` affiche le plan et n'installe rien ; avec `--yes`, chaque partie tourne dans l'ordre, puis sa preuve est lue.
- **Épinglé.** La bibliothèque installe un chart de la communauté à un commit complet, avec l'empreinte de son dossier.
- **Tout ce qu'il demande est sur la première étape.** Les comptes, ce que chaque agent peut faire, les services en ligne et le niveau de risque calculé.
- **Une nouvelle version qui demande plus redemande.** Elle n'est jamais appliquée en arrière-plan.
- **Les secrets restent sur la machine du propriétaire.** Un chart nomme des comptes, jamais leurs clés.

[Comment marche la confiance →](/fr/charts/concepts/trust)

Référence : [référence des charts](/fr/charts/reference) · [chaque champ de chart.json](/fr/reference/standards/chart) · [erreurs](/fr/reference/errors) · [spécification (en anglais)](/reference/advanced/specs/alta-chart-0.2) · [les commandes `alta`](/fr/reference/cli/)
