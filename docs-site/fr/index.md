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
<p class="alta-eyebrow"><b>CLI</b> alta 0.2 · écris un chart, publie-le, branche un runtime</p>
<h1 id="hero-title">Construis pour Alta OS, <em>depuis ton terminal</em>.</h1>
<p class="alta-hero-lead">Empaquette un agent une fois ; chacun l'installe, avec un oui. Un Agent Chart est un dossier qui dit ce dont un agent a besoin. <code>alta</code> le crée, le vérifie avec les mêmes règles que le jeu, et l'installe sur une machine, une étape acceptée à la fois.</p>
<div class="alta-cmd alta-hero-cmd"><code><span class="alta-cmd-prompt" aria-hidden="true">$ </span>alta chart new morning-brief --kind agent</code><CopyButton text="alta chart new morning-brief --kind agent" /></div>
<div class="alta-hero-actions">
<a class="alta-btn is-brand" href="/fr/charts/quickstart">Ton premier chart en 5 minutes <span class="arrow">→</span></a>
<a class="alta-btn" href="/fr/start/kubernetes">Si tu connais Kubernetes</a>
</div>
</div>
<HeroTerminal />
</section>

<section class="alta-section" aria-labelledby="paths-title">
<div class="alta-section-head"><div><h2 id="paths-title">Trois chemins</h2><p class="alta-section-sub">Prends celui pour lequel tu es venu. Chacun commence par une commande.</p></div><a class="alta-more" href="/fr/charts/quickstart">Tout Démarrer →</a></div>
<div class="alta-cards4">
<div class="alta-card4"><span class="alta-card4-icon"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 2.5v11l10-5.5z"/></svg></span><a class="alta-card4-title" href="/fr/charts/">Écrire un chart</a><p>Un dossier, <code>chart.json</code>, qui dit ce dont un agent a besoin. <code>alta lint</code> le vérifie avec les règles du jeu.</p><ul><li><a href="/fr/charts/quickstart">Ton premier chart en 5 minutes</a></li><li><a href="/fr/charts/guides/agent">Empaqueter un agent</a></li><li><a href="/fr/charts/guides/from-helm">Si tu viens de Helm</a></li></ul></div>
<div class="alta-card4"><span class="alta-card4-icon"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4.5 6.5 8 3 11.5M8.5 11.5H13"/></svg></span><a class="alta-card4-title" href="/fr/marketplace/publish">Publier et vendre</a><p><code>alta publish</code> épingle ton chart sur un commit ; un dépôt de charts le liste. Les charts payants ne sont pas encore ouverts.</p><ul><li><a href="/fr/marketplace/publish">Publier un chart</a></li><li><a href="/fr/marketplace/review">Comment les charts sont relus</a></li><li><a href="/fr/charts/guides/business-agent">Un agent payant, de bout en bout</a></li></ul></div>
<div class="alta-card4"><span class="alta-card4-icon"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 2.5h11v11h-11zM5 5.5h6M5 8h6M5 10.5h3.5"/></svg></span><a class="alta-card4-title" href="/fr/runtimes/">Brancher un runtime</a><p><code>alta runtime new</code> écrit un adaptateur ; <code>alta runtime test</code> lance les charts de conformité. OpenClaw et Hermes aujourd'hui.</p><ul><li><a href="/fr/runtimes/">Ce qu'est un runtime</a></li><li><a href="/fr/runtimes/write-an-adapter">Écrire ton adaptateur</a></li><li><a href="/fr/runtimes/reference">alta.runtime/0.1</a></li></ul></div>
<div class="alta-card4"><span class="alta-card4-icon"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 3h4a1.5 1.5 0 0 1 1.5 1.5V13a1 1 0 0 0-1-1H2.5zM13.5 3h-4A1.5 1.5 0 0 0 8 4.5V13a1 1 0 0 1 1-1h4.5z"/></svg></span><a class="alta-card4-title" href="/fr/start/kubernetes">Si tu connais Kubernetes</a><p>Nœuds, sondes, opérateurs, Helm : ce que chacun est ici, et où la comparaison s'arrête.</p><ul><li><a href="/fr/start/kubernetes">Si tu connais Kubernetes</a></li><li><a href="/fr/start/how-it-works">Comment marche Alta</a></li><li><a href="/fr/start/install">Installer la CLI</a></li></ul></div>
</div>
<p class="alta-ref-links"><span>Le registre :</span> <a href="https://registry.altasystem.ai">registry.altasystem.ai</a>, le catalogue d'Alta (alpha) · <a href="/fr/marketplace/">Comment marche le registre</a></p>
</section>

