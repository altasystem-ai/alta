---
layout: home
type: landing
title: Docs développeur d'Alta OS
titleTemplate: false
markdownStyles: false
description: "La documentation développeur d'Agent Charts et d'Alta OS : créer et vérifier un chart en 5 minutes, l'installer sur un Mac, le publier dans le store."
---

<div class="alta-landing">

<section class="alta-hero" aria-labelledby="hero-title">
<div class="alta-hero-text">
<p class="alta-eyebrow"><b>CLI</b> alta 0.11 · Docs développeur d'Alta OS</p>
<h1 id="hero-title">Construire un agent une fois. <em>Il tourne partout.</em></h1>
<p class="alta-hero-lead">Un Agent Chart est un dossier qui dit ce dont un agent a besoin. Alta OS l'installe sur un Mac, vérifie chaque partie et répare ce qui casse. Publié dans le store, il est prêt à être installé par d'autres.</p>
<div class="alta-cmd alta-hero-cmd"><code><span class="alta-cmd-prompt" aria-hidden="true">$ </span>npm install --global @altasystem/cli</code><CopyButton text="npm install --global @altasystem/cli" /></div>
<div class="alta-hero-actions">
<a class="alta-btn is-brand" href="/fr/start/quickstart">Démarrage rapide <span class="arrow">→</span></a>
<a class="alta-btn" href="/fr/start/how-it-works">Comment marche Alta</a>
</div>
<p class="alta-hero-note">Pour faire tourner un agent sans en construire un : <a href="https://altasystem.ai">télécharger Alta OS sur altasystem.ai</a> · <span class="alta-nowrap">Cloud <span class="alta-soon-tag">bientôt</span></span></p>
</div>
<div class="alta-orbit-wrap">
<figure class="alta-orbit" role="img" aria-label="Un agent au centre, avec autour de lui sa mémoire, son équipe, ses automatisations et sa santé, et le store en dessous.">
<span class="alta-orbit-ring" aria-hidden="true"></span>
<span class="alta-orbit-core" aria-hidden="true"><span class="alta-orbit-icon"><svg viewBox="0 0 24 24"><rect x="4" y="7" width="16" height="12" rx="3"/><path d="M12 3v4M9 12v1M15 12v1M9.5 16h5"/></svg></span><b>L'agent</b></span>
<span class="alta-orbit-node is-top" aria-hidden="true"><b>Mémoire</b>personnes, projets</span>
<span class="alta-orbit-node is-right" aria-hidden="true"><b>Équipe</b>des agents qui aident</span>
<span class="alta-orbit-node is-bottom" aria-hidden="true"><b>Automatisations</b>horaires, flows</span>
<span class="alta-orbit-node is-left" aria-hidden="true"><b>Santé</b>vérifiée, réparée</span>
</figure>
<a class="alta-orbit-store" href="/fr/marketplace/"><b>Store</b><span>Skills</span><span>Flows</span><span>Agents</span><span>Équipes</span><span>Modules</span></a>
</div>
</section>

