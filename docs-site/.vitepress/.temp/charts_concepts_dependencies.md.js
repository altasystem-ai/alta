import { resolveComponent, useSSRContext } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/charts/concepts/dependencies.md
var __pageData = JSON.parse("{\"title\":\"Dependencies\",\"description\":\"The charts a chart builds on, with version ranges; one version installed at a time; one owner per service.\",\"frontmatter\":{\"title\":\"Dependencies\",\"type\":\"concept\",\"description\":\"The charts a chart builds on, with version ranges; one version installed at a time; one owner per service.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/charts/concepts/dependencies.md\"}]]},\"headers\":[],\"relativePath\":\"charts/concepts/dependencies.md\",\"filePath\":\"charts/concepts/dependencies.md\"}");
var _sfc_main = { name: "charts/concepts/dependencies.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_ErrorRef = resolveComponent("ErrorRef");
	const _component_NextSteps = resolveComponent("NextSteps");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="dependencies" tabindex="-1">Dependencies <a class="header-anchor" href="#dependencies" aria-label="Permalink to “Dependencies”">​</a></h1><p>A dependency is a chart that must be on the machine before this one: the base system, a module an agent uses. A chart lists them in <code>requires</code> with version ranges, so an install knows what to put in place first and what it must not replace.</p><div class="alta-code is-file" data-lines="1"><div class="alta-code-head"><span class="alta-code-label">chart.json: requires</span></div><div class="language-json" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#E1E4E8;">{ </span><span style="color:#79B8FF;">&quot;charts&quot;</span><span style="color:#E1E4E8;">: [{ </span><span style="color:#79B8FF;">&quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;alta-os&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#79B8FF;">&quot;version&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;&gt;=0.1.0 &lt;1.0.0&quot;</span><span style="color:#E1E4E8;"> }] }</span></span></code></pre></div></div><p class="example-source"><a href="https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/morning-brief/chart.json">examples/chart-agent/morning-brief/chart.json#/requires</a></p><h2 id="the-rules-of-requires" tabindex="-1">The rules of <code>requires</code> <a class="header-anchor" href="#the-rules-of-requires" aria-label="Permalink to “The rules of requires”">​</a></h2><ul><li><strong>A range</strong> is one comparator or several separated by a space, and all must hold: <code>&gt;=0.1.0 &lt;1.0.0</code>, <code>^0.5.0</code> (same major), <code>~0.5.0</code> (same minor). There is no <code>||</code>, no <code>*</code> and no <code>x</code> (`);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.range" }, null, _parent));
	_push(`).</li><li><strong>What is installed is kept.</strong> An installed version that satisfies the range stays. Otherwise the highest version of the catalog that satisfies it is proposed first, as its own install with its own plan.</li><li><strong>No version satisfies the range</strong>: the release is <code>Blocked</code> with the reason <code>RequiresMissing</code>, which names the chart. Nothing is written.</li><li><strong>One version at a time.</strong> A machine holds one release of a chart, never two side by side. <code>alta upgrade</code> makes a new revision of it, and <code>alta rollback</code> goes back to an earlier one.</li><li><strong>No cycles.</strong> A chart that requires itself, directly or through others, is refused (`);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.requires-cycle" }, null, _parent));
	_push(`).</li><li><strong>Optional</strong> requirements (<code>&quot;optional&quot;: true</code>) are offered, never forced.</li><li><strong>A required chart cannot be removed</strong> while a chart that requires it is installed.</li></ul><p><code>requires</code> has two other keys:</p><table tabindex="0"><thead><tr><th>Key</th><th>What it constrains</th></tr></thead><tbody><tr><td><code>requires.alta</code></td><td>The version of Alta OS</td></tr><tr><td><code>requires.runtime</code></td><td>One range per runtime the chart works with, such as <code>{ &quot;openclaw&quot;: &quot;&gt;=2026.11.0&quot; }</code>. It does not choose the runtime: a runtime outside its range is never a candidate (<a href="/runtimes/#how-the-runtime-is-chosen">how the runtime is chosen</a>)</td></tr></tbody></table><h2 id="one-owner-per-service" tabindex="-1">One owner per service <a class="header-anchor" href="#one-owner-per-service" aria-label="Permalink to “One owner per service”">​</a></h2><p>A service is a long-running program on a port (a local model server, for example). Exactly one chart <strong>owns</strong> it, declares it in <code>services</code>, and may restart it. Another chart that needs it lists it in <code>uses</code> and may only read its proof. Two programs fighting for one port is how a machine breaks silently: the rule makes the owner explicit.</p><div class="alta-code is-file fold-m" data-lines="20"><div class="alta-code-head"><span class="alta-code-label">alta-os chart.json: services</span></div><div class="language-json" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#E1E4E8;">[</span></span>
<span class="line"><span style="color:#E1E4E8;">  {</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;ollama&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;label&quot;</span><span style="color:#E1E4E8;">: { </span><span style="color:#79B8FF;">&quot;macos&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;ai.altasystem.ollama&quot;</span><span style="color:#E1E4E8;"> },</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;port&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#79B8FF;">11434</span></span>
<span class="line"><span style="color:#E1E4E8;">  },</span></span>
<span class="line"><span style="color:#E1E4E8;">  {</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;postgres&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;label&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;macos&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;ai.altasystem.postgres&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;linux&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;ai.altasystem.postgres&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">    }</span></span>
<span class="line"><span style="color:#E1E4E8;">  },</span></span>
<span class="line"><span style="color:#E1E4E8;">  {</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;openclaw&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;label&quot;</span><span style="color:#E1E4E8;">: { </span><span style="color:#79B8FF;">&quot;macos&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;ai.openclaw.gateway&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#79B8FF;">&quot;linux&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;openclaw-gateway&quot;</span><span style="color:#E1E4E8;"> },</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;port&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#79B8FF;">18789</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;when&quot;</span><span style="color:#E1E4E8;">: { </span><span style="color:#79B8FF;">&quot;value&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;agent&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#79B8FF;">&quot;is&quot;</span><span style="color:#E1E4E8;">: [</span><span style="color:#9ECBFF;">&quot;openclaw&quot;</span><span style="color:#E1E4E8;">] }</span></span>
<span class="line"><span style="color:#E1E4E8;">  }</span></span>
<span class="line"><span style="color:#E1E4E8;">]</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"><span class="en">Show all 20 lines</span><span class="fr">Afficher les 20 lignes</span></button></div><p>A part that would start a service another chart owns is <code>Blocked</code> with the reason <code>ServiceOwned</code>, which names the owner.</p>`);
	_push(ssrRenderComponent(_component_NextSteps, { items: [
		{
			title: "Trust",
			text: "What a chart may ask for, and what it never can.",
			link: "/charts/concepts/trust",
			kind: "concept"
		},
		{
			title: "Conditions",
			text: "Blocked, Ready, Drifted: the states and their reasons.",
			link: "/charts/concepts/conditions",
			kind: "concept"
		},
		{
			title: "alta upgrade",
			text: "A new revision of an installed release.",
			link: "/reference/cli/upgrade",
			kind: "reference"
		}
	] }, null, _parent));
	_push(`</div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("charts/concepts/dependencies.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var dependencies_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, dependencies_default as default };