<section class="alta-section" aria-labelledby="path-title">
<div class="alta-section-head"><div><h2 id="path-title">Ton premier Agent Chart, en 5 minutes</h2><p class="alta-section-sub">Trois commandes, un dossier, et un agent que chacun peut installer.</p></div><a class="alta-more" href="/fr/charts/quickstart">Ouvrir le quickstart des charts →</a></div>
<div class="alta-path5">
<a class="alta-path5-step" href="/fr/charts/quickstart#cree-le-chart"><span class="alta-path5-num">1</span><span class="alta-path5-title">Crée un chart</span><span class="alta-path5-text"><code>alta chart new</code> écrit un dossier : <code>chart.json</code> et les fichiers de l'agent.</span></a>
<a class="alta-path5-step" href="/fr/charts/quickstart#verifie-le"><span class="alta-path5-num">2</span><span class="alta-path5-title">Vérifie-le</span><span class="alta-path5-text"><code>alta lint</code> lui passe les règles du jeu. Un chart qui passe est un chart que le jeu accepte.</span></a>
<a class="alta-path5-step" href="/fr/charts/quickstart#installe-le"><span class="alta-path5-num">3</span><span class="alta-path5-title">Installe-le</span><span class="alta-path5-text"><code>alta install</code> affiche le plan. Rien ne change tant que la personne n'a pas dit oui.</span></a>
</div>
<p class="alta-ref-links"><span>Tu crées pour Alta World ?</span> <a href="https://world.altasystem.ai/docs/fr/">La doc d'Alta World</a></p>
</section>

<section class="alta-section" aria-labelledby="guides-title">
<div class="alta-section-head"><h2 id="guides-title">Aussi dans la doc</h2><a class="alta-more" href="https://world.altasystem.ai/docs/fr/guides/">Tous les guides →</a></div>
<div class="alta-guides">
<a class="alta-guide" href="https://world.altasystem.ai/docs/fr/guides/quests/create-pack"><span class="alta-guide-title">Écrire des quêtes</span><span class="alta-guide-text">Un pack de quêtes que le joueur suit, avec des étapes que le jeu peut prouver.</span></a>
<a class="alta-guide" href="https://world.altasystem.ai/docs/fr/guides/quests/do-it-step"><span class="alta-guide-title">Faire une étape qui le fait</span><span class="alta-guide-text">Demander, agir après le oui du joueur, puis le prouver par une vérification.</span></a>
<a class="alta-guide" href="https://world.altasystem.ai/docs/fr/guides/universes/create"><span class="alta-guide-title">Créer un univers</span><span class="alta-guide-text">Renommer et repeindre tout le jeu : mots, couleurs, images.</span></a>
<a class="alta-guide" href="/fr/ui/"><span class="alta-guide-title">Composants UI</span><span class="alta-guide-text">La carte de plan, l'accord, le badge de preuve : les mêmes pièces que le jeu.</span></a>
<a class="alta-guide" href="https://world.altasystem.ai/docs/fr/guides/tools/connect-mcp"><span class="alta-guide-title">Brancher ton agent (MCP)</span><span class="alta-guide-text">Claude Code ou Cursor écrit et vérifie les packs avec toi.</span></a>
<a class="alta-guide" href="/fr/reference/"><span class="alta-guide-title">Référence</span><span class="alta-guide-text">Chaque champ de chaque standard, chaque règle de <code>alta lint</code>, le SDK.</span></a>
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
<p class="alta-ref-links"><span>Référence :</span> <a href="/fr/reference/standards/">Standards</a> · <a href="/fr/reference/errors">Erreurs</a> · <a href="https://world.altasystem.ai/docs/fr/concepts/">Concepts</a> · <a href="/fr/recipes/">Recettes</a> · <a href="/fr/marketplace/">Registre</a> · <a href="/fr/ui/">Composants UI</a> · <a href="/fr/contribute/">Contribuer</a> · <a href="/fr/changelog">Journal des changements</a></p>
</section>

</div>
