import { resolveComponent, useSSRContext } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/charts/concepts/parts.md
var __pageData = JSON.parse("{\"title\":\"Parts\",\"description\":\"The changes a chart makes, in order: each one names an action from a closed list, shows a plan, is proven by a check, and says how it is undone.\",\"frontmatter\":{\"title\":\"Parts\",\"type\":\"concept\",\"description\":\"The changes a chart makes, in order: each one names an action from a closed list, shows a plan, is proven by a check, and says how it is undone.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/charts/concepts/parts.md\"}]]},\"headers\":[],\"relativePath\":\"charts/concepts/parts.md\",\"filePath\":\"charts/concepts/parts.md\"}");
var _sfc_main = { name: "charts/concepts/parts.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_ErrorRef = resolveComponent("ErrorRef");
	const _component_NextSteps = resolveComponent("NextSteps");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="parts" tabindex="-1">Parts <a class="header-anchor" href="#parts" aria-label="Permalink to “Parts”">​</a></h1><p>A part is one change on the machine: create an agent, turn on an automation, install a program. Parts exist so that an install is a list of small steps the owner can read, each one proven and each one undone on its own. A part names an action from the <a href="/reference/standards/executors">closed list of executors</a>, never a command of its own.</p><div class="alta-code is-file fold-m" data-lines="24"><div class="alta-code-head"><span class="alta-code-label">chart.json: parts</span></div><div class="language-json" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#E1E4E8;">[</span></span>
<span class="line"><span style="color:#E1E4E8;">  {</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;agent&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;do&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;agent.create&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;args&quot;</span><span style="color:#E1E4E8;">: { </span><span style="color:#79B8FF;">&quot;agent&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;brief&quot;</span><span style="color:#E1E4E8;"> },</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;requires&quot;</span><span style="color:#E1E4E8;">: [</span><span style="color:#9ECBFF;">&quot;need:mind&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#9ECBFF;">&quot;need:channel&quot;</span><span style="color:#E1E4E8;">],</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;undo&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;archive&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;proof&quot;</span><span style="color:#E1E4E8;">: [{ </span><span style="color:#79B8FF;">&quot;type&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;agent&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#79B8FF;">&quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;brief&quot;</span><span style="color:#E1E4E8;"> }]</span></span>
<span class="line"><span style="color:#E1E4E8;">  },</span></span>
<span class="line"><span style="color:#E1E4E8;">  {</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;schedule&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;do&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;automation.enable&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;args&quot;</span><span style="color:#E1E4E8;">: { </span><span style="color:#79B8FF;">&quot;key&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;morning-brief&quot;</span><span style="color:#E1E4E8;"> },</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;requires&quot;</span><span style="color:#E1E4E8;">: [</span><span style="color:#9ECBFF;">&quot;agent&quot;</span><span style="color:#E1E4E8;">],</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;undo&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;auto&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;proof&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#E1E4E8;">      {</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;type&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;automation&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;key&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;morning-brief&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;enabled&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#79B8FF;">true</span></span>
<span class="line"><span style="color:#E1E4E8;">      }</span></span>
<span class="line"><span style="color:#E1E4E8;">    ]</span></span>
<span class="line"><span style="color:#E1E4E8;">  }</span></span>
<span class="line"><span style="color:#E1E4E8;">]</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"><span class="en">Show all 24 lines</span><span class="fr">Afficher les 24 lignes</span></button></div><p class="example-source"><a href="https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/morning-brief/chart.json">examples/chart-agent/morning-brief/chart.json#/parts</a></p><h2 id="plan-apply-check" tabindex="-1">Plan, apply, check <a class="header-anchor" href="#plan-apply-check" aria-label="Permalink to “Plan, apply, check”">​</a></h2><table tabindex="0"><thead><tr><th></th><th>What happens</th><th>Writes</th></tr></thead><tbody><tr><td><strong>Plan</strong></td><td>The action reads the live state and says what it would write and how it is undone; values are resolved to literals</td><td>nothing</td></tr><tr><td><strong>Apply</strong></td><td>The action runs, exactly as planned, after the owner&#39;s yes on that plan</td><td>yes</td></tr><tr><td><strong>Check</strong></td><td>The part&#39;s <code>proof</code> is read on the machine</td><td>nothing</td></tr></tbody></table><p>A part is done when its proof passes, not when its program exits. A part whose action writes needs at least one proof (`);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.part-proof" }, null, _parent));
	_push(`).</p><h2 id="what-each-field-does" tabindex="-1">What each field does <a class="header-anchor" href="#what-each-field-does" aria-label="Permalink to “What each field does”">​</a></h2><table tabindex="0"><thead><tr><th>Field</th><th>Meaning</th></tr></thead><tbody><tr><td><code>id</code></td><td>Its name in the chart: a lowercase letter, then lowercase letters, digits or <code>-</code></td></tr><tr><td><code>do</code></td><td>The executor, from the closed list (`);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.part-executor" }, null, _parent));
	_push(`)</td></tr><tr><td><code>args</code></td><td>Its arguments: literals, or <code>&quot;\$&lt;value&gt;&quot;</code> for a <a href="/charts/concepts/values">value</a>. Never a secret</td></tr><tr><td><code>requires</code></td><td>What must be done first: a part (<code>&quot;agent&quot;</code>), a sign-in (<code>&quot;signin:&lt;id&gt;&quot;</code>) or a need (<code>&quot;need:&lt;id&gt;&quot;</code>)</td></tr><tr><td><code>when</code></td><td>The part exists only for some answers to a value, or some providers of a need</td></tr><tr><td><code>host</code></td><td>The part exists only on some machines: <code>local</code>, <code>hosted</code>, <code>hosted-free</code> or <code>hosted-paid</code></td></tr><tr><td><code>resources</code></td><td>What this part asks of the machine, beyond the chart&#39;s own <code>resources</code></td></tr><tr><td><code>undo</code></td><td>How the part is taken back (below)</td></tr><tr><td><code>repair</code></td><td><code>&quot;ask&quot;</code>: a repair of what this part installed always asks the owner first</td></tr><tr><td><code>proof</code></td><td>The read-only checks that show the part is done</td></tr><tr><td><code>title</code></td><td>Optional: the words of its step. Without it, the executor names the step</td></tr></tbody></table><h2 id="order" tabindex="-1">Order <a class="header-anchor" href="#order" aria-label="Permalink to “Order”">​</a></h2><p>Parts run with <code>requires</code> first, then in the order of the list, one at a time on a machine. <code>&quot;need:&lt;id&gt;&quot;</code> waits until the provider bound to that need is connected. A cycle is refused (`);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.part-cycle" }, null, _parent));
	_push(`).</p><h2 id="undo" tabindex="-1">Undo <a class="header-anchor" href="#undo" aria-label="Permalink to “Undo”">​</a></h2><p><code>undo</code> says how the part is taken back. It may not promise more than its executor can do (`);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.part-undo" }, null, _parent));
	_push(`).</p><table tabindex="0"><thead><tr><th><code>undo</code></th><th>What it means</th></tr></thead><tbody><tr><td><code>&quot;auto&quot;</code></td><td>the action knows its inverse</td></tr><tr><td><code>&quot;archive&quot;</code></td><td>what the part created is moved to <code>~/.local/share/archive/&lt;date&gt;/&lt;chart id&gt;/</code>; nothing is deleted</td></tr><tr><td><code>&quot;command&quot;</code></td><td>a command the plan shows</td></tr><tr><td><code>&quot;none&quot;</code></td><td>the plan says, before the yes, that it cannot be undone</td></tr></tbody></table><p><code>alta uninstall</code> runs each undo in reverse order, then archives the release record.</p><h2 id="jobs" tabindex="-1">Jobs <a class="header-anchor" href="#jobs" aria-label="Permalink to “Jobs”">​</a></h2><p>Some actions take minutes (pulling a model). They run as a job that survives a page reload. After a restart of the server, a job whose end was not seen is reported as unknown, never as done.</p>`);
	_push(ssrRenderComponent(_component_NextSteps, { items: [
		{
			title: "Proofs",
			text: "What a check may read, and what it never returns.",
			link: "/charts/concepts/proofs",
			kind: "concept"
		},
		{
			title: "Executors",
			text: "Every action a part may name.",
			link: "/reference/standards/executors",
			kind: "reference"
		},
		{
			title: "Every field of a part",
			text: "The generated field reference.",
			link: "/reference/standards/chart#part",
			kind: "reference"
		}
	] }, null, _parent));
	_push(`</div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("charts/concepts/parts.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var parts_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, parts_default as default };