<section class="alta-section" aria-labelledby="path-title">
<div class="alta-section-head"><div><h2 id="path-title">D'un dossier à un agent qui tourne</h2><p class="alta-section-sub">Trois étapes. La première se fait sur n'importe quelle machine.</p></div></div>
<div class="alta-steps3">
<a class="alta-step3" href="/fr/start/quickstart"><span class="alta-step3-num">1</span><span class="alta-step3-title">Créer et vérifier un chart</span><span class="alta-step3-code"><span><i>$ </i>alta chart new morning-brief --kind agent</span><span><i>$ </i>alta lint morning-brief</span></span><span class="alta-step3-text">Cinq minutes sur macOS, Linux ou Windows, avec la CLI seule. Les règles du moteur lui-même, avec la correction de chaque problème.</span><span class="alta-step3-more">Démarrage rapide →</span></a>
<a class="alta-step3" href="/fr/start/first-install"><span class="alta-step3-num">2</span><span class="alta-step3-title">L'installer sur un Mac</span><span class="alta-step3-code"><span class="is-dim">ouvrir Alta OS.app</span><span><i>$ </i>alta install ./morning-brief</span></span><span class="alta-step3-text">L'app fait tourner l'agent, avec son propre serveur dedans. Le plan vient d'abord ; ensuite chaque partie prouve qu'elle marche.</span><span class="alta-step3-more">Installer un chart sur un Mac →</span></a>
<a class="alta-step3" href="/fr/marketplace/publish"><span class="alta-step3-num">3</span><span class="alta-step3-title">Publier dans le store</span><span class="alta-step3-code"><span><i>$ </i>alta publish morning-brief</span><span class="is-dim">registry.altasystem.ai</span></span><span class="alta-step3-text">Épinglé à un commit et à une empreinte, puis listé dans le store par une pull request, où chacun le trouve avec alta search.</span><span class="alta-step3-more">Publier un chart →</span></a>
</div>
</section>

<section class="alta-section" aria-labelledby="kinds-title">
<div class="alta-section-head"><div><h2 id="kinds-title">Ce qu'un chart peut empaqueter</h2><p class="alta-section-sub">Un seul format pour tout ce dont un agent se sert. La sorte dit ce que contient le dossier.</p></div></div>
<div class="alta-kinds">
<a class="alta-kind" href="/fr/charts/guides/agent"><span class="alta-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="4" y="7" width="16" height="12" rx="3"/><path d="M12 3v4M9 12v1M15 12v1M9.5 16h5"/></svg></span><span class="alta-kind-title">Un agent</span><span class="alta-kind-text">Son esprit, ses canaux, ses fichiers.</span><code>"kind": "agent"</code></a>
<a class="alta-kind" href="/fr/charts/concepts/anatomy#kinds"><span class="alta-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M13 3 5 14h6l-1 7 8-11h-6l1-7z"/></svg></span><span class="alta-kind-title">Un skill</span><span class="alta-kind-text">Une chose de plus qu'un agent sait faire.</span><code>"kind": "skill"</code></a>
<a class="alta-kind" href="/fr/charts/guides/ship-flows"><span class="alta-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="12" r="2.5"/><circle cx="6" cy="18" r="2.5"/><path d="M8.5 6H12a3 3 0 0 1 3 3v.5M8.5 18H12a3 3 0 0 0 3-3v-.5"/></svg></span><span class="alta-kind-title">Des flows</span><span class="alta-kind-text">Des étapes et des déclencheurs, livrés dans un chart.</span><code>"flows": [ ]</code></a>
<a class="alta-kind" href="/fr/charts/concepts/anatomy#kinds"><span class="alta-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.5a5 5 0 0 1 5 5.5"/></svg></span><span class="alta-kind-title">Une équipe</span><span class="alta-kind-text">Plusieurs agents qui travaillent ensemble.</span><code>"kind": "team"</code></a>
<a class="alta-kind" href="/fr/charts/guides/module"><span class="alta-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9z"/><path d="m4 7.5 8 4.5 8-4.5M12 12v9"/></svg></span><span class="alta-kind-title">Un module</span><span class="alta-kind-text">Une capacité autour des agents : tâches, skills, fichiers.</span><code>"kind": "module"</code></a>
</div>
</section>

