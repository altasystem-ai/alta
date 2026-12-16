---
title: Connecter un agent à un site
type: guide
description: "Déclarer un besoin de navigateur avec ses sites, le vérifier avec alta lint, et lire les étapes de connexion que reçoit le propriétaire pour chaque site."
---

# Connecter un agent à un site

À la fin de cette page, le chart `morning-brief` demande un navigateur connecté à deux sites, `alta lint` l'accepte, et les étapes de connexion que reçoit son propriétaire ont été lues.

Certains travaux se font sur un site sans API : un webmail, le cloud d'une tablette, le portail d'un fournisseur. Un agent peut les faire dans un navigateur connecté à ce site. L'auteur nomme les sites. Le moteur choisit un navigateur qui va avec la machine du propriétaire, et le propriétaire se connecte à chaque site une fois, dans le vrai site : le chart ne contient jamais de mot de passe.

<Prereqs time="5 minutes">

- Le chart `morning-brief` du [Démarrage rapide](/fr/start/quickstart), ou n'importe quel chart d'agent fait avec `alta chart new --kind agent`.
- [Les besoins](/fr/charts/concepts/needs) : un navigateur est un besoin, comme un esprit.

</Prereqs>

<Steps>

<Step title="Demander un navigateur" id="need">

Ajouter un besoin de navigateur dans `needs`, vide pour l'instant :

```json [morning-brief/chart.json : needs.browser]
"browser": {}
```

```sh [Terminal]
alta lint morning-brief
```

<!-- example: docs-site/.generated/browser/lint-no-site.txt -->
```text [Sortie]
(drawn from the CLI)
```

La première ligne commence par `ok` : le chart est valide. Lint ajoute un avertissement (<ErrorRef id="chart.need-sites" />) : un navigateur connecté nulle part sert rarement, et l'étape d'accord ne pourrait pas dire où il va.

</Step>

<Step title="Nommer les sites" id="sites">

`sites` liste où l'agent doit être connecté. Les sites sont en ligne : régler d'abord le niveau du chart, en changeant `"locality"` de `"local-first"` à `"cloud"` dans `chart.json`. Le navigateur tourne toujours sur la machine du propriétaire. Si `local-first` reste en place, lint ajoute <ErrorRef id="chart.locality-floor" /> aux deux résultats ci-dessous.

Un site est un nom d'hôte : pas de `https://`, pas de chemin. Avec une adresse à la place, lint refuse :

```json [morning-brief/chart.json : needs.browser]
"browser": { "sites": ["https://mail.google.com/mail"] }
```

```sh [Terminal]
alta lint morning-brief
```

<!-- example: docs-site/.generated/browser/lint-bad-site.txt -->
```text [Sortie]
(drawn from the CLI)
```

La première ligne commence par `FAIL` et le code de sortie est 1 : la même règle est maintenant une erreur. Écrire les noms d'hôte, en minuscules, de 1 à 8. Les deux champs se lisent alors :

<!-- example: docs-site/.generated/browser/needs.json -->
```json [morning-brief/chart.json : locality, needs]
(drawn from the CLI)
```

```sh [Terminal]
alta lint morning-brief
```

<!-- example: docs-site/.generated/browser/lint-ok.txt -->
```text [Sortie]
(drawn from the CLI)
```

La dernière ligne compte `0 errors`. L'avertissement qui reste est la source à compléter, remplie à la [publication](/fr/marketplace/publish).

</Step>

<Step title="Lire ce que reçoit le propriétaire" id="owner">

`alta template` affiche le plan que le propriétaire lit avant d'installer. La commande n'écrit rien. Sur un Mac, l'agent a un profil Chrome à lui, à part de celui du propriétaire : pas de fenêtre surgissante, et la navigation du propriétaire reste hors de portée. Chaque site est une étape de connexion, faite par le propriétaire :

```sh [Terminal]
alta template morning-brief
```

<!-- example: docs-site/.generated/browser/template-mac.txt -->
```text [Sortie : besoins, réseau, connexions]
(drawn from the CLI)
```

Trois sections du plan sont montrées ici. Sous `needs`, la ligne du navigateur nomme les deux sites. Sous `network`, chaque site est un service en ligne, avec ce qui sort de la machine. Sous `sign-ins`, `need-browser-site-1` et `need-browser-site-2` sont les deux étapes que fait le propriétaire. Chacune lance `browser.signin` : une fenêtre du navigateur de l'agent s'ouvre sur le site, le propriétaire se connecte puis quitte la fenêtre, et le moteur lit ensuite, sans la valeur d'aucun cookie, que le profil garde une session pour le site et jusqu'à quand. Système › Sources liste chaque site avec son état et un bouton pour se reconnecter.

Sur une machine hébergée, le navigateur de l'agent est celui du serveur du propriétaire, et le plan le dit :

```sh [Terminal]
alta template morning-brief --host hosted-paid
```

<!-- example: docs-site/.generated/browser/template-hosted.txt -->
```text [Sortie : besoins, connexions]
(drawn from the CLI)
```

<Callout type="soon">

La vue en direct que nomment ces étapes de connexion est conçue, pas encore construite. `--host hosted-paid` affiche déjà le plan d'une machine hébergée : un chart peut être vérifié contre lui dès aujourd'hui.

</Callout>

Sur l'une comme sur l'autre, le propriétaire tape son mot de passe dans le vrai site. Sur une machine hébergée, le moteur ne voit pas encore la session : l'étape d'un site est faite quand le propriétaire le dit.

</Step>

</Steps>

## Bon à savoir

- Chaque site est un service en ligne sur l'étape d'accord, avec ce qui sort de la machine : ce que l'agent fait sur le site, au nom du propriétaire. Une nouvelle version qui ajoute un site repasse par l'étape d'accord.
- Écrire `"optional": true` quand le chart marche sans le navigateur : le chart peut alors rester `local-first`. Un propriétaire qui a choisi 100 % local, ou une machine sans navigateur pour l'agent (un serveur Linux), installe le chart sans lui.
- Fonctions : `downloads`, `uploads`, `headful` (une fenêtre sur l'écran du propriétaire). Une machine hébergée n'a pas `headful` : un chart qui l'exige ne peut pas y être installé.
- Un propriétaire peut activer, pour toute sa machine, l'extension qui pilote son propre Chrome. Ce n'est jamais le choix par défaut, elle touche chaque site où il est connecté, et l'étape d'accord le dit à chaque fois.
- Un chart nomme cette extension seulement avec `"accept": ["owner-chrome"]` : son risque devient élevé et, avec ce seul fournisseur dans `accept`, une machine où l'extension est éteinte ne peut pas installer le chart.

<NextSteps :items="[
  { title: 'Besoins', text: 'Un esprit, un canal, un navigateur : ce que le propriétaire lie.', link: '/fr/charts/concepts/needs', kind: 'concept' },
  { title: 'Déclarer les services en ligne', text: 'La localité et les services que déclare un chart.', link: '/fr/charts/guides/declare-services', kind: 'guide' },
  { title: 'Erreurs de alta lint', text: 'chart.need-sites et les autres.', link: '/fr/reference/errors#chart-need-sites', kind: 'reference' },
]" />
