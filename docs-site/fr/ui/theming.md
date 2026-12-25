---
title: "Thèmes"
type: guide
description: "Changer l'apparence des composants UI : jetons, parties et états, classes par partie, emplacements, Tailwind."
---

# Thèmes

À la fin de cette page, les composants UI ont une autre apparence, changée au niveau le plus léger qui suffit :
les jetons, puis les parties et les états, puis des classes par partie, puis les emplacements.

Les éléments ne dessinent aucune couleur, aucun coin ni aucune police à eux : ils lisent des [jetons](/fr/ui/tokens)
(propriétés `--aui-*`). Leur CSS est dans les couches `aui.tokens`, `aui.base`, `aui.motion`, `aui.theme`, avec des
sélecteurs dans `:where()` : toute CSS de la page, hors de ces couches, l'emporte avec une seule classe.

## Les fichiers

| Import | Ce qu'il donne |
|---|---|
| `@altasystem/ui/styles.css` | Les jetons avec des valeurs neutres, la structure de chaque élément, le mouvement |
| `@altasystem/ui/themes/galaxy.css` | Une apparence sombre : accent chaud, coins ronds, la police du système |
| `@altasystem/ui/themes/alta.css` | L'apparence d'Alta, coins carrés, Hanken Grotesk si la page l'a, claire et sombre (`scheme="light"`, `"dark"` ou `"auto"`) |
| Rien | Sans style : les éléments rendent quand même leurs parties, leurs états, le focus et l'ARIA |

Un thème s'applique dans `<alta-provider theme="…">` (ou tout élément avec `data-aui-theme`).

## Quatre niveaux, du plus léger

**1. Les jetons.** La plupart des pages s'arrêtent là.

```css
alta-provider { --aui-color-accent: #6d28d9; --aui-radius-md: 4px; }
```

Un jeton se change là où le thème est posé (sur le provider, ou `[data-aui-theme]`) : un jeton qui en lit un autre
est calculé là où il est déclaré.

**2. Parties et états.** Chaque élément écrit `data-aui` (son nom), `data-state` (une liste fermée) et `data-part` sur
chaque nœud : la [référence](/fr/ui/components/) les liste tous.

```css
[data-aui="run-progress"][data-state="failed"] [data-part="line"] { font-weight: 600; }
```

**3. Des classes par partie**, pour les projets en classes utilitaires : `configure({ classes })` pour la page, ou la
propriété `classes` d'un provider. Les classes sont ajoutées à la partie à chaque rendu. Une partie
appartient à l'élément qui la dessine : le bouton de la carte est l'`action` de l'`agreement` qu'elle contient.

```js
configure({ classes: { "plan-card": { root: "border border-black" }, agreement: { action: "bg-black text-white px-4 py-2" } } });
```

**4. Les emplacements.** Un enfant avec `data-slot="…"` remplace un endroit de l'élément (les `actions` de la carte de plan,
par exemple) sans le copier.

## Tailwind

- v4 : `@import "@altasystem/ui/tailwind.css";` déclare l'ordre des couches, relie les jetons (`bg-aui-accent`,
  `rounded-aui-md`, `duration-aui-base`, `font-aui-display`) et ajoute une variante par état et par partie
  (`aui-running:opacity-80`, `aui-part-action:rounded-none`).
- v3 : `presets: [require("@altasystem/ui/tailwind-preset.cjs")]` donne les mêmes noms.

```html
<alta-plan-card class="aui-planned:ring-2 aui-part-action:rounded-none"></alta-plan-card>
```

## Mouvement

Le mouvement suit `prefers-reduced-motion`. `motion="off"` sur un provider l'arrête pour tout ce qu'il contient.

<NextSteps :items="[
  { title: 'Jetons', text: 'Chaque propriété --aui-* et sa valeur neutre par défaut.', link: '/fr/ui/tokens', kind: 'reference' },
  { title: 'Tous les composants', text: 'Les états et les parties de chaque élément, pour les styliser.', link: '/fr/ui/components/', kind: 'reference' },
  { title: 'Secrets', text: 'Le seul élément dont une page ne peut ni styliser ni lire l’intérieur.', link: '/fr/ui/secrets', kind: 'concept' },
]" />
