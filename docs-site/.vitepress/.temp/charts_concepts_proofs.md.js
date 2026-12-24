import { resolveComponent, useSSRContext } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/charts/concepts/proofs.md
var __pageData = JSON.parse("{\"title\":\"Proofs\",\"description\":\"How the machine shows a chart is installed, ready and still alive: read-only checks that never return a secret.\",\"frontmatter\":{\"title\":\"Proofs\",\"type\":\"concept\",\"description\":\"How the machine shows a chart is installed, ready and still alive: read-only checks that never return a secret.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/charts/concepts/proofs.md\"}]]},\"headers\":[],\"relativePath\":\"charts/concepts/proofs.md\",\"filePath\":\"charts/concepts/proofs.md\"}");
var _sfc_main = { name: "charts/concepts/proofs.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_ErrorRef = resolveComponent("ErrorRef");
	const _component_NextSteps = resolveComponent("NextSteps");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="proofs" tabindex="-1">Proofs <a class="header-anchor" href="#proofs" aria-label="Permalink to “Proofs”">​</a></h1><p>A proof is a read-only <a href="/reference/standards/checks">check</a> the machine runs. Proofs exist because a program that exits without an error proves nothing: a part is done, and a chart is working, only when a check read on the machine says so. A chart has three kinds, for three questions.</p><div class="alta-code is-file fold-m" data-lines="24"><div class="alta-code-head"><span class="alta-code-label">chart.json: proofs</span></div><div class="language-json" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#E1E4E8;">{</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;installed&quot;</span><span style="color:#E1E4E8;">: [{ </span><span style="color:#79B8FF;">&quot;type&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;agent&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#79B8FF;">&quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;brief&quot;</span><span style="color:#E1E4E8;"> }],</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;ready&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#E1E4E8;">    { </span><span style="color:#79B8FF;">&quot;type&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;need&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#79B8FF;">&quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;channel&quot;</span><span style="color:#E1E4E8;"> },</span></span>
<span class="line"><span style="color:#E1E4E8;">    { </span><span style="color:#79B8FF;">&quot;type&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;automation&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#79B8FF;">&quot;key&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;morning-brief&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#79B8FF;">&quot;enabled&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#79B8FF;">true</span><span style="color:#E1E4E8;"> }</span></span>
<span class="line"><span style="color:#E1E4E8;">  ],</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;alive&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#E1E4E8;">    {</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;ran&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;title&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;en&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;The morning brief went out&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;fr&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Le point du matin est parti&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">      },</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;check&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;type&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;automation&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;key&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;morning-brief&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;ranWithinHours&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#79B8FF;">26</span></span>
<span class="line"><span style="color:#E1E4E8;">      },</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;every&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;1h&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;repair&quot;</span><span style="color:#E1E4E8;">: [</span><span style="color:#9ECBFF;">&quot;rerun&quot;</span><span style="color:#E1E4E8;">],</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;part&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;schedule&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">    }</span></span>
<span class="line"><span style="color:#E1E4E8;">  ]</span></span>
<span class="line"><span style="color:#E1E4E8;">}</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"><span class="en">Show all 24 lines</span><span class="fr">Afficher les 24 lignes</span></button></div><p class="example-source"><a href="https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/morning-brief/chart.json">examples/chart-agent/morning-brief/chart.json#/proofs</a></p><table tabindex="0"><thead><tr><th></th><th>The question</th><th>When it is read</th><th>What a failure means</th></tr></thead><tbody><tr><td><code>installed</code></td><td>Are the files and programs there?</td><td>after each part is applied</td><td>the install is not finished</td></tr><tr><td><code>ready</code></td><td>Does it work once, end to end?</td><td>at the end of the install; the release is <code>Ready</code> when all pass</td><td>the install is not finished</td></tr><tr><td><code>alive</code></td><td>Does it still work?</td><td>on a period (<code>every</code>), by the guard loop</td><td>after <code>grace</code> failures in a row: the proof is <code>Drifted</code> and an incident opens</td></tr></tbody></table><p>An incident names the <a href="/charts/concepts/repairs">repairs</a> the proof lists in <code>repair</code>. A proof without one asks the owner.</p><h2 id="the-rules-that-bite" tabindex="-1">The rules that bite <a class="header-anchor" href="#the-rules-that-bite" aria-label="Permalink to “The rules that bite”">​</a></h2><ul><li><strong><code>ready</code> is required</strong>, and not empty, for the kinds <code>agent</code>, <code>team</code> and <code>module</code> (`);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.proof-ready" }, null, _parent));
	_push(`).</li><li><strong><code>every</code></strong> is a duration (<code>&quot;5m&quot;</code>, <code>&quot;1h&quot;</code>, <code>&quot;26h&quot;</code>): at least <code>5m</code>, <code>15m</code> when absent. <strong><code>grace</code></strong> is 2 when absent (`);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.alive-every" }, null, _parent));
	_push(`).</li><li><strong>An <code>alive</code> check costs nothing</strong>: no model call, and no network beyond <code>127.0.0.1</code> and the tools&#39; own status commands (`);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.alive-cost" }, null, _parent));
	_push(`).</li><li><strong><code>part</code></strong> names the part an <code>alive</code> proof watches, so that a failure nothing repairs offers that part&#39;s step again (`);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.alive-part" }, null, _parent));
	_push(`).</li><li><strong>Several checks in one proof</strong>: <code>{ &quot;type&quot;: &quot;all&quot;, &quot;of&quot;: [ … ] }</code> holds when each of its 1 to 16 checks holds.</li><li><strong>The proof of a provider</strong> is <code>{ &quot;type&quot;: &quot;need&quot;, &quot;id&quot;: &quot;&lt;need id&gt;&quot; }</code>: Claude signed in, Telegram paired, whichever provider the owner bound.</li></ul><h2 id="what-a-check-may-read" tabindex="-1">What a check may read <a class="header-anchor" href="#what-a-check-may-read" aria-label="Permalink to “What a check may read”">​</a></h2><p>A check reads: is a program on the path, is an agent there, is a channel paired, has an automation run in the last hours, does a service answer on its port. It never returns what it read, never reads a secret, and never changes anything. The check types are a <a href="/reference/standards/checks">closed list</a>: a chart cannot add one.</p><h2 id="why-the-run-alone-proves-nothing" tabindex="-1">Why the run alone proves nothing <a class="header-anchor" href="#why-the-run-alone-proves-nothing" aria-label="Permalink to “Why the run alone proves nothing”">​</a></h2><p>A program can exit 0 and leave nothing behind. Only the proof turns a part green, and only a passing proof ends an incident.</p>`);
	_push(ssrRenderComponent(_component_NextSteps, { items: [
		{
			title: "Repairs and standing grants",
			text: "What happens when an alive proof fails.",
			link: "/charts/concepts/repairs",
			kind: "concept"
		},
		{
			title: "Conditions",
			text: "The states a release can be in.",
			link: "/charts/concepts/conditions",
			kind: "concept"
		},
		{
			title: "Check types",
			text: "Every check a proof may name, with its arguments.",
			link: "/reference/standards/checks",
			kind: "reference"
		}
	] }, null, _parent));
	_push(`</div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("charts/concepts/proofs.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var proofs_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, proofs_default as default };
