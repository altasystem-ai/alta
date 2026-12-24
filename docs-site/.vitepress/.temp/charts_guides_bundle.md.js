import { createTextVNode, createVNode, resolveComponent, useSSRContext, withCtx } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/charts/guides/bundle.md
var __pageData = JSON.parse("{\"title\":\"Bundle a whole service\",\"description\":\"Write a bundle chart: one install that brings several published charts into a space after one consent, each as its own instance.\",\"frontmatter\":{\"title\":\"Bundle a whole service\",\"type\":\"guide\",\"description\":\"Write a bundle chart: one install that brings several published charts into a space after one consent, each as its own instance.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/charts/guides/bundle.md\"}]]},\"headers\":[],\"relativePath\":\"charts/guides/bundle.md\",\"filePath\":\"charts/guides/bundle.md\"}");
var _sfc_main = { name: "charts/guides/bundle.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_Prereqs = resolveComponent("Prereqs");
	const _component_Steps = resolveComponent("Steps");
	const _component_Step = resolveComponent("Step");
	const _component_ErrorRef = resolveComponent("ErrorRef");
	const _component_Callout = resolveComponent("Callout");
	const _component_NextSteps = resolveComponent("NextSteps");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="bundle-a-whole-service" tabindex="-1">Bundle a whole service <a class="header-anchor" href="#bundle-a-whole-service" aria-label="Permalink to “Bundle a whole service”">​</a></h1><p>By the end of this page, a bundle chart lists three published charts, one of them optional, passes <code>alta lint</code> alone and with its members, and shows its plan with <code>alta template</code>.</p><p>A bundle (<code>&quot;kind&quot;: &quot;bundle&quot;</code>) installs a whole service in one go: the lead of a space and the agents that work with it, the agents of a shop, a sales team. Its only content is the list of its <strong>members</strong>, <code>requires.charts</code>. It copies nothing. Each member is installed as its own instance of the space, with its own release, role, values, needs and updates, exactly as if it were installed alone.</p><p>A store shows a bundle as a pack (&quot;Pack · 3 charts in one install&quot;), and its preview lists the members, the optional ones marked.</p>`);
	_push(ssrRenderComponent(_component_Prereqs, { time: "10 minutes" }, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<ul${_scopeId}><li${_scopeId}>The <a href="/start/quickstart"${_scopeId}>Quickstart</a>: <code${_scopeId}>alta lint</code> and <code${_scopeId}>alta template</code>.</li><li${_scopeId}><a href="/charts/guides/spaces"${_scopeId}>Install an agent in a space</a>: the members of a bundle are installed in one space, and a member may give or require a role there.</li><li${_scopeId}><code${_scopeId}>git</code>, to copy the example folders.</li><li${_scopeId}>Nothing else: every command of this page reads folders and installs nothing.</li></ul>`);
			else return [createVNode("ul", null, [
				createVNode("li", null, [
					createTextVNode("The "),
					createVNode("a", { href: "/start/quickstart" }, "Quickstart"),
					createTextVNode(": "),
					createVNode("code", null, "alta lint"),
					createTextVNode(" and "),
					createVNode("code", null, "alta template"),
					createTextVNode(".")
				]),
				createVNode("li", null, [createVNode("a", { href: "/charts/guides/spaces" }, "Install an agent in a space"), createTextVNode(": the members of a bundle are installed in one space, and a member may give or require a role there.")]),
				createVNode("li", null, [createVNode("code", null, "git"), createTextVNode(", to copy the example folders.")]),
				createVNode("li", null, "Nothing else: every command of this page reads folders and installs nothing.")
			])];
		}),
		_: 1
	}, _parent));
	_push(ssrRenderComponent(_component_Steps, null, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) {
				_push(ssrRenderComponent(_component_Step, {
					title: "Get the bundle and its members",
					id: "get"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}><code${_scopeId}>alta chart new</code> has no skeleton for a bundle: a bundle is one short <code${_scopeId}>chart.json</code>. The finished one is in the repository&#39;s examples, next to the three charts it lists. Copy the four folders:</p><div class="alta-code is-terminal" data-lines="2"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>git</span><span style="color:#9ECBFF;"${_scopeId}> clone</span><span style="color:#9ECBFF;"${_scopeId}> https://github.com/altasystem-ai/alta.git</span></span>
<span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>cp</span><span style="color:#79B8FF;"${_scopeId}> -r</span><span style="color:#9ECBFF;"${_scopeId}> alta/examples/chart-bundle/space-starter</span><span style="color:#9ECBFF;"${_scopeId}> alta/examples/chart-agent/space-lead</span><span style="color:#9ECBFF;"${_scopeId}> alta/examples/chart-agent/social-posts</span><span style="color:#9ECBFF;"${_scopeId}> alta/examples/chart-agent/morning-brief</span><span style="color:#9ECBFF;"${_scopeId}> .</span></span></code></pre></div></div><p${_scopeId}><code${_scopeId}>space-starter/chart.json</code> is the whole bundle:</p><div class="alta-code is-file fold-d fold-m" data-lines="42"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>space-starter/chart.json</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>{</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;\$comment&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;A bundle chart (RFC 0037): a whole service in one install. It names published charts and copies nothing; each member is installed as its own instance of the space, with its own role, values and needs, after one consent.&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;schema&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;alta.chart/0.1&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;id&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;space-starter&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;version&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;0.1.0&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;kind&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;bundle&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;title&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Space starter&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Espace prêt à l&#39;emploi&quot;</span><span style="color:#E1E4E8;"${_scopeId}> },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;summary&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;A lead for the space and a writer for its posts, installed together.&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Un responsable pour l&#39;espace et une plume pour ses publications, installés ensemble.&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;why&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;A bundle installs several published charts after one consent: the lead first, then the charts that work with it.&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Un bundle installe plusieurs charts publiés après un seul accord : le responsable d&#39;abord, puis les charts qui travaillent avec lui.&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;author&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Example&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;license&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;MIT&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;price&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;free&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;origin&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;community&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;source&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;git&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;https://git.example.org/someone/space-starter&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;commit&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;2123456789abcdef0123456789abcdef01234567&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;sha256&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;2123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;support&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;platforms&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [{ </span><span style="color:#79B8FF;"${_scopeId}>&quot;os&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;macos&quot;</span><span style="color:#E1E4E8;"${_scopeId}> }, { </span><span style="color:#79B8FF;"${_scopeId}>&quot;os&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;linux&quot;</span><span style="color:#E1E4E8;"${_scopeId}> }],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;hosted&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;ok&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;capabilities&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;parts&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;requires&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;charts&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      { </span><span style="color:#79B8FF;"${_scopeId}>&quot;id&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;space-lead&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;version&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;^0.1.0&quot;</span><span style="color:#E1E4E8;"${_scopeId}> },</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      { </span><span style="color:#79B8FF;"${_scopeId}>&quot;id&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;social-posts&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;version&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;^0.1.0&quot;</span><span style="color:#E1E4E8;"${_scopeId}> },</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;id&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;morning-brief&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;version&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;&gt;=0.4.0 &lt;1.0.0&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;optional&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#79B8FF;"${_scopeId}>true</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    ]</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>}</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"${_scopeId}><span class="en"${_scopeId}>Show all 42 lines</span><span class="fr"${_scopeId}>Afficher les 42 lignes</span></button></div><p class="example-source"${_scopeId}><a href="https://github.com/altasystem-ai/alta/blob/main/examples/chart-bundle/space-starter/chart.json"${_scopeId}>examples/chart-bundle/space-starter/chart.json</a></p><p${_scopeId}>Besides what every chart says (its id, version, texts, author, licence, price, origin, <code${_scopeId}>source</code> and <code${_scopeId}>support</code>), a bundle has three things:</p><table tabindex="0"${_scopeId}><thead${_scopeId}><tr${_scopeId}><th${_scopeId}>Field</th><th${_scopeId}>What a bundle writes</th></tr></thead><tbody${_scopeId}><tr${_scopeId}><td${_scopeId}><code${_scopeId}>kind</code></td><td${_scopeId}><code${_scopeId}>&quot;bundle&quot;</code></td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>requires.charts</code></td><td${_scopeId}>its members: 2 to 12 published charts, in the order they are installed</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>parts</code>, <code${_scopeId}>capabilities</code></td><td${_scopeId}><code${_scopeId}>[]</code> and <code${_scopeId}>[]</code>: a bundle does nothing itself</td></tr></tbody></table><p${_scopeId}>It has no agent, value, need, sign-in, flow or proof of its own, and says no <code${_scopeId}>locality</code>, <code${_scopeId}>external</code> or <code${_scopeId}>privacy</code>: what a bundle asks for is what its members ask for.</p>`);
						else return [
							createVNode("p", null, [
								createVNode("code", null, "alta chart new"),
								createTextVNode(" has no skeleton for a bundle: a bundle is one short "),
								createVNode("code", null, "chart.json"),
								createTextVNode(". The finished one is in the repository's examples, next to the three charts it lists. Copy the four folders:")
							]),
							createVNode("div", {
								class: "alta-code is-terminal",
								"data-lines": "2"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "Terminal")]), createVNode("div", {
								class: "language-sh",
								dir: "ltr"
							}, [
								createVNode("button", {
									title: "Copy code",
									"data-copied": "Copied",
									class: "copy"
								}),
								createVNode("span", { class: "lang" }, "sh"),
								createVNode("pre", {
									class: "shiki github-dark",
									style: {
										"background-color": "#24292e",
										"color": "#e1e4e8"
									},
									tabindex: "0",
									dir: "ltr"
								}, [createVNode("code", null, [
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#B392F0" } }, "git"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " clone"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " https://github.com/altasystem-ai/alta.git")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#B392F0" } }, "cp"),
										createVNode("span", { style: { "color": "#79B8FF" } }, " -r"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " alta/examples/chart-bundle/space-starter"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " alta/examples/chart-agent/space-lead"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " alta/examples/chart-agent/social-posts"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " alta/examples/chart-agent/morning-brief"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " .")
									])
								])])
							])]),
							createVNode("p", null, [createVNode("code", null, "space-starter/chart.json"), createTextVNode(" is the whole bundle:")]),
							createVNode("div", {
								class: "alta-code is-file fold-d fold-m",
								"data-lines": "42"
							}, [
								createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "space-starter/chart.json")]),
								createVNode("div", {
									class: "language-json",
									dir: "ltr"
								}, [
									createVNode("button", {
										title: "Copy code",
										"data-copied": "Copied",
										class: "copy"
									}),
									createVNode("span", { class: "lang" }, "json"),
									createVNode("pre", {
										class: "shiki github-dark",
										style: {
											"background-color": "#24292e",
											"color": "#e1e4e8"
										},
										tabindex: "0",
										dir: "ltr"
									}, [createVNode("code", null, [
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "{")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "  \"$comment\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"A bundle chart (RFC 0037): a whole service in one install. It names published charts and copies nothing; each member is installed as its own instance of the space, with its own role, values and needs, after one consent.\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "  \"schema\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"alta.chart/0.1\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "  \"id\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"space-starter\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "  \"version\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"0.1.0\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "  \"kind\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"bundle\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "  \"title\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "\"en\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Space starter\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "\"fr\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Espace prêt à l'emploi\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"summary\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"en\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"A lead for the space and a writer for its posts, installed together.\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"fr\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Un responsable pour l'espace et une plume pour ses publications, installés ensemble.\"")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  },")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"why\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"en\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"A bundle installs several published charts after one consent: the lead first, then the charts that work with it.\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"fr\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Un bundle installe plusieurs charts publiés après un seul accord : le responsable d'abord, puis les charts qui travaillent avec lui.\"")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  },")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "  \"author\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Example\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "  \"license\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"MIT\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "  \"price\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"free\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "  \"origin\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"community\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"source\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"git\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"https://git.example.org/someone/space-starter\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"commit\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"2123456789abcdef0123456789abcdef01234567\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"sha256\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"2123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef\"")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  },")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"support\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"platforms\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": [{ "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "\"os\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"macos\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, " }, { "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "\"os\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"linux\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, " }],")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"hosted\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"ok\"")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  },")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"capabilities\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [],")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"parts\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [],")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"requires\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"charts\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#E1E4E8" } }, "      { "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "\"id\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"space-lead\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "\"version\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"^0.1.0\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#E1E4E8" } }, "      { "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "\"id\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"social-posts\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "\"version\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"^0.1.0\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "        \"id\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"morning-brief\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "        \"version\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\">=0.4.0 <1.0.0\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "        \"optional\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "true")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      }")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    ]")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  }")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "}")])
									])])
								]),
								createVNode("button", {
									class: "alta-code-unfold",
									type: "button",
									"aria-expanded": "false",
									onclick: "this.parentElement.classList.remove('fold-d','fold-m');this.setAttribute('aria-expanded','true')"
								}, [createVNode("span", { class: "en" }, "Show all 42 lines"), createVNode("span", { class: "fr" }, "Afficher les 42 lignes")])
							]),
							createVNode("p", { class: "example-source" }, [createVNode("a", { href: "https://github.com/altasystem-ai/alta/blob/main/examples/chart-bundle/space-starter/chart.json" }, "examples/chart-bundle/space-starter/chart.json")]),
							createVNode("p", null, [
								createTextVNode("Besides what every chart says (its id, version, texts, author, licence, price, origin, "),
								createVNode("code", null, "source"),
								createTextVNode(" and "),
								createVNode("code", null, "support"),
								createTextVNode("), a bundle has three things:")
							]),
							createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [createVNode("th", null, "Field"), createVNode("th", null, "What a bundle writes")])]), createVNode("tbody", null, [
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "kind")]), createVNode("td", null, [createVNode("code", null, "\"bundle\"")])]),
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "requires.charts")]), createVNode("td", null, "its members: 2 to 12 published charts, in the order they are installed")]),
								createVNode("tr", null, [createVNode("td", null, [
									createVNode("code", null, "parts"),
									createTextVNode(", "),
									createVNode("code", null, "capabilities")
								]), createVNode("td", null, [
									createVNode("code", null, "[]"),
									createTextVNode(" and "),
									createVNode("code", null, "[]"),
									createTextVNode(": a bundle does nothing itself")
								])])
							])]),
							createVNode("p", null, [
								createTextVNode("It has no agent, value, need, sign-in, flow or proof of its own, and says no "),
								createVNode("code", null, "locality"),
								createTextVNode(", "),
								createVNode("code", null, "external"),
								createTextVNode(" or "),
								createVNode("code", null, "privacy"),
								createTextVNode(": what a bundle asks for is what its members ask for.")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "List the members",
					id: "members"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<div class="alta-code is-file" data-lines="11"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>space-starter/chart.json: requires</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>{</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;charts&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    { </span><span style="color:#79B8FF;"${_scopeId}>&quot;id&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;space-lead&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;version&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;^0.1.0&quot;</span><span style="color:#E1E4E8;"${_scopeId}> },</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    { </span><span style="color:#79B8FF;"${_scopeId}>&quot;id&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;social-posts&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;version&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;^0.1.0&quot;</span><span style="color:#E1E4E8;"${_scopeId}> },</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;id&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;morning-brief&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;version&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;&gt;=0.4.0 &lt;1.0.0&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;optional&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#79B8FF;"${_scopeId}>true</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  ]</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>}</span></span></code></pre></div></div><p class="example-source"${_scopeId}><a href="https://github.com/altasystem-ai/alta/blob/main/examples/chart-bundle/space-starter/chart.json"${_scopeId}>examples/chart-bundle/space-starter/chart.json#/requires</a></p><p${_scopeId}>Each member is a published chart, named by its <code${_scopeId}>id</code> with the range of versions the bundle accepts.</p><ul${_scopeId}><li${_scopeId}><strong${_scopeId}>A kind a bundle can hold.</strong> A member is an <code${_scopeId}>agent</code>, a <code${_scopeId}>team</code>, a <code${_scopeId}>module</code>, a <code${_scopeId}>skill</code> or a <code${_scopeId}>content</code> chart. Never a <code${_scopeId}>system</code>, a <code${_scopeId}>runtime</code>, a <code${_scopeId}>package</code> or another bundle.</li><li${_scopeId}><strong${_scopeId}>The order is the install order.</strong> <code${_scopeId}>space-lead</code> gives the role <code${_scopeId}>lead</code> and <code${_scopeId}>social-posts</code> requires it, so the lead is listed first.</li><li${_scopeId}><strong${_scopeId}>One member per role.</strong> Two members that give the same role of the space cannot both be installed.</li><li${_scopeId}><strong${_scopeId}><code${_scopeId}>&quot;optional&quot;: true</code></strong> marks a member the owner may leave out at the consent. Without that choice, it is installed. At least one member is not optional.</li><li${_scopeId}><strong${_scopeId}>Listed once.</strong> A chart is a member only once.</li></ul>`);
						else return [
							createVNode("div", {
								class: "alta-code is-file",
								"data-lines": "11"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "space-starter/chart.json: requires")]), createVNode("div", {
								class: "language-json",
								dir: "ltr"
							}, [
								createVNode("button", {
									title: "Copy code",
									"data-copied": "Copied",
									class: "copy"
								}),
								createVNode("span", { class: "lang" }, "json"),
								createVNode("pre", {
									class: "shiki github-dark",
									style: {
										"background-color": "#24292e",
										"color": "#e1e4e8"
									},
									tabindex: "0",
									dir: "ltr"
								}, [createVNode("code", null, [
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "{")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"charts\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#E1E4E8" } }, "    { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"id\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"space-lead\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"version\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"^0.1.0\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#E1E4E8" } }, "    { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"id\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"social-posts\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"version\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"^0.1.0\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "      \"id\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"morning-brief\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "      \"version\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\">=0.4.0 <1.0.0\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "      \"optional\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "true")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    }")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  ]")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "}")])
								])])
							])]),
							createVNode("p", { class: "example-source" }, [createVNode("a", { href: "https://github.com/altasystem-ai/alta/blob/main/examples/chart-bundle/space-starter/chart.json" }, "examples/chart-bundle/space-starter/chart.json#/requires")]),
							createVNode("p", null, [
								createTextVNode("Each member is a published chart, named by its "),
								createVNode("code", null, "id"),
								createTextVNode(" with the range of versions the bundle accepts.")
							]),
							createVNode("ul", null, [
								createVNode("li", null, [
									createVNode("strong", null, "A kind a bundle can hold."),
									createTextVNode(" A member is an "),
									createVNode("code", null, "agent"),
									createTextVNode(", a "),
									createVNode("code", null, "team"),
									createTextVNode(", a "),
									createVNode("code", null, "module"),
									createTextVNode(", a "),
									createVNode("code", null, "skill"),
									createTextVNode(" or a "),
									createVNode("code", null, "content"),
									createTextVNode(" chart. Never a "),
									createVNode("code", null, "system"),
									createTextVNode(", a "),
									createVNode("code", null, "runtime"),
									createTextVNode(", a "),
									createVNode("code", null, "package"),
									createTextVNode(" or another bundle.")
								]),
								createVNode("li", null, [
									createVNode("strong", null, "The order is the install order."),
									createTextVNode(),
									createVNode("code", null, "space-lead"),
									createTextVNode(" gives the role "),
									createVNode("code", null, "lead"),
									createTextVNode(" and "),
									createVNode("code", null, "social-posts"),
									createTextVNode(" requires it, so the lead is listed first.")
								]),
								createVNode("li", null, [createVNode("strong", null, "One member per role."), createTextVNode(" Two members that give the same role of the space cannot both be installed.")]),
								createVNode("li", null, [createVNode("strong", null, [createVNode("code", null, "\"optional\": true")]), createTextVNode(" marks a member the owner may leave out at the consent. Without that choice, it is installed. At least one member is not optional.")]),
								createVNode("li", null, [createVNode("strong", null, "Listed once."), createTextVNode(" A chart is a member only once.")])
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Check it",
					id: "check"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`<div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> lint</span><span style="color:#9ECBFF;"${_scopeId}> space-starter</span></span></code></pre></div></div><div class="alta-code is-output" data-lines="3"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>ok   space-starter (chart)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>     runs on: openclaw, hermes</span></span>
<span class="line"${_scopeId}><span${_scopeId}>1 checked, 0 errors, 0 warnings</span></span></code></pre></div></div><p${_scopeId}><code${_scopeId}>0 errors</code> is the line to look for. To see a refusal, remove the last two members from <code${_scopeId}>requires.charts</code>, so that one is left, and run the command again:</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> lint</span><span style="color:#9ECBFF;"${_scopeId}> space-starter</span></span></code></pre></div></div><div class="alta-code is-output" data-lines="7"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>FAIL space-starter (chart)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>     runs on: openclaw, hermes</span></span>
<span class="line"${_scopeId}><span${_scopeId}>     error: requires.charts: A bundle chart lists fewer than 2 or more than 12 charts, lists one twice or only optional ones, has a section of its own (parts, agents, needs, values, proofs...), asks for a capability, or lists a chart of a kind a bundle cannot hold (system, runtime, package, bundle) or of a space scope in a bundle of the machine scope. [chart.bundle]</span></span>
<span class="line"${_scopeId}><span${_scopeId}>       detail: requires.charts: a bundle lists 2 to 12 charts (1 here) (chart.bundle)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>       fix: Keep only requires.charts (2 to 12 published charts of kind agent, team, module, skill or content), with &quot;parts&quot;: [] and &quot;capabilities&quot;: []; leave proofs out: one chart check per member is generated.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>       docs: https://docs.altasystem.ai/reference/errors#chart-bundle</span></span>
<span class="line"${_scopeId}><span${_scopeId}>1 checked, 1 error, 0 warnings</span></span></code></pre></div></div><p${_scopeId}>The <code${_scopeId}>detail:</code> line says what this file got wrong, and <code${_scopeId}>fix:</code> what to write. Put the two members back. Every case of the rule: `);
							_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.bundle" }, null, _parent, _scopeId));
							_push(`.</p>`);
						} else return [
							createVNode("div", {
								class: "alta-code is-terminal",
								"data-lines": "1"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "Terminal")]), createVNode("div", {
								class: "language-sh",
								dir: "ltr"
							}, [
								createVNode("button", {
									title: "Copy code",
									"data-copied": "Copied",
									class: "copy"
								}),
								createVNode("span", { class: "lang" }, "sh"),
								createVNode("pre", {
									class: "shiki github-dark",
									style: {
										"background-color": "#24292e",
										"color": "#e1e4e8"
									},
									tabindex: "0",
									dir: "ltr"
								}, [createVNode("code", null, [createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#B392F0" } }, "alta"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " lint"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " space-starter")
								])])])
							])]),
							createVNode("div", {
								class: "alta-code is-output",
								"data-lines": "3"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "Output")]), createVNode("div", {
								class: "language-text",
								dir: "ltr"
							}, [
								createVNode("button", {
									title: "Copy code",
									"data-copied": "Copied",
									class: "copy"
								}),
								createVNode("span", { class: "lang" }, "text"),
								createVNode("pre", {
									class: "shiki github-dark",
									style: {
										"background-color": "#24292e",
										"color": "#e1e4e8"
									},
									tabindex: "0",
									dir: "ltr"
								}, [createVNode("code", null, [
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   space-starter (chart)")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "     runs on: openclaw, hermes")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "1 checked, 0 errors, 0 warnings")])
								])])
							])]),
							createVNode("p", null, [
								createVNode("code", null, "0 errors"),
								createTextVNode(" is the line to look for. To see a refusal, remove the last two members from "),
								createVNode("code", null, "requires.charts"),
								createTextVNode(", so that one is left, and run the command again:")
							]),
							createVNode("div", {
								class: "alta-code is-terminal",
								"data-lines": "1"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "Terminal")]), createVNode("div", {
								class: "language-sh",
								dir: "ltr"
							}, [
								createVNode("button", {
									title: "Copy code",
									"data-copied": "Copied",
									class: "copy"
								}),
								createVNode("span", { class: "lang" }, "sh"),
								createVNode("pre", {
									class: "shiki github-dark",
									style: {
										"background-color": "#24292e",
										"color": "#e1e4e8"
									},
									tabindex: "0",
									dir: "ltr"
								}, [createVNode("code", null, [createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#B392F0" } }, "alta"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " lint"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " space-starter")
								])])])
							])]),
							createVNode("div", {
								class: "alta-code is-output",
								"data-lines": "7"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "Output")]), createVNode("div", {
								class: "language-text",
								dir: "ltr"
							}, [
								createVNode("button", {
									title: "Copy code",
									"data-copied": "Copied",
									class: "copy"
								}),
								createVNode("span", { class: "lang" }, "text"),
								createVNode("pre", {
									class: "shiki github-dark",
									style: {
										"background-color": "#24292e",
										"color": "#e1e4e8"
									},
									tabindex: "0",
									dir: "ltr"
								}, [createVNode("code", null, [
									createVNode("span", { class: "line" }, [createVNode("span", null, "FAIL space-starter (chart)")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "     runs on: openclaw, hermes")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "     error: requires.charts: A bundle chart lists fewer than 2 or more than 12 charts, lists one twice or only optional ones, has a section of its own (parts, agents, needs, values, proofs...), asks for a capability, or lists a chart of a kind a bundle cannot hold (system, runtime, package, bundle) or of a space scope in a bundle of the machine scope. [chart.bundle]")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "       detail: requires.charts: a bundle lists 2 to 12 charts (1 here) (chart.bundle)")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "       fix: Keep only requires.charts (2 to 12 published charts of kind agent, team, module, skill or content), with \"parts\": [] and \"capabilities\": []; leave proofs out: one chart check per member is generated.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "       docs: https://docs.altasystem.ai/reference/errors#chart-bundle")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "1 checked, 1 error, 0 warnings")])
								])])
							])]),
							createVNode("p", null, [
								createTextVNode("The "),
								createVNode("code", null, "detail:"),
								createTextVNode(" line says what this file got wrong, and "),
								createVNode("code", null, "fix:"),
								createTextVNode(" what to write. Put the two members back. Every case of the rule: "),
								createVNode(_component_ErrorRef, { id: "chart.bundle" }),
								createTextVNode(".")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Check it with its members",
					id: "check-members"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`<p${_scopeId}>Read alone, a bundle only knows the ids of its members. Give <code${_scopeId}>alta lint</code> their folders too, and it also checks what only they say: that each one is of a kind a bundle holds, and that their roles fit together.</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> lint</span><span style="color:#9ECBFF;"${_scopeId}> space-starter</span><span style="color:#9ECBFF;"${_scopeId}> space-lead</span><span style="color:#9ECBFF;"${_scopeId}> social-posts</span><span style="color:#9ECBFF;"${_scopeId}> morning-brief</span></span></code></pre></div></div><div class="alta-code is-output" data-lines="9"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>ok   space-starter (chart)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>     runs on: openclaw, hermes</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   space-lead (chart)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   social-posts (chart)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   morning-brief (chart)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0])</span></span>
<span class="line"${_scopeId}><span${_scopeId}>4 checked, 0 errors, 0 warnings</span></span></code></pre></div></div><p${_scopeId}>Now list <code${_scopeId}>social-posts</code> before <code${_scopeId}>space-lead</code> in <code${_scopeId}>requires.charts</code>, and run it again:</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> lint</span><span style="color:#9ECBFF;"${_scopeId}> space-starter</span><span style="color:#9ECBFF;"${_scopeId}> space-lead</span><span style="color:#9ECBFF;"${_scopeId}> social-posts</span><span style="color:#9ECBFF;"${_scopeId}> morning-brief</span></span></code></pre></div></div><div class="alta-code is-output fold-m" data-lines="13"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>ok   space-starter (chart)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>     runs on: openclaw, hermes</span></span>
<span class="line"${_scopeId}><span${_scopeId}>     warning: requires.charts[0].id: Two members of a bundle give the same role in the space (one would be refused at its install, RoleTaken), or (a warning) a member requires a role a member listed after it gives. [chart.bundle-roles]</span></span>
<span class="line"${_scopeId}><span${_scopeId}>       detail: requires.charts[0].id: social-posts requires the role lead, given by space-lead listed after it: list space-lead first (chart.bundle-roles)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>       fix: Keep one member per role; list the member that gives a role (the lead first) before those that require it.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>       docs: https://docs.altasystem.ai/reference/errors#chart-bundle-roles</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   space-lead (chart)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   social-posts (chart)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   morning-brief (chart)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0])</span></span>
<span class="line"${_scopeId}><span${_scopeId}>4 checked, 0 errors, 1 warning</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"${_scopeId}><span class="en"${_scopeId}>Show all 13 lines</span><span class="fr"${_scopeId}>Afficher les 13 lignes</span></button></div><p${_scopeId}>A warning, not an error: the install would stop at <code${_scopeId}>social-posts</code>, which asks for a lead that is not there yet. Put <code${_scopeId}>space-lead</code> first again. Two members that give the same role are an error of the same rule: `);
							_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.bundle-roles" }, null, _parent, _scopeId));
							_push(`.</p>`);
						} else return [
							createVNode("p", null, [
								createTextVNode("Read alone, a bundle only knows the ids of its members. Give "),
								createVNode("code", null, "alta lint"),
								createTextVNode(" their folders too, and it also checks what only they say: that each one is of a kind a bundle holds, and that their roles fit together.")
							]),
							createVNode("div", {
								class: "alta-code is-terminal",
								"data-lines": "1"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "Terminal")]), createVNode("div", {
								class: "language-sh",
								dir: "ltr"
							}, [
								createVNode("button", {
									title: "Copy code",
									"data-copied": "Copied",
									class: "copy"
								}),
								createVNode("span", { class: "lang" }, "sh"),
								createVNode("pre", {
									class: "shiki github-dark",
									style: {
										"background-color": "#24292e",
										"color": "#e1e4e8"
									},
									tabindex: "0",
									dir: "ltr"
								}, [createVNode("code", null, [createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#B392F0" } }, "alta"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " lint"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " space-starter"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " space-lead"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " social-posts"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief")
								])])])
							])]),
							createVNode("div", {
								class: "alta-code is-output",
								"data-lines": "9"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "Output")]), createVNode("div", {
								class: "language-text",
								dir: "ltr"
							}, [
								createVNode("button", {
									title: "Copy code",
									"data-copied": "Copied",
									class: "copy"
								}),
								createVNode("span", { class: "lang" }, "text"),
								createVNode("pre", {
									class: "shiki github-dark",
									style: {
										"background-color": "#24292e",
										"color": "#e1e4e8"
									},
									tabindex: "0",
									dir: "ltr"
								}, [createVNode("code", null, [
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   space-starter (chart)")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "     runs on: openclaw, hermes")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   space-lead (chart)")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   social-posts (chart)")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   morning-brief (chart)")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0])")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "4 checked, 0 errors, 0 warnings")])
								])])
							])]),
							createVNode("p", null, [
								createTextVNode("Now list "),
								createVNode("code", null, "social-posts"),
								createTextVNode(" before "),
								createVNode("code", null, "space-lead"),
								createTextVNode(" in "),
								createVNode("code", null, "requires.charts"),
								createTextVNode(", and run it again:")
							]),
							createVNode("div", {
								class: "alta-code is-terminal",
								"data-lines": "1"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "Terminal")]), createVNode("div", {
								class: "language-sh",
								dir: "ltr"
							}, [
								createVNode("button", {
									title: "Copy code",
									"data-copied": "Copied",
									class: "copy"
								}),
								createVNode("span", { class: "lang" }, "sh"),
								createVNode("pre", {
									class: "shiki github-dark",
									style: {
										"background-color": "#24292e",
										"color": "#e1e4e8"
									},
									tabindex: "0",
									dir: "ltr"
								}, [createVNode("code", null, [createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#B392F0" } }, "alta"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " lint"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " space-starter"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " space-lead"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " social-posts"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief")
								])])])
							])]),
							createVNode("div", {
								class: "alta-code is-output fold-m",
								"data-lines": "13"
							}, [
								createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "Output")]),
								createVNode("div", {
									class: "language-text",
									dir: "ltr"
								}, [
									createVNode("button", {
										title: "Copy code",
										"data-copied": "Copied",
										class: "copy"
									}),
									createVNode("span", { class: "lang" }, "text"),
									createVNode("pre", {
										class: "shiki github-dark",
										style: {
											"background-color": "#24292e",
											"color": "#e1e4e8"
										},
										tabindex: "0",
										dir: "ltr"
									}, [createVNode("code", null, [
										createVNode("span", { class: "line" }, [createVNode("span", null, "ok   space-starter (chart)")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "     runs on: openclaw, hermes")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "     warning: requires.charts[0].id: Two members of a bundle give the same role in the space (one would be refused at its install, RoleTaken), or (a warning) a member requires a role a member listed after it gives. [chart.bundle-roles]")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "       detail: requires.charts[0].id: social-posts requires the role lead, given by space-lead listed after it: list space-lead first (chart.bundle-roles)")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "       fix: Keep one member per role; list the member that gives a role (the lead first) before those that require it.")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "       docs: https://docs.altasystem.ai/reference/errors#chart-bundle-roles")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "ok   space-lead (chart)")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "ok   social-posts (chart)")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "ok   morning-brief (chart)")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0])")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "4 checked, 0 errors, 1 warning")])
									])])
								]),
								createVNode("button", {
									class: "alta-code-unfold",
									type: "button",
									"aria-expanded": "false",
									onclick: "this.parentElement.classList.remove('fold-d','fold-m');this.setAttribute('aria-expanded','true')"
								}, [createVNode("span", { class: "en" }, "Show all 13 lines"), createVNode("span", { class: "fr" }, "Afficher les 13 lignes")])
							]),
							createVNode("p", null, [
								createTextVNode("A warning, not an error: the install would stop at "),
								createVNode("code", null, "social-posts"),
								createTextVNode(", which asks for a lead that is not there yet. Put "),
								createVNode("code", null, "space-lead"),
								createTextVNode(" first again. Two members that give the same role are an error of the same rule: "),
								createVNode(_component_ErrorRef, { id: "chart.bundle-roles" }),
								createTextVNode(".")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Read the plan",
					id: "plan"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> template</span><span style="color:#9ECBFF;"${_scopeId}> space-starter</span></span></code></pre></div></div><div class="alta-code is-output" data-lines="10"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>space-starter 0.1.0 (bundle) on local: installable</span></span>
<span class="line"${_scopeId}><span${_scopeId}>runtime: Space starter will run on OpenClaw (openclaw)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  result: ok</span></span>
<span class="line"${_scopeId}><span${_scopeId}>risk:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  Risk: low. It asks for nothing beyond its own files.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>network:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  Its author did not say whether it uses the network.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>proofs:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  chart space-lead</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  chart social-posts</span></span></code></pre></div></div><p${_scopeId}>Nothing is installed. The plan of a bundle has no part. Its proofs are generated: one <code${_scopeId}>chart</code> check per member that is not optional, so <code${_scopeId}>morning-brief</code> has none. A bundle never declares proofs of its own.</p><p${_scopeId}>The risk and the network lines are those of the folder alone, which asks for nothing. What the owner agrees to is computed on the machine, where the members are known: one consent that adds up what each member to install asks for, with the highest risk, each need, what leaves the machine and what repairs itself. The next step shows it.</p>`);
						else return [
							createVNode("div", {
								class: "alta-code is-terminal",
								"data-lines": "1"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "Terminal")]), createVNode("div", {
								class: "language-sh",
								dir: "ltr"
							}, [
								createVNode("button", {
									title: "Copy code",
									"data-copied": "Copied",
									class: "copy"
								}),
								createVNode("span", { class: "lang" }, "sh"),
								createVNode("pre", {
									class: "shiki github-dark",
									style: {
										"background-color": "#24292e",
										"color": "#e1e4e8"
									},
									tabindex: "0",
									dir: "ltr"
								}, [createVNode("code", null, [createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#B392F0" } }, "alta"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " template"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " space-starter")
								])])])
							])]),
							createVNode("div", {
								class: "alta-code is-output",
								"data-lines": "10"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "Output")]), createVNode("div", {
								class: "language-text",
								dir: "ltr"
							}, [
								createVNode("button", {
									title: "Copy code",
									"data-copied": "Copied",
									class: "copy"
								}),
								createVNode("span", { class: "lang" }, "text"),
								createVNode("pre", {
									class: "shiki github-dark",
									style: {
										"background-color": "#24292e",
										"color": "#e1e4e8"
									},
									tabindex: "0",
									dir: "ltr"
								}, [createVNode("code", null, [
									createVNode("span", { class: "line" }, [createVNode("span", null, "space-starter 0.1.0 (bundle) on local: installable")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "runtime: Space starter will run on OpenClaw (openclaw)")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  result: ok")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "risk:")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  Risk: low. It asks for nothing beyond its own files.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "network:")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  Its author did not say whether it uses the network.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "proofs:")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  chart space-lead")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  chart social-posts")])
								])])
							])]),
							createVNode("p", null, [
								createTextVNode("Nothing is installed. The plan of a bundle has no part. Its proofs are generated: one "),
								createVNode("code", null, "chart"),
								createTextVNode(" check per member that is not optional, so "),
								createVNode("code", null, "morning-brief"),
								createTextVNode(" has none. A bundle never declares proofs of its own.")
							]),
							createVNode("p", null, "The risk and the network lines are those of the folder alone, which asks for nothing. What the owner agrees to is computed on the machine, where the members are known: one consent that adds up what each member to install asks for, with the highest risk, each need, what leaves the machine and what repairs itself. The next step shows it.")
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Install it in a space",
					id: "install"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`<p${_scopeId}>A bundle is installed like any chart, in the space it serves, and the install goes through the server of Alta OS (<a href="/start/first-install"${_scopeId}>Install a chart on a Mac</a>): <code${_scopeId}>alta install &lt;bundle&gt; --space &lt;space&gt;</code> prints the plan and installs nothing, and <code${_scopeId}>--yes</code> runs it. The members are looked up among the charts the machine already has: those pulled from a charts repository (<code${_scopeId}>alta pull &lt;id&gt;</code>, in <a href="/marketplace/find-and-install"${_scopeId}>Find and install a chart</a>) and the chart folders copied to it.</p><p${_scopeId}>Here is the plan of <code${_scopeId}>alta install space-starter --space acme</code>, as a test server prints it for a Mac that has the three members, in a new space <code${_scopeId}>acme</code>:</p><div class="alta-code is-output fold-d fold-m" data-lines="56"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>space-starter 0.1.0 (bundle) on http://127.0.0.1:8790: installable</span></span>
<span class="line"${_scopeId}><span${_scopeId}>risk:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  Risk: low. It asks for nothing beyond its own files.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>network:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  Its author did not say whether it uses the network.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>proofs:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  chart space-lead</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  chart social-posts</span></span>
<span class="line"${_scopeId}><span${_scopeId}>members:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  space-lead               installed by this bundle</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  social-posts             installed by this bundle</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  morning-brief            installed by this bundle, optional</span></span>
<span class="line"${_scopeId}><span${_scopeId}>consent:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  Space starter installs 3 charts, each as its own instance of this space:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - Space lead: 1 agent: Director; 3 sign-ins; 1 MCP server</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - Social posts: 1 agent: Posts writer; 2 sign-ins</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - Morning brief: 1 agent: Brief; 4 sign-ins</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  </span></span>
<span class="line"${_scopeId}><span${_scopeId}>  Each change shows its own card before it runs.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  </span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - Thinking with the Claude subscription, a strong model · change</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - Messages sent on Telegram · change</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - Browsing with a dedicated browser, signed in to www.instagram.com</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - Browsing with a dedicated browser, signed in to mail.google.com</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  </span></span>
<span class="line"${_scopeId}><span${_scopeId}>  Risk: high. It can change this machine or act on its own. The reasons are below.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - It installs programs on this machine.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - It needs a sign-in (Claude, Telegram).</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - An agent writes on a messaging channel (Telegram).</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - An agent may reach the network where it chooses (channel.send).</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - Its agents send tool calls to online MCP servers (posts: mcp.example.com).</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - It talks to online services while it runs (posts, Claude, Telegram).</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - It needs a sign-in (Claude, www.instagram.com).</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - An agent may reach the network where it chooses (web.browse).</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - It talks to online services while it runs (Claude, www.instagram.com).</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - Automations call an online model on their own (morning-brief), and more than prompts leaves this machine (messages, browsing).</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - An agent may reach the network where it chooses (channel.send, web.browse).</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - It talks to online services while it runs (Claude, Telegram, mail.google.com).</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  </span></span>
<span class="line"${_scopeId}><span${_scopeId}>  Tools it connects to the agents:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - MCP server posts: connects to https://mcp.example.com/posts. Asks for: Key of the posts calendar (kept in the runtime&#39;s secret store).</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  </span></span>
<span class="line"${_scopeId}><span${_scopeId}>  Needs online services to work.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - Posts calendar: Keeps the posts the space plans. An account is needed. What leaves this machine: messages.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - Claude: It thinks with the Claude subscription: what it is asked goes to Claude. A paid account is needed. What leaves this machine: what it is asked.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - Telegram: It sends its messages on Telegram. An account is needed. What leaves this machine: messages.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - www.instagram.com: The agent signs in to www.instagram.com in its browser and uses it for the owner. An account is needed. What leaves this machine: what the agent does on the site, in the owner&#39;s name.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - mail.google.com: The agent signs in to mail.google.com in its browser and uses it for the owner. Optional. An account is needed. What leaves this machine: what the agent does on the site, in the owner&#39;s name.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  </span></span>
<span class="line"${_scopeId}><span${_scopeId}>  Always asked:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - Sign in to Claude again: a person must act.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - Reconnect Telegram: a person must act.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - Pair Telegram again: a person must act.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - Run morning-brief again: it may cost money.</span></span>
<span class="line"${_scopeId}><span${_scopeId}></span></span>
<span class="line"${_scopeId}><span${_scopeId}>Nothing changed. Run it again with --yes to install: each part runs as planned above, nothing else.</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"${_scopeId}><span class="en"${_scopeId}>Show all 56 lines</span><span class="fr"${_scopeId}>Afficher les 56 lignes</span></button></div><p${_scopeId}>After the risk, the network line and the proofs of the folder, <code${_scopeId}>members:</code> says what the install does with each member:</p><table tabindex="0"${_scopeId}><thead${_scopeId}><tr${_scopeId}><th${_scopeId}>In the plan</th><th${_scopeId}>What it means</th></tr></thead><tbody${_scopeId}><tr${_scopeId}><td${_scopeId}><code${_scopeId}>installed by this bundle</code></td><td${_scopeId}>the member is installed as its own instance of the space, with its own plan; what needs an answer waits for the owner on that member&#39;s page</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>already here (&lt;version&gt;)</code></td><td${_scopeId}>a version in the bundle&#39;s range is installed in the space: nothing is asked again</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>blocked (&lt;reason&gt;)</code></td><td${_scopeId}>the machine or the space refuses the member, and the bundle with it</td></tr></tbody></table><p${_scopeId}><code${_scopeId}>consent:</code> is the one consent the owner gives: what each member brings, each need, the highest risk with every reason, the online services, and what is always asked.</p><p${_scopeId}>With <code${_scopeId}>--yes</code>, the bundle&#39;s release is recorded, then each member has its line: <code${_scopeId}>recorded, its install goes on</code>, or <code${_scopeId}>already here</code>. <code${_scopeId}>alta install</code> installs the optional members too: it has no option to leave one out.</p><p${_scopeId}>A blocked member greys the bundle: it is not installable, and the first line of the plan names each blocked member with its reason. Here on a machine that has none of the three:</p><div class="alta-code is-output" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>space-starter 0.1.0 (bundle) on http://127.0.0.1:8790: not installable: space-lead ^0.1.0 is not in the catalog here; social-posts ^0.1.0 is not in the catalog here; morning-brief &gt;=0.4.0 &lt;1.0.0 is not in the catalog here (RequiresMissing)</span></span></code></pre></div></div><p${_scopeId}>Nothing is recorded, with or without <code${_scopeId}>--yes</code>, and the command fails.</p><table tabindex="0"${_scopeId}><thead${_scopeId}><tr${_scopeId}><th${_scopeId}>The first line says</th><th${_scopeId}>What it means</th></tr></thead><tbody${_scopeId}><tr${_scopeId}><td${_scopeId}><code${_scopeId}>&lt;id&gt; &lt;range&gt; is not in the catalog here</code></td><td${_scopeId}>the machine has no version of the member in the bundle&#39;s range: pull the member first</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>&lt;id&gt; cannot be installed here (&lt;reason&gt;)</code></td><td${_scopeId}>the member is refused as it would be alone, for a <a href="/charts/concepts/conditions"${_scopeId}>reason</a> such as <code${_scopeId}>RoleTaken</code>: another agent of the space already has the role it gives</td></tr></tbody></table><p${_scopeId}>A member that cannot be recorded once the consent is given is said <code${_scopeId}>not recorded (&lt;reason&gt;)</code>: the others go on, the bundle is not ready, and the command fails.</p>`);
							_push(ssrRenderComponent(_component_Callout, { type: "note" }, {
								default: withCtx((_, _push, _parent, _scopeId) => {
									if (_push) _push(`<p${_scopeId}>The three members of this page are examples: the online services they name do not exist. Stop at the plan with them, and install a bundle whose members are published.</p>`);
									else return [createVNode("p", null, "The three members of this page are examples: the online services they name do not exist. Stop at the plan with them, and install a bundle whose members are published.")];
								}),
								_: 1
							}, _parent, _scopeId));
						} else return [
							createVNode("p", null, [
								createTextVNode("A bundle is installed like any chart, in the space it serves, and the install goes through the server of Alta OS ("),
								createVNode("a", { href: "/start/first-install" }, "Install a chart on a Mac"),
								createTextVNode("): "),
								createVNode("code", null, "alta install <bundle> --space <space>"),
								createTextVNode(" prints the plan and installs nothing, and "),
								createVNode("code", null, "--yes"),
								createTextVNode(" runs it. The members are looked up among the charts the machine already has: those pulled from a charts repository ("),
								createVNode("code", null, "alta pull <id>"),
								createTextVNode(", in "),
								createVNode("a", { href: "/marketplace/find-and-install" }, "Find and install a chart"),
								createTextVNode(") and the chart folders copied to it.")
							]),
							createVNode("p", null, [
								createTextVNode("Here is the plan of "),
								createVNode("code", null, "alta install space-starter --space acme"),
								createTextVNode(", as a test server prints it for a Mac that has the three members, in a new space "),
								createVNode("code", null, "acme"),
								createTextVNode(":")
							]),
							createVNode("div", {
								class: "alta-code is-output fold-d fold-m",
								"data-lines": "56"
							}, [
								createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "Output")]),
								createVNode("div", {
									class: "language-text",
									dir: "ltr"
								}, [
									createVNode("button", {
										title: "Copy code",
										"data-copied": "Copied",
										class: "copy"
									}),
									createVNode("span", { class: "lang" }, "text"),
									createVNode("pre", {
										class: "shiki github-dark",
										style: {
											"background-color": "#24292e",
											"color": "#e1e4e8"
										},
										tabindex: "0",
										dir: "ltr"
									}, [createVNode("code", null, [
										createVNode("span", { class: "line" }, [createVNode("span", null, "space-starter 0.1.0 (bundle) on http://127.0.0.1:8790: installable")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "risk:")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  Risk: low. It asks for nothing beyond its own files.")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "network:")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  Its author did not say whether it uses the network.")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "proofs:")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  chart space-lead")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  chart social-posts")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "members:")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  space-lead               installed by this bundle")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  social-posts             installed by this bundle")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  morning-brief            installed by this bundle, optional")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "consent:")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  Space starter installs 3 charts, each as its own instance of this space:")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  - Space lead: 1 agent: Director; 3 sign-ins; 1 MCP server")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  - Social posts: 1 agent: Posts writer; 2 sign-ins")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  - Morning brief: 1 agent: Brief; 4 sign-ins")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  ")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  Each change shows its own card before it runs.")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  ")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  - Thinking with the Claude subscription, a strong model · change")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  - Messages sent on Telegram · change")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  - Browsing with a dedicated browser, signed in to www.instagram.com")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  - Browsing with a dedicated browser, signed in to mail.google.com")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  ")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  Risk: high. It can change this machine or act on its own. The reasons are below.")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  - It installs programs on this machine.")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  - It needs a sign-in (Claude, Telegram).")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  - An agent writes on a messaging channel (Telegram).")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  - An agent may reach the network where it chooses (channel.send).")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  - Its agents send tool calls to online MCP servers (posts: mcp.example.com).")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  - It talks to online services while it runs (posts, Claude, Telegram).")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  - It needs a sign-in (Claude, www.instagram.com).")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  - An agent may reach the network where it chooses (web.browse).")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  - It talks to online services while it runs (Claude, www.instagram.com).")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  - Automations call an online model on their own (morning-brief), and more than prompts leaves this machine (messages, browsing).")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  - An agent may reach the network where it chooses (channel.send, web.browse).")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  - It talks to online services while it runs (Claude, Telegram, mail.google.com).")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  ")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  Tools it connects to the agents:")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  - MCP server posts: connects to https://mcp.example.com/posts. Asks for: Key of the posts calendar (kept in the runtime's secret store).")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  ")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  Needs online services to work.")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  - Posts calendar: Keeps the posts the space plans. An account is needed. What leaves this machine: messages.")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  - Claude: It thinks with the Claude subscription: what it is asked goes to Claude. A paid account is needed. What leaves this machine: what it is asked.")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  - Telegram: It sends its messages on Telegram. An account is needed. What leaves this machine: messages.")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  - www.instagram.com: The agent signs in to www.instagram.com in its browser and uses it for the owner. An account is needed. What leaves this machine: what the agent does on the site, in the owner's name.")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  - mail.google.com: The agent signs in to mail.google.com in its browser and uses it for the owner. Optional. An account is needed. What leaves this machine: what the agent does on the site, in the owner's name.")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  ")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  Always asked:")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  - Sign in to Claude again: a person must act.")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  - Reconnect Telegram: a person must act.")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  - Pair Telegram again: a person must act.")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  - Run morning-brief again: it may cost money.")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "Nothing changed. Run it again with --yes to install: each part runs as planned above, nothing else.")])
									])])
								]),
								createVNode("button", {
									class: "alta-code-unfold",
									type: "button",
									"aria-expanded": "false",
									onclick: "this.parentElement.classList.remove('fold-d','fold-m');this.setAttribute('aria-expanded','true')"
								}, [createVNode("span", { class: "en" }, "Show all 56 lines"), createVNode("span", { class: "fr" }, "Afficher les 56 lignes")])
							]),
							createVNode("p", null, [
								createTextVNode("After the risk, the network line and the proofs of the folder, "),
								createVNode("code", null, "members:"),
								createTextVNode(" says what the install does with each member:")
							]),
							createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [createVNode("th", null, "In the plan"), createVNode("th", null, "What it means")])]), createVNode("tbody", null, [
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "installed by this bundle")]), createVNode("td", null, "the member is installed as its own instance of the space, with its own plan; what needs an answer waits for the owner on that member's page")]),
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "already here (<version>)")]), createVNode("td", null, "a version in the bundle's range is installed in the space: nothing is asked again")]),
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "blocked (<reason>)")]), createVNode("td", null, "the machine or the space refuses the member, and the bundle with it")])
							])]),
							createVNode("p", null, [createVNode("code", null, "consent:"), createTextVNode(" is the one consent the owner gives: what each member brings, each need, the highest risk with every reason, the online services, and what is always asked.")]),
							createVNode("p", null, [
								createTextVNode("With "),
								createVNode("code", null, "--yes"),
								createTextVNode(", the bundle's release is recorded, then each member has its line: "),
								createVNode("code", null, "recorded, its install goes on"),
								createTextVNode(", or "),
								createVNode("code", null, "already here"),
								createTextVNode(". "),
								createVNode("code", null, "alta install"),
								createTextVNode(" installs the optional members too: it has no option to leave one out.")
							]),
							createVNode("p", null, "A blocked member greys the bundle: it is not installable, and the first line of the plan names each blocked member with its reason. Here on a machine that has none of the three:"),
							createVNode("div", {
								class: "alta-code is-output",
								"data-lines": "1"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "Output")]), createVNode("div", {
								class: "language-text",
								dir: "ltr"
							}, [
								createVNode("button", {
									title: "Copy code",
									"data-copied": "Copied",
									class: "copy"
								}),
								createVNode("span", { class: "lang" }, "text"),
								createVNode("pre", {
									class: "shiki github-dark",
									style: {
										"background-color": "#24292e",
										"color": "#e1e4e8"
									},
									tabindex: "0",
									dir: "ltr"
								}, [createVNode("code", null, [createVNode("span", { class: "line" }, [createVNode("span", null, "space-starter 0.1.0 (bundle) on http://127.0.0.1:8790: not installable: space-lead ^0.1.0 is not in the catalog here; social-posts ^0.1.0 is not in the catalog here; morning-brief >=0.4.0 <1.0.0 is not in the catalog here (RequiresMissing)")])])])
							])]),
							createVNode("p", null, [
								createTextVNode("Nothing is recorded, with or without "),
								createVNode("code", null, "--yes"),
								createTextVNode(", and the command fails.")
							]),
							createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [createVNode("th", null, "The first line says"), createVNode("th", null, "What it means")])]), createVNode("tbody", null, [createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "<id> <range> is not in the catalog here")]), createVNode("td", null, "the machine has no version of the member in the bundle's range: pull the member first")]), createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "<id> cannot be installed here (<reason>)")]), createVNode("td", null, [
								createTextVNode("the member is refused as it would be alone, for a "),
								createVNode("a", { href: "/charts/concepts/conditions" }, "reason"),
								createTextVNode(" such as "),
								createVNode("code", null, "RoleTaken"),
								createTextVNode(": another agent of the space already has the role it gives")
							])])])]),
							createVNode("p", null, [
								createTextVNode("A member that cannot be recorded once the consent is given is said "),
								createVNode("code", null, "not recorded (<reason>)"),
								createTextVNode(": the others go on, the bundle is not ready, and the command fails.")
							]),
							createVNode(_component_Callout, { type: "note" }, {
								default: withCtx(() => [createVNode("p", null, "The three members of this page are examples: the online services they name do not exist. Stop at the plan with them, and install a bundle whose members are published.")]),
								_: 1
							})
						];
					}),
					_: 1
				}, _parent, _scopeId));
			} else return [
				createVNode(_component_Step, {
					title: "Get the bundle and its members",
					id: "get"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createVNode("code", null, "alta chart new"),
							createTextVNode(" has no skeleton for a bundle: a bundle is one short "),
							createVNode("code", null, "chart.json"),
							createTextVNode(". The finished one is in the repository's examples, next to the three charts it lists. Copy the four folders:")
						]),
						createVNode("div", {
							class: "alta-code is-terminal",
							"data-lines": "2"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "Terminal")]), createVNode("div", {
							class: "language-sh",
							dir: "ltr"
						}, [
							createVNode("button", {
								title: "Copy code",
								"data-copied": "Copied",
								class: "copy"
							}),
							createVNode("span", { class: "lang" }, "sh"),
							createVNode("pre", {
								class: "shiki github-dark",
								style: {
									"background-color": "#24292e",
									"color": "#e1e4e8"
								},
								tabindex: "0",
								dir: "ltr"
							}, [createVNode("code", null, [
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#B392F0" } }, "git"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " clone"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " https://github.com/altasystem-ai/alta.git")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#B392F0" } }, "cp"),
									createVNode("span", { style: { "color": "#79B8FF" } }, " -r"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " alta/examples/chart-bundle/space-starter"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " alta/examples/chart-agent/space-lead"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " alta/examples/chart-agent/social-posts"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " alta/examples/chart-agent/morning-brief"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " .")
								])
							])])
						])]),
						createVNode("p", null, [createVNode("code", null, "space-starter/chart.json"), createTextVNode(" is the whole bundle:")]),
						createVNode("div", {
							class: "alta-code is-file fold-d fold-m",
							"data-lines": "42"
						}, [
							createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "space-starter/chart.json")]),
							createVNode("div", {
								class: "language-json",
								dir: "ltr"
							}, [
								createVNode("button", {
									title: "Copy code",
									"data-copied": "Copied",
									class: "copy"
								}),
								createVNode("span", { class: "lang" }, "json"),
								createVNode("pre", {
									class: "shiki github-dark",
									style: {
										"background-color": "#24292e",
										"color": "#e1e4e8"
									},
									tabindex: "0",
									dir: "ltr"
								}, [createVNode("code", null, [
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "{")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"$comment\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"A bundle chart (RFC 0037): a whole service in one install. It names published charts and copies nothing; each member is installed as its own instance of the space, with its own role, values and needs, after one consent.\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"schema\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"alta.chart/0.1\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"id\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"space-starter\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"version\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"0.1.0\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"kind\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"bundle\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"title\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"en\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Space starter\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"fr\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Espace prêt à l'emploi\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"summary\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"en\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"A lead for the space and a writer for its posts, installed together.\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"fr\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Un responsable pour l'espace et une plume pour ses publications, installés ensemble.\"")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  },")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"why\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"en\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"A bundle installs several published charts after one consent: the lead first, then the charts that work with it.\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"fr\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Un bundle installe plusieurs charts publiés après un seul accord : le responsable d'abord, puis les charts qui travaillent avec lui.\"")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  },")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"author\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Example\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"license\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"MIT\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"price\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"free\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"origin\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"community\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"source\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"git\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"https://git.example.org/someone/space-starter\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"commit\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"2123456789abcdef0123456789abcdef01234567\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"sha256\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"2123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef\"")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  },")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"support\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"platforms\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": [{ "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"os\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"macos\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " }, { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"os\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"linux\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " }],")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"hosted\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"ok\"")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  },")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"capabilities\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [],")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"parts\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [],")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"requires\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"charts\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#E1E4E8" } }, "      { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"id\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"space-lead\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"version\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"^0.1.0\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#E1E4E8" } }, "      { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"id\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"social-posts\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"version\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"^0.1.0\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "        \"id\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"morning-brief\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "        \"version\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\">=0.4.0 <1.0.0\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "        \"optional\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "true")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      }")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    ]")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  }")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "}")])
								])])
							]),
							createVNode("button", {
								class: "alta-code-unfold",
								type: "button",
								"aria-expanded": "false",
								onclick: "this.parentElement.classList.remove('fold-d','fold-m');this.setAttribute('aria-expanded','true')"
							}, [createVNode("span", { class: "en" }, "Show all 42 lines"), createVNode("span", { class: "fr" }, "Afficher les 42 lignes")])
						]),
						createVNode("p", { class: "example-source" }, [createVNode("a", { href: "https://github.com/altasystem-ai/alta/blob/main/examples/chart-bundle/space-starter/chart.json" }, "examples/chart-bundle/space-starter/chart.json")]),
						createVNode("p", null, [
							createTextVNode("Besides what every chart says (its id, version, texts, author, licence, price, origin, "),
							createVNode("code", null, "source"),
							createTextVNode(" and "),
							createVNode("code", null, "support"),
							createTextVNode("), a bundle has three things:")
						]),
						createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [createVNode("th", null, "Field"), createVNode("th", null, "What a bundle writes")])]), createVNode("tbody", null, [
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "kind")]), createVNode("td", null, [createVNode("code", null, "\"bundle\"")])]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "requires.charts")]), createVNode("td", null, "its members: 2 to 12 published charts, in the order they are installed")]),
							createVNode("tr", null, [createVNode("td", null, [
								createVNode("code", null, "parts"),
								createTextVNode(", "),
								createVNode("code", null, "capabilities")
							]), createVNode("td", null, [
								createVNode("code", null, "[]"),
								createTextVNode(" and "),
								createVNode("code", null, "[]"),
								createTextVNode(": a bundle does nothing itself")
							])])
						])]),
						createVNode("p", null, [
							createTextVNode("It has no agent, value, need, sign-in, flow or proof of its own, and says no "),
							createVNode("code", null, "locality"),
							createTextVNode(", "),
							createVNode("code", null, "external"),
							createTextVNode(" or "),
							createVNode("code", null, "privacy"),
							createTextVNode(": what a bundle asks for is what its members ask for.")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "List the members",
					id: "members"
				}, {
					default: withCtx(() => [
						createVNode("div", {
							class: "alta-code is-file",
							"data-lines": "11"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "space-starter/chart.json: requires")]), createVNode("div", {
							class: "language-json",
							dir: "ltr"
						}, [
							createVNode("button", {
								title: "Copy code",
								"data-copied": "Copied",
								class: "copy"
							}),
							createVNode("span", { class: "lang" }, "json"),
							createVNode("pre", {
								class: "shiki github-dark",
								style: {
									"background-color": "#24292e",
									"color": "#e1e4e8"
								},
								tabindex: "0",
								dir: "ltr"
							}, [createVNode("code", null, [
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "{")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"charts\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#E1E4E8" } }, "    { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"id\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"space-lead\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"version\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"^0.1.0\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#E1E4E8" } }, "    { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"id\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"social-posts\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"version\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"^0.1.0\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    {")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "      \"id\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"morning-brief\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "      \"version\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\">=0.4.0 <1.0.0\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "      \"optional\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "true")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    }")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  ]")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "}")])
							])])
						])]),
						createVNode("p", { class: "example-source" }, [createVNode("a", { href: "https://github.com/altasystem-ai/alta/blob/main/examples/chart-bundle/space-starter/chart.json" }, "examples/chart-bundle/space-starter/chart.json#/requires")]),
						createVNode("p", null, [
							createTextVNode("Each member is a published chart, named by its "),
							createVNode("code", null, "id"),
							createTextVNode(" with the range of versions the bundle accepts.")
						]),
						createVNode("ul", null, [
							createVNode("li", null, [
								createVNode("strong", null, "A kind a bundle can hold."),
								createTextVNode(" A member is an "),
								createVNode("code", null, "agent"),
								createTextVNode(", a "),
								createVNode("code", null, "team"),
								createTextVNode(", a "),
								createVNode("code", null, "module"),
								createTextVNode(", a "),
								createVNode("code", null, "skill"),
								createTextVNode(" or a "),
								createVNode("code", null, "content"),
								createTextVNode(" chart. Never a "),
								createVNode("code", null, "system"),
								createTextVNode(", a "),
								createVNode("code", null, "runtime"),
								createTextVNode(", a "),
								createVNode("code", null, "package"),
								createTextVNode(" or another bundle.")
							]),
							createVNode("li", null, [
								createVNode("strong", null, "The order is the install order."),
								createTextVNode(),
								createVNode("code", null, "space-lead"),
								createTextVNode(" gives the role "),
								createVNode("code", null, "lead"),
								createTextVNode(" and "),
								createVNode("code", null, "social-posts"),
								createTextVNode(" requires it, so the lead is listed first.")
							]),
							createVNode("li", null, [createVNode("strong", null, "One member per role."), createTextVNode(" Two members that give the same role of the space cannot both be installed.")]),
							createVNode("li", null, [createVNode("strong", null, [createVNode("code", null, "\"optional\": true")]), createTextVNode(" marks a member the owner may leave out at the consent. Without that choice, it is installed. At least one member is not optional.")]),
							createVNode("li", null, [createVNode("strong", null, "Listed once."), createTextVNode(" A chart is a member only once.")])
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Check it",
					id: "check"
				}, {
					default: withCtx(() => [
						createVNode("div", {
							class: "alta-code is-terminal",
							"data-lines": "1"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "Terminal")]), createVNode("div", {
							class: "language-sh",
							dir: "ltr"
						}, [
							createVNode("button", {
								title: "Copy code",
								"data-copied": "Copied",
								class: "copy"
							}),
							createVNode("span", { class: "lang" }, "sh"),
							createVNode("pre", {
								class: "shiki github-dark",
								style: {
									"background-color": "#24292e",
									"color": "#e1e4e8"
								},
								tabindex: "0",
								dir: "ltr"
							}, [createVNode("code", null, [createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#B392F0" } }, "alta"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " lint"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " space-starter")
							])])])
						])]),
						createVNode("div", {
							class: "alta-code is-output",
							"data-lines": "3"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "Output")]), createVNode("div", {
							class: "language-text",
							dir: "ltr"
						}, [
							createVNode("button", {
								title: "Copy code",
								"data-copied": "Copied",
								class: "copy"
							}),
							createVNode("span", { class: "lang" }, "text"),
							createVNode("pre", {
								class: "shiki github-dark",
								style: {
									"background-color": "#24292e",
									"color": "#e1e4e8"
								},
								tabindex: "0",
								dir: "ltr"
							}, [createVNode("code", null, [
								createVNode("span", { class: "line" }, [createVNode("span", null, "ok   space-starter (chart)")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "     runs on: openclaw, hermes")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "1 checked, 0 errors, 0 warnings")])
							])])
						])]),
						createVNode("p", null, [
							createVNode("code", null, "0 errors"),
							createTextVNode(" is the line to look for. To see a refusal, remove the last two members from "),
							createVNode("code", null, "requires.charts"),
							createTextVNode(", so that one is left, and run the command again:")
						]),
						createVNode("div", {
							class: "alta-code is-terminal",
							"data-lines": "1"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "Terminal")]), createVNode("div", {
							class: "language-sh",
							dir: "ltr"
						}, [
							createVNode("button", {
								title: "Copy code",
								"data-copied": "Copied",
								class: "copy"
							}),
							createVNode("span", { class: "lang" }, "sh"),
							createVNode("pre", {
								class: "shiki github-dark",
								style: {
									"background-color": "#24292e",
									"color": "#e1e4e8"
								},
								tabindex: "0",
								dir: "ltr"
							}, [createVNode("code", null, [createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#B392F0" } }, "alta"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " lint"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " space-starter")
							])])])
						])]),
						createVNode("div", {
							class: "alta-code is-output",
							"data-lines": "7"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "Output")]), createVNode("div", {
							class: "language-text",
							dir: "ltr"
						}, [
							createVNode("button", {
								title: "Copy code",
								"data-copied": "Copied",
								class: "copy"
							}),
							createVNode("span", { class: "lang" }, "text"),
							createVNode("pre", {
								class: "shiki github-dark",
								style: {
									"background-color": "#24292e",
									"color": "#e1e4e8"
								},
								tabindex: "0",
								dir: "ltr"
							}, [createVNode("code", null, [
								createVNode("span", { class: "line" }, [createVNode("span", null, "FAIL space-starter (chart)")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "     runs on: openclaw, hermes")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "     error: requires.charts: A bundle chart lists fewer than 2 or more than 12 charts, lists one twice or only optional ones, has a section of its own (parts, agents, needs, values, proofs...), asks for a capability, or lists a chart of a kind a bundle cannot hold (system, runtime, package, bundle) or of a space scope in a bundle of the machine scope. [chart.bundle]")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "       detail: requires.charts: a bundle lists 2 to 12 charts (1 here) (chart.bundle)")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "       fix: Keep only requires.charts (2 to 12 published charts of kind agent, team, module, skill or content), with \"parts\": [] and \"capabilities\": []; leave proofs out: one chart check per member is generated.")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "       docs: https://docs.altasystem.ai/reference/errors#chart-bundle")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "1 checked, 1 error, 0 warnings")])
							])])
						])]),
						createVNode("p", null, [
							createTextVNode("The "),
							createVNode("code", null, "detail:"),
							createTextVNode(" line says what this file got wrong, and "),
							createVNode("code", null, "fix:"),
							createTextVNode(" what to write. Put the two members back. Every case of the rule: "),
							createVNode(_component_ErrorRef, { id: "chart.bundle" }),
							createTextVNode(".")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Check it with its members",
					id: "check-members"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("Read alone, a bundle only knows the ids of its members. Give "),
							createVNode("code", null, "alta lint"),
							createTextVNode(" their folders too, and it also checks what only they say: that each one is of a kind a bundle holds, and that their roles fit together.")
						]),
						createVNode("div", {
							class: "alta-code is-terminal",
							"data-lines": "1"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "Terminal")]), createVNode("div", {
							class: "language-sh",
							dir: "ltr"
						}, [
							createVNode("button", {
								title: "Copy code",
								"data-copied": "Copied",
								class: "copy"
							}),
							createVNode("span", { class: "lang" }, "sh"),
							createVNode("pre", {
								class: "shiki github-dark",
								style: {
									"background-color": "#24292e",
									"color": "#e1e4e8"
								},
								tabindex: "0",
								dir: "ltr"
							}, [createVNode("code", null, [createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#B392F0" } }, "alta"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " lint"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " space-starter"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " space-lead"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " social-posts"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief")
							])])])
						])]),
						createVNode("div", {
							class: "alta-code is-output",
							"data-lines": "9"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "Output")]), createVNode("div", {
							class: "language-text",
							dir: "ltr"
						}, [
							createVNode("button", {
								title: "Copy code",
								"data-copied": "Copied",
								class: "copy"
							}),
							createVNode("span", { class: "lang" }, "text"),
							createVNode("pre", {
								class: "shiki github-dark",
								style: {
									"background-color": "#24292e",
									"color": "#e1e4e8"
								},
								tabindex: "0",
								dir: "ltr"
							}, [createVNode("code", null, [
								createVNode("span", { class: "line" }, [createVNode("span", null, "ok   space-starter (chart)")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "     runs on: openclaw, hermes")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "ok   space-lead (chart)")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "ok   social-posts (chart)")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "ok   morning-brief (chart)")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0])")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "4 checked, 0 errors, 0 warnings")])
							])])
						])]),
						createVNode("p", null, [
							createTextVNode("Now list "),
							createVNode("code", null, "social-posts"),
							createTextVNode(" before "),
							createVNode("code", null, "space-lead"),
							createTextVNode(" in "),
							createVNode("code", null, "requires.charts"),
							createTextVNode(", and run it again:")
						]),
						createVNode("div", {
							class: "alta-code is-terminal",
							"data-lines": "1"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "Terminal")]), createVNode("div", {
							class: "language-sh",
							dir: "ltr"
						}, [
							createVNode("button", {
								title: "Copy code",
								"data-copied": "Copied",
								class: "copy"
							}),
							createVNode("span", { class: "lang" }, "sh"),
							createVNode("pre", {
								class: "shiki github-dark",
								style: {
									"background-color": "#24292e",
									"color": "#e1e4e8"
								},
								tabindex: "0",
								dir: "ltr"
							}, [createVNode("code", null, [createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#B392F0" } }, "alta"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " lint"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " space-starter"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " space-lead"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " social-posts"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief")
							])])])
						])]),
						createVNode("div", {
							class: "alta-code is-output fold-m",
							"data-lines": "13"
						}, [
							createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "Output")]),
							createVNode("div", {
								class: "language-text",
								dir: "ltr"
							}, [
								createVNode("button", {
									title: "Copy code",
									"data-copied": "Copied",
									class: "copy"
								}),
								createVNode("span", { class: "lang" }, "text"),
								createVNode("pre", {
									class: "shiki github-dark",
									style: {
										"background-color": "#24292e",
										"color": "#e1e4e8"
									},
									tabindex: "0",
									dir: "ltr"
								}, [createVNode("code", null, [
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   space-starter (chart)")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "     runs on: openclaw, hermes")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "     warning: requires.charts[0].id: Two members of a bundle give the same role in the space (one would be refused at its install, RoleTaken), or (a warning) a member requires a role a member listed after it gives. [chart.bundle-roles]")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "       detail: requires.charts[0].id: social-posts requires the role lead, given by space-lead listed after it: list space-lead first (chart.bundle-roles)")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "       fix: Keep one member per role; list the member that gives a role (the lead first) before those that require it.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "       docs: https://docs.altasystem.ai/reference/errors#chart-bundle-roles")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   space-lead (chart)")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   social-posts (chart)")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   morning-brief (chart)")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0])")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "4 checked, 0 errors, 1 warning")])
								])])
							]),
							createVNode("button", {
								class: "alta-code-unfold",
								type: "button",
								"aria-expanded": "false",
								onclick: "this.parentElement.classList.remove('fold-d','fold-m');this.setAttribute('aria-expanded','true')"
							}, [createVNode("span", { class: "en" }, "Show all 13 lines"), createVNode("span", { class: "fr" }, "Afficher les 13 lignes")])
						]),
						createVNode("p", null, [
							createTextVNode("A warning, not an error: the install would stop at "),
							createVNode("code", null, "social-posts"),
							createTextVNode(", which asks for a lead that is not there yet. Put "),
							createVNode("code", null, "space-lead"),
							createTextVNode(" first again. Two members that give the same role are an error of the same rule: "),
							createVNode(_component_ErrorRef, { id: "chart.bundle-roles" }),
							createTextVNode(".")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Read the plan",
					id: "plan"
				}, {
					default: withCtx(() => [
						createVNode("div", {
							class: "alta-code is-terminal",
							"data-lines": "1"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "Terminal")]), createVNode("div", {
							class: "language-sh",
							dir: "ltr"
						}, [
							createVNode("button", {
								title: "Copy code",
								"data-copied": "Copied",
								class: "copy"
							}),
							createVNode("span", { class: "lang" }, "sh"),
							createVNode("pre", {
								class: "shiki github-dark",
								style: {
									"background-color": "#24292e",
									"color": "#e1e4e8"
								},
								tabindex: "0",
								dir: "ltr"
							}, [createVNode("code", null, [createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#B392F0" } }, "alta"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " template"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " space-starter")
							])])])
						])]),
						createVNode("div", {
							class: "alta-code is-output",
							"data-lines": "10"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "Output")]), createVNode("div", {
							class: "language-text",
							dir: "ltr"
						}, [
							createVNode("button", {
								title: "Copy code",
								"data-copied": "Copied",
								class: "copy"
							}),
							createVNode("span", { class: "lang" }, "text"),
							createVNode("pre", {
								class: "shiki github-dark",
								style: {
									"background-color": "#24292e",
									"color": "#e1e4e8"
								},
								tabindex: "0",
								dir: "ltr"
							}, [createVNode("code", null, [
								createVNode("span", { class: "line" }, [createVNode("span", null, "space-starter 0.1.0 (bundle) on local: installable")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "runtime: Space starter will run on OpenClaw (openclaw)")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "  result: ok")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "risk:")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "  Risk: low. It asks for nothing beyond its own files.")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "network:")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "  Its author did not say whether it uses the network.")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "proofs:")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "  chart space-lead")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "  chart social-posts")])
							])])
						])]),
						createVNode("p", null, [
							createTextVNode("Nothing is installed. The plan of a bundle has no part. Its proofs are generated: one "),
							createVNode("code", null, "chart"),
							createTextVNode(" check per member that is not optional, so "),
							createVNode("code", null, "morning-brief"),
							createTextVNode(" has none. A bundle never declares proofs of its own.")
						]),
						createVNode("p", null, "The risk and the network lines are those of the folder alone, which asks for nothing. What the owner agrees to is computed on the machine, where the members are known: one consent that adds up what each member to install asks for, with the highest risk, each need, what leaves the machine and what repairs itself. The next step shows it.")
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Install it in a space",
					id: "install"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("A bundle is installed like any chart, in the space it serves, and the install goes through the server of Alta OS ("),
							createVNode("a", { href: "/start/first-install" }, "Install a chart on a Mac"),
							createTextVNode("): "),
							createVNode("code", null, "alta install <bundle> --space <space>"),
							createTextVNode(" prints the plan and installs nothing, and "),
							createVNode("code", null, "--yes"),
							createTextVNode(" runs it. The members are looked up among the charts the machine already has: those pulled from a charts repository ("),
							createVNode("code", null, "alta pull <id>"),
							createTextVNode(", in "),
							createVNode("a", { href: "/marketplace/find-and-install" }, "Find and install a chart"),
							createTextVNode(") and the chart folders copied to it.")
						]),
						createVNode("p", null, [
							createTextVNode("Here is the plan of "),
							createVNode("code", null, "alta install space-starter --space acme"),
							createTextVNode(", as a test server prints it for a Mac that has the three members, in a new space "),
							createVNode("code", null, "acme"),
							createTextVNode(":")
						]),
						createVNode("div", {
							class: "alta-code is-output fold-d fold-m",
							"data-lines": "56"
						}, [
							createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "Output")]),
							createVNode("div", {
								class: "language-text",
								dir: "ltr"
							}, [
								createVNode("button", {
									title: "Copy code",
									"data-copied": "Copied",
									class: "copy"
								}),
								createVNode("span", { class: "lang" }, "text"),
								createVNode("pre", {
									class: "shiki github-dark",
									style: {
										"background-color": "#24292e",
										"color": "#e1e4e8"
									},
									tabindex: "0",
									dir: "ltr"
								}, [createVNode("code", null, [
									createVNode("span", { class: "line" }, [createVNode("span", null, "space-starter 0.1.0 (bundle) on http://127.0.0.1:8790: installable")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "risk:")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  Risk: low. It asks for nothing beyond its own files.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "network:")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  Its author did not say whether it uses the network.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "proofs:")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  chart space-lead")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  chart social-posts")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "members:")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  space-lead               installed by this bundle")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  social-posts             installed by this bundle")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  morning-brief            installed by this bundle, optional")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "consent:")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  Space starter installs 3 charts, each as its own instance of this space:")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - Space lead: 1 agent: Director; 3 sign-ins; 1 MCP server")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - Social posts: 1 agent: Posts writer; 2 sign-ins")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - Morning brief: 1 agent: Brief; 4 sign-ins")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  ")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  Each change shows its own card before it runs.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  ")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - Thinking with the Claude subscription, a strong model · change")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - Messages sent on Telegram · change")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - Browsing with a dedicated browser, signed in to www.instagram.com")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - Browsing with a dedicated browser, signed in to mail.google.com")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  ")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  Risk: high. It can change this machine or act on its own. The reasons are below.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - It installs programs on this machine.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - It needs a sign-in (Claude, Telegram).")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - An agent writes on a messaging channel (Telegram).")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - An agent may reach the network where it chooses (channel.send).")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - Its agents send tool calls to online MCP servers (posts: mcp.example.com).")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - It talks to online services while it runs (posts, Claude, Telegram).")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - It needs a sign-in (Claude, www.instagram.com).")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - An agent may reach the network where it chooses (web.browse).")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - It talks to online services while it runs (Claude, www.instagram.com).")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - Automations call an online model on their own (morning-brief), and more than prompts leaves this machine (messages, browsing).")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - An agent may reach the network where it chooses (channel.send, web.browse).")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - It talks to online services while it runs (Claude, Telegram, mail.google.com).")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  ")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  Tools it connects to the agents:")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - MCP server posts: connects to https://mcp.example.com/posts. Asks for: Key of the posts calendar (kept in the runtime's secret store).")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  ")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  Needs online services to work.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - Posts calendar: Keeps the posts the space plans. An account is needed. What leaves this machine: messages.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - Claude: It thinks with the Claude subscription: what it is asked goes to Claude. A paid account is needed. What leaves this machine: what it is asked.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - Telegram: It sends its messages on Telegram. An account is needed. What leaves this machine: messages.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - www.instagram.com: The agent signs in to www.instagram.com in its browser and uses it for the owner. An account is needed. What leaves this machine: what the agent does on the site, in the owner's name.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - mail.google.com: The agent signs in to mail.google.com in its browser and uses it for the owner. Optional. An account is needed. What leaves this machine: what the agent does on the site, in the owner's name.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  ")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  Always asked:")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - Sign in to Claude again: a person must act.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - Reconnect Telegram: a person must act.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - Pair Telegram again: a person must act.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - Run morning-brief again: it may cost money.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "Nothing changed. Run it again with --yes to install: each part runs as planned above, nothing else.")])
								])])
							]),
							createVNode("button", {
								class: "alta-code-unfold",
								type: "button",
								"aria-expanded": "false",
								onclick: "this.parentElement.classList.remove('fold-d','fold-m');this.setAttribute('aria-expanded','true')"
							}, [createVNode("span", { class: "en" }, "Show all 56 lines"), createVNode("span", { class: "fr" }, "Afficher les 56 lignes")])
						]),
						createVNode("p", null, [
							createTextVNode("After the risk, the network line and the proofs of the folder, "),
							createVNode("code", null, "members:"),
							createTextVNode(" says what the install does with each member:")
						]),
						createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [createVNode("th", null, "In the plan"), createVNode("th", null, "What it means")])]), createVNode("tbody", null, [
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "installed by this bundle")]), createVNode("td", null, "the member is installed as its own instance of the space, with its own plan; what needs an answer waits for the owner on that member's page")]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "already here (<version>)")]), createVNode("td", null, "a version in the bundle's range is installed in the space: nothing is asked again")]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "blocked (<reason>)")]), createVNode("td", null, "the machine or the space refuses the member, and the bundle with it")])
						])]),
						createVNode("p", null, [createVNode("code", null, "consent:"), createTextVNode(" is the one consent the owner gives: what each member brings, each need, the highest risk with every reason, the online services, and what is always asked.")]),
						createVNode("p", null, [
							createTextVNode("With "),
							createVNode("code", null, "--yes"),
							createTextVNode(", the bundle's release is recorded, then each member has its line: "),
							createVNode("code", null, "recorded, its install goes on"),
							createTextVNode(", or "),
							createVNode("code", null, "already here"),
							createTextVNode(". "),
							createVNode("code", null, "alta install"),
							createTextVNode(" installs the optional members too: it has no option to leave one out.")
						]),
						createVNode("p", null, "A blocked member greys the bundle: it is not installable, and the first line of the plan names each blocked member with its reason. Here on a machine that has none of the three:"),
						createVNode("div", {
							class: "alta-code is-output",
							"data-lines": "1"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "Output")]), createVNode("div", {
							class: "language-text",
							dir: "ltr"
						}, [
							createVNode("button", {
								title: "Copy code",
								"data-copied": "Copied",
								class: "copy"
							}),
							createVNode("span", { class: "lang" }, "text"),
							createVNode("pre", {
								class: "shiki github-dark",
								style: {
									"background-color": "#24292e",
									"color": "#e1e4e8"
								},
								tabindex: "0",
								dir: "ltr"
							}, [createVNode("code", null, [createVNode("span", { class: "line" }, [createVNode("span", null, "space-starter 0.1.0 (bundle) on http://127.0.0.1:8790: not installable: space-lead ^0.1.0 is not in the catalog here; social-posts ^0.1.0 is not in the catalog here; morning-brief >=0.4.0 <1.0.0 is not in the catalog here (RequiresMissing)")])])])
						])]),
						createVNode("p", null, [
							createTextVNode("Nothing is recorded, with or without "),
							createVNode("code", null, "--yes"),
							createTextVNode(", and the command fails.")
						]),
						createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [createVNode("th", null, "The first line says"), createVNode("th", null, "What it means")])]), createVNode("tbody", null, [createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "<id> <range> is not in the catalog here")]), createVNode("td", null, "the machine has no version of the member in the bundle's range: pull the member first")]), createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "<id> cannot be installed here (<reason>)")]), createVNode("td", null, [
							createTextVNode("the member is refused as it would be alone, for a "),
							createVNode("a", { href: "/charts/concepts/conditions" }, "reason"),
							createTextVNode(" such as "),
							createVNode("code", null, "RoleTaken"),
							createTextVNode(": another agent of the space already has the role it gives")
						])])])]),
						createVNode("p", null, [
							createTextVNode("A member that cannot be recorded once the consent is given is said "),
							createVNode("code", null, "not recorded (<reason>)"),
							createTextVNode(": the others go on, the bundle is not ready, and the command fails.")
						]),
						createVNode(_component_Callout, { type: "note" }, {
							default: withCtx(() => [createVNode("p", null, "The three members of this page are examples: the online services they name do not exist. Stop at the plan with them, and install a bundle whose members are published.")]),
							_: 1
						})
					]),
					_: 1
				})
			];
		}),
		_: 1
	}, _parent));
	_push(`<h2 id="after-the-install" tabindex="-1">After the install <a class="header-anchor" href="#after-the-install" aria-label="Permalink to “After the install”">​</a></h2><ul><li><strong>Each member follows its own versions.</strong> The bundle only fixes ranges. A new version of the bundle that adds a member or widens a range asks the owner again.</li><li><strong>Removing the bundle removes its release only.</strong> The members stay, and each one is removed on its own.</li><li><strong>Removing one member is allowed.</strong> The bundle&#39;s proof of that member then fails: the bundle is no longer ready.</li></ul><h2 id="pitfalls" tabindex="-1">Pitfalls <a class="header-anchor" href="#pitfalls" aria-label="Permalink to “Pitfalls”">​</a></h2><table tabindex="0"><thead><tr><th>Do</th><th>Avoid</th></tr></thead><tbody><tr><td>The member that gives a role listed before those that require it</td><td>A member whose lead comes later in the list: its install stops</td></tr><tr><td>Ranges that follow the members (<code>^0.1.0</code>, <code>&gt;=0.4.0 &lt;1.0.0</code>)</td><td>One exact version: the bundle is out of date at each release of a member</td></tr><tr><td><code>optional</code> on what a service can do without</td><td>Every member optional: the bundle is refused</td></tr><tr><td>The members on the machine before the bundle (<code>alta pull &lt;id&gt;</code>)</td><td>The bundle first: it is greyed as long as a member it installs is missing</td></tr><tr><td>A value, a need or a sign-in in the member that uses it</td><td>A section of its own in the bundle: it is refused</td></tr></tbody></table><p>The bundle and its members are in the repository, at <code>examples/chart-bundle/space-starter</code> and <code>examples/chart-agent/</code>: the blocks of this page are drawn from them.</p>`);
	_push(ssrRenderComponent(_component_NextSteps, { items: [
		{
			title: "Install an agent in a space",
			text: "A chart per space, its roles and what the space shares.",
			link: "/charts/guides/spaces",
			kind: "guide"
		},
		{
			title: "Dependencies",
			text: "What a chart requires, and how ranges are read.",
			link: "/charts/concepts/dependencies",
			kind: "concept"
		},
		{
			title: "Publish a chart",
			text: "List the bundle and its members on the store.",
			link: "/marketplace/publish",
			kind: "guide"
		},
		{
			title: "Chart reference",
			text: "Every field of a chart.",
			link: "/charts/reference",
			kind: "reference"
		}
	] }, null, _parent));
	_push(`</div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("charts/guides/bundle.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var bundle_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, bundle_default as default };
