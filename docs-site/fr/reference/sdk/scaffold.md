---
title: "scaffold"
type: "reference"
outline: [2,2]
---


# `scaffold` {#top}

Les fichiers qu'écrit `alta chart new`, sous forme de données : un départ valide pour chaque sorte de chart.

<p class="alta-lang-note">Les signatures et leurs descriptions sont en anglais, comme le code.</p>

## Exemple {#example}

<!-- example: examples/sdk/scaffold.mjs -->
```js [example.mjs]
(drawn from the example)
```

Lance-le depuis un dossier où le paquet est installé : `node example.mjs`.

<!-- example: docs-site/.generated/sdk/scaffold.txt -->
```text [Sortie]
(drawn from the run)
```

## Fonctions {#functions}

### `chartScaffold` {#chartscaffold}

```ts
function chartScaffold(id: string, kind: ChartScaffoldKind): ScaffoldFile[]
```

The files of a new chart folder (paths relative to it).

## Voir aussi

- [SDK](/fr/reference/sdk/)
- [Erreurs](/fr/reference/errors)
