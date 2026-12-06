---
layout: home
type: landing
title: Docs développeur d'Alta OS
titleTemplate: false
markdownStyles: false
description: Empaquette un agent une fois ; chacun l'installe, avec un oui. Agent Charts, quêtes et univers pour Alta OS, créés, vérifiés et installés avec une seule commande, alta.
---

<div class="alta-landing">

<section class="alta-hero" aria-labelledby="hero-title">
<div class="alta-hero-text">
<p class="alta-eyebrow"><b>CLI</b> alta 0.2 · agent charts, quêtes, univers</p>
<h1 id="hero-title">Construis pour Alta OS, <em>depuis ton terminal</em>.</h1>
<p class="alta-hero-lead">Empaquette un agent une fois ; chacun l'installe, avec un oui. Un Agent Chart est un dossier qui dit ce dont un agent a besoin. <code>alta</code> le crée, le vérifie avec les mêmes règles que le jeu, et l'installe sur une machine, une étape acceptée à la fois.</p>
<div class="alta-cmd alta-hero-cmd"><code><span class="alta-cmd-prompt" aria-hidden="true">$ </span>alta chart new morning-brief --kind agent</code><CopyButton text="alta chart new morning-brief --kind agent" /></div>
<div class="alta-hero-actions">
<a class="alta-btn is-brand" href="/fr/charts/quickstart">Ton premier chart en 5 minutes <span class="arrow">→</span></a>
<a class="alta-btn" href="/fr/charts/">C'est quoi, un Agent Chart ?</a>
</div>
</div>
<HeroTerminal />
</section>

<section class="alta-section" aria-labelledby="path-title">
<div class="alta-section-head"><div><h2 id="path-title">Ton premier Agent Chart, en 5 minutes</h2><p class="alta-section-sub">Trois commandes, un dossier, et un agent que chacun peut installer.</p></div><a class="alta-more" href="/fr/charts/quickstart">Ouvrir le quickstart des charts →</a></div>
<div class="alta-path5">
<a class="alta-path5-step" href="/fr/charts/quickstart#cree-le-chart"><span class="alta-path5-num">1</span><span class="alta-path5-title">Crée un chart</span><span class="alta-path5-text"><code>alta chart new</code> écrit un dossier : <code>chart.json</code> et les fichiers de l'agent.</span></a>
<a class="alta-path5-step" href="/fr/charts/quickstart#verifie-le"><span class="alta-path5-num">2</span><span class="alta-path5-title">Vérifie-le</span><span class="alta-path5-text"><code>alta lint</code> lui passe les règles du jeu. Un chart qui passe est un chart que le jeu accepte.</span></a>
<a class="alta-path5-step" href="/fr/charts/quickstart#installe-le"><span class="alta-path5-num">3</span><span class="alta-path5-title">Installe-le</span><span class="alta-path5-text"><code>alta install</code> affiche le plan. Rien ne change tant que la personne n'a pas dit oui.</span></a>
</div>
<p class="alta-ref-links"><span>Tu écris plutôt des quêtes ?</span> <a href="/fr/quickstart">Ton premier pack de quêtes en 5 minutes</a></p>
</section>

<section class="alta-section" aria-labelledby="docs-title">
<div class="alta-section-head"><h2 id="docs-title">Explorer la doc</h2></div>
<div class="alta-cards4">
<div class="alta-card4"><span class="alta-card4-icon"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 2.5v11l10-5.5z"/></svg></span><a class="alta-card4-title" href="/fr/quickstart">Démarrer</a><p>Installe <code>alta</code>, fais un premier pack, et laisse ton agent travailler avec toi.</p><ul><li><a href="/fr/quickstart">Quickstart</a></li><li><a href="/fr/start/install">Installer la CLI</a></li><li><a href="/fr/start/agents">Avec ton agent</a></li></ul></div>
<div class="alta-card4"><span class="alta-card4-icon"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 3h4a1.5 1.5 0 0 1 1.5 1.5V13a1 1 0 0 0-1-1H2.5zM13.5 3h-4A1.5 1.5 0 0 0 8 4.5V13a1 1 0 0 1 1-1h4.5z"/></svg></span><a class="alta-card4-title" href="/fr/guides/">Créer des mondes</a><p>Tâche par tâche : des quêtes que la machine prouve, des univers, des cinématiques, des missions.</p><ul><li><a href="/fr/guides/quests/create-pack">Créer un pack de quêtes</a></li><li><a href="/fr/guides/universes/create">Créer un univers</a></li><li><a href="/fr/guides/onboarding/variant">Adapter la première session</a></li></ul></div>
<div class="alta-card4"><span class="alta-card4-icon"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 2.5h11v11h-11zM5 5.5h6M5 8h6M5 10.5h3.5"/></svg></span><a class="alta-card4-title" href="/fr/reference/">Référence</a><p>Chaque champ de chaque standard, chaque règle de <code>alta lint</code>, le SDK.</p><ul><li><a href="/fr/reference/standards/quests">Standard des quêtes</a></li><li><a href="/fr/reference/errors">Erreurs</a></li><li><a href="/fr/reference/sdk/">SDK TypeScript</a></li></ul></div>
<div class="alta-card4"><span class="alta-card4-icon"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4.5 6.5 8 3 11.5M8.5 11.5H13"/></svg></span><a class="alta-card4-title" href="/fr/marketplace/">Marketplace</a><p>Trouve des charts dans des dépôts, installe-les avec un oui, publie les tiens.</p><ul><li><a href="/fr/marketplace/find-and-install">Trouver et installer un chart</a></li><li><a href="/fr/marketplace/publish">Publier un chart</a></li><li><a href="/fr/marketplace/badges">Badges</a></li></ul></div>
</div>
</section>

