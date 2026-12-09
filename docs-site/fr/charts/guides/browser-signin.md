---
title: Connecter ton agent à un site
type: guide
description: "Donne à ton agent un navigateur connecté aux sites où il travaille : déclare un besoin de navigateur avec ses sites, vérifie-le avec alta lint, et lis les étapes de connexion que reçoit le propriétaire."
---

# Connecter ton agent à un site

Certains travaux se font sur un site sans API : un webmail, le cloud d'une tablette, le portail d'un fournisseur. Ton agent peut les faire dans un navigateur connecté à ce site. Tu ne choisis pas le navigateur et tu ne vois jamais de mot de passe : tu nommes les sites, le moteur donne à l'agent un navigateur qui va avec la machine du propriétaire, et le propriétaire se connecte lui-même à chaque site, une fois.

<Prereqs time="5 minutes">

- Le chart `morning-brief` de [ton premier chart](/fr/charts/quickstart), ou n'importe quel chart d'agent fait avec `alta chart new --kind agent`.
- [Les besoins](/fr/charts/concepts/needs) : un navigateur est un besoin, comme un esprit.

</Prereqs>

<Steps>

<Step title="Demande un navigateur" id="need">

Ajoute un besoin de navigateur dans `needs`, vide pour l'instant :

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

Valide, mais lint t'avertit : un navigateur connecté nulle part sert rarement, et le propriétaire ne verrait pas où il va.

</Step>

<Step title="Nomme les sites" id="sites">

`sites` liste où l'agent doit être connecté. Un site est un nom d'hôte : pas de `https://`, pas de chemin. Écris une adresse à la place et lint la refuse :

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

Écris les noms d'hôte, et mets `"locality": "cloud"` : le navigateur tourne sur la machine du propriétaire, mais les sites sont en ligne.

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

L'avertissement qui reste est la source à compléter, remplie quand tu [publies](/fr/marketplace/publish).

</Step>

<Step title="Lis ce que reçoit le propriétaire" id="owner">

Sur un Mac, l'agent a un profil Chrome à lui, à part de celui du propriétaire : pas de fenêtre surgissante, et la navigation du propriétaire reste hors de portée. Chaque site est une étape de connexion, faite par le propriétaire :

```sh [Terminal]
alta template morning-brief
```

<!-- example: docs-site/.generated/browser/template-mac.txt -->
```text [Sortie : besoins, réseau, connexions]
(drawn from the CLI)
```

Sur une machine hébergée, le navigateur de l'agent est celui du serveur du propriétaire. Le propriétaire s'y connecte par une vue en direct, dans une fenêtre de l'app :

```sh [Terminal]
alta template morning-brief --host hosted-paid
```

<!-- example: docs-site/.generated/browser/template-hosted.txt -->
```text [Sortie : besoins, connexions]
(drawn from the CLI)
```

Le propriétaire tape son mot de passe dans le vrai site. Le moteur ne voit pas la session : l'étape d'un site est faite quand le propriétaire le dit.

</Step>

</Steps>

## Bon à savoir

- Chaque site est un service en ligne sur l'étape de consentement, avec ce qui sort de la machine : ce que l'agent fait sur le site, au nom du propriétaire. Une nouvelle version qui ajoute un site redemande son accord.
- `"optional": true` quand le chart marche sans le navigateur : l'exemple du point du matin lit la boîte mail seulement si le propriétaire l'y connecte. Une machine sans navigateur pour l'agent (un serveur Linux) installe alors le chart sans lui.
- Fonctions : `downloads`, `uploads`, `headful` (une fenêtre sur l'écran du propriétaire ; pas sur une machine hébergée).
- Un propriétaire peut activer, pour toute sa machine, l'extension qui pilote son propre Chrome. Ce n'est jamais le choix par défaut, elle touche chaque site où il est connecté, et l'étape de consentement le dit à chaque fois. Ton chart ne la demande jamais, sauf si tu écris `"accept": ["owner-chrome"]`, ce qui fait monter son risque à élevé.

<NextSteps :items="[
  { title: 'Besoins', text: 'Un esprit, un canal, un navigateur : ce que le propriétaire lie.', link: '/fr/charts/concepts/needs', kind: 'concept' },
  { title: 'Dire ce que ton chart utilise en ligne', text: 'La localité et les services que tu déclares.', link: '/fr/charts/guides/declare-services', kind: 'guide' },
  { title: 'Erreurs de alta lint', text: 'chart.need-sites et les autres.', link: '/fr/reference/errors#chart-need-sites', kind: 'reference' },
]" />
