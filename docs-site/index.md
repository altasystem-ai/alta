---
layout: home
type: landing
title: Alta OS developer docs
titleTemplate: false
markdownStyles: false
description: Package an agent once; anyone installs it, with a yes. Agent Charts, quests and universes for Alta OS, created, checked and installed with one command, alta.
---

<div class="alta-landing">

<section class="alta-hero" aria-labelledby="hero-title">
<div class="alta-hero-text">
<p class="alta-eyebrow"><b>CLI</b> alta 0.2 · agent charts, quests, universes</p>
<h1 id="hero-title">Build for Alta OS, <em>from your terminal</em>.</h1>
<p class="alta-hero-lead">Package an agent once; anyone installs it, with a yes. An Agent Chart is one folder that says what an agent needs. <code>alta</code> creates it, checks it with the same rules as the game, and installs it on a machine, one agreed step at a time.</p>
<div class="alta-cmd alta-hero-cmd"><code><span class="alta-cmd-prompt" aria-hidden="true">$ </span>alta chart new morning-brief --kind agent</code><CopyButton text="alta chart new morning-brief --kind agent" /></div>
<div class="alta-hero-actions">
<a class="alta-btn is-brand" href="/charts/quickstart">Your first chart in 5 minutes <span class="arrow">→</span></a>
<a class="alta-btn" href="/charts/">What is an Agent Chart?</a>
</div>
</div>
<HeroTerminal />
</section>

<section class="alta-section" aria-labelledby="path-title">
<div class="alta-section-head"><div><h2 id="path-title">Your first Agent Chart, in 5 minutes</h2><p class="alta-section-sub">Three commands, one folder, and an agent anyone can install.</p></div><a class="alta-more" href="/charts/quickstart">Open the chart quickstart →</a></div>
<div class="alta-path5">
<a class="alta-path5-step" href="/charts/quickstart#create-the-chart"><span class="alta-path5-num">1</span><span class="alta-path5-title">Create a chart</span><span class="alta-path5-text"><code>alta chart new</code> writes one folder: <code>chart.json</code> and the agent's files.</span></a>
<a class="alta-path5-step" href="/charts/quickstart#lint-it"><span class="alta-path5-num">2</span><span class="alta-path5-title">Lint it</span><span class="alta-path5-text"><code>alta lint</code> runs the game's own rules. A chart that passes is a chart the game accepts.</span></a>
<a class="alta-path5-step" href="/charts/quickstart#install-it"><span class="alta-path5-num">3</span><span class="alta-path5-title">Install it</span><span class="alta-path5-text"><code>alta install</code> prints the plan. Nothing changes until the owner says yes.</span></a>
</div>
<p class="alta-ref-links"><span>Writing quests instead?</span> <a href="/quickstart">Your first quest pack in 5 minutes</a></p>
</section>

<section class="alta-section" aria-labelledby="docs-title">
<div class="alta-section-head"><h2 id="docs-title">Explore the docs</h2></div>
<div class="alta-cards4">
<div class="alta-card4"><span class="alta-card4-icon"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 2.5v11l10-5.5z"/></svg></span><a class="alta-card4-title" href="/quickstart">Get started</a><p>Install <code>alta</code>, make a first pack, and let your agent work with you.</p><ul><li><a href="/quickstart">Quickstart</a></li><li><a href="/start/install">Install the CLI</a></li><li><a href="/start/agents">Use with your agent</a></li></ul></div>
<div class="alta-card4"><span class="alta-card4-icon"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 3h4a1.5 1.5 0 0 1 1.5 1.5V13a1 1 0 0 0-1-1H2.5zM13.5 3h-4A1.5 1.5 0 0 0 8 4.5V13a1 1 0 0 1 1-1h4.5z"/></svg></span><a class="alta-card4-title" href="/guides/">Build worlds</a><p>Task by task: quests the machine proves, universes, cinematics, missions.</p><ul><li><a href="/guides/quests/create-pack">Create a quest pack</a></li><li><a href="/guides/universes/create">Create a universe</a></li><li><a href="/guides/onboarding/variant">Tailor the first session</a></li></ul></div>
<div class="alta-card4"><span class="alta-card4-icon"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 2.5h11v11h-11zM5 5.5h6M5 8h6M5 10.5h3.5"/></svg></span><a class="alta-card4-title" href="/reference/">Reference</a><p>Every field of every standard, every rule of <code>alta lint</code>, the SDK.</p><ul><li><a href="/reference/standards/quests">Quests standard</a></li><li><a href="/reference/errors">Errors</a></li><li><a href="/reference/sdk/">TypeScript SDK</a></li></ul></div>
<div class="alta-card4"><span class="alta-card4-icon"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4.5 6.5 8 3 11.5M8.5 11.5H13"/></svg></span><a class="alta-card4-title" href="/marketplace/">Marketplace</a><p>Find charts in repositories, install them with a yes, publish your own.</p><ul><li><a href="/marketplace/find-and-install">Find and install a chart</a></li><li><a href="/marketplace/publish">Publish a chart</a></li><li><a href="/marketplace/badges">Badges</a></li></ul></div>
</div>
</section>

