---
layout: home
type: landing
title: Alta OS developer docs
titleTemplate: false
markdownStyles: false
description: Build an agent once; it runs everywhere. An Agent Chart says what an agent needs, Alta OS installs it on a Mac, checks every part and repairs what breaks, and the store makes it ready to use, share or sell.
---

<div class="alta-landing">

<section class="alta-hero" aria-labelledby="hero-title">
<div class="alta-hero-text">
<p class="alta-eyebrow"><b>CLI</b> alta 0.10 · Alta OS developer docs</p>
<h1 id="hero-title">Build an agent once. <em>It runs everywhere.</em></h1>
<p class="alta-hero-lead">An Agent Chart is one folder that says what an agent needs. Alta OS installs it on a Mac or in the cloud, checks every part and repairs what breaks. Published to the store, it is ready to use, share or sell.</p>
<div class="alta-cmd alta-hero-cmd"><code><span class="alta-cmd-prompt" aria-hidden="true">$ </span>npm install --global @altasystem/cli</code><CopyButton text="npm install --global @altasystem/cli" /></div>
<div class="alta-hero-actions">
<a class="alta-btn is-brand" href="/start/quickstart">Quickstart <span class="arrow">→</span></a>
<a class="alta-btn" href="/start/how-it-works">How Alta works</a>
</div>
<p class="alta-hero-note">Just want to run an agent? <a href="https://altasystem.ai">Download Alta OS on altasystem.ai</a> · <span class="alta-nowrap">Cloud <span class="alta-soon-tag">coming soon</span></span></p>
</div>
<div class="alta-orbit-wrap">
<figure class="alta-orbit" role="img" aria-label="An agent at the centre, with its memory, its team, its automations and its health around it, and the store below.">
<span class="alta-orbit-ring" aria-hidden="true"></span>
<span class="alta-orbit-core" aria-hidden="true"><span class="alta-orbit-icon"><svg viewBox="0 0 24 24"><rect x="4" y="7" width="16" height="12" rx="3"/><path d="M12 3v4M9 12v1M15 12v1M9.5 16h5"/></svg></span><b>The agent</b></span>
<span class="alta-orbit-node is-top" aria-hidden="true"><b>Memory</b>people, projects</span>
<span class="alta-orbit-node is-right" aria-hidden="true"><b>Team</b>agents that help</span>
<span class="alta-orbit-node is-bottom" aria-hidden="true"><b>Automations</b>workflows, triggers</span>
<span class="alta-orbit-node is-left" aria-hidden="true"><b>Health</b>checked, repaired</span>
</figure>
<a class="alta-orbit-store" href="/marketplace/"><b>Store</b><span>Skills</span><span>Workflows</span><span>Agents</span><span>Teams</span><span>Modules</span></a>
</div>
</section>

<section class="alta-section" aria-labelledby="path-title">
<div class="alta-section-head"><div><h2 id="path-title">From a folder to a running agent</h2><p class="alta-section-sub">Three steps, the same on every machine.</p></div></div>
<div class="alta-steps3">
<a class="alta-step3" href="/start/alta-os"><span class="alta-step3-num">1</span><span class="alta-step3-title">Install Alta OS</span><span class="alta-step3-code"><span class="is-dim">open Alta OS.app</span><span><i>$ </i>alta status</span></span><span class="alta-step3-text">The app runs the agent on the Mac, with its own server inside. The CLI finds it by itself.</span><span class="alta-step3-more">Install Alta OS →</span></a>
<a class="alta-step3" href="/start/quickstart"><span class="alta-step3-num">2</span><span class="alta-step3-title">Create and check a chart</span><span class="alta-step3-code"><span><i>$ </i>alta chart new brief --kind agent</span><span><i>$ </i>alta lint ./brief</span></span><span class="alta-step3-text">The engine's own rules, with the fix for each problem. Installed, each part then proves that it works.</span><span class="alta-step3-more">Quickstart →</span></a>
<a class="alta-step3" href="/marketplace/publish"><span class="alta-step3-num">3</span><span class="alta-step3-title">Publish to the store</span><span class="alta-step3-code"><span><i>$ </i>alta publish ./brief</span><span class="is-dim">registry.altasystem.ai</span></span><span class="alta-step3-text">Pinned to a commit and a digest, then installable on any machine with Alta OS: to use, share or sell.</span><span class="alta-step3-more">Publish a chart →</span></a>
</div>
</section>

