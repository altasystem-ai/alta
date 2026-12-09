---
title: "Systèmes"
type: concept
description: "macOS, Linux, Windows et mondes hébergés : comment le contenu dit où il marche, et comment le jeu cache ce qui ne va pas."
---

# Systèmes

Un monde tourne sur le Mac d'un joueur, sur une machine Linux, ou hébergé pour lui sur un serveur qu'il ne voit jamais. Le contenu dit où il marche ; le jeu ne montre à chaque joueur que ce qui va avec sa machine, et dit pourquoi le reste n'est pas là.

<svg class="alta-diagram" viewBox="0 0 480 292" role="img" aria-labelledby="pf-title-fr">
  <title id="pf-title-fr">Où le contenu marche : un fichier déclare ses systèmes et ses besoins, l'hôte se décrit, et le jeu compare : la quête est montrée, adaptée avec une étape par système, ou marquée indisponible avec sa raison.</title>
  <defs><marker id="pf-arrow-fr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path class="arrow" d="M0 0L10 5L0 10z"/></marker></defs>
  <rect class="box" x="20" y="8" width="210" height="84" rx="10"/>
  <text x="36" y="36">Ton contenu</text><text class="dim" x="36" y="60">systèmes, besoins,</text><text class="dim" x="36" y="80">hébergé ou non</text>
  <rect class="box" x="250" y="8" width="210" height="84" rx="10"/>
  <text x="266" y="36">L'hôte du joueur</text><text class="dim" x="266" y="60">système, puce, local</text><text class="dim" x="266" y="80">ou hébergé, ce qu'il a</text>
  <path class="line" d="M125 92V112H355V92"/>
  <path class="line" d="M240 112V132" marker-end="url(#pf-arrow-fr)"/>
  <rect class="box player" x="20" y="136" width="440" height="60" rx="10"/>
  <text x="40" y="162">Le jeu compare</text><text class="dim" x="40" y="182">avant de montrer quoi que ce soit</text>
  <path class="line" d="M87 196V220" marker-end="url(#pf-arrow-fr)"/>
  <path class="line" d="M240 196V220" marker-end="url(#pf-arrow-fr)"/>
  <path class="line" d="M393 196V220" marker-end="url(#pf-arrow-fr)"/>
  <rect class="box" x="20" y="224" width="134" height="60" rx="10"/><text x="34" y="259">Montrée</text>
  <rect class="box" x="173" y="224" width="134" height="60" rx="10"/><text x="187" y="250">Adaptée</text><text class="dim" x="187" y="272">une étape par OS</text>
  <rect class="box" x="326" y="224" width="134" height="60" rx="10"/><text x="340" y="250">Indisponible</text><text class="dim" x="340" y="272">avec sa raison</text>
</svg>

## L'hôte

Chaque monde connaît son hôte : le système (`macos`, `linux`, `windows`), la puce, s'il tourne sur la machine du joueur ou hébergé, et ce qu'il a : un écran, du son, un trousseau, un terminal, des appareils à côté. Un monde hébergé est un serveur Linux qui n'a rien de tout ça : pas de fenêtre à ouvrir, pas de micro, pas de trousseau.

## Ce que déclare le contenu

Une quête, une branche ou un article du store peut déclarer son `support` : les systèmes où il marche, les besoins qu'il a, et s'il marche hébergé. Sans lui, le contenu est fait pour tous les hôtes. Quand une quête ne va pas, le jeu la marque indisponible et dit pourquoi en mots : le mauvais système, un besoin que l'hôte n'a pas, un monde hébergé ; une quête d'un acte facultatif qui ne va pas ne bloque jamais l'histoire.

## Une étape par système

Souvent le but est le même partout et seul le chemin change. Une étape peut alors dire `os` pour n'apparaître que sur un système, ou donner une valeur par système : une autre commande, un autre réglage à ouvrir. Les exécuteurs disent aussi où ils tournent, et certains ne tournent pas du tout dans un monde hébergé ; la carte de plan explique alors pourquoi au lieu d'échouer.

Prends « Autorise le micro ». Sur un Mac, l'étape ouvre le bon panneau des Réglages Système et vérifie l'autorisation. Sur Linux, ce panneau n'existe pas : l'étape est cachée. Dans un monde hébergé, la quête est indisponible, parce qu'il n'y a pas de micro à autoriser.

## Ce que ça implique pour toi

- Déclare `support` quand ton contenu ne marche pas partout, et dis quels besoins il a.
- Utilise `os` ou une valeur par système plutôt qu'une étape qui marche à moitié.
- Essaie ton contenu comme un joueur hébergé : ajoute `&host=hosted` à l'adresse qu'affiche `alta world dev`.

<NextSteps :items="[
  { title: 'Une étape par système', text: 'macOS, Linux, un monde hébergé : une étape chacun.', link: '/fr/guides/quests/per-os', kind: 'guide' },
  { title: 'Support', text: 'Le bloc support, champ par champ.', link: 'https://docs.altasystem.ai/fr/reference/standards/support', kind: 'reference' },
  { title: 'Exécuteurs', text: 'La liste fermée de ce qu’une étape peut lancer.', link: 'https://docs.altasystem.ai/fr/reference/standards/executors', kind: 'reference' },
]" />