<section class="alta-section" aria-labelledby="guides-title">
<div class="alta-section-head"><h2 id="guides-title">What do you want to build?</h2><a class="alta-more" href="/guides/">All guides →</a></div>
<div class="alta-guides">
<a class="alta-guide" href="/guides/quests/create-pack"><span class="alta-guide-title">Write quests</span><span class="alta-guide-text">A pack of quests the player follows, with steps the game can prove.</span></a>
<a class="alta-guide" href="/guides/quests/do-it-step"><span class="alta-guide-title">Make a step that does it</span><span class="alta-guide-text">Ask, run after the player's yes, then prove it with a check.</span></a>
<a class="alta-guide" href="/guides/universes/create"><span class="alta-guide-title">Create a universe</span><span class="alta-guide-text">Rename and repaint the whole game: words, colours, art.</span></a>
<a class="alta-guide" href="/charts/"><span class="alta-guide-title">Package an agent</span><span class="alta-guide-text">One folder that says what the agent needs; the owner agrees to each step.</span></a>
<a class="alta-guide" href="/marketplace/publish"><span class="alta-guide-title">Publish a chart</span><span class="alta-guide-text">Pin it to a commit, list it in a charts repository, let people find it.</span></a>
<a class="alta-guide" href="/guides/tools/connect-mcp"><span class="alta-guide-title">Connect your agent (MCP)</span><span class="alta-guide-text">Let Claude Code or Cursor write and check packs for you.</span></a>
</div>
</section>

<section class="alta-section" aria-labelledby="tools-title">
<div class="alta-section-head"><h2 id="tools-title">The tools</h2></div>
<div class="alta-tools">
<a class="alta-tool" href="/charts/concepts/anatomy"><code>chart.json</code><span class="alta-tool-title">Agent Chart</span><span class="alta-tool-text">The package format: values, sign-ins, parts, proofs, repairs.</span></a>
<a class="alta-tool" href="/reference/cli/"><code>alta</code><span class="alta-tool-title">CLI</span><span class="alta-tool-text">Create, check, preview and pack from a terminal.</span></a>
<a class="alta-tool" href="/reference/sdk/"><code>@altasystem/sdk</code><span class="alta-tool-title">TypeScript SDK</span><span class="alta-tool-text">The same checks as a library: no disk, no network.</span></a>
<a class="alta-tool" href="/reference/mcp/"><code>alta mcp --author</code><span class="alta-tool-title">MCP server</span><span class="alta-tool-text">Nine tools for an agent that writes packs with you.</span></a>
</div>
<p class="alta-ref-links"><span>Reference:</span> <a href="/reference/standards/">Standards</a> · <a href="/reference/errors">Errors</a> · <a href="/concepts/">Concepts</a> · <a href="/recipes/">Recipes</a> · <a href="/marketplace/">Marketplace</a> · <a href="/ui/">UI components</a> · <a href="/contribute/">Contribute</a> · <a href="/changelog">Changelog</a></p>
</section>

</div>