<section class="alta-section" aria-labelledby="browse-title">
<div class="alta-section-head"><h2 id="browse-title">Parcourir la doc</h2></div>
<div class="alta-browse">
<div class="alta-browse-card"><a class="alta-browse-head" href="/fr/start/quickstart"><span class="alta-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 19c1-4 3-7 7-11 3-3 6-4 7-4 0 1-1 4-4 7-4 4-7 6-11 7z"/><path d="M9 11 6 10l-2 2 4 1M13 15l1 3-2 2-1-4"/></svg></span><span><b>Démarrer</b><span>De rien à un agent qui tourne.</span></span></a><ul><li><a href="/fr/start/quickstart">Démarrage rapide</a></li><li><a href="/fr/start/first-install">Installer un chart sur un Mac</a></li><li><a href="/fr/start/how-it-works">Comment marche Alta</a></li></ul></div>
<div class="alta-browse-card"><a class="alta-browse-head" href="/fr/charts/"><span class="alta-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 13h6"/></svg></span><span><b>Charts</b><span>Ce qu'un chart déclare, un guide par tâche.</span></span></a><ul><li><a href="/fr/charts/concepts/anatomy">Anatomie d'un chart</a></li><li><a href="/fr/charts/guides/agent">Empaqueter un agent</a></li><li><a href="/fr/charts/guides/ship-flows">Livrer des flows et des déclencheurs</a></li></ul></div>
<div class="alta-browse-card"><a class="alta-browse-head" href="/fr/marketplace/"><span class="alta-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 9h16l-1.2 10.2a2 2 0 0 1-2 1.8H7.2a2 2 0 0 1-2-1.8z"/><path d="M9 9V7a3 3 0 0 1 6 0v2"/></svg></span><span><b>Store</b><span>Trouver, installer et publier des charts.</span></span></a><ul><li><a href="/fr/marketplace/find-and-install">Trouver et installer un chart</a></li><li><a href="/fr/marketplace/publish">Publier un chart</a></li><li><a href="/fr/marketplace/run-a-repository">Tenir un dépôt de charts</a></li></ul></div>
<div class="alta-browse-card"><a class="alta-browse-head" href="/fr/runtimes/"><span class="alta-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9 3v5M15 3v5M7 8h10v3a5 5 0 0 1-10 0z"/><path d="M12 16v5"/></svg></span><span><b>Étendre</b><span>Brancher Alta OS à d'autres endroits.</span></span></a><ul><li><a href="/fr/runtimes/write-an-adapter">Écrire un adaptateur de runtime</a></li><li><a href="/fr/ui/components/">Composants UI</a></li><li><a href="/fr/recipes/">Recettes</a></li></ul></div>
<div class="alta-browse-card"><a class="alta-browse-head" href="/fr/reference/"><span class="alta-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11M9 8h6"/></svg></span><span><b>Référence</b><span>Chaque commande, chaque champ, chaque mot.</span></span></a><ul><li><a href="/fr/reference/cli/">Commandes de la CLI</a></li><li><a href="/fr/reference/standards/chart">Champs de chart.json</a></li><li><a href="/fr/reference/glossary">Glossaire</a></li></ul></div>
<div class="alta-browse-card"><a class="alta-browse-head" href="/fr/troubleshooting"><span class="alta-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.5"/><path d="m5.6 5.6 3.9 3.9M14.5 14.5l3.9 3.9M18.4 5.6l-3.9 3.9M9.5 14.5l-3.9 3.9"/></svg></span><span><b>Dépannage</b><span>Ce que dit chaque échec, et la correction.</span></span></a><ul><li><a href="/fr/troubleshooting#by-message">Par message</a></li><li><a href="/fr/reference/errors">Erreurs</a></li><li><a href="/fr/charts/concepts/repairs">Réparations</a></li></ul></div>
</div>
</section>

<section class="alta-section" aria-label="Pour les agents de code">
<div class="alta-agents"><b>Pour les agents de code</b><span>Toute la documentation en Markdown, et les outils pour écrire et vérifier un chart.</span><div><a href="/llms.txt" target="_self">llms.txt</a><a href="/llms-full.txt" target="_self">llms-full.txt</a><a href="/fr/start/agents">Guide des agents</a></div></div>
<p class="alta-ref-links"><span>Aussi :</span> <a href="/fr/changelog">Journal des changements</a> · <a href="/fr/contribute/">Contribuer</a> · <a href="https://registry.altasystem.ai">registry.altasystem.ai</a></p>
</section>

</div>
