import { resolveComponent, useSSRContext } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/charts/concepts/sign-ins.md
var __pageData = JSON.parse("{\"title\":\"Sign-ins\",\"description\":\"The accounts a chart connects: each one is an action from a closed list, proven by a read-only check, and its secret goes only to the program that needs it.\",\"frontmatter\":{\"title\":\"Sign-ins\",\"type\":\"concept\",\"description\":\"The accounts a chart connects: each one is an action from a closed list, proven by a read-only check, and its secret goes only to the program that needs it.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/charts/concepts/sign-ins.md\"}]]},\"headers\":[],\"relativePath\":\"charts/concepts/sign-ins.md\",\"filePath\":\"charts/concepts/sign-ins.md\"}");
var _sfc_main = { name: "charts/concepts/sign-ins.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_ErrorRef = resolveComponent("ErrorRef");
	const _component_NextSteps = resolveComponent("NextSteps");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="sign-ins" tabindex="-1">Sign-ins <a class="header-anchor" href="#sign-ins" aria-label="Permalink to “Sign-ins”">​</a></h1><p>A sign-in is an account or a device the chart connects. It exists so that the owner sees, before anything else, which accounts a chart asks for, and so that &quot;connected&quot; is a check the machine reads, never a box the owner ticks. Each sign-in names the action that connects the account and the check that proves it.</p><p>The accounts of a mind or a channel (Claude, ChatGPT, Telegram) are not written in a chart: they come with the provider the owner binds to a <a href="/charts/concepts/needs">need</a>, and the engine adds their steps only when that provider is not connected yet. <code>signins</code> is for the accounts that are the chart&#39;s own: a calendar, a repository. Here, an agent that reads its owner&#39;s GitHub issues:</p><div class="alta-code is-file" data-lines="11"><div class="alta-code-head"><span class="alta-code-label">chart.json: signins</span></div><div class="language-json" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#9ECBFF;">&quot;signins&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;github&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;use&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;signin.cli&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;args&quot;</span><span style="color:#E1E4E8;">: { </span><span style="color:#79B8FF;">&quot;tool&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;gh&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#79B8FF;">&quot;flow&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;device-code&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#79B8FF;">&quot;hosts&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;github.com&quot;</span><span style="color:#E1E4E8;"> },</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;proof&quot;</span><span style="color:#E1E4E8;">: { </span><span style="color:#79B8FF;">&quot;type&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;signin&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#79B8FF;">&quot;tool&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;gh&quot;</span><span style="color:#E1E4E8;"> },</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;why&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;en&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;The agent reads the issues of the repositories of its owner.&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;fr&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;L&#39;agent lit les tickets des dépôts de son propriétaire.&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">    }</span></span>
<span class="line"><span style="color:#E1E4E8;">  }</span></span>
<span class="line"><span style="color:#E1E4E8;">}</span></span></code></pre></div></div><p>A part that needs the account waits for it: <code>&quot;requires&quot;: [&quot;signin:github&quot;]</code>.</p><h2 id="what-each-field-does" tabindex="-1">What each field does <a class="header-anchor" href="#what-each-field-does" aria-label="Permalink to “What each field does”">​</a></h2><table tabindex="0"><thead><tr><th>Field</th><th>Meaning</th></tr></thead><tbody><tr><td><code>use</code></td><td>The action that connects the account. A closed list of six: <code>signin.cli</code>, <code>setup.other-signin</code>, <code>channel.connect</code>, <code>channel.pair-approve</code>, <code>connector.connect</code>, <code>tablet.pair</code></td></tr><tr><td><code>args</code></td><td>Its arguments, never a secret. For <code>signin.cli</code>: the <code>tool</code>, the <code>flow</code> and the <code>hosts</code> a link may point at</td></tr><tr><td><code>proof</code></td><td>The read-only check that shows the account is connected. For <code>signin.cli</code>, always <code>{ &quot;type&quot;: &quot;signin&quot;, &quot;tool&quot;: &quot;&lt;the same tool&gt;&quot; }</code></td></tr><tr><td><code>why</code></td><td>One sentence the owner reads, in English and French</td></tr><tr><td><code>optional</code></td><td><code>true</code> when the chart works without this account</td></tr><tr><td><code>when</code></td><td>Asked only for some answers to a value, or some providers of a need</td></tr><tr><td><code>requires</code></td><td>Another sign-in that comes first (<code>&quot;signin:&lt;id&gt;&quot;</code>: pairing comes after the channel)</td></tr></tbody></table><p>The tools of <code>signin.cli</code>, with the flows and the hosts of each, are a <a href="/reference/standards/executors#signin-tools">closed table</a>.</p><h2 id="the-flows-of-signin-cli" tabindex="-1">The flows of <code>signin.cli</code> <a class="header-anchor" href="#the-flows-of-signin-cli" aria-label="Permalink to “The flows of signin.cli”">​</a></h2><table tabindex="0"><thead><tr><th><code>flow</code></th><th>What the owner does</th><th>Works without a screen</th></tr></thead><tbody><tr><td><code>link-code</code></td><td>opens the link in their own browser, pastes the code in the page</td><td>yes</td></tr><tr><td><code>page-code</code></td><td>opens the provider&#39;s page, signs in there, pastes the one-time code it shows</td><td>yes</td></tr><tr><td><code>device-code</code></td><td>types a short code on the provider&#39;s page</td><td>yes</td></tr><tr><td><code>email-link</code></td><td>clicks the link they receive</td><td>yes</td></tr><tr><td><code>secret</code></td><td>pastes a key in a password field</td><td>yes</td></tr><tr><td><code>tool-browser</code></td><td>follows the tool&#39;s own flow in a Terminal window</td><td>no</td></tr></tbody></table><p><code>hosts</code> is required for the four flows that show a link. A flow that works without a screen also works on a server: the server shows the link, the owner opens it in their own browser.</p><h2 id="what-a-sign-in-obliges-the-chart-to-declare" tabindex="-1">What a sign-in obliges the chart to declare <a class="header-anchor" href="#what-a-sign-in-obliges-the-chart-to-declare" aria-label="Permalink to “What a sign-in obliges the chart to declare”">​</a></h2><p>A sign-in reaches an online account, so three other sections must say so. <code>alta lint</code> refuses the chart otherwise.</p><table tabindex="0"><thead><tr><th>The chart must</th><th>Else</th></tr></thead><tbody><tr><td>list the capability <code>setup</code> in <code>capabilities</code></td><td>`);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.capabilities" }, null, _parent));
	_push(`</td></tr><tr><td>declare an online service that covers the sign-in&#39;s hosts, with <code>&quot;signin&quot;: &quot;&lt;id&gt;&quot;</code></td><td>`);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "external.signin" }, null, _parent));
	_push(`</td></tr><tr><td>say a locality of <code>cloud</code>, or <code>local-first</code> when the sign-in is optional</td><td>`);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.locality-floor" }, null, _parent));
	_push(`</td></tr></tbody></table><p>A chart never gives a secret argument (<code>token</code>, <code>key</code>, <code>code</code>, <code>password</code>): the step adds the secret field itself (`);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.signin-secret" }, null, _parent));
	_push(`).</p><h2 id="where-the-secret-goes" tabindex="-1">Where the secret goes <a class="header-anchor" href="#where-the-secret-goes" aria-label="Permalink to “Where the secret goes”">​</a></h2><p>A token or a code is asked at its own step, never as a value. It goes from the page to the owner&#39;s own server, then straight to the program (its standard input or its own secret store). It is never written in the release, a log, a URL or the chart, and never shown again.</p><p>With <code>device-code</code>, <code>email-link</code> and <code>tool-browser</code>, nothing secret passes through Alta OS at all: the owner signs in on the provider&#39;s page or in the tool.</p>`);
	_push(ssrRenderComponent(_component_NextSteps, { items: [
		{
			title: "Parts",
			text: "The changes that wait for the sign-ins.",
			link: "/charts/concepts/parts",
			kind: "concept"
		},
		{
			title: "Locality and online services",
			text: "Declare the service a sign-in reaches.",
			link: "/charts/concepts/locality",
			kind: "concept"
		},
		{
			title: "Sign an agent in to a site",
			text: "A browser need, for a site with no tool of its own.",
			link: "/charts/guides/browser-signin",
			kind: "guide"
		}
	] }, null, _parent));
	_push(`</div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("charts/concepts/sign-ins.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var sign_ins_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, sign_ins_default as default };
