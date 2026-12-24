import { resolveComponent, useSSRContext } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/charts/concepts/trust.md
var __pageData = JSON.parse("{\"title\":\"Trust\",\"description\":\"What a chart may ask of a machine and what it never can: closed lists, a pinned source, a computed risk level, and a new version that asks for more asks again.\",\"frontmatter\":{\"title\":\"Trust\",\"type\":\"concept\",\"description\":\"What a chart may ask of a machine and what it never can: closed lists, a pinned source, a computed risk level, and a new version that asks for more asks again.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/charts/concepts/trust.md\"}]]},\"headers\":[],\"relativePath\":\"charts/concepts/trust.md\",\"filePath\":\"charts/concepts/trust.md\"}");
var _sfc_main = { name: "charts/concepts/trust.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_ErrorRef = resolveComponent("ErrorRef");
	const _component_NextSteps = resolveComponent("NextSteps");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="trust" tabindex="-1">Trust <a class="header-anchor" href="#trust" aria-label="Permalink to “Trust”">​</a></h1><p>Trust in a chart rests on what the format cannot express, not on who wrote it. A chart is data: it can only name actions, checks and tools that Alta OS already knows, and everything it asks for is shown on the first step of an install, before anything changes.</p><div class="alta-code is-file" data-lines="7"><div class="alta-code-head"><span class="alta-code-label">chart.json: what the agent may do</span></div><div class="language-json" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#E1E4E8;">{</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;tools&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;allow&quot;</span><span style="color:#E1E4E8;">: [</span><span style="color:#9ECBFF;">&quot;channel.send&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#9ECBFF;">&quot;mcp.gbrain.recall&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#9ECBFF;">&quot;web.browse&quot;</span><span style="color:#E1E4E8;">],</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;deny&quot;</span><span style="color:#E1E4E8;">: [</span><span style="color:#9ECBFF;">&quot;fs.write&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#9ECBFF;">&quot;fs.edit&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#9ECBFF;">&quot;shell.run&quot;</span><span style="color:#E1E4E8;">]</span></span>
<span class="line"><span style="color:#E1E4E8;">  },</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;channels&quot;</span><span style="color:#E1E4E8;">: [</span><span style="color:#9ECBFF;">&quot;need:channel&quot;</span><span style="color:#E1E4E8;">]</span></span>
<span class="line"><span style="color:#E1E4E8;">}</span></span></code></pre></div></div><p class="example-source"><a href="https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/morning-brief/chart.json">examples/chart-agent/morning-brief/chart.json#/agents/0/permissions</a></p><p><code>allow</code> is the whole list of tools this agent may use, and <code>deny</code> always wins.</p><h2 id="origin-and-source" tabindex="-1">Origin and source <a class="header-anchor" href="#origin-and-source" aria-label="Permalink to “Origin and source”">​</a></h2><ul><li><code>origin: &quot;alta&quot;</code> marks Alta&#39;s own charts. <code>origin: &quot;community&quot;</code> charts come from any git repository and never say <code>verified</code> themselves (`);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.community-verified" }, null, _parent));
	_push(`).</li><li>A community chart must carry a <code>source</code> (`);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.community-source" }, null, _parent));
	_push(`): the repository, one full commit of 40 hexadecimal characters, and the tree digest <code>alta package</code> prints. Never a branch.</li><li>The release records the chart&#39;s digest: a changed file is a different chart.</li></ul><h2 id="personal-or-shareable" tabindex="-1">Personal or shareable <a class="header-anchor" href="#personal-or-shareable" aria-label="Permalink to “Personal or shareable”">​</a></h2><p>A chart is personal until it says <code>&quot;privacy&quot;: &quot;shareable&quot;</code>: it stays in a private repository, and <code>alta package --public</code> refuses it. A shareable chart is read whole and refused when it holds a secret, a token, a path in a home folder, an e-mail address or a word of the author&#39;s private list. See <a href="/charts/guides/share">Share an agent</a>.</p><h2 id="capabilities-and-permissions" tabindex="-1">Capabilities and permissions <a class="header-anchor" href="#capabilities-and-permissions" aria-label="Permalink to “Capabilities and permissions”">​</a></h2><ul><li><strong>Capabilities</strong> are what the owner&#39;s server must allow: <code>install</code>, <code>setup</code>, <code>ask</code>. The list must equal what the actions named by the chart need, nothing missing and nothing extra (`);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.capabilities" }, null, _parent));
	_push(`). A server started without one shows the chart as <code>Blocked</code>, with the reason <code>CapabilityOff</code>.</li><li><strong>Permissions</strong> are what each agent may do: the tools it may use or never use, the channels it may write on. Tools have one name on every runtime (<code>fs.read</code>, <code>channel.send</code>, <code>mcp.&lt;server&gt;.&lt;tool&gt;</code>); a runtime&#39;s own tool name is refused (`);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.tool" }, null, _parent));
	_push(`).</li><li><strong>A community chart runs no program of its own.</strong> <code>exec.mode</code> is <code>deny</code> unless the chart is Alta&#39;s (`);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.exec-alta" }, null, _parent));
	_push(`), and five tools are never in its <code>allow</code>: <code>shell.session</code>, <code>agent.spawn</code>, <code>runtime.admin</code>, <code>secrets.use</code> and <code>computer.use</code> (`);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.tools-floor" }, null, _parent));
	_push(`).</li></ul><h2 id="the-risk-level" tabindex="-1">The risk level <a class="header-anchor" href="#the-risk-level" aria-label="Permalink to “The risk level”">​</a></h2><p>The risk level is computed from what the chart names, never declared: <code>low</code>, <code>medium</code> or <code>high</code>, with each reason in words. The first step of an install shows it, a repository&#39;s index carries it and <code>alta verify</code> prints it. It is never the word &quot;safe&quot;: a chart at <code>low</code> still runs an agent.</p><table tabindex="0"><thead><tr><th>Level</th><th>What gives it, for example</th></tr></thead><tbody><tr><td><code>high</code></td><td>a part that changes the machine&#39;s settings, a repair that runs without asking, an MCP server installed from a package registry, an automation that calls an online model on its own and sends more than prompts</td></tr><tr><td><code>medium</code></td><td>installing programs, a sign-in, an agent that writes on a channel or may reach the network where it chooses, an online service at run time</td></tr><tr><td><code>low</code></td><td>none of the above: the chart asks for nothing beyond its own files</td></tr></tbody></table><h2 id="a-new-version-that-asks-for-more" tabindex="-1">A new version that asks for more <a class="header-anchor" href="#a-new-version-that-asks-for-more" aria-label="Permalink to “A new version that asks for more”">​</a></h2><p>An upgrade that adds a capability, a tool, a channel, a sign-in, a repair, an online service, an MCP server or a need is a <strong>widening</strong>. A repair is compared by its id, its kind and its target: a second restart, of another service, is a widening too. A widening always shows the first step again, and is never applied by a repair or by an update in the background.</p><h2 id="what-a-chart-can-never-do" tabindex="-1">What a chart can never do <a class="header-anchor" href="#what-a-chart-can-never-do" aria-label="Permalink to “What a chart can never do”">​</a></h2><ul><li>Run a command of its own, or add an action to the closed lists.</li><li>Hold a secret, or read one back.</li><li>Tick a repair box for the owner, or allow everything at once.</li><li>Make a change that its plan does not list.</li></ul><p>The full list of rules is on <a href="/reference/errors">the errors page</a>; each one links to its fix.</p>`);
	_push(ssrRenderComponent(_component_NextSteps, { items: [
		{
			title: "Locality and online services",
			text: "What leaves the machine, and what lint can prove.",
			link: "/charts/concepts/locality",
			kind: "concept"
		},
		{
			title: "Publish a chart",
			text: "Pin a commit and list it in a repository.",
			link: "/marketplace/publish",
			kind: "guide"
		},
		{
			title: "Every field of chart.json",
			text: "origin, source, capabilities, permissions.",
			link: "/reference/standards/chart",
			kind: "reference"
		}
	] }, null, _parent));
	_push(`</div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("charts/concepts/trust.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var trust_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, trust_default as default };
