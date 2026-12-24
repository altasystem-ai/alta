import { resolveComponent, useSSRContext } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/reference/standards/support.md
var __pageData = JSON.parse("{\"title\":\"Support\",\"description\":\"The support block: where a chart can be installed; every field and rule.\",\"frontmatter\":{\"title\":\"Support\",\"type\":\"reference\",\"outline\":[2,3],\"description\":\"The support block: where a chart can be installed; every field and rule.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/reference/standards/support.md\"}]]},\"headers\":[],\"relativePath\":\"reference/standards/support.md\",\"filePath\":\"reference/standards/support.md\"}");
var _sfc_main = { name: "reference/standards/support.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_FieldTable = resolveComponent("FieldTable");
	const _component_StandardRules = resolveComponent("StandardRules");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="top" tabindex="-1">Support <a class="header-anchor" href="#top" aria-label="Permalink to “Support”">​</a></h1><p>The <code>support</code> block says where a chart can be installed: on which systems, whether on a hosted machine, and what it needs from the machine. Without it, the chart is installable everywhere; with it, the engine greys out what cannot be installed here and says why.</p><table tabindex="0"><thead><tr><th></th><th></th></tr></thead><tbody><tr><td><strong>Standard</strong></td><td>a block of <code>alta.chart/0.1</code>, defined by the <a href="/reference/advanced/specs/platform">platform standard</a></td></tr><tr><td><strong>Where</strong></td><td><code>support</code> of a chart</td></tr><tr><td><strong>Check it</strong></td><td><code>alta lint</code> on the chart</td></tr></tbody></table><h2 id="minimal-example" tabindex="-1">Minimal example <a class="header-anchor" href="#minimal-example" aria-label="Permalink to “Minimal example”">​</a></h2><p>An agent for recent Macs with Apple chips and for Linux, <code>limited</code> on a hosted machine, with a note that says what changes there.</p><div class="alta-code is-file fold-m" data-lines="13"><div class="alta-code-head"><span class="alta-code-label">chart.json</span></div><div class="language-json" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#E1E4E8;">{</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;platforms&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#E1E4E8;">    { </span><span style="color:#79B8FF;">&quot;os&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;macos&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#79B8FF;">&quot;arch&quot;</span><span style="color:#E1E4E8;">: [</span><span style="color:#9ECBFF;">&quot;arm64&quot;</span><span style="color:#E1E4E8;">], </span><span style="color:#79B8FF;">&quot;min&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;14&quot;</span><span style="color:#E1E4E8;"> },</span></span>
<span class="line"><span style="color:#E1E4E8;">    { </span><span style="color:#79B8FF;">&quot;os&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;linux&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#79B8FF;">&quot;arch&quot;</span><span style="color:#E1E4E8;">: [</span><span style="color:#9ECBFF;">&quot;x64&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#9ECBFF;">&quot;arm64&quot;</span><span style="color:#E1E4E8;">] }</span></span>
<span class="line"><span style="color:#E1E4E8;">  ],</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;hosted&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;limited&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;notes&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;linux&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;en&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;On a hosted machine, rushes are uploaded to that machine first.&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;fr&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Sur une machine hébergée, les rushes sont d&#39;abord envoyés sur cette machine.&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">    }</span></span>
<span class="line"><span style="color:#E1E4E8;">  }</span></span>
<span class="line"><span style="color:#E1E4E8;">}</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"><span class="en">Show all 13 lines</span><span class="fr">Afficher les 13 lignes</span></button></div><p class="example-source"><a href="https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/teaser-editor/chart.json">examples/chart-agent/teaser-editor/chart.json#/support</a></p><h2 id="fields" tabindex="-1">Fields <a class="header-anchor" href="#fields" aria-label="Permalink to “Fields”">​</a></h2><h3 id="support" tabindex="-1">Support <a class="header-anchor" href="#support" aria-label="Permalink to “Support”">​</a></h3>`);
	_push(ssrRenderComponent(_component_FieldTable, {
		schema: "alta.chart",
		object: "support"
	}, null, _parent));
	_push(`<p>A hosted machine runs on Linux and has no screen, sound, keychain or device of its own: <code>hosted: &quot;ok&quot;</code> needs <code>linux</code> in the platforms, and a need of that list makes the chart local only.</p><p>A part that differs from one system to another says so in its own fields: a part whose executor runs on only some of the platforms is left out on the others, and <code>host</code> limits a part to some hosts. See <a href="/reference/standards/chart">Agent Chart</a>.</p><h2 id="rules-and-errors" tabindex="-1">Rules and errors <a class="header-anchor" href="#rules-and-errors" aria-label="Permalink to “Rules and errors”">​</a></h2><p>Each rule <code>alta lint</code> applies to a support block, with its section on the <a href="/reference/errors#standard-support">errors page</a>.</p>`);
	_push(ssrRenderComponent(_component_StandardRules, { standard: "support" }, null, _parent));
	_push(`<h2 id="full-example" tabindex="-1">Full example <a class="header-anchor" href="#full-example" aria-label="Permalink to “Full example”">​</a></h2><details class="alta-full-example"><summary>The chart around it</summary><div class="alta-code is-file fold-d fold-m" data-lines="286"><div class="alta-code-head"><span class="alta-code-label">chart.json</span></div><div class="language-json" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#E1E4E8;">{</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;schema&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;alta.chart/0.1&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;teaser-editor&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;version&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;0.2.0&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;kind&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;agent&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;title&quot;</span><span style="color:#E1E4E8;">: { </span><span style="color:#79B8FF;">&quot;en&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Video editor&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#79B8FF;">&quot;fr&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Monteur vidéo&quot;</span><span style="color:#E1E4E8;"> },</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;summary&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;en&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Rushes dropped in a folder; a cut teaser back.&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;fr&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Des rushes déposés dans un dossier ; un teaser monté en retour.&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">  },</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;why&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;en&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;The first cut is the slowest part of editing. An agent does it, the owner keeps the final say.&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;fr&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Le premier montage est le plus long. Un agent le fait, le propriétaire garde le dernier mot.&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">  },</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;author&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Alta&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;license&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;LicenseRef-Proprietary&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;price&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;paid&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;origin&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;alta&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;locality&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;local-first&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;support&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;platforms&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#E1E4E8;">      {</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;os&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;macos&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;arch&quot;</span><span style="color:#E1E4E8;">: [</span><span style="color:#9ECBFF;">&quot;arm64&quot;</span><span style="color:#E1E4E8;">],</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;min&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;14&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">      },</span></span>
<span class="line"><span style="color:#E1E4E8;">      { </span><span style="color:#79B8FF;">&quot;os&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;linux&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#79B8FF;">&quot;arch&quot;</span><span style="color:#E1E4E8;">: [</span><span style="color:#9ECBFF;">&quot;x64&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#9ECBFF;">&quot;arm64&quot;</span><span style="color:#E1E4E8;">] }</span></span>
<span class="line"><span style="color:#E1E4E8;">    ],</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;hosted&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;limited&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;notes&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;linux&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;en&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;On a hosted machine, rushes are uploaded to that machine first.&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;fr&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Sur une machine hébergée, les rushes sont d&#39;abord envoyés sur cette machine.&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">      }</span></span>
<span class="line"><span style="color:#E1E4E8;">    }</span></span>
<span class="line"><span style="color:#E1E4E8;">  },</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;resources&quot;</span><span style="color:#E1E4E8;">: { </span><span style="color:#79B8FF;">&quot;cpu&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#79B8FF;">2</span><span style="color:#E1E4E8;">, </span><span style="color:#79B8FF;">&quot;memory&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;4Gi&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#79B8FF;">&quot;disk&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;10Gi&quot;</span><span style="color:#E1E4E8;"> },</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;requires&quot;</span><span style="color:#E1E4E8;">: { </span><span style="color:#79B8FF;">&quot;charts&quot;</span><span style="color:#E1E4E8;">: [{ </span><span style="color:#79B8FF;">&quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;alta-os&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#79B8FF;">&quot;version&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;&gt;=0.1.0&quot;</span><span style="color:#E1E4E8;"> }] },</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;capabilities&quot;</span><span style="color:#E1E4E8;">: [</span><span style="color:#9ECBFF;">&quot;install&quot;</span><span style="color:#E1E4E8;">],</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;needs&quot;</span><span style="color:#E1E4E8;">: { </span><span style="color:#79B8FF;">&quot;mind&quot;</span><span style="color:#E1E4E8;">: {} },</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;values&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;rushes&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;kind&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;path&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;label&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;en&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Where are the rushes dropped?&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;fr&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Où sont déposés les rushes ?&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">      },</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;default&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;~/Movies/Alta/inbox&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">    }</span></span>
<span class="line"><span style="color:#E1E4E8;">  },</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;agents&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#E1E4E8;">    {</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;editor&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;name&quot;</span><span style="color:#E1E4E8;">: { </span><span style="color:#79B8FF;">&quot;en&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Editor&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#79B8FF;">&quot;fr&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Monteur&quot;</span><span style="color:#E1E4E8;"> },</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;role&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;operator&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;files&quot;</span><span style="color:#E1E4E8;">: [</span><span style="color:#9ECBFF;">&quot;SOUL.md&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#9ECBFF;">&quot;AGENTS.md&quot;</span><span style="color:#E1E4E8;">],</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;model&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;need:mind&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;permissions&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;tools&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">          &quot;allow&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#9ECBFF;">            &quot;fs.read&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#9ECBFF;">            &quot;fs.write&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#9ECBFF;">            &quot;channel.send&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">          ],</span></span>
<span class="line"><span style="color:#79B8FF;">          &quot;deny&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#9ECBFF;">            &quot;web.browse&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#9ECBFF;">            &quot;secrets.use&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#9ECBFF;">            &quot;shell.run&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">          ]</span></span>
<span class="line"><span style="color:#E1E4E8;">        }</span></span>
<span class="line"><span style="color:#E1E4E8;">      },</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;wake&quot;</span><span style="color:#E1E4E8;">: [</span><span style="color:#9ECBFF;">&quot;teaser-editor-watch&quot;</span><span style="color:#E1E4E8;">]</span></span>
<span class="line"><span style="color:#E1E4E8;">    }</span></span>
<span class="line"><span style="color:#E1E4E8;">  ],</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;automations&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#E1E4E8;">    {</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;key&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;teaser-editor-watch&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;title&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;en&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Watch the rushes&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;fr&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Surveiller les rushes&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">      },</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;agent&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;editor&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;schedule&quot;</span><span style="color:#E1E4E8;">: { </span><span style="color:#79B8FF;">&quot;every&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;15m&quot;</span><span style="color:#E1E4E8;"> },</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;message&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;automations/teaser-editor-watch.message.md&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;spends&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;model&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">    }</span></span>
<span class="line"><span style="color:#E1E4E8;">  ],</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;parts&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#E1E4E8;">    {</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;agent&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;do&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;agent.create&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;args&quot;</span><span style="color:#E1E4E8;">: { </span><span style="color:#79B8FF;">&quot;agent&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;editor&quot;</span><span style="color:#E1E4E8;"> },</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;undo&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;archive&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;proof&quot;</span><span style="color:#E1E4E8;">: [{ </span><span style="color:#79B8FF;">&quot;type&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;agent&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#79B8FF;">&quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;editor&quot;</span><span style="color:#E1E4E8;"> }]</span></span>
<span class="line"><span style="color:#E1E4E8;">    },</span></span>
<span class="line"><span style="color:#E1E4E8;">    {</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;watch&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;do&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;automation.enable&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;args&quot;</span><span style="color:#E1E4E8;">: { </span><span style="color:#79B8FF;">&quot;key&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;teaser-editor-watch&quot;</span><span style="color:#E1E4E8;"> },</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;requires&quot;</span><span style="color:#E1E4E8;">: [</span><span style="color:#9ECBFF;">&quot;agent&quot;</span><span style="color:#E1E4E8;">],</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;undo&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;auto&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;proof&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#E1E4E8;">        {</span></span>
<span class="line"><span style="color:#79B8FF;">          &quot;type&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;automation&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">          &quot;key&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;teaser-editor-watch&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">          &quot;enabled&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#79B8FF;">true</span></span>
<span class="line"><span style="color:#E1E4E8;">        }</span></span>
<span class="line"><span style="color:#E1E4E8;">      ]</span></span>
<span class="line"><span style="color:#E1E4E8;">    }</span></span>
<span class="line"><span style="color:#E1E4E8;">  ],</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;proofs&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;installed&quot;</span><span style="color:#E1E4E8;">: [{ </span><span style="color:#79B8FF;">&quot;type&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;agent&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#79B8FF;">&quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;editor&quot;</span><span style="color:#E1E4E8;"> }],</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;ready&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#E1E4E8;">      {</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;type&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;automation&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;key&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;teaser-editor-watch&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;enabled&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#79B8FF;">true</span></span>
<span class="line"><span style="color:#E1E4E8;">      }</span></span>
<span class="line"><span style="color:#E1E4E8;">    ],</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;alive&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#E1E4E8;">      {</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;watching&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;check&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">          &quot;type&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;automation&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">          &quot;key&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;teaser-editor-watch&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">          &quot;ranWithinHours&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#79B8FF;">2</span></span>
<span class="line"><span style="color:#E1E4E8;">        },</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;every&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;1h&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">      }</span></span>
<span class="line"><span style="color:#E1E4E8;">    ]</span></span>
<span class="line"><span style="color:#E1E4E8;">  },</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;extensions&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;alta.world&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;spawn&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;entity&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">          &quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;module:teaser-editor&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">          &quot;kind&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;module&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">          &quot;name&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;teaser-editor&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">          &quot;role&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;operator&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">        }</span></span>
<span class="line"><span style="color:#E1E4E8;">      },</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;quests&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;schema&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;alta.quests/0.2&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;branch&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;core&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;quests&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#E1E4E8;">          {</span></span>
<span class="line"><span style="color:#79B8FF;">            &quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;teaser-editor-first-cut&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">            &quot;uid&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;core.teaser-editor.first-cut&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">            &quot;act&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#79B8FF;">1</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">            &quot;giver&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;operator&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">            &quot;main&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#79B8FF;">true</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">            &quot;title&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">              &quot;en&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Your first cut&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">              &quot;fr&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Ton premier montage&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">            },</span></span>
<span class="line"><span style="color:#79B8FF;">            &quot;summary&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">              &quot;en&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Drop three clips, send the editor, get a 30-second teaser back.&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">              &quot;fr&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Dépose trois clips, envoie le monteur, récupère un teaser de 30 secondes.&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">            },</span></span>
<span class="line"><span style="color:#79B8FF;">            &quot;requires&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#9ECBFF;">              &quot;core.wake&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">            ],</span></span>
<span class="line"><span style="color:#79B8FF;">            &quot;reward&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">              &quot;xp&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#79B8FF;">80</span></span>
<span class="line"><span style="color:#E1E4E8;">            },</span></span>
<span class="line"><span style="color:#79B8FF;">            &quot;steps&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#E1E4E8;">              {</span></span>
<span class="line"><span style="color:#79B8FF;">                &quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;drop-mac&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">                &quot;kind&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;check&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">                &quot;title&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">                  &quot;en&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Drop at least one clip in the rushes folder&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">                  &quot;fr&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Dépose au moins un clip dans le dossier de rushes&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">                },</span></span>
<span class="line"><span style="color:#79B8FF;">                &quot;check&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">                  &quot;type&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;file&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">                  &quot;path&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;~/Movies/Alta/inbox&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">                },</span></span>
<span class="line"><span style="color:#79B8FF;">                &quot;os&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#9ECBFF;">                  &quot;macos&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">                ]</span></span>
<span class="line"><span style="color:#E1E4E8;">              },</span></span>
<span class="line"><span style="color:#E1E4E8;">              {</span></span>
<span class="line"><span style="color:#79B8FF;">                &quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;drop-linux&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">                &quot;kind&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;check&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">                &quot;title&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">                  &quot;en&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Drop at least one clip in the rushes folder&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">                  &quot;fr&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Dépose au moins un clip dans le dossier de rushes&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">                },</span></span>
<span class="line"><span style="color:#79B8FF;">                &quot;check&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">                  &quot;type&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;file&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">                  &quot;path&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;~/Videos/Alta/inbox&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">                },</span></span>
<span class="line"><span style="color:#79B8FF;">                &quot;os&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#9ECBFF;">                  &quot;linux&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">                ]</span></span>
<span class="line"><span style="color:#E1E4E8;">              },</span></span>
<span class="line"><span style="color:#E1E4E8;">              {</span></span>
<span class="line"><span style="color:#79B8FF;">                &quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;cut&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">                &quot;kind&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;mission&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">                &quot;title&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">                  &quot;en&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Send the editor to cut a teaser&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">                  &quot;fr&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Envoie le monteur faire un teaser&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">                },</span></span>
<span class="line"><span style="color:#79B8FF;">                &quot;mission&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">                  &quot;agent&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;operator&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">                  &quot;brief&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">                    &quot;en&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Cut a 30-second teaser from the clips in my rushes folder. Keep the best moments.&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">                    &quot;fr&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Monte un teaser de 30 secondes à partir des clips de mon dossier de rushes. Garde les meilleurs moments.&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">                  },</span></span>
<span class="line"><span style="color:#79B8FF;">                  &quot;target&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;module:teaser-editor&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">                }</span></span>
<span class="line"><span style="color:#E1E4E8;">              },</span></span>
<span class="line"><span style="color:#E1E4E8;">              {</span></span>
<span class="line"><span style="color:#79B8FF;">                &quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;result-mac&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">                &quot;kind&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;check&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">                &quot;title&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">                  &quot;en&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Watch your teaser&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">                  &quot;fr&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Regarde ton teaser&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">                },</span></span>
<span class="line"><span style="color:#79B8FF;">                &quot;check&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">                  &quot;type&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;file&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">                  &quot;path&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;~/Movies/Alta/out/teaser.mp4&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">                },</span></span>
<span class="line"><span style="color:#79B8FF;">                &quot;os&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#9ECBFF;">                  &quot;macos&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">                ]</span></span>
<span class="line"><span style="color:#E1E4E8;">              },</span></span>
<span class="line"><span style="color:#E1E4E8;">              {</span></span>
<span class="line"><span style="color:#79B8FF;">                &quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;result-linux&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">                &quot;kind&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;check&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">                &quot;title&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">                  &quot;en&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Watch your teaser&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">                  &quot;fr&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Regarde ton teaser&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">                },</span></span>
<span class="line"><span style="color:#79B8FF;">                &quot;check&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">                  &quot;type&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;file&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">                  &quot;path&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;~/Videos/Alta/out/teaser.mp4&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">                },</span></span>
<span class="line"><span style="color:#79B8FF;">                &quot;os&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#9ECBFF;">                  &quot;linux&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">                ]</span></span>
<span class="line"><span style="color:#E1E4E8;">              }</span></span>
<span class="line"><span style="color:#E1E4E8;">            ]</span></span>
<span class="line"><span style="color:#E1E4E8;">          }</span></span>
<span class="line"><span style="color:#E1E4E8;">        ]</span></span>
<span class="line"><span style="color:#E1E4E8;">      },</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;scene&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;title&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">          &quot;en&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;A video editor joins&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">          &quot;fr&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Un monteur vidéo arrive&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">        },</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;recap&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#E1E4E8;">          {</span></span>
<span class="line"><span style="color:#79B8FF;">            &quot;en&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;The video editor is installed and watches your rushes folder.&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">            &quot;fr&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Le monteur vidéo est installé et surveille ton dossier de rushes.&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">          },</span></span>
<span class="line"><span style="color:#E1E4E8;">          {</span></span>
<span class="line"><span style="color:#79B8FF;">            &quot;en&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Next: your first cut.&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">            &quot;fr&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Ensuite : ton premier montage.&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">          }</span></span>
<span class="line"><span style="color:#E1E4E8;">        ],</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;shots&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#E1E4E8;">          {</span></span>
<span class="line"><span style="color:#79B8FF;">            &quot;kind&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;pan&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">            &quot;dur&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#79B8FF;">2</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">            &quot;to&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;edge&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">          },</span></span>
<span class="line"><span style="color:#E1E4E8;">          {</span></span>
<span class="line"><span style="color:#79B8FF;">            &quot;kind&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;reveal&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">            &quot;dur&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#79B8FF;">3</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">            &quot;entity&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;module:teaser-editor&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">          },</span></span>
<span class="line"><span style="color:#E1E4E8;">          {</span></span>
<span class="line"><span style="color:#79B8FF;">            &quot;kind&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;line&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">            &quot;dur&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#79B8FF;">3</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">            &quot;who&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;operator&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">            &quot;text&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">              &quot;en&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Send me your rushes.&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">              &quot;fr&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Envoie-moi tes rushes.&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">            }</span></span>
<span class="line"><span style="color:#E1E4E8;">          }</span></span>
<span class="line"><span style="color:#E1E4E8;">        ]</span></span>
<span class="line"><span style="color:#E1E4E8;">      }</span></span>
<span class="line"><span style="color:#E1E4E8;">    }</span></span>
<span class="line"><span style="color:#E1E4E8;">  }</span></span>
<span class="line"><span style="color:#E1E4E8;">}</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"><span class="en">Show all 286 lines</span><span class="fr">Afficher les 286 lignes</span></button></div><p class="example-source"><a href="https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/teaser-editor/chart.json">examples/chart-agent/teaser-editor/chart.json</a></p></details><h2 id="versions" tabindex="-1">Versions <a class="header-anchor" href="#versions" aria-label="Permalink to “Versions”">​</a></h2><table tabindex="0"><thead><tr><th>Version</th><th>What it adds</th><th>Read by the engine</th></tr></thead><tbody><tr><td><code>alta.chart/0.1</code></td><td>The <code>support</code> block</td><td>yes</td></tr></tbody></table><h2 id="guides-that-use-it" tabindex="-1">Guides that use it <a class="header-anchor" href="#guides-that-use-it" aria-label="Permalink to “Guides that use it”">​</a></h2><ul><li><a href="/charts/guides/business-agent">Build a business agent</a></li></ul></div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("reference/standards/support.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var support_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, support_default as default };
