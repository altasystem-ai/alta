import { resolveComponent, useSSRContext } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/reference/standards/chart.md
var __pageData = JSON.parse("{\"title\":\"Agent Chart\",\"description\":\"The Agent Chart standard: what a chart says, what it adds to a machine, how each part is proven and undone. Every field, rule and version.\",\"frontmatter\":{\"title\":\"Agent Chart\",\"type\":\"reference\",\"outline\":[2,3],\"description\":\"The Agent Chart standard: what a chart says, what it adds to a machine, how each part is proven and undone. Every field, rule and version.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/reference/standards/chart.md\"}]]},\"headers\":[],\"relativePath\":\"reference/standards/chart.md\",\"filePath\":\"reference/standards/chart.md\"}");
var _sfc_main = { name: "reference/standards/chart.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_FieldTable = resolveComponent("FieldTable");
	const _component_StandardRules = resolveComponent("StandardRules");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="top" tabindex="-1">Agent Chart <a class="header-anchor" href="#top" aria-label="Permalink to “Agent Chart”">​</a></h1><p>An Agent Chart is what a person adds to their machine, from their own folder or from a charts repository: an agent, a team, a module, a skill, content for an app, or a bundle of several charts. A chart is a folder: <code>chart.json</code> and the files it names. It says what it is and who made it, where it runs, the parts it adds (each one an executor from a closed list, run after the owner agrees, with the read-only check that proves it), how each part is undone, and how the engine sees that it is alive. A chart is data: a community chart never ships a script that runs at install. What it brings that runs afterwards (the scripts of a flow, an MCP server it names) is on the plan the owner agrees to.</p><table tabindex="0"><thead><tr><th></th><th></th></tr></thead><tbody><tr><td><strong>Standard</strong></td><td><code>alta.chart/0.1</code> (a repository&#39;s index: <code>alta.index/0.1</code>; the list a machine installs from: <code>alta.catalog/0.2</code>; the right to use a paid chart: <code>alta.license/0.2</code>)</td></tr><tr><td><strong>File</strong></td><td><code>chart.json</code>, in a folder named after the chart&#39;s <code>id</code></td></tr><tr><td><strong>Create it</strong></td><td><code>alta chart new morning-brief --kind agent</code></td></tr><tr><td><strong>Check it</strong></td><td><code>alta lint morning-brief</code></td></tr><tr><td><strong>Share it</strong></td><td><code>alta package morning-brief</code> (an archive and its digest) · <code>alta publish morning-brief</code> (the <code>source</code> block, from git)</td></tr><tr><td><strong>JSON Schema</strong></td><td><a href="https://github.com/altasystem-ai/alta/blob/main/docs/standards/schemas/alta.chart.schema.json" target="_blank" rel="noreferrer">alta.chart.schema.json</a></td></tr><tr><td><strong>Full specification</strong></td><td><a href="/reference/advanced/specs/alta-chart-0.1">alta.chart/0.1</a></td></tr></tbody></table><h2 id="minimal-example" tabindex="-1">Minimal example <a class="header-anchor" href="#minimal-example" aria-label="Permalink to “Minimal example”">​</a></h2><p>The chart <code>alta chart new morning-brief --kind agent</code> writes: one agent, the mind it needs, the part that creates it, its proofs. It passes <code>alta lint</code>.</p><div class="alta-code is-file fold-d fold-m" data-lines="115"><div class="alta-code-head"><span class="alta-code-label">morning-brief/chart.json</span></div><div class="language-json" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#E1E4E8;">{</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;schema&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;alta.chart/0.1&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;morning-brief&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;version&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;0.1.0&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;kind&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;agent&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;title&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;en&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Morning Brief&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;fr&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Morning Brief&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">  },</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;summary&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;en&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;A new agent chart: its author has not described it yet.&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;fr&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Un nouveau chart : son auteur ne l&#39;a pas encore décrit.&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">  },</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;author&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;you&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;license&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;MIT&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;price&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;free&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;origin&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;community&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;privacy&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;personal&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;source&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;git&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;https://example.invalid/you/morning-brief&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;commit&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;0000000000000000000000000000000000000000&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;sha256&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;0000000000000000000000000000000000000000000000000000000000000000&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">  },</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;support&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;platforms&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#E1E4E8;">      {</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;os&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;macos&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">      },</span></span>
<span class="line"><span style="color:#E1E4E8;">      {</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;os&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;linux&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">      }</span></span>
<span class="line"><span style="color:#E1E4E8;">    ],</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;hosted&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;ok&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">  },</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;requires&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;charts&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#E1E4E8;">      {</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;alta-os&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;version&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;&gt;=0.1.0 &lt;1.0.0&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">      }</span></span>
<span class="line"><span style="color:#E1E4E8;">    ]</span></span>
<span class="line"><span style="color:#E1E4E8;">  },</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;capabilities&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#9ECBFF;">    &quot;install&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">  ],</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;locality&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;local-first&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;needs&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;mind&quot;</span><span style="color:#E1E4E8;">: {}</span></span>
<span class="line"><span style="color:#E1E4E8;">  },</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;agents&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#E1E4E8;">    {</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;morning-brief&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;name&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;en&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Morning Brief&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;fr&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Morning Brief&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">      },</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;files&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#9ECBFF;">        &quot;SOUL.md&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#9ECBFF;">        &quot;AGENTS.md&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">      ],</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;model&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;need:mind&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;permissions&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;tools&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">          &quot;allow&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#9ECBFF;">            &quot;fs.read&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#9ECBFF;">            &quot;channel.send&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">          ],</span></span>
<span class="line"><span style="color:#79B8FF;">          &quot;deny&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#9ECBFF;">            &quot;fs.write&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#9ECBFF;">            &quot;fs.edit&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#9ECBFF;">            &quot;shell.run&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#9ECBFF;">            &quot;web.browse&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">          ]</span></span>
<span class="line"><span style="color:#E1E4E8;">        }</span></span>
<span class="line"><span style="color:#E1E4E8;">      }</span></span>
<span class="line"><span style="color:#E1E4E8;">    }</span></span>
<span class="line"><span style="color:#E1E4E8;">  ],</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;parts&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#E1E4E8;">    {</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;agent&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;do&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;agent.create&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;args&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;agent&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;morning-brief&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">      },</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;requires&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#9ECBFF;">        &quot;need:mind&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">      ],</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;undo&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;archive&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;proof&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#E1E4E8;">        {</span></span>
<span class="line"><span style="color:#79B8FF;">          &quot;type&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;agent&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">          &quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;morning-brief&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">        }</span></span>
<span class="line"><span style="color:#E1E4E8;">      ]</span></span>
<span class="line"><span style="color:#E1E4E8;">    }</span></span>
<span class="line"><span style="color:#E1E4E8;">  ],</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;proofs&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;ready&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#E1E4E8;">      {</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;type&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;agent&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;morning-brief&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">      }</span></span>
<span class="line"><span style="color:#E1E4E8;">    ],</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;alive&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#E1E4E8;">      {</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;agent-there&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;check&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">          &quot;type&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;agent&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">          &quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;morning-brief&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">        },</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;every&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;1h&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">      }</span></span>
<span class="line"><span style="color:#E1E4E8;">    ]</span></span>
<span class="line"><span style="color:#E1E4E8;">  }</span></span>
<span class="line"><span style="color:#E1E4E8;">}</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"><span class="en">Show all 115 lines</span><span class="fr">Afficher les 115 lignes</span></button></div><h2 id="fields" tabindex="-1">Fields <a class="header-anchor" href="#fields" aria-label="Permalink to “Fields”">​</a></h2><h3 id="chart" tabindex="-1">Chart <a class="header-anchor" href="#chart" aria-label="Permalink to “Chart”">​</a></h3><p><code>kind</code> and <code>package</code> go together: a <code>content</code> chart is data for an app, everything in its <code>extensions</code> (no part, no capability, <code>package</code> absent or <code>{ &quot;type&quot;: &quot;data&quot; }</code>); an <code>agent</code>, a <code>team</code>, a <code>module</code> or a <code>skill</code> adds things to the machine through its parts; a <code>bundle</code> has no part of its own, only the published charts it installs together (<code>requires.charts</code>, 2 to 12). An <code>origin: &quot;community&quot;</code> chart comes from any git repository, needs its <code>source</code>, and is never <code>verified</code>.</p>`);
	_push(ssrRenderComponent(_component_FieldTable, {
		schema: "alta.chart",
		object: "chart"
	}, null, _parent));
	_push(`<h3 id="online-services" tabindex="-1">Online services <a class="header-anchor" href="#online-services" aria-label="Permalink to “Online services”">​</a></h3><p>What the chart needs outside the machine, in two keys: <a href="#chart-locality"><code>locality</code></a>, one word people filter on (<code>local</code>, <code>local-first</code> or <code>cloud</code>), and <a href="#chart-external-services"><code>external.services</code></a>, the online services behind it: why the chart talks to each one, its hosts, when (<code>install</code>, <code>run</code>), whether an account is needed, and what leaves the machine. <code>alta lint</code> computes the floor from what the chart names and refuses a chart that says it is more local than that, or a network use no service covers. A content chart says neither key.</p><div class="language-json" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#E1E4E8;">{</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;telegram&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;name&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Telegram&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;purpose&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;en&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;The agent writes on Telegram.&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;fr&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;L&#39;agent écrit sur Telegram.&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">  },</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;hosts&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#9ECBFF;">    &quot;api.telegram.org&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">  ],</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;phase&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#9ECBFF;">    &quot;run&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">  ],</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;account&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;free&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;data&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#9ECBFF;">    &quot;messages&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">  ]</span></span>
<span class="line"><span style="color:#E1E4E8;">}</span></span></code></pre></div><p>The levels, the floor and what is not checked: <a href="/charts/concepts/locality">Locality and online services</a>. Step by step: <a href="/charts/guides/declare-services">Declare online services</a>.</p><h3 id="publisher" tabindex="-1">Publisher <a class="header-anchor" href="#publisher" aria-label="Permalink to “Publisher”">​</a></h3><p>Who publishes the chart, as a <a href="/marketplace/">charts repository</a> lists it: <a href="#chart-publisher-id"><code>publisher.id</code></a> (lower-case letters, digits and dashes), a <code>name</code> and an https <code>url</code>, never an e-mail address. The index gives each publisher a tier (<code>official</code>, <code>verified</code>, <code>community</code>), which becomes the chart&#39;s <a href="/marketplace/badges">badge</a>; a chart never declares its own tier. Without <code>publisher</code>, the index uses <code>author</code>. <code>homepage</code>, <code>keywords</code>, <code>categories</code> (a closed list), <code>icon</code> and <code>changes</code> help people find a chart and judge a new version; all are optional. <code>previews</code> shows what the chart makes before it is added (1 to 6 pictures or short sounds of the chart, each following a choice with <code>when</code>), and <code>&quot;status&quot;: &quot;soon&quot;</code> lists a chart before it is ready: it is never installable.</p><div class="alta-code is-file" data-lines="5"><div class="alta-code-head"><span class="alta-code-label">chart.json: publisher</span></div><div class="language-json" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#E1E4E8;">{</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;example-author&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;name&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Example Author&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;url&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;https://example.com&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">}</span></span></code></pre></div></div><p class="example-source"><a href="https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/morning-brief/chart.json">examples/chart-agent/morning-brief/chart.json#/publisher</a></p><h3 id="chartsource" tabindex="-1">Source <a class="header-anchor" href="#chartsource" aria-label="Permalink to “Source”">​</a></h3>`);
	_push(ssrRenderComponent(_component_FieldTable, {
		schema: "alta.chart",
		object: "chartSource"
	}, null, _parent));
	_push(`<h3 id="part" tabindex="-1">Part <a class="header-anchor" href="#part" aria-label="Permalink to “Part”">​</a></h3>`);
	_push(ssrRenderComponent(_component_FieldTable, {
		schema: "alta.chart",
		object: "part"
	}, null, _parent));
	_push(`<h3 id="agent" tabindex="-1">Agent <a class="header-anchor" href="#agent" aria-label="Permalink to “Agent”">​</a></h3>`);
	_push(ssrRenderComponent(_component_FieldTable, {
		schema: "alta.chart",
		object: "agent"
	}, null, _parent));
	_push(`<h3 id="value" tabindex="-1">Value <a class="header-anchor" href="#value" aria-label="Permalink to “Value”">​</a></h3><p>A value the owner gives when the chart is installed (a choice, a text, a number), used by the parts as <code>\$name</code>.</p>`);
	_push(ssrRenderComponent(_component_FieldTable, {
		schema: "alta.chart",
		object: "value"
	}, null, _parent));
	_push(`<h3 id="need" tabindex="-1">Need <a class="header-anchor" href="#need" aria-label="Permalink to “Need”">​</a></h3><p>Something the chart needs, a mind or a channel, bound by the owner to a provider; named elsewhere as <code>&quot;need:&lt;id&gt;&quot;</code>. The kind comes from the id (<code>mind</code>, <code>channel</code>, <code>&lt;kind&gt;-&lt;name&gt;</code>); <code>{}</code> or <code>true</code> takes any provider and the owner&#39;s own choice. See <a href="/charts/concepts/needs">Needs</a>.</p>`);
	_push(ssrRenderComponent(_component_FieldTable, {
		schema: "alta.chart",
		object: "need"
	}, null, _parent));
	_push(`<h3 id="resources" tabindex="-1">Resources <a class="header-anchor" href="#resources" aria-label="Permalink to “Resources”">​</a></h3><p>What the chart needs of the machine (CPU, memory, disk, GPU, architecture), written like Kubernetes requests. The owner&#39;s machine is measured, never guessed, and compared with it. See <a href="/reference/advanced/specs/resources">resources</a>.</p>`);
	_push(ssrRenderComponent(_component_FieldTable, {
		schema: "alta.chart",
		object: "resources"
	}, null, _parent));
	_push(`<h3 id="signin" tabindex="-1">Sign-in <a class="header-anchor" href="#signin" aria-label="Permalink to “Sign-in”">​</a></h3><p>A sign-in the chart needs, done through a connection executor; never a secret in the chart.</p>`);
	_push(ssrRenderComponent(_component_FieldTable, {
		schema: "alta.chart",
		object: "signin"
	}, null, _parent));
	_push(`<h3 id="automation" tabindex="-1">Automation <a class="header-anchor" href="#automation" aria-label="Permalink to “Automation”">​</a></h3><p>What wakes an agent of the chart: a schedule and a message from a file of the chart.</p>`);
	_push(ssrRenderComponent(_component_FieldTable, {
		schema: "alta.chart",
		object: "automation"
	}, null, _parent));
	_push(`<h3 id="chartevent" tabindex="-1">Event <a class="header-anchor" href="#chartevent" aria-label="Permalink to “Event”">​</a></h3><p>Something the chart&#39;s agents and programs say happened: a name and the facts it carries. See <a href="/charts/guides/emit-events">Emit events</a>.</p>`);
	_push(ssrRenderComponent(_component_FieldTable, {
		schema: "alta.chart",
		object: "chartEvent"
	}, null, _parent));
	_push(`<h3 id="threadpeer" tabindex="-1">Thread peer <a class="header-anchor" href="#threadpeer" aria-label="Permalink to “Thread peer”">​</a></h3><p>An agent of the same space that an agent&#39;s <code>threads</code> names, in one of three forms. See <a href="/charts/guides/agent-threads">Agents that talk to each other</a>.</p>`);
	_push(ssrRenderComponent(_component_FieldTable, {
		schema: "alta.chart",
		object: "threadPeer"
	}, null, _parent));
	_push(`<h3 id="threadtask" tabindex="-1">Thread task <a class="header-anchor" href="#threadtask" aria-label="Permalink to “Thread task”">​</a></h3><p>A piece of work an agent takes in a thread from the agents it answers.</p>`);
	_push(ssrRenderComponent(_component_FieldTable, {
		schema: "alta.chart",
		object: "threadTask"
	}, null, _parent));
	_push(`<h3 id="service" tabindex="-1">Service <a class="header-anchor" href="#service" aria-label="Permalink to “Service”">​</a></h3><p>A long-running program of the chart, and how the engine sees it run.</p>`);
	_push(ssrRenderComponent(_component_FieldTable, {
		schema: "alta.chart",
		object: "service"
	}, null, _parent));
	_push(`<h3 id="hook" tabindex="-1">Hook <a class="header-anchor" href="#hook" aria-label="Permalink to “Hook”">​</a></h3><p>A point where another chart or the owner can add to this one.</p>`);
	_push(ssrRenderComponent(_component_FieldTable, {
		schema: "alta.chart",
		object: "hook"
	}, null, _parent));
	_push(`<h3 id="alive" tabindex="-1">Alive proof <a class="header-anchor" href="#alive" aria-label="Permalink to “Alive proof”">​</a></h3><p>A cheap check, repeated, that says the chart still works.</p>`);
	_push(ssrRenderComponent(_component_FieldTable, {
		schema: "alta.chart",
		object: "alive"
	}, null, _parent));
	_push(`<h3 id="repair" tabindex="-1">Repair <a class="header-anchor" href="#repair" aria-label="Permalink to “Repair”">​</a></h3><p>A fix from a closed list that the engine may offer when an alive proof fails.</p>`);
	_push(ssrRenderComponent(_component_FieldTable, {
		schema: "alta.chart",
		object: "repair"
	}, null, _parent));
	_push(`<h3 id="check" tabindex="-1">Check <a class="header-anchor" href="#check" aria-label="Permalink to “Check”">​</a></h3><p>A read-only check of the closed list, used by proofs.</p>`);
	_push(ssrRenderComponent(_component_FieldTable, {
		schema: "alta.chart",
		object: "check"
	}, null, _parent));
	_push(`<h3 id="when" tabindex="-1">Condition <a class="header-anchor" href="#when" aria-label="Permalink to “Condition”">​</a></h3><p>When a part, a sign-in or a value applies, from the owner&#39;s answers.</p>`);
	_push(ssrRenderComponent(_component_FieldTable, {
		schema: "alta.chart",
		object: "when"
	}, null, _parent));
	_push(`<h3 id="text2" tabindex="-1">Text <a class="header-anchor" href="#text2" aria-label="Permalink to “Text”">​</a></h3><p>A text in English and French.</p>`);
	_push(ssrRenderComponent(_component_FieldTable, {
		schema: "alta.chart",
		object: "text2"
	}, null, _parent));
	_push(`<h3 id="catalog" tabindex="-1">Catalog <a class="header-anchor" href="#catalog" aria-label="Permalink to “Catalog”">​</a></h3><p>The list of charts a machine installs from, as the engine reads it. Prices live here, never in the chart.</p>`);
	_push(ssrRenderComponent(_component_FieldTable, {
		schema: "alta.catalog",
		object: "catalog"
	}, null, _parent));
	_push(`<h3 id="license" tabindex="-1">License <a class="header-anchor" href="#license" aria-label="Permalink to “License”">​</a></h3>`);
	_push(ssrRenderComponent(_component_FieldTable, {
		schema: "alta.license",
		object: "license"
	}, null, _parent));
	_push(`<p>What a content chart carries in its <code>extensions</code> is specified and checked by the app that reads it; the protocol checks only the envelope. The rules behind every field are in the <a href="/reference/advanced/specs/alta-chart-0.1">full specification</a>.</p><h2 id="rules-and-errors" tabindex="-1">Rules and errors <a class="header-anchor" href="#rules-and-errors" aria-label="Permalink to “Rules and errors”">​</a></h2><p>Each rule <code>alta lint</code> applies to charts, with its section on the <a href="/reference/errors#standard-chart">errors page</a>.</p>`);
	_push(ssrRenderComponent(_component_StandardRules, { standard: "chart" }, null, _parent));
	_push(`<h2 id="full-example" tabindex="-1">Full example <a class="header-anchor" href="#full-example" aria-label="Permalink to “Full example”">​</a></h2><details class="alta-full-example"><summary>A community chart from a git repository, pinned to a commit</summary><div class="alta-code is-file fold-d fold-m" data-lines="68"><div class="alta-code-head"><span class="alta-code-label">reading-log/chart.json</span></div><div class="language-json" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#E1E4E8;">{</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;schema&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;alta.chart/0.1&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;reading-log&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;version&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;0.2.0&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;kind&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;content&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;title&quot;</span><span style="color:#E1E4E8;">: { </span><span style="color:#79B8FF;">&quot;en&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Reading log&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#79B8FF;">&quot;fr&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Carnet de lecture&quot;</span><span style="color:#E1E4E8;"> },</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;summary&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;en&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;One book noted a week; the assistant keeps the list.&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;fr&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Un livre noté par semaine ; l&#39;assistant tient la liste.&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">  },</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;author&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;someone&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;license&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;MIT&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;price&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;free&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;origin&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;community&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;source&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;git&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;https://git.example.org/someone/alta-reading-log&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;ref&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;v0.2.0&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;commit&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;3f2c9a1e8b7d6c5f4e3d2c1b0a9f8e7d6c5b4a39&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;sha256&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;9c1e2a7f0b3d4e5f60718293a4b5c6d7e8f90112233445566778899aabbccdd0&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">  },</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;support&quot;</span><span style="color:#E1E4E8;">: { </span><span style="color:#79B8FF;">&quot;platforms&quot;</span><span style="color:#E1E4E8;">: [{ </span><span style="color:#79B8FF;">&quot;os&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;macos&quot;</span><span style="color:#E1E4E8;"> }, { </span><span style="color:#79B8FF;">&quot;os&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;linux&quot;</span><span style="color:#E1E4E8;"> }] },</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;capabilities&quot;</span><span style="color:#E1E4E8;">: [],</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;parts&quot;</span><span style="color:#E1E4E8;">: [],</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;proofs&quot;</span><span style="color:#E1E4E8;">: { </span><span style="color:#79B8FF;">&quot;ready&quot;</span><span style="color:#E1E4E8;">: [] },</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;extensions&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;alta.world&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;quests&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;schema&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;alta.quests/0.2&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;branch&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;core&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;quests&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#E1E4E8;">          {</span></span>
<span class="line"><span style="color:#79B8FF;">            &quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;reading-log-week&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">            &quot;uid&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;core.reading-log.week&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">            &quot;act&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#79B8FF;">2</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">            &quot;giver&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;daemon&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">            &quot;type&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;daily&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">            &quot;reset&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">              &quot;every&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;week&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">              &quot;at&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;10:00&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">              &quot;weekday&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#79B8FF;">7</span></span>
<span class="line"><span style="color:#E1E4E8;">            },</span></span>
<span class="line"><span style="color:#79B8FF;">            &quot;title&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">              &quot;en&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;This week&#39;s book&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">              &quot;fr&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Le livre de la semaine&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">            },</span></span>
<span class="line"><span style="color:#79B8FF;">            &quot;reward&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">              &quot;xp&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#79B8FF;">20</span></span>
<span class="line"><span style="color:#E1E4E8;">            },</span></span>
<span class="line"><span style="color:#79B8FF;">            &quot;steps&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#E1E4E8;">              {</span></span>
<span class="line"><span style="color:#79B8FF;">                &quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;note&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">                &quot;kind&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;check&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">                &quot;title&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">                  &quot;en&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Add a line to your reading log&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">                  &quot;fr&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Ajoute une ligne à ton carnet de lecture&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">                },</span></span>
<span class="line"><span style="color:#79B8FF;">                &quot;check&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">                  &quot;type&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;file&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">                  &quot;path&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;~/Documents/reading-log.md&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">                }</span></span>
<span class="line"><span style="color:#E1E4E8;">              }</span></span>
<span class="line"><span style="color:#E1E4E8;">            ]</span></span>
<span class="line"><span style="color:#E1E4E8;">          }</span></span>
<span class="line"><span style="color:#E1E4E8;">        ]</span></span>
<span class="line"><span style="color:#E1E4E8;">      }</span></span>
<span class="line"><span style="color:#E1E4E8;">    }</span></span>
<span class="line"><span style="color:#E1E4E8;">  }</span></span>
<span class="line"><span style="color:#E1E4E8;">}</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"><span class="en">Show all 68 lines</span><span class="fr">Afficher les 68 lignes</span></button></div><p class="example-source"><a href="https://github.com/altasystem-ai/alta/blob/main/examples/chart-community/reading-log/chart.json">examples/chart-community/reading-log/chart.json</a></p></details><h2 id="versions" tabindex="-1">Versions <a class="header-anchor" href="#versions" aria-label="Permalink to “Versions”">​</a></h2><table tabindex="0"><thead><tr><th>Version</th><th>What it adds</th><th>Read by the engine</th></tr></thead><tbody><tr><td><code>alta.chart/0.1</code>, <code>alta.catalog/0.2</code>, <code>alta.license/0.2</code></td><td>Charts as folders, provenance (<code>origin</code>, <code>source</code>), parts with their proof and undo, values, sign-ins, repairs; the catalog by chart folder and the right of use. Added since, optional: <code>locality</code>, <code>external</code>, <code>publisher</code>, <code>homepage</code>, <code>keywords</code>, <code>categories</code>, <code>icon</code>, <code>changes</code>, <code>previews</code>, <code>status: soon</code></td><td>current</td></tr></tbody></table><h2 id="guides-that-use-it" tabindex="-1">Guides that use it <a class="header-anchor" href="#guides-that-use-it" aria-label="Permalink to “Guides that use it”">​</a></h2><ul><li><a href="/start/quickstart">Quickstart</a></li><li><a href="/charts/guides/business-agent">Build a business agent</a></li><li><a href="/charts/guides/bundle">Bundle a whole service</a></li><li><a href="/charts/guides/declare-services">Declare online services</a></li><li><a href="/marketplace/publish">Publish a chart</a></li></ul></div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("reference/standards/chart.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var chart_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, chart_default as default };