<section class="alta-section" aria-labelledby="guides-title">
<div class="alta-section-head"><h2 id="guides-title">Que veux-tu construire ?</h2><a class="alta-more" href="/fr/guides/">Tous les guides →</a></div>
<div class="alta-guides">
<a class="alta-guide" href="/fr/guides/quests/create-pack"><span class="alta-guide-title">Écrire des quêtes</span><span class="alta-guide-text">Un pack de quêtes que le joueur suit, avec des étapes que le jeu peut prouver.</span></a>
<a class="alta-guide" href="/fr/guides/quests/do-it-step"><span class="alta-guide-title">Faire une étape qui le fait</span><span class="alta-guide-text">Demander, agir après le oui du joueur, puis le prouver par une vérification.</span></a>
<a class="alta-guide" href="/fr/guides/universes/create"><span class="alta-guide-title">Créer un univers</span><span class="alta-guide-text">Renommer et repeindre tout le jeu : mots, couleurs, images.</span></a>
<a class="alta-guide" href="/fr/charts/"><span class="alta-guide-title">Empaqueter un agent</span><span class="alta-guide-text">Un dossier qui dit ce dont l'agent a besoin ; la personne accepte chaque étape.</span></a>
<a class="alta-guide" href="/fr/marketplace/publish"><span class="alta-guide-title">Publier un chart</span><span class="alta-guide-text">L'épingler sur un commit, le lister dans un dépôt de charts, le rendre trouvable.</span></a>
<a class="alta-guide" href="/fr/guides/tools/connect-mcp"><span class="alta-guide-title">Brancher ton agent (MCP)</span><span class="alta-guide-text">Claude Code ou Cursor écrit et vérifie les packs avec toi.</span></a>
</div>
</section>

<section class="alta-section" aria-labelledby="tools-title">
<div class="alta-section-head"><h2 id="tools-title">Les outils</h2></div>
<div class="alta-tools">
<a class="alta-tool" href="/fr/charts/concepts/anatomy"><code>chart.json</code><span class="alta-tool-title">Agent Chart</span><span class="alta-tool-text">Le format de paquet : valeurs, connexions, parties, preuves, réparations.</span></a>
<a class="alta-tool" href="/fr/reference/cli/"><code>alta</code><span class="alta-tool-title">CLI</span><span class="alta-tool-text">Créer, vérifier, prévisualiser et empaqueter depuis un terminal.</span></a>
<a class="alta-tool" href="/fr/reference/sdk/"><code>@altasystem/sdk</code><span class="alta-tool-title">SDK TypeScript</span><span class="alta-tool-text">Les mêmes vérifications en bibliothèque : ni disque, ni réseau.</span></a>
<a class="alta-tool" href="/fr/reference/mcp/"><code>alta mcp --author</code><span class="alta-tool-title">Serveur MCP</span><span class="alta-tool-text">Neuf outils pour un agent qui écrit des packs avec toi.</span></a>
</div>
<p class="alta-ref-links"><span>Référence :</span> <a href="/fr/reference/standards/">Standards</a> · <a href="/fr/reference/errors">Erreurs</a> · <a href="/fr/concepts/">Concepts</a> · <a href="/fr/recipes/">Recettes</a> · <a href="/fr/marketplace/">Marketplace</a> · <a href="/fr/ui/">Composants UI</a> · <a href="/fr/contribute/">Contribuer</a> · <a href="/fr/changelog">Journal des changements</a></p>
</section>

</div>
