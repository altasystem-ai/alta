---
title: "Le panneau de quête"
type: guide
description: "Le panneau de quête : ses tailles, comment la page lui laisse la place, et une quête dedans."
---

# Le panneau de quête

`<alta-quest-rail>` tient une quête à côté de la page : un en-tête (où elle en est, son avancement, son titre, le choix
de taille), la [chaîne d'étapes](https://docs.altasystem.ai/fr/ui/components/step-chain) au milieu, et ce que la finir ouvre en bas. Il ne sait
rien des runs : chaque étape dessine sa carte de plan, son accord, sa progression et sa preuve.

## Tailles

| Taille | Ce qu'elle fait |
|---|---|
| normale | une colonne sur le côté, 380 px par défaut ; son bord se tire de 320 à 560 px, ou bouge avec les flèches |
| large | une colonne plus large |
| plein écran | par-dessus la page, en dialogue modal : le focus reste dedans, Échap revient à la taille d'avant |
| replié | un onglet de 56 px ; le reste du panneau est inerte |

Sous 720 px de large, c'est une feuille du bas dont la poignée passe par trois hauteurs (aperçu, moitié, plein).
Tirer n'est jamais le seul moyen : chaque taille a son bouton.

`persist="<clé>"` garde la taille et la largeur dans `localStorage` pour la prochaine visite. `side="start"` le met à
gauche.

## La page se pousse

Le panneau dit sa taille à chaque changement, pour que la page lui laisse la place qu'il prend :

```js
rail.addEventListener("alta-rail-size", e => {
  const { size, width } = e.detail;      // width vaut 0 quand c'est une feuille
  document.body.style.setProperty("--rail-w", size === "full" ? "0px" : `${width}px`);
});
rail.addEventListener("alta-rail-toggle", e => console.log("replié :", e.detail.collapsed));
```

Le jeu fait exactement ça : la largeur déplace le centre de la caméra (le monde se dessine dans la partie libre), la
barre du haut, les quêtes suivies, la barre d'actions et la carte du guide. En plein écran, rien n'est pris au monde ;
replié, il reprend toute la fenêtre ; sur téléphone, la hauteur de la feuille reste libre en bas.

## Une quête dedans

```js
rail.quest = { id: "core.wake", title: { en: "Wake your Daemon", fr: "Réveille ton Daemon" }, steps: [/* … */] };
```

Les étapes sont celles d'un pack de quêtes (`alta.game`) : la sorte de chacune décide de ce que son corps dessine (un
groupe de choix, un formulaire de valeurs, une connexion, une carte de plan avec son accord). Le panneau est linéaire :
l'étape à faire est ouverte, les étapes faites se replient et se rouvrent par leur titre (un choix rouvert s'y change),
les étapes à venir sont visibles mais ne s'ouvrent pas.

## Pour la suite

- [`<alta-quest-rail>` dans la référence](/fr/ui/components/quest-rail) : chaque état, partie et événement.
- [`<alta-step-chain>`](https://docs.altasystem.ai/fr/ui/components/step-chain).
