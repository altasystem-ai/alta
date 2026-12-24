import { createTextVNode, createVNode, resolveComponent, useSSRContext, withCtx } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/charts/guides/instance-views.md
var __pageData = JSON.parse("{\"title\":\"Give the page of an agent its own tabs\",\"description\":\"Declare the tabs the page of a chart's instance shows in Alta OS: sections drawn from what its agents write, its flows, what waits for the owner and its values.\",\"frontmatter\":{\"title\":\"Give the page of an agent its own tabs\",\"type\":\"guide\",\"description\":\"Declare the tabs the page of a chart's instance shows in Alta OS: sections drawn from what its agents write, its flows, what waits for the owner and its values.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/charts/guides/instance-views.md\"}]]},\"headers\":[],\"relativePath\":\"charts/guides/instance-views.md\",\"filePath\":\"charts/guides/instance-views.md\"}");
var _sfc_main = { name: "charts/guides/instance-views.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_Prereqs = resolveComponent("Prereqs");
	const _component_Steps = resolveComponent("Steps");
	const _component_Step = resolveComponent("Step");
	const _component_ErrorRef = resolveComponent("ErrorRef");
	const _component_NextSteps = resolveComponent("NextSteps");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="give-the-page-of-an-agent-its-own-tabs" tabindex="-1">Give the page of an agent its own tabs <a class="header-anchor" href="#give-the-page-of-an-agent-its-own-tabs" aria-label="Permalink to “Give the page of an agent its own tabs”">​</a></h1><p>By the end of this page, your chart declares tabs of its own for the page its instance has in Alta OS, and <code>alta lint</code> checks them.</p><p>Each agent installed in a space has a page: what waits from it, its flows, what it wrote, its threads, its settings. That page is the same for every chart. Your chart can add <strong>tabs</strong> beside it, to group the work of its agents the way you think of it: the content, the search, the ads of a marketing agent.</p>`);
	_push(ssrRenderComponent(_component_Prereqs, { time: "10 minutes" }, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<ul${_scopeId}><li${_scopeId}>The <code${_scopeId}>alta</code> command: <a href="/start/install"${_scopeId}>Install the CLI</a>.</li><li${_scopeId}>A chart that declares what the tabs name: kinds of documents (<a href="/charts/guides/space-knowledge"${_scopeId}>Share what a space knows</a>), flows (<a href="/charts/guides/ship-flows"${_scopeId}>Ship flows and triggers</a>) or values.</li><li${_scopeId}>To see the tabs: a Mac with Alta OS and the chart installed in a space (<a href="/start/first-install"${_scopeId}>Install a chart on a Mac</a>). Writing and checking them needs none.</li></ul>`);
			else return [createVNode("ul", null, [
				createVNode("li", null, [
					createTextVNode("The "),
					createVNode("code", null, "alta"),
					createTextVNode(" command: "),
					createVNode("a", { href: "/start/install" }, "Install the CLI"),
					createTextVNode(".")
				]),
				createVNode("li", null, [
					createTextVNode("A chart that declares what the tabs name: kinds of documents ("),
					createVNode("a", { href: "/charts/guides/space-knowledge" }, "Share what a space knows"),
					createTextVNode("), flows ("),
					createVNode("a", { href: "/charts/guides/ship-flows" }, "Ship flows and triggers"),
					createTextVNode(") or values.")
				]),
				createVNode("li", null, [
					createTextVNode("To see the tabs: a Mac with Alta OS and the chart installed in a space ("),
					createVNode("a", { href: "/start/first-install" }, "Install a chart on a Mac"),
					createTextVNode("). Writing and checking them needs none.")
				])
			])];
		}),
		_: 1
	}, _parent));
	_push(ssrRenderComponent(_component_Steps, null, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) {
				_push(ssrRenderComponent(_component_Step, {
					title: "Declare the tabs",
					id: "declare"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>A tab is data in your <code${_scopeId}>chart.json</code>, under <code${_scopeId}>extensions[&quot;alta.os&quot;]</code>. It holds titles and ids, nothing else: no text of its own, no address, no script. The page draws each section from what the machine already serves.</p><div class="alta-code is-file fold-m" data-lines="16"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>chart.json</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>&quot;extensions&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;alta.os&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;views&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;id&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;campaigns&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;title&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Campaigns&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Campagnes&quot;</span><span style="color:#E1E4E8;"${_scopeId}> },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;lead&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;The campaign plans of the space and the flow that writes them.&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Les plans de campagne de l&#39;espace et le flow qui les écrit.&quot;</span><span style="color:#E1E4E8;"${_scopeId}> },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;sections&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>          { </span><span style="color:#79B8FF;"${_scopeId}>&quot;kind&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;documents&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;title&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Campaign plans&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Plans de campagne&quot;</span><span style="color:#E1E4E8;"${_scopeId}> }, </span><span style="color:#79B8FF;"${_scopeId}>&quot;kinds&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span><span style="color:#9ECBFF;"${_scopeId}>&quot;campaign-plan&quot;</span><span style="color:#E1E4E8;"${_scopeId}>] },</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>          { </span><span style="color:#79B8FF;"${_scopeId}>&quot;kind&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;decisions&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;title&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;To decide&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;À décider&quot;</span><span style="color:#E1E4E8;"${_scopeId}> }, </span><span style="color:#79B8FF;"${_scopeId}>&quot;flows&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span><span style="color:#9ECBFF;"${_scopeId}>&quot;campaign&quot;</span><span style="color:#E1E4E8;"${_scopeId}>] },</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>          { </span><span style="color:#79B8FF;"${_scopeId}>&quot;kind&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;flows&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;title&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Work&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Travail&quot;</span><span style="color:#E1E4E8;"${_scopeId}> }, </span><span style="color:#79B8FF;"${_scopeId}>&quot;flows&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span><span style="color:#9ECBFF;"${_scopeId}>&quot;campaign&quot;</span><span style="color:#E1E4E8;"${_scopeId}>] }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>        ]</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    ]</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>}</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"${_scopeId}><span class="en"${_scopeId}>Show all 16 lines</span><span class="fr"${_scopeId}>Afficher les 16 lignes</span></button></div><ul${_scopeId}><li${_scopeId}>1 to 6 tabs, each with 1 to 6 sections, each section with 1 to 12 ids.</li><li${_scopeId}><code${_scopeId}>id</code> is a lower-case word: the page of the tab is <code${_scopeId}>#spaces/&lt;space&gt;/agents/&lt;chart&gt;/&lt;id&gt;</code>.</li><li${_scopeId}>Every title and lead is in English and in French. A tab&#39;s title holds 32 characters at most, a section&#39;s 60, a lead 240.</li></ul>`);
						else return [
							createVNode("p", null, [
								createTextVNode("A tab is data in your "),
								createVNode("code", null, "chart.json"),
								createTextVNode(", under "),
								createVNode("code", null, "extensions[\"alta.os\"]"),
								createTextVNode(". It holds titles and ids, nothing else: no text of its own, no address, no script. The page draws each section from what the machine already serves.")
							]),
							createVNode("div", {
								class: "alta-code is-file fold-m",
								"data-lines": "16"
							}, [
								createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json")]),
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
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "\"extensions\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"alta.os\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"views\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "        \"id\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"campaigns\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "        \"title\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "\"en\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Campaigns\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "\"fr\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Campagnes\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "        \"lead\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "\"en\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"The campaign plans of the space and the flow that writes them.\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "\"fr\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Les plans de campagne de l'espace et le flow qui les écrit.\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "        \"sections\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#E1E4E8" } }, "          { "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "\"kind\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"documents\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "\"title\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "\"en\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Campaign plans\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "\"fr\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Plans de campagne\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, " }, "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "\"kinds\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"campaign-plan\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, "] },")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#E1E4E8" } }, "          { "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "\"kind\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"decisions\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "\"title\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "\"en\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"To decide\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "\"fr\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"À décider\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, " }, "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "\"flows\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"campaign\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, "] },")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#E1E4E8" } }, "          { "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "\"kind\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"flows\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "\"title\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "\"en\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Work\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "\"fr\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Travail\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, " }, "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "\"flows\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"campaign\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, "] }")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "        ]")]),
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
								}, [createVNode("span", { class: "en" }, "Show all 16 lines"), createVNode("span", { class: "fr" }, "Afficher les 16 lignes")])
							]),
							createVNode("ul", null, [
								createVNode("li", null, "1 to 6 tabs, each with 1 to 6 sections, each section with 1 to 12 ids."),
								createVNode("li", null, [
									createVNode("code", null, "id"),
									createTextVNode(" is a lower-case word: the page of the tab is "),
									createVNode("code", null, "#spaces/<space>/agents/<chart>/<id>"),
									createTextVNode(".")
								]),
								createVNode("li", null, "Every title and lead is in English and in French. A tab's title holds 32 characters at most, a section's 60, a lead 240.")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Choose what each section shows",
					id: "sections"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>A tab is a list of sections. Each section is one of four kinds, and lists ids your chart declares:</p><table tabindex="0"${_scopeId}><thead${_scopeId}><tr${_scopeId}><th${_scopeId}>Kind</th><th${_scopeId}>Lists</th><th${_scopeId}>Shows</th></tr></thead><tbody${_scopeId}><tr${_scopeId}><td${_scopeId}><code${_scopeId}>documents</code></td><td${_scopeId}><code${_scopeId}>kinds</code>: kinds of <code${_scopeId}>knowledge.writes</code></td><td${_scopeId}>the documents your agent wrote in the space, of these kinds, newest first</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>flows</code></td><td${_scopeId}><code${_scopeId}>flows</code>: ids of <code${_scopeId}>flows</code> (<code${_scopeId}>flows/&lt;id&gt;</code>)</td><td${_scopeId}>each flow, its last run, the runs waiting for a person</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>decisions</code></td><td${_scopeId}><code${_scopeId}>flows</code>: ids of <code${_scopeId}>flows</code></td><td${_scopeId}>what waits for the owner from these flows</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>values</code></td><td${_scopeId}><code${_scopeId}>values</code>: keys of <code${_scopeId}>values</code></td><td${_scopeId}>each value as the release holds it, with a link to change it</td></tr></tbody></table>`);
						else return [createVNode("p", null, "A tab is a list of sections. Each section is one of four kinds, and lists ids your chart declares:"), createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [
							createVNode("th", null, "Kind"),
							createVNode("th", null, "Lists"),
							createVNode("th", null, "Shows")
						])]), createVNode("tbody", null, [
							createVNode("tr", null, [
								createVNode("td", null, [createVNode("code", null, "documents")]),
								createVNode("td", null, [
									createVNode("code", null, "kinds"),
									createTextVNode(": kinds of "),
									createVNode("code", null, "knowledge.writes")
								]),
								createVNode("td", null, "the documents your agent wrote in the space, of these kinds, newest first")
							]),
							createVNode("tr", null, [
								createVNode("td", null, [createVNode("code", null, "flows")]),
								createVNode("td", null, [
									createVNode("code", null, "flows"),
									createTextVNode(": ids of "),
									createVNode("code", null, "flows"),
									createTextVNode(" ("),
									createVNode("code", null, "flows/<id>"),
									createTextVNode(")")
								]),
								createVNode("td", null, "each flow, its last run, the runs waiting for a person")
							]),
							createVNode("tr", null, [
								createVNode("td", null, [createVNode("code", null, "decisions")]),
								createVNode("td", null, [
									createVNode("code", null, "flows"),
									createTextVNode(": ids of "),
									createVNode("code", null, "flows")
								]),
								createVNode("td", null, "what waits for the owner from these flows")
							]),
							createVNode("tr", null, [
								createVNode("td", null, [createVNode("code", null, "values")]),
								createVNode("td", null, [
									createVNode("code", null, "values"),
									createTextVNode(": keys of "),
									createVNode("code", null, "values")
								]),
								createVNode("td", null, "each value as the release holds it, with a link to change it")
							])
						])])];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Check it",
					id: "check"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`<div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> lint</span><span style="color:#9ECBFF;"${_scopeId}> my-chart</span></span></code></pre></div></div><p${_scopeId}>The chart&#39;s line starts with <code${_scopeId}>ok</code> and the last line counts <code${_scopeId}>0 errors</code>. Otherwise the error names the field and one of these rules:</p><table tabindex="0"${_scopeId}><thead${_scopeId}><tr${_scopeId}><th${_scopeId}>Rule</th><th${_scopeId}>What is wrong</th></tr></thead><tbody${_scopeId}><tr${_scopeId}><td${_scopeId}>`);
							_push(ssrRenderComponent(_component_ErrorRef, { id: "os.kind" }, null, _parent, _scopeId));
							_push(`, `);
							_push(ssrRenderComponent(_component_ErrorRef, { id: "os.flow" }, null, _parent, _scopeId));
							_push(`, `);
							_push(ssrRenderComponent(_component_ErrorRef, { id: "os.value" }, null, _parent, _scopeId));
							_push(`</td><td${_scopeId}>a section names a kind of document, a flow or a value the chart does not declare</td></tr><tr${_scopeId}><td${_scopeId}>`);
							_push(ssrRenderComponent(_component_ErrorRef, { id: "os.section" }, null, _parent, _scopeId));
							_push(`</td><td${_scopeId}>a section is not one of the four kinds, or its list is empty, too long or names an id twice</td></tr><tr${_scopeId}><td${_scopeId}>`);
							_push(ssrRenderComponent(_component_ErrorRef, { id: "os.text" }, null, _parent, _scopeId));
							_push(`</td><td${_scopeId}>a title or a lead is too long, or lacks a language</td></tr><tr${_scopeId}><td${_scopeId}>`);
							_push(ssrRenderComponent(_component_ErrorRef, { id: "os.view" }, null, _parent, _scopeId));
							_push(`</td><td${_scopeId}>a tab holds an unknown field, an id used twice, or not 1 to 6 sections</td></tr><tr${_scopeId}><td${_scopeId}>`);
							_push(ssrRenderComponent(_component_ErrorRef, { id: "os.extension" }, null, _parent, _scopeId));
							_push(`</td><td${_scopeId}><code${_scopeId}>extensions[&quot;alta.os&quot;]</code> holds a key other than <code${_scopeId}>views</code>, or not 1 to 6 tabs</td></tr></tbody></table><p${_scopeId}>A chart whose tabs break a rule still installs, but its page shows its common tab only.</p>`);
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, " my-chart")
								])])])
							])]),
							createVNode("p", null, [
								createTextVNode("The chart's line starts with "),
								createVNode("code", null, "ok"),
								createTextVNode(" and the last line counts "),
								createVNode("code", null, "0 errors"),
								createTextVNode(". Otherwise the error names the field and one of these rules:")
							]),
							createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [createVNode("th", null, "Rule"), createVNode("th", null, "What is wrong")])]), createVNode("tbody", null, [
								createVNode("tr", null, [createVNode("td", null, [
									createVNode(_component_ErrorRef, { id: "os.kind" }),
									createTextVNode(", "),
									createVNode(_component_ErrorRef, { id: "os.flow" }),
									createTextVNode(", "),
									createVNode(_component_ErrorRef, { id: "os.value" })
								]), createVNode("td", null, "a section names a kind of document, a flow or a value the chart does not declare")]),
								createVNode("tr", null, [createVNode("td", null, [createVNode(_component_ErrorRef, { id: "os.section" })]), createVNode("td", null, "a section is not one of the four kinds, or its list is empty, too long or names an id twice")]),
								createVNode("tr", null, [createVNode("td", null, [createVNode(_component_ErrorRef, { id: "os.text" })]), createVNode("td", null, "a title or a lead is too long, or lacks a language")]),
								createVNode("tr", null, [createVNode("td", null, [createVNode(_component_ErrorRef, { id: "os.view" })]), createVNode("td", null, "a tab holds an unknown field, an id used twice, or not 1 to 6 sections")]),
								createVNode("tr", null, [createVNode("td", null, [createVNode(_component_ErrorRef, { id: "os.extension" })]), createVNode("td", null, [
									createVNode("code", null, "extensions[\"alta.os\"]"),
									createTextVNode(" holds a key other than "),
									createVNode("code", null, "views"),
									createTextVNode(", or not 1 to 6 tabs")
								])])
							])]),
							createVNode("p", null, "A chart whose tabs break a rule still installs, but its page shows its common tab only.")
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "See the tabs",
					id: "see"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>Install the chart in a space and open the page of its instance in Alta OS. The tab bar shows the common tab first, <strong${_scopeId}>Overview</strong>, then one tab per entry of <code${_scopeId}>views</code>, in order.</p>`);
						else return [createVNode("p", null, [
							createTextVNode("Install the chart in a space and open the page of its instance in Alta OS. The tab bar shows the common tab first, "),
							createVNode("strong", null, "Overview"),
							createTextVNode(", then one tab per entry of "),
							createVNode("code", null, "views"),
							createTextVNode(", in order.")
						])];
					}),
					_: 1
				}, _parent, _scopeId));
			} else return [
				createVNode(_component_Step, {
					title: "Declare the tabs",
					id: "declare"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("A tab is data in your "),
							createVNode("code", null, "chart.json"),
							createTextVNode(", under "),
							createVNode("code", null, "extensions[\"alta.os\"]"),
							createTextVNode(". It holds titles and ids, nothing else: no text of its own, no address, no script. The page draws each section from what the machine already serves.")
						]),
						createVNode("div", {
							class: "alta-code is-file fold-m",
							"data-lines": "16"
						}, [
							createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json")]),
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
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "\"extensions\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"alta.os\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"views\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "        \"id\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"campaigns\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "        \"title\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"en\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Campaigns\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"fr\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Campagnes\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "        \"lead\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"en\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"The campaign plans of the space and the flow that writes them.\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"fr\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Les plans de campagne de l'espace et le flow qui les écrit.\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "        \"sections\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#E1E4E8" } }, "          { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"kind\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"documents\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"title\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"en\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Campaign plans\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"fr\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Plans de campagne\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " }, "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"kinds\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"campaign-plan\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "] },")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#E1E4E8" } }, "          { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"kind\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"decisions\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"title\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"en\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"To decide\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"fr\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"À décider\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " }, "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"flows\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"campaign\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "] },")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#E1E4E8" } }, "          { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"kind\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"flows\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"title\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"en\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Work\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"fr\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Travail\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " }, "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"flows\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"campaign\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "] }")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "        ]")]),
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
							}, [createVNode("span", { class: "en" }, "Show all 16 lines"), createVNode("span", { class: "fr" }, "Afficher les 16 lignes")])
						]),
						createVNode("ul", null, [
							createVNode("li", null, "1 to 6 tabs, each with 1 to 6 sections, each section with 1 to 12 ids."),
							createVNode("li", null, [
								createVNode("code", null, "id"),
								createTextVNode(" is a lower-case word: the page of the tab is "),
								createVNode("code", null, "#spaces/<space>/agents/<chart>/<id>"),
								createTextVNode(".")
							]),
							createVNode("li", null, "Every title and lead is in English and in French. A tab's title holds 32 characters at most, a section's 60, a lead 240.")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Choose what each section shows",
					id: "sections"
				}, {
					default: withCtx(() => [createVNode("p", null, "A tab is a list of sections. Each section is one of four kinds, and lists ids your chart declares:"), createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [
						createVNode("th", null, "Kind"),
						createVNode("th", null, "Lists"),
						createVNode("th", null, "Shows")
					])]), createVNode("tbody", null, [
						createVNode("tr", null, [
							createVNode("td", null, [createVNode("code", null, "documents")]),
							createVNode("td", null, [
								createVNode("code", null, "kinds"),
								createTextVNode(": kinds of "),
								createVNode("code", null, "knowledge.writes")
							]),
							createVNode("td", null, "the documents your agent wrote in the space, of these kinds, newest first")
						]),
						createVNode("tr", null, [
							createVNode("td", null, [createVNode("code", null, "flows")]),
							createVNode("td", null, [
								createVNode("code", null, "flows"),
								createTextVNode(": ids of "),
								createVNode("code", null, "flows"),
								createTextVNode(" ("),
								createVNode("code", null, "flows/<id>"),
								createTextVNode(")")
							]),
							createVNode("td", null, "each flow, its last run, the runs waiting for a person")
						]),
						createVNode("tr", null, [
							createVNode("td", null, [createVNode("code", null, "decisions")]),
							createVNode("td", null, [
								createVNode("code", null, "flows"),
								createTextVNode(": ids of "),
								createVNode("code", null, "flows")
							]),
							createVNode("td", null, "what waits for the owner from these flows")
						]),
						createVNode("tr", null, [
							createVNode("td", null, [createVNode("code", null, "values")]),
							createVNode("td", null, [
								createVNode("code", null, "values"),
								createTextVNode(": keys of "),
								createVNode("code", null, "values")
							]),
							createVNode("td", null, "each value as the release holds it, with a link to change it")
						])
					])])]),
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, " my-chart")
							])])])
						])]),
						createVNode("p", null, [
							createTextVNode("The chart's line starts with "),
							createVNode("code", null, "ok"),
							createTextVNode(" and the last line counts "),
							createVNode("code", null, "0 errors"),
							createTextVNode(". Otherwise the error names the field and one of these rules:")
						]),
						createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [createVNode("th", null, "Rule"), createVNode("th", null, "What is wrong")])]), createVNode("tbody", null, [
							createVNode("tr", null, [createVNode("td", null, [
								createVNode(_component_ErrorRef, { id: "os.kind" }),
								createTextVNode(", "),
								createVNode(_component_ErrorRef, { id: "os.flow" }),
								createTextVNode(", "),
								createVNode(_component_ErrorRef, { id: "os.value" })
							]), createVNode("td", null, "a section names a kind of document, a flow or a value the chart does not declare")]),
							createVNode("tr", null, [createVNode("td", null, [createVNode(_component_ErrorRef, { id: "os.section" })]), createVNode("td", null, "a section is not one of the four kinds, or its list is empty, too long or names an id twice")]),
							createVNode("tr", null, [createVNode("td", null, [createVNode(_component_ErrorRef, { id: "os.text" })]), createVNode("td", null, "a title or a lead is too long, or lacks a language")]),
							createVNode("tr", null, [createVNode("td", null, [createVNode(_component_ErrorRef, { id: "os.view" })]), createVNode("td", null, "a tab holds an unknown field, an id used twice, or not 1 to 6 sections")]),
							createVNode("tr", null, [createVNode("td", null, [createVNode(_component_ErrorRef, { id: "os.extension" })]), createVNode("td", null, [
								createVNode("code", null, "extensions[\"alta.os\"]"),
								createTextVNode(" holds a key other than "),
								createVNode("code", null, "views"),
								createTextVNode(", or not 1 to 6 tabs")
							])])
						])]),
						createVNode("p", null, "A chart whose tabs break a rule still installs, but its page shows its common tab only.")
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "See the tabs",
					id: "see"
				}, {
					default: withCtx(() => [createVNode("p", null, [
						createTextVNode("Install the chart in a space and open the page of its instance in Alta OS. The tab bar shows the common tab first, "),
						createVNode("strong", null, "Overview"),
						createTextVNode(", then one tab per entry of "),
						createVNode("code", null, "views"),
						createTextVNode(", in order.")
					])]),
					_: 1
				})
			];
		}),
		_: 1
	}, _parent));
	_push(`<p>The whole example is the chart <a href="https://github.com/altasystem-ai/alta/tree/main/examples/space/marketing" target="_blank" rel="noreferrer"><code>examples/space/marketing</code></a> of the repository.</p>`);
	_push(ssrRenderComponent(_component_NextSteps, { items: [
		{
			title: "Share what a space knows",
			text: "The documents an agent writes in a space.",
			link: "/charts/guides/space-knowledge",
			kind: "guide"
		},
		{
			title: "Ship flows and triggers",
			text: "The flows a tab lists.",
			link: "/charts/guides/ship-flows",
			kind: "guide"
		},
		{
			title: "alta-os-extension-0.1",
			text: "The specification of the tabs.",
			link: "/reference/advanced/specs/alta-os-extension-0.1",
			kind: "reference"
		}
	] }, null, _parent));
	_push(`</div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("charts/guides/instance-views.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var instance_views_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, instance_views_default as default };