<section class="alta-section" aria-labelledby="kinds-title">
<div class="alta-section-head"><div><h2 id="kinds-title">What a chart can package</h2><p class="alta-section-sub">One format for everything an agent uses. The kind says what the folder holds.</p></div></div>
<div class="alta-kinds">
<a class="alta-kind" href="/charts/guides/agent"><span class="alta-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="4" y="7" width="16" height="12" rx="3"/><path d="M12 3v4M9 12v1M15 12v1M9.5 16h5"/></svg></span><span class="alta-kind-title">An agent</span><span class="alta-kind-text">Its mind, its channels, its files.</span><code>"kind": "agent"</code></a>
<a class="alta-kind" href="/charts/concepts/anatomy"><span class="alta-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M13 3 5 14h6l-1 7 8-11h-6l1-7z"/></svg></span><span class="alta-kind-title">A skill</span><span class="alta-kind-text">One more thing an agent knows how to do.</span><code>"kind": "skill"</code></a>
<a class="alta-kind" href="/charts/guides/ship-flows"><span class="alta-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="12" r="2.5"/><circle cx="6" cy="18" r="2.5"/><path d="M8.5 6H12a3 3 0 0 1 3 3v.5M8.5 18H12a3 3 0 0 0 3-3v-.5"/></svg></span><span class="alta-kind-title">Workflows</span><span class="alta-kind-text">Steps and triggers, shipped inside a chart.</span><code>"flows": [ ]</code></a>
<a class="alta-kind" href="/charts/concepts/anatomy"><span class="alta-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.5a5 5 0 0 1 5 5.5"/></svg></span><span class="alta-kind-title">A team</span><span class="alta-kind-text">Several agents that work together.</span><code>"kind": "team"</code></a>
<a class="alta-kind" href="/charts/guides/module"><span class="alta-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9z"/><path d="m4 7.5 8 4.5 8-4.5M12 12v9"/></svg></span><span class="alta-kind-title">A module</span><span class="alta-kind-text">A service the agent depends on.</span><code>"kind": "module"</code></a>
</div>
</section>

<section class="alta-section" aria-labelledby="browse-title">
<div class="alta-section-head"><h2 id="browse-title">Browse the docs</h2></div>
<div class="alta-browse">
<div class="alta-browse-card"><a class="alta-browse-head" href="/start/install"><span class="alta-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 19c1-4 3-7 7-11 3-3 6-4 7-4 0 1-1 4-4 7-4 4-7 6-11 7z"/><path d="M9 11 6 10l-2 2 4 1M13 15l1 3-2 2-1-4"/></svg></span><span><b>Get started</b><span>From nothing to a running agent.</span></span></a><ul><li><a href="/start/alta-os">Install Alta OS</a></li><li><a href="/start/quickstart">Quickstart</a></li><li><a href="/start/how-it-works">How Alta works</a></li></ul></div>
<div class="alta-browse-card"><a class="alta-browse-head" href="/charts/"><span class="alta-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 13h6"/></svg></span><span><b>Charts</b><span>What a chart declares, a guide per task.</span></span></a><ul><li><a href="/charts/concepts/anatomy">Anatomy of a chart</a></li><li><a href="/charts/guides/agent">Write an agent</a></li><li><a href="/charts/guides/ship-flows">Ship workflows</a></li></ul></div>
<div class="alta-browse-card"><a class="alta-browse-head" href="/marketplace/"><span class="alta-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 9h16l-1.2 10.2a2 2 0 0 1-2 1.8H7.2a2 2 0 0 1-2-1.8z"/><path d="M9 9V7a3 3 0 0 1 6 0v2"/></svg></span><span><b>Store</b><span>Find, publish and sell charts.</span></span></a><ul><li><a href="/marketplace/find-and-install">Find and install</a></li><li><a href="/marketplace/publish">Publish a chart</a></li><li><a href="/marketplace/run-a-repository">Run a repository</a></li></ul></div>
<div class="alta-browse-card"><a class="alta-browse-head" href="/runtimes/"><span class="alta-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9 3v5M15 3v5M7 8h10v3a5 5 0 0 1-10 0z"/><path d="M12 16v5"/></svg></span><span><b>Extend</b><span>Plug Alta OS into more places.</span></span></a><ul><li><a href="/runtimes/write-an-adapter">Write a runtime adapter</a></li><li><a href="/ui/components/">UI components</a></li><li><a href="/recipes/">Recipes</a></li></ul></div>
<div class="alta-browse-card"><a class="alta-browse-head" href="/reference/"><span class="alta-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11M9 8h6"/></svg></span><span><b>Reference</b><span>Every command, field and error.</span></span></a><ul><li><a href="/reference/cli/">CLI commands</a></li><li><a href="/reference/standards/chart">chart.json fields</a></li><li><a href="/reference/errors">Errors</a></li></ul></div>
<div class="alta-browse-card"><a class="alta-browse-head" href="/troubleshooting"><span class="alta-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.5"/><path d="m5.6 5.6 3.9 3.9M14.5 14.5l3.9 3.9M18.4 5.6l-3.9 3.9M9.5 14.5l-3.9 3.9"/></svg></span><span><b>Troubleshooting</b><span>What each failure says, and the fix.</span></span></a><ul><li><a href="/troubleshooting#by-message">By message</a></li><li><a href="/charts/concepts/repairs">Repairs</a></li><li><a href="/changelog">Changelog</a></li></ul></div>
</div>
</section>

<section class="alta-section" aria-label="For coding agents">
<div class="alta-agents"><b>For coding agents</b><span>The whole documentation as Markdown, and the tools to write and check a chart.</span><div><a href="/llms.txt" target="_self">llms.txt</a><a href="/llms-full.txt" target="_self">llms-full.txt</a><a href="/start/agents">Agents guide</a></div></div>
<p class="alta-ref-links"><span>Also:</span> <a href="/changelog">Changelog</a> · <a href="/contribute/">Contribute</a> · <a href="https://registry.altasystem.ai">registry.altasystem.ai</a></p>
</section>

</div>
