import { resolveComponent, useSSRContext } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/start/kubernetes.md
var __pageData = JSON.parse("{\"title\":\"If you know Kubernetes\",\"description\":\"Alta OS in Kubernetes words: what each piece corresponds to, where the comparison stops (one machine by default), and where to start.\",\"frontmatter\":{\"title\":\"If you know Kubernetes\",\"type\":\"concept\",\"description\":\"Alta OS in Kubernetes words: what each piece corresponds to, where the comparison stops (one machine by default), and where to start.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/start/kubernetes.md\"}]]},\"headers\":[],\"relativePath\":\"start/kubernetes.md\",\"filePath\":\"start/kubernetes.md\"}");
var _sfc_main = { name: "start/kubernetes.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_NextSteps = resolveComponent("NextSteps");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="if-you-know-kubernetes" tabindex="-1">If you know Kubernetes <a class="header-anchor" href="#if-you-know-kubernetes" aria-label="Permalink to “If you know Kubernetes”">​</a></h1><p>If you know Kubernetes, you already know the shape of Alta OS: a package describes what should run, a runtime runs it, probes say whether it works, and a command line drives it all. What runs here is an agent, on a person&#39;s own machine.</p><p>Kubernetes and Helm are projects of the Cloud Native Computing Foundation; Alta OS is not affiliated with them.</p><h2 id="the-pieces-side-by-side" tabindex="-1">The pieces, side by side <a class="header-anchor" href="#the-pieces-side-by-side" aria-label="Permalink to “The pieces, side by side”">​</a></h2><table tabindex="0"><thead><tr><th>If you know</th><th>In Alta OS</th></tr></thead><tbody><tr><td>Kubernetes</td><td>Alta OS</td></tr><tr><td>containerd and the CRI</td><td>a <a href="/runtimes/">runtime</a> (OpenClaw, Hermes) and its adapter, behind the <a href="/runtimes/reference"><code>alta.runtime/0.1</code></a> contract</td></tr><tr><td>a Helm chart</td><td>an <a href="/charts/">Agent Chart</a></td></tr><tr><td><code>values.yaml</code></td><td>the chart&#39;s <a href="/charts/concepts/values">values</a> (asked once, at install) and its <a href="/charts/concepts/needs">needs</a> (a mind, a channel, a browser, bound once for every chart)</td></tr><tr><td>readiness and liveness probes</td><td><a href="/charts/concepts/proofs">proofs</a>: <code>installed</code>, <code>ready</code>, <code>alive</code>, read-only checks</td></tr><tr><td>an operator that repairs</td><td><a href="/charts/concepts/repairs">repairs</a>: named fixes from a closed list, tried by the guard loop when a proof fails</td></tr><tr><td>Artifact Hub</td><td>the <a href="/marketplace/">store</a>: the public listing of charts at <code>registry.altasystem.ai</code> (alpha), one charts repository among others, each with its index</td></tr><tr><td><code>kubectl</code> and <code>helm</code></td><td>the <a href="/reference/cli/"><code>alta</code> CLI</a></td></tr><tr><td>a node</td><td>a machine: the person&#39;s own computer, or a hosted machine on a Linux server (alpha)</td></tr><tr><td>a cluster</td><td>several machines for a team: <strong>not built</strong>. Today a release runs on one machine.</td></tr></tbody></table><p>Command by command, Helm against <code>alta</code>: <a href="/charts/guides/from-helm">Migrate from Helm</a>.</p><h2 id="where-the-comparison-stops" tabindex="-1">Where the comparison stops <a class="header-anchor" href="#where-the-comparison-stops" aria-label="Permalink to “Where the comparison stops”">​</a></h2><ul><li><strong>One machine by default.</strong> Each person has one machine, and every release is installed on it. The runtime contract already names the machine a verb acts on (a target, <code>local</code> today), so that one release can later span several machines without changing any chart. Running on several machines is not built: today any target other than <code>local</code> is refused.</li><li><strong>What you install is an agent, not a container.</strong> It needs a mind to think with, a channel to write to its owner, and sign-ins to accounts. A chart says so as needs; the owner binds each one once.</li><li><strong>The owner does not write code.</strong> They choose values, in an app&#39;s page or with <code>alta install</code>, and the engine does the rest.</li><li><strong>The engine repairs by itself.</strong> Under the default policy, a repair of the class <code>safe</code> runs and is reported; every other repair is asked. The install plan lists both.</li></ul><h2 id="what-works-today" tabindex="-1">What works today <a class="header-anchor" href="#what-works-today" aria-label="Permalink to “What works today”">​</a></h2><p>Every format here is alpha: it works, and it can still change before its 1.0.</p><ul><li><strong>Works:</strong> Agent Charts and their checks (<code>alta lint</code>, <code>alta template</code>, <code>alta package</code>); installing, upgrading, rolling back and uninstalling a chart on a Mac through the Alta OS app, with its read-only proofs; the runtime contract with its two adapters; the store and its commands (<code>alta repo</code>, <code>alta search</code>, <code>alta pull</code>, <code>alta publish</code>).</li><li><strong>Behind a capability:</strong> the steps that write to a machine run only on a server started with the matching capability. The Mac app starts its server with them; a server run from a checkout does not. Each step still shows its plan first.</li><li><strong>Alpha:</strong> Alta OS as a server on Linux.</li><li><strong>Not there yet:</strong> paid charts, several machines, Alta OS in the cloud.</li></ul>`);
	_push(ssrRenderComponent(_component_NextSteps, { items: [
		{
			title: "Quickstart",
			text: "A first chart in 5 minutes, on any machine.",
			link: "/start/quickstart",
			kind: "tutorial"
		},
		{
			title: "Migrate from Helm",
			text: "Every Helm command and its alta equivalent.",
			link: "/charts/guides/from-helm",
			kind: "guide"
		},
		{
			title: "Runtimes",
			text: "The program that keeps agents alive, behind its adapter.",
			link: "/runtimes/",
			kind: "concept"
		}
	] }, null, _parent));
	_push(`</div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("start/kubernetes.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var kubernetes_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, kubernetes_default as default };
