import { createTextVNode, createVNode, resolveComponent, useSSRContext, withCtx } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/charts/guides/agent-dashboards.md
var __pageData = JSON.parse("{\"title\":\"An agent that makes a dashboard\",\"description\":\"Let an agent of your chart write a page of figures the owner opens in the window: one HTML file and its manifest, in the agent's working folder.\",\"frontmatter\":{\"title\":\"An agent that makes a dashboard\",\"type\":\"guide\",\"description\":\"Let an agent of your chart write a page of figures the owner opens in the window: one HTML file and its manifest, in the agent's working folder.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/charts/guides/agent-dashboards.md\"}]]},\"headers\":[],\"relativePath\":\"charts/guides/agent-dashboards.md\",\"filePath\":\"charts/guides/agent-dashboards.md\"}");
var _sfc_main = { name: "charts/guides/agent-dashboards.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_Prereqs = resolveComponent("Prereqs");
	const _component_Steps = resolveComponent("Steps");
	const _component_Step = resolveComponent("Step");
	const _component_ErrorRef = resolveComponent("ErrorRef");
	const _component_NextSteps = resolveComponent("NextSteps");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="an-agent-that-makes-a-dashboard" tabindex="-1">An agent that makes a dashboard <a class="header-anchor" href="#an-agent-that-makes-a-dashboard" aria-label="Permalink to “An agent that makes a dashboard”">​</a></h1><p>By the end of this page, an agent of your chart writes a dashboard in its working folder and rewrites it when its figures change. The chart and the dashboard&#39;s manifest pass <code>alta lint</code>.</p><p>A <strong>dashboard</strong> is a page an agent writes to show what it follows: figures, a chart, a table. It is two files in a folder named <code>dashboards</code>: the page, one HTML file that needs nothing else, and a small manifest with its title. The owner&#39;s server lists the dashboards of a space and shows each one in a closed frame: the page reaches no address, and nothing of the machine reaches the page.</p>`);
	_push(ssrRenderComponent(_component_Prereqs, { time: "15 minutes" }, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<ul${_scopeId}><li${_scopeId}>The <code${_scopeId}>alta</code> command: <a href="/start/install"${_scopeId}>Install the CLI</a>.</li><li${_scopeId}>An agent chart, here the folder <code${_scopeId}>reporter</code>: <a href="/charts/guides/agent"${_scopeId}>Package an agent</a>.</li><li${_scopeId}>To see the dashboard in the window: a machine with Alta OS and the chart installed in a space (<a href="/start/first-install"${_scopeId}>Install a chart on a Mac</a>). The steps below need none.</li></ul>`);
			else return [createVNode("ul", null, [
				createVNode("li", null, [
					createTextVNode("The "),
					createVNode("code", null, "alta"),
					createTextVNode(" command: "),
					createVNode("a", { href: "/start/install" }, "Install the CLI"),
					createTextVNode(".")
				]),
				createVNode("li", null, [
					createTextVNode("An agent chart, here the folder "),
					createVNode("code", null, "reporter"),
					createTextVNode(": "),
					createVNode("a", { href: "/charts/guides/agent" }, "Package an agent"),
					createTextVNode(".")
				]),
				createVNode("li", null, [
					createTextVNode("To see the dashboard in the window: a machine with Alta OS and the chart installed in a space ("),
					createVNode("a", { href: "/start/first-install" }, "Install a chart on a Mac"),
					createTextVNode("). The steps below need none.")
				])
			])];
		}),
		_: 1
	}, _parent));
	_push(ssrRenderComponent(_component_Steps, null, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) {
				_push(ssrRenderComponent(_component_Step, {
					title: "Let the agent write files",
					id: "tools"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>An agent makes a dashboard with the tools it already has: it writes two files. In <code${_scopeId}>chart.json</code>, the agent is allowed to write in its working folder, and nothing more is needed:</p><div class="alta-code is-file" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>reporter/chart.json: the agent</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>&quot;permissions&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;tools&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;allow&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span><span style="color:#9ECBFF;"${_scopeId}>&quot;fs.read&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#9ECBFF;"${_scopeId}>&quot;fs.write&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#9ECBFF;"${_scopeId}>&quot;fs.edit&quot;</span><span style="color:#E1E4E8;"${_scopeId}>], </span><span style="color:#79B8FF;"${_scopeId}>&quot;deny&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span><span style="color:#9ECBFF;"${_scopeId}>&quot;shell.run&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#9ECBFF;"${_scopeId}>&quot;web.browse&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#9ECBFF;"${_scopeId}>&quot;channel.send&quot;</span><span style="color:#E1E4E8;"${_scopeId}>] } }</span></span></code></pre></div></div><p${_scopeId}>No tool, no step and no field of the chart is specific to dashboards.</p>`);
						else return [
							createVNode("p", null, [
								createTextVNode("An agent makes a dashboard with the tools it already has: it writes two files. In "),
								createVNode("code", null, "chart.json"),
								createTextVNode(", the agent is allowed to write in its working folder, and nothing more is needed:")
							]),
							createVNode("div", {
								class: "alta-code is-file",
								"data-lines": "1"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "reporter/chart.json: the agent")]), createVNode("div", {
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
								}, [createVNode("code", null, [createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"permissions\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"tools\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"allow\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"fs.read\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"fs.write\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"fs.edit\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, "], "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"deny\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"shell.run\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"web.browse\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"channel.send\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, "] } }")
								])])])
							])]),
							createVNode("p", null, "No tool, no step and no field of the chart is specific to dashboards.")
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Tell the agent what to write",
					id: "instructions"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>In the agent&#39;s own instructions (<code${_scopeId}>agents/&lt;id&gt;/AGENTS.md</code>), say which dashboard it keeps, where, and when it rewrites it:</p><div class="alta-code is-file" data-lines="6"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>reporter/agents/reporter/AGENTS.md</span></div><div class="language-md" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>md</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>When asked for the orders of the week, or when their figures changed:</span></span>
<span class="line"${_scopeId}></span>
<span class="line"${_scopeId}><span style="color:#FFAB70;"${_scopeId}>1.</span><span style="color:#E1E4E8;"${_scopeId}> Read the figures in the files it is given.</span></span>
<span class="line"${_scopeId}><span style="color:#FFAB70;"${_scopeId}>2.</span><span style="color:#E1E4E8;"${_scopeId}> Write the page </span><span style="color:#79B8FF;"${_scopeId}>\`dashboards/orders-week.html\`</span><span style="color:#E1E4E8;"${_scopeId}> in its working folder: one HTML file that needs nothing else.</span></span>
<span class="line"${_scopeId}><span style="color:#FFAB70;"${_scopeId}>3.</span><span style="color:#E1E4E8;"${_scopeId}> Write its manifest </span><span style="color:#79B8FF;"${_scopeId}>\`dashboards/orders-week.json\`</span><span style="color:#E1E4E8;"${_scopeId}>.</span></span>
<span class="line"${_scopeId}><span style="color:#FFAB70;"${_scopeId}>4.</span><span style="color:#E1E4E8;"${_scopeId}> To update the dashboard, write both files again with the new figures and the new date.</span></span></code></pre></div></div><p${_scopeId}>The name of a dashboard is the name of its two files: a lowercase letter, then lowercase letters, digits or <code${_scopeId}>-</code>, 40 characters at most. A folder shows 48 dashboards at most.</p>`);
						else return [
							createVNode("p", null, [
								createTextVNode("In the agent's own instructions ("),
								createVNode("code", null, "agents/<id>/AGENTS.md"),
								createTextVNode("), say which dashboard it keeps, where, and when it rewrites it:")
							]),
							createVNode("div", {
								class: "alta-code is-file",
								"data-lines": "6"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "reporter/agents/reporter/AGENTS.md")]), createVNode("div", {
								class: "language-md",
								dir: "ltr"
							}, [
								createVNode("button", {
									title: "Copy code",
									"data-copied": "Copied",
									class: "copy"
								}),
								createVNode("span", { class: "lang" }, "md"),
								createVNode("pre", {
									class: "shiki github-dark",
									style: {
										"background-color": "#24292e",
										"color": "#e1e4e8"
									},
									tabindex: "0",
									dir: "ltr"
								}, [createVNode("code", null, [
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "When asked for the orders of the week, or when their figures changed:")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#FFAB70" } }, "1."), createVNode("span", { style: { "color": "#E1E4E8" } }, " Read the figures in the files it is given.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#FFAB70" } }, "2."),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " Write the page "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "`dashboards/orders-week.html`"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " in its working folder: one HTML file that needs nothing else.")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#FFAB70" } }, "3."),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " Write its manifest "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "`dashboards/orders-week.json`"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ".")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#FFAB70" } }, "4."), createVNode("span", { style: { "color": "#E1E4E8" } }, " To update the dashboard, write both files again with the new figures and the new date.")])
								])])
							])]),
							createVNode("p", null, [
								createTextVNode("The name of a dashboard is the name of its two files: a lowercase letter, then lowercase letters, digits or "),
								createVNode("code", null, "-"),
								createTextVNode(", 40 characters at most. A folder shows 48 dashboards at most.")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "The page: one file, nothing to load",
					id: "page"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>The page is opened in a frame that refuses everything it asks of the network. So the page holds all it shows:</p><table tabindex="0"${_scopeId}><thead${_scopeId}><tr${_scopeId}><th${_scopeId}>In the page</th><th${_scopeId}>Allowed</th></tr></thead><tbody${_scopeId}><tr${_scopeId}><td${_scopeId}>Style and script</td><td${_scopeId}>inline, in <code${_scopeId}>&lt;style&gt;</code> and <code${_scopeId}>&lt;script&gt;</code></td></tr><tr${_scopeId}><td${_scopeId}>Pictures</td><td${_scopeId}>inline SVG, or <code${_scopeId}>data:</code> addresses</td></tr><tr${_scopeId}><td${_scopeId}>A font, a script, a picture or a style at an address</td><td${_scopeId}>does not load</td></tr><tr${_scopeId}><td${_scopeId}>A form, a link that leaves the page, a request to a server</td><td${_scopeId}>refused</td></tr><tr${_scopeId}><td${_scopeId}>Size</td><td${_scopeId}>512 KB at most</td></tr></tbody></table><p${_scopeId}>The window opens the page with the language it shows as the address&#39;s fragment, <code${_scopeId}>#en</code> or <code${_scopeId}>#fr</code>, and the system&#39;s light or dark look reaches it as <code${_scopeId}>prefers-color-scheme</code>. A page in both languages needs no script:</p><div class="alta-code is-file" data-lines="7"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>dashboards/orders-week.html</span></div><div class="language-html" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>html</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>&lt;</span><span style="color:#85E89D;"${_scopeId}>style</span><span style="color:#E1E4E8;"${_scopeId}>&gt;</span></span>
<span class="line"${_scopeId}><span style="color:#85E89D;"${_scopeId}>  main</span><span style="color:#E1E4E8;"${_scopeId}> { </span><span style="color:#79B8FF;"${_scopeId}>display</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#79B8FF;"${_scopeId}>none</span><span style="color:#E1E4E8;"${_scopeId}>; }</span></span>
<span class="line"${_scopeId}><span style="color:#85E89D;"${_scopeId}>  main</span><span style="color:#B392F0;"${_scopeId}>:target</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#85E89D;"${_scopeId}>body</span><span style="color:#B392F0;"${_scopeId}>:not</span><span style="color:#E1E4E8;"${_scopeId}>(</span><span style="color:#B392F0;"${_scopeId}>:has</span><span style="color:#E1E4E8;"${_scopeId}>(</span><span style="color:#85E89D;"${_scopeId}>main</span><span style="color:#B392F0;"${_scopeId}>:target</span><span style="color:#E1E4E8;"${_scopeId}>)) </span><span style="color:#85E89D;"${_scopeId}>main</span><span style="color:#B392F0;"${_scopeId}>#en</span><span style="color:#E1E4E8;"${_scopeId}> { </span><span style="color:#79B8FF;"${_scopeId}>display</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#79B8FF;"${_scopeId}>block</span><span style="color:#E1E4E8;"${_scopeId}>; }</span></span>
<span class="line"${_scopeId}><span style="color:#F97583;"${_scopeId}>  @media</span><span style="color:#E1E4E8;"${_scopeId}> (prefers-color-scheme: dark) { </span><span style="color:#85E89D;"${_scopeId}>body</span><span style="color:#E1E4E8;"${_scopeId}> { </span><span style="color:#79B8FF;"${_scopeId}>background</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#79B8FF;"${_scopeId}>#0a0a09</span><span style="color:#E1E4E8;"${_scopeId}>; </span><span style="color:#79B8FF;"${_scopeId}>color</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#79B8FF;"${_scopeId}>#f5f1e8</span><span style="color:#E1E4E8;"${_scopeId}>; } }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>&lt;/</span><span style="color:#85E89D;"${_scopeId}>style</span><span style="color:#E1E4E8;"${_scopeId}>&gt;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>&lt;</span><span style="color:#85E89D;"${_scopeId}>main</span><span style="color:#B392F0;"${_scopeId}> id</span><span style="color:#E1E4E8;"${_scopeId}>=</span><span style="color:#9ECBFF;"${_scopeId}>&quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>&gt;&lt;</span><span style="color:#85E89D;"${_scopeId}>h1</span><span style="color:#E1E4E8;"${_scopeId}>&gt;Orders of the week&lt;/</span><span style="color:#85E89D;"${_scopeId}>h1</span><span style="color:#E1E4E8;"${_scopeId}>&gt; … &lt;/</span><span style="color:#85E89D;"${_scopeId}>main</span><span style="color:#E1E4E8;"${_scopeId}>&gt;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>&lt;</span><span style="color:#85E89D;"${_scopeId}>main</span><span style="color:#B392F0;"${_scopeId}> id</span><span style="color:#E1E4E8;"${_scopeId}>=</span><span style="color:#9ECBFF;"${_scopeId}>&quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>&gt;&lt;</span><span style="color:#85E89D;"${_scopeId}>h1</span><span style="color:#E1E4E8;"${_scopeId}>&gt;Commandes de la semaine&lt;/</span><span style="color:#85E89D;"${_scopeId}>h1</span><span style="color:#E1E4E8;"${_scopeId}>&gt; … &lt;/</span><span style="color:#85E89D;"${_scopeId}>main</span><span style="color:#E1E4E8;"${_scopeId}>&gt;</span></span></code></pre></div></div><p${_scopeId}>A script in the page runs with no access to the server, to the window or to any stored data: it can draw and compute from what the page holds, and nothing else. A page never holds a secret.</p>`);
						else return [
							createVNode("p", null, "The page is opened in a frame that refuses everything it asks of the network. So the page holds all it shows:"),
							createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [createVNode("th", null, "In the page"), createVNode("th", null, "Allowed")])]), createVNode("tbody", null, [
								createVNode("tr", null, [createVNode("td", null, "Style and script"), createVNode("td", null, [
									createTextVNode("inline, in "),
									createVNode("code", null, "<style>"),
									createTextVNode(" and "),
									createVNode("code", null, "<script>")
								])]),
								createVNode("tr", null, [createVNode("td", null, "Pictures"), createVNode("td", null, [
									createTextVNode("inline SVG, or "),
									createVNode("code", null, "data:"),
									createTextVNode(" addresses")
								])]),
								createVNode("tr", null, [createVNode("td", null, "A font, a script, a picture or a style at an address"), createVNode("td", null, "does not load")]),
								createVNode("tr", null, [createVNode("td", null, "A form, a link that leaves the page, a request to a server"), createVNode("td", null, "refused")]),
								createVNode("tr", null, [createVNode("td", null, "Size"), createVNode("td", null, "512 KB at most")])
							])]),
							createVNode("p", null, [
								createTextVNode("The window opens the page with the language it shows as the address's fragment, "),
								createVNode("code", null, "#en"),
								createTextVNode(" or "),
								createVNode("code", null, "#fr"),
								createTextVNode(", and the system's light or dark look reaches it as "),
								createVNode("code", null, "prefers-color-scheme"),
								createTextVNode(". A page in both languages needs no script:")
							]),
							createVNode("div", {
								class: "alta-code is-file",
								"data-lines": "7"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "dashboards/orders-week.html")]), createVNode("div", {
								class: "language-html",
								dir: "ltr"
							}, [
								createVNode("button", {
									title: "Copy code",
									"data-copied": "Copied",
									class: "copy"
								}),
								createVNode("span", { class: "lang" }, "html"),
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
										createVNode("span", { style: { "color": "#E1E4E8" } }, "<"),
										createVNode("span", { style: { "color": "#85E89D" } }, "style"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ">")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#85E89D" } }, "  main"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "display"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "none"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "; }")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#85E89D" } }, "  main"),
										createVNode("span", { style: { "color": "#B392F0" } }, ":target"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#85E89D" } }, "body"),
										createVNode("span", { style: { "color": "#B392F0" } }, ":not"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "("),
										createVNode("span", { style: { "color": "#B392F0" } }, ":has"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "("),
										createVNode("span", { style: { "color": "#85E89D" } }, "main"),
										createVNode("span", { style: { "color": "#B392F0" } }, ":target"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ")) "),
										createVNode("span", { style: { "color": "#85E89D" } }, "main"),
										createVNode("span", { style: { "color": "#B392F0" } }, "#en"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "display"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "block"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "; }")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#F97583" } }, "  @media"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " (prefers-color-scheme: dark) { "),
										createVNode("span", { style: { "color": "#85E89D" } }, "body"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "background"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "#0a0a09"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "; "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "color"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "#f5f1e8"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "; } }")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#E1E4E8" } }, "</"),
										createVNode("span", { style: { "color": "#85E89D" } }, "style"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ">")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#E1E4E8" } }, "<"),
										createVNode("span", { style: { "color": "#85E89D" } }, "main"),
										createVNode("span", { style: { "color": "#B392F0" } }, " id"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "="),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"en\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "><"),
										createVNode("span", { style: { "color": "#85E89D" } }, "h1"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ">Orders of the week</"),
										createVNode("span", { style: { "color": "#85E89D" } }, "h1"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "> … </"),
										createVNode("span", { style: { "color": "#85E89D" } }, "main"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ">")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#E1E4E8" } }, "<"),
										createVNode("span", { style: { "color": "#85E89D" } }, "main"),
										createVNode("span", { style: { "color": "#B392F0" } }, " id"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "="),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"fr\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "><"),
										createVNode("span", { style: { "color": "#85E89D" } }, "h1"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ">Commandes de la semaine</"),
										createVNode("span", { style: { "color": "#85E89D" } }, "h1"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "> … </"),
										createVNode("span", { style: { "color": "#85E89D" } }, "main"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ">")
									])
								])])
							])]),
							createVNode("p", null, "A script in the page runs with no access to the server, to the window or to any stored data: it can draw and compute from what the page holds, and nothing else. A page never holds a secret.")
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "The manifest",
					id: "manifest"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`<div class="alta-code is-file" data-lines="5"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>dashboards/orders-week.json</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>{</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;schema&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;alta.dashboard/0.1&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;title&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Orders of the week&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Commandes de la semaine&quot;</span><span style="color:#E1E4E8;"${_scopeId}> },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;updatedAt&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;2026-12-21T08:00:00Z&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>}</span></span></code></pre></div></div><ul${_scopeId}><li${_scopeId}><code${_scopeId}>title</code> is one line of 80 characters at most: a string, or <code${_scopeId}>{ en, fr }</code>.</li><li${_scopeId}><code${_scopeId}>updatedAt</code> says when the figures were last written. Without it, the date of the page&#39;s file is shown.</li><li${_scopeId}><code${_scopeId}>agent</code> (<code${_scopeId}>&quot;&lt;chart&gt;/&lt;agent&gt;&quot;</code>) is for a dashboard written in a project&#39;s folder, where several agents work: it names the one that made it. In an agent&#39;s own working folder, the dashboard is that agent&#39;s.</li></ul><p${_scopeId}>A manifest with another key, or a title that is too long, is `);
							_push(ssrRenderComponent(_component_ErrorRef, { id: "dashboard.field" }, null, _parent, _scopeId));
							_push(`, and the dashboard is not listed.</p>`);
						} else return [
							createVNode("div", {
								class: "alta-code is-file",
								"data-lines": "5"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "dashboards/orders-week.json")]), createVNode("div", {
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
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"schema\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"alta.dashboard/0.1\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"title\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"en\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Orders of the week\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"fr\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Commandes de la semaine\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"updatedAt\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"2026-12-21T08:00:00Z\"")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "}")])
								])])
							])]),
							createVNode("ul", null, [
								createVNode("li", null, [
									createVNode("code", null, "title"),
									createTextVNode(" is one line of 80 characters at most: a string, or "),
									createVNode("code", null, "{ en, fr }"),
									createTextVNode(".")
								]),
								createVNode("li", null, [createVNode("code", null, "updatedAt"), createTextVNode(" says when the figures were last written. Without it, the date of the page's file is shown.")]),
								createVNode("li", null, [
									createVNode("code", null, "agent"),
									createTextVNode(" ("),
									createVNode("code", null, "\"<chart>/<agent>\""),
									createTextVNode(") is for a dashboard written in a project's folder, where several agents work: it names the one that made it. In an agent's own working folder, the dashboard is that agent's.")
								])
							]),
							createVNode("p", null, [
								createTextVNode("A manifest with another key, or a title that is too long, is "),
								createVNode(_component_ErrorRef, { id: "dashboard.field" }),
								createTextVNode(", and the dashboard is not listed.")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Check the chart and the manifest",
					id: "check"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> lint</span><span style="color:#9ECBFF;"${_scopeId}> reporter</span><span style="color:#9ECBFF;"${_scopeId}> orders-week.json</span></span></code></pre></div></div><p${_scopeId}><code${_scopeId}>alta lint</code> prints <code${_scopeId}>ok orders-week.json (dashboard)</code>, <code${_scopeId}>ok reporter (chart)</code> and <code${_scopeId}>2 checked, 0 errors</code>.</p>`);
						else return [createVNode("div", {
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, " reporter"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " orders-week.json")
							])])])
						])]), createVNode("p", null, [
							createVNode("code", null, "alta lint"),
							createTextVNode(" prints "),
							createVNode("code", null, "ok orders-week.json (dashboard)"),
							createTextVNode(", "),
							createVNode("code", null, "ok reporter (chart)"),
							createTextVNode(" and "),
							createVNode("code", null, "2 checked, 0 errors"),
							createTextVNode(".")
						])];
					}),
					_: 1
				}, _parent, _scopeId));
			} else return [
				createVNode(_component_Step, {
					title: "Let the agent write files",
					id: "tools"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("An agent makes a dashboard with the tools it already has: it writes two files. In "),
							createVNode("code", null, "chart.json"),
							createTextVNode(", the agent is allowed to write in its working folder, and nothing more is needed:")
						]),
						createVNode("div", {
							class: "alta-code is-file",
							"data-lines": "1"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "reporter/chart.json: the agent")]), createVNode("div", {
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
							}, [createVNode("code", null, [createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"permissions\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
								createVNode("span", { style: { "color": "#79B8FF" } }, "\"tools\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
								createVNode("span", { style: { "color": "#79B8FF" } }, "\"allow\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"fs.read\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"fs.write\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"fs.edit\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, "], "),
								createVNode("span", { style: { "color": "#79B8FF" } }, "\"deny\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"shell.run\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"web.browse\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"channel.send\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, "] } }")
							])])])
						])]),
						createVNode("p", null, "No tool, no step and no field of the chart is specific to dashboards.")
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Tell the agent what to write",
					id: "instructions"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("In the agent's own instructions ("),
							createVNode("code", null, "agents/<id>/AGENTS.md"),
							createTextVNode("), say which dashboard it keeps, where, and when it rewrites it:")
						]),
						createVNode("div", {
							class: "alta-code is-file",
							"data-lines": "6"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "reporter/agents/reporter/AGENTS.md")]), createVNode("div", {
							class: "language-md",
							dir: "ltr"
						}, [
							createVNode("button", {
								title: "Copy code",
								"data-copied": "Copied",
								class: "copy"
							}),
							createVNode("span", { class: "lang" }, "md"),
							createVNode("pre", {
								class: "shiki github-dark",
								style: {
									"background-color": "#24292e",
									"color": "#e1e4e8"
								},
								tabindex: "0",
								dir: "ltr"
							}, [createVNode("code", null, [
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "When asked for the orders of the week, or when their figures changed:")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#FFAB70" } }, "1."), createVNode("span", { style: { "color": "#E1E4E8" } }, " Read the figures in the files it is given.")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#FFAB70" } }, "2."),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " Write the page "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "`dashboards/orders-week.html`"),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " in its working folder: one HTML file that needs nothing else.")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#FFAB70" } }, "3."),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " Write its manifest "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "`dashboards/orders-week.json`"),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ".")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#FFAB70" } }, "4."), createVNode("span", { style: { "color": "#E1E4E8" } }, " To update the dashboard, write both files again with the new figures and the new date.")])
							])])
						])]),
						createVNode("p", null, [
							createTextVNode("The name of a dashboard is the name of its two files: a lowercase letter, then lowercase letters, digits or "),
							createVNode("code", null, "-"),
							createTextVNode(", 40 characters at most. A folder shows 48 dashboards at most.")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "The page: one file, nothing to load",
					id: "page"
				}, {
					default: withCtx(() => [
						createVNode("p", null, "The page is opened in a frame that refuses everything it asks of the network. So the page holds all it shows:"),
						createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [createVNode("th", null, "In the page"), createVNode("th", null, "Allowed")])]), createVNode("tbody", null, [
							createVNode("tr", null, [createVNode("td", null, "Style and script"), createVNode("td", null, [
								createTextVNode("inline, in "),
								createVNode("code", null, "<style>"),
								createTextVNode(" and "),
								createVNode("code", null, "<script>")
							])]),
							createVNode("tr", null, [createVNode("td", null, "Pictures"), createVNode("td", null, [
								createTextVNode("inline SVG, or "),
								createVNode("code", null, "data:"),
								createTextVNode(" addresses")
							])]),
							createVNode("tr", null, [createVNode("td", null, "A font, a script, a picture or a style at an address"), createVNode("td", null, "does not load")]),
							createVNode("tr", null, [createVNode("td", null, "A form, a link that leaves the page, a request to a server"), createVNode("td", null, "refused")]),
							createVNode("tr", null, [createVNode("td", null, "Size"), createVNode("td", null, "512 KB at most")])
						])]),
						createVNode("p", null, [
							createTextVNode("The window opens the page with the language it shows as the address's fragment, "),
							createVNode("code", null, "#en"),
							createTextVNode(" or "),
							createVNode("code", null, "#fr"),
							createTextVNode(", and the system's light or dark look reaches it as "),
							createVNode("code", null, "prefers-color-scheme"),
							createTextVNode(". A page in both languages needs no script:")
						]),
						createVNode("div", {
							class: "alta-code is-file",
							"data-lines": "7"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "dashboards/orders-week.html")]), createVNode("div", {
							class: "language-html",
							dir: "ltr"
						}, [
							createVNode("button", {
								title: "Copy code",
								"data-copied": "Copied",
								class: "copy"
							}),
							createVNode("span", { class: "lang" }, "html"),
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
									createVNode("span", { style: { "color": "#E1E4E8" } }, "<"),
									createVNode("span", { style: { "color": "#85E89D" } }, "style"),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ">")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#85E89D" } }, "  main"),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "display"),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "none"),
									createVNode("span", { style: { "color": "#E1E4E8" } }, "; }")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#85E89D" } }, "  main"),
									createVNode("span", { style: { "color": "#B392F0" } }, ":target"),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#85E89D" } }, "body"),
									createVNode("span", { style: { "color": "#B392F0" } }, ":not"),
									createVNode("span", { style: { "color": "#E1E4E8" } }, "("),
									createVNode("span", { style: { "color": "#B392F0" } }, ":has"),
									createVNode("span", { style: { "color": "#E1E4E8" } }, "("),
									createVNode("span", { style: { "color": "#85E89D" } }, "main"),
									createVNode("span", { style: { "color": "#B392F0" } }, ":target"),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ")) "),
									createVNode("span", { style: { "color": "#85E89D" } }, "main"),
									createVNode("span", { style: { "color": "#B392F0" } }, "#en"),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "display"),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "block"),
									createVNode("span", { style: { "color": "#E1E4E8" } }, "; }")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#F97583" } }, "  @media"),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " (prefers-color-scheme: dark) { "),
									createVNode("span", { style: { "color": "#85E89D" } }, "body"),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "background"),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "#0a0a09"),
									createVNode("span", { style: { "color": "#E1E4E8" } }, "; "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "color"),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "#f5f1e8"),
									createVNode("span", { style: { "color": "#E1E4E8" } }, "; } }")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#E1E4E8" } }, "</"),
									createVNode("span", { style: { "color": "#85E89D" } }, "style"),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ">")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#E1E4E8" } }, "<"),
									createVNode("span", { style: { "color": "#85E89D" } }, "main"),
									createVNode("span", { style: { "color": "#B392F0" } }, " id"),
									createVNode("span", { style: { "color": "#E1E4E8" } }, "="),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"en\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, "><"),
									createVNode("span", { style: { "color": "#85E89D" } }, "h1"),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ">Orders of the week</"),
									createVNode("span", { style: { "color": "#85E89D" } }, "h1"),
									createVNode("span", { style: { "color": "#E1E4E8" } }, "> … </"),
									createVNode("span", { style: { "color": "#85E89D" } }, "main"),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ">")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#E1E4E8" } }, "<"),
									createVNode("span", { style: { "color": "#85E89D" } }, "main"),
									createVNode("span", { style: { "color": "#B392F0" } }, " id"),
									createVNode("span", { style: { "color": "#E1E4E8" } }, "="),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"fr\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, "><"),
									createVNode("span", { style: { "color": "#85E89D" } }, "h1"),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ">Commandes de la semaine</"),
									createVNode("span", { style: { "color": "#85E89D" } }, "h1"),
									createVNode("span", { style: { "color": "#E1E4E8" } }, "> … </"),
									createVNode("span", { style: { "color": "#85E89D" } }, "main"),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ">")
								])
							])])
						])]),
						createVNode("p", null, "A script in the page runs with no access to the server, to the window or to any stored data: it can draw and compute from what the page holds, and nothing else. A page never holds a secret.")
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "The manifest",
					id: "manifest"
				}, {
					default: withCtx(() => [
						createVNode("div", {
							class: "alta-code is-file",
							"data-lines": "5"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "dashboards/orders-week.json")]), createVNode("div", {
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
									createVNode("span", { style: { "color": "#79B8FF" } }, "  \"schema\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"alta.dashboard/0.1\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "  \"title\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"en\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Orders of the week\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"fr\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Commandes de la semaine\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "  \"updatedAt\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"2026-12-21T08:00:00Z\"")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "}")])
							])])
						])]),
						createVNode("ul", null, [
							createVNode("li", null, [
								createVNode("code", null, "title"),
								createTextVNode(" is one line of 80 characters at most: a string, or "),
								createVNode("code", null, "{ en, fr }"),
								createTextVNode(".")
							]),
							createVNode("li", null, [createVNode("code", null, "updatedAt"), createTextVNode(" says when the figures were last written. Without it, the date of the page's file is shown.")]),
							createVNode("li", null, [
								createVNode("code", null, "agent"),
								createTextVNode(" ("),
								createVNode("code", null, "\"<chart>/<agent>\""),
								createTextVNode(") is for a dashboard written in a project's folder, where several agents work: it names the one that made it. In an agent's own working folder, the dashboard is that agent's.")
							])
						]),
						createVNode("p", null, [
							createTextVNode("A manifest with another key, or a title that is too long, is "),
							createVNode(_component_ErrorRef, { id: "dashboard.field" }),
							createTextVNode(", and the dashboard is not listed.")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Check the chart and the manifest",
					id: "check"
				}, {
					default: withCtx(() => [createVNode("div", {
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
							createVNode("span", { style: { "color": "#9ECBFF" } }, " reporter"),
							createVNode("span", { style: { "color": "#9ECBFF" } }, " orders-week.json")
						])])])
					])]), createVNode("p", null, [
						createVNode("code", null, "alta lint"),
						createTextVNode(" prints "),
						createVNode("code", null, "ok orders-week.json (dashboard)"),
						createTextVNode(", "),
						createVNode("code", null, "ok reporter (chart)"),
						createTextVNode(" and "),
						createVNode("code", null, "2 checked, 0 errors"),
						createTextVNode(".")
					])]),
					_: 1
				})
			];
		}),
		_: 1
	}, _parent));
	_push(`<h2 id="what-the-owner-sees" tabindex="-1">What the owner sees <a class="header-anchor" href="#what-the-owner-sees" aria-label="Permalink to “What the owner sees”">​</a></h2><p>The page <strong>Dashboards</strong> of the window shows the dashboards of the current space as cards, with their agent, their project and when they were updated. A card opens the dashboard at full size.</p><p>A dashboard that is missing one of its two files, is too large, or has a manifest that does not pass is left out of the list.</p><h2 id="on-the-machine" tabindex="-1">On the machine <a class="header-anchor" href="#on-the-machine" aria-label="Permalink to “On the machine”">​</a></h2><ul><li>The server reads <code>dashboards/</code> directly inside the working folder of each agent of the space and inside the folder of each of its projects. A link is never followed.</li><li><code>GET /api/dashboards?space=&lt;id&gt;</code> lists them. Each page is served at an address of its own, with a policy that makes the frame an origin of its own: no request, no form, no navigation of the window.</li><li>A dashboard is data the agent wrote, shown as it is. The server runs nothing of it.</li></ul><p>The chart and the dashboard of this page are in the repository: <a href="https://github.com/altasystem-ai/alta/tree/main/examples/dashboards" target="_blank" rel="noreferrer"><code>examples/dashboards</code></a>.</p>`);
	_push(ssrRenderComponent(_component_NextSteps, { items: [
		{
			title: "Install an agent in a space",
			text: "Where an agent works, and with whom.",
			link: "/charts/guides/spaces",
			kind: "guide"
		},
		{
			title: "Share what a space knows",
			text: "What the agents of a space read and write together.",
			link: "/charts/guides/space-knowledge",
			kind: "guide"
		},
		{
			title: "alta.dashboard/0.1",
			text: "The format: the two files, the list, the frame.",
			link: "/reference/advanced/specs/alta-dashboard-0.1",
			kind: "reference"
		}
	] }, null, _parent));
	_push(`</div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("charts/guides/agent-dashboards.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var agent_dashboards_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, agent_dashboards_default as default };
