import { createTextVNode, createVNode, resolveComponent, useSSRContext, withCtx } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/charts/guides/mcp-servers.md
var __pageData = JSON.parse("{\"title\":\"Install MCP servers\",\"description\":\"Declare the MCP servers a chart's agents use: the install connects each one to the runtime, asks for its key and proves it; the removal takes it away.\",\"frontmatter\":{\"title\":\"Install MCP servers\",\"type\":\"guide\",\"description\":\"Declare the MCP servers a chart's agents use: the install connects each one to the runtime, asks for its key and proves it; the removal takes it away.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/charts/guides/mcp-servers.md\"}]]},\"headers\":[],\"relativePath\":\"charts/guides/mcp-servers.md\",\"filePath\":\"charts/guides/mcp-servers.md\"}");
var _sfc_main = { name: "charts/guides/mcp-servers.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_Prereqs = resolveComponent("Prereqs");
	const _component_Steps = resolveComponent("Steps");
	const _component_Step = resolveComponent("Step");
	const _component_ErrorRef = resolveComponent("ErrorRef");
	const _component_NextSteps = resolveComponent("NextSteps");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="install-mcp-servers" tabindex="-1">Install MCP servers <a class="header-anchor" href="#install-mcp-servers" aria-label="Permalink to “Install MCP servers”">​</a></h1><p>By the end of this page, an agent chart declares an MCP server, its agent may call two of the server&#39;s tools, <code>alta lint</code> accepts the chart, and the plan shows the step that connects the server.</p><p>An agent uses the tools of an MCP server like any other tool: <code>mcp.&lt;server&gt;.&lt;tool&gt;</code> in its <code>permissions.tools</code>. A server declared in <code>mcp</code> is installed the way every part is: a plan card, the owner&#39;s agreement, a proof. Removing the chart takes it away. Nothing is registered by hand.</p>`);
	_push(ssrRenderComponent(_component_Prereqs, { time: "15 minutes" }, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<ul${_scopeId}><li${_scopeId}>The <a href="/start/quickstart"${_scopeId}>Quickstart</a>: <code${_scopeId}>alta chart new</code>, <code${_scopeId}>alta lint</code> and <code${_scopeId}>alta template</code>.</li><li${_scopeId}>No Alta OS is needed: <code${_scopeId}>alta lint</code> and <code${_scopeId}>alta template</code> read the chart and install nothing.</li></ul>`);
			else return [createVNode("ul", null, [createVNode("li", null, [
				createTextVNode("The "),
				createVNode("a", { href: "/start/quickstart" }, "Quickstart"),
				createTextVNode(": "),
				createVNode("code", null, "alta chart new"),
				createTextVNode(", "),
				createVNode("code", null, "alta lint"),
				createTextVNode(" and "),
				createVNode("code", null, "alta template"),
				createTextVNode(".")
			]), createVNode("li", null, [
				createTextVNode("No Alta OS is needed: "),
				createVNode("code", null, "alta lint"),
				createTextVNode(" and "),
				createVNode("code", null, "alta template"),
				createTextVNode(" read the chart and install nothing.")
			])])];
		}),
		_: 1
	}, _parent));
	_push(ssrRenderComponent(_component_Steps, null, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) {
				_push(ssrRenderComponent(_component_Step, {
					title: "Start an agent chart",
					id: "new"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> chart</span><span style="color:#9ECBFF;"${_scopeId}> new</span><span style="color:#9ECBFF;"${_scopeId}> issue-scout</span><span style="color:#79B8FF;"${_scopeId}> --kind</span><span style="color:#9ECBFF;"${_scopeId}> agent</span></span></code></pre></div></div><p${_scopeId}>The command writes <code${_scopeId}>issue-scout/chart.json</code>, a <code${_scopeId}>README.md</code> and the agent&#39;s two files. A complete chart built this way is in the repository, at <code${_scopeId}>examples/chart-agent/issue-scout</code>: the <code${_scopeId}>mcp</code> and <code${_scopeId}>external</code> blocks below are drawn from it.</p>`);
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, " chart"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " new"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " issue-scout"),
								createVNode("span", { style: { "color": "#79B8FF" } }, " --kind"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " agent")
							])])])
						])]), createVNode("p", null, [
							createTextVNode("The command writes "),
							createVNode("code", null, "issue-scout/chart.json"),
							createTextVNode(", a "),
							createVNode("code", null, "README.md"),
							createTextVNode(" and the agent's two files. A complete chart built this way is in the repository, at "),
							createVNode("code", null, "examples/chart-agent/issue-scout"),
							createTextVNode(": the "),
							createVNode("code", null, "mcp"),
							createTextVNode(" and "),
							createVNode("code", null, "external"),
							createTextVNode(" blocks below are drawn from it.")
						])];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Say where the server comes from",
					id: "server"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`<p${_scopeId}>Add <code${_scopeId}>mcp</code> to <code${_scopeId}>chart.json</code>, one entry per server:</p><div class="alta-code is-file fold-m" data-lines="31"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>issue-scout/chart.json: mcp</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>{</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;github&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;title&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;GitHub issues and pull requests&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Les tickets et pull requests de GitHub&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;from&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;npm&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;@modelcontextprotocol/server-github&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;version&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;2025.4.8&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;env&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;GITHUB_PERSONAL_ACCESS_TOKEN&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;secret:token&quot;</span><span style="color:#E1E4E8;"${_scopeId}> },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;secrets&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;token&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;label&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>          &quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;A GitHub token that can read issues&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>          &quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Un jeton GitHub qui peut lire les tickets&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>        },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;hint&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>          &quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;github.com, Settings, Developer settings, fine-grained token with read access to issues.&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>          &quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;github.com, Settings, Developer settings, jeton à portée fine avec la lecture des tickets.&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>        }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;tools&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>      &quot;list_issues&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>      &quot;get_issue&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>      &quot;search_issues&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>      &quot;get_issue_comments&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    ]</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>}</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"${_scopeId}><span class="en"${_scopeId}>Show all 31 lines</span><span class="fr"${_scopeId}>Afficher les 31 lignes</span></button></div><p class="example-source"${_scopeId}><a href="https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/issue-scout/chart.json"${_scopeId}>examples/chart-agent/issue-scout/chart.json#/mcp</a></p><p${_scopeId}><code${_scopeId}>from</code> is one of:</p><table tabindex="0"${_scopeId}><thead${_scopeId}><tr${_scopeId}><th${_scopeId}><code${_scopeId}>from</code></th><th${_scopeId}>What the runtime does</th></tr></thead><tbody${_scopeId}><tr${_scopeId}><td${_scopeId}><code${_scopeId}>{ &quot;npm&quot;: &quot;&lt;package&gt;&quot;, &quot;version&quot;: &quot;1.2.3&quot; }</code></td><td${_scopeId}>starts <code${_scopeId}>npx -y &lt;package&gt;@1.2.3</code> on the machine</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>{ &quot;pypi&quot;: &quot;&lt;project&gt;&quot;, &quot;version&quot;: &quot;1.2.3&quot; }</code></td><td${_scopeId}>starts <code${_scopeId}>uvx &lt;project&gt;==1.2.3</code> on the machine</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>{ &quot;url&quot;: &quot;https://…&quot; }</code></td><td${_scopeId}>connects to that online server (<code${_scopeId}>&quot;transport&quot;: &quot;sse&quot;</code> for an older one)</td></tr></tbody></table><p${_scopeId}>The version is exact: never a range, never <code${_scopeId}>latest</code> (`);
							_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.mcp" }, null, _parent, _scopeId));
							_push(`). A chart never ships the server&#39;s code and never names a program to run. <code${_scopeId}>tools</code> lists what the server gives: once written, an agent may name only those.</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> lint</span><span style="color:#9ECBFF;"${_scopeId}> issue-scout</span></span></code></pre></div></div><p${_scopeId}>The first line starts with <code${_scopeId}>FAIL</code>: `);
							_push(ssrRenderComponent(_component_ErrorRef, { id: "external.undeclared" }, null, _parent, _scopeId));
							_push(` on <code${_scopeId}>mcp.github.from</code>. Downloading the package is a network use at install, and no service covers it yet.</p>`);
						} else return [
							createVNode("p", null, [
								createTextVNode("Add "),
								createVNode("code", null, "mcp"),
								createTextVNode(" to "),
								createVNode("code", null, "chart.json"),
								createTextVNode(", one entry per server:")
							]),
							createVNode("div", {
								class: "alta-code is-file fold-m",
								"data-lines": "31"
							}, [
								createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "issue-scout/chart.json: mcp")]),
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
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"github\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"title\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "      \"en\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"GitHub issues and pull requests\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "      \"fr\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Les tickets et pull requests de GitHub\"")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    },")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"from\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "      \"npm\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"@modelcontextprotocol/server-github\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "      \"version\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"2025.4.8\"")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    },")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"env\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "\"GITHUB_PERSONAL_ACCESS_TOKEN\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"secret:token\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"secrets\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "      \"token\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "        \"label\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "          \"en\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"A GitHub token that can read issues\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "          \"fr\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Un jeton GitHub qui peut lire les tickets\"")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "        },")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "        \"hint\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "          \"en\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"github.com, Settings, Developer settings, fine-grained token with read access to issues.\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "          \"fr\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"github.com, Settings, Developer settings, jeton à portée fine avec la lecture des tickets.\"")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "        }")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      }")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    },")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"tools\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "      \"list_issues\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ",")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "      \"get_issue\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ",")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "      \"search_issues\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ",")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "      \"get_issue_comments\"")]),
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
								}, [createVNode("span", { class: "en" }, "Show all 31 lines"), createVNode("span", { class: "fr" }, "Afficher les 31 lignes")])
							]),
							createVNode("p", { class: "example-source" }, [createVNode("a", { href: "https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/issue-scout/chart.json" }, "examples/chart-agent/issue-scout/chart.json#/mcp")]),
							createVNode("p", null, [createVNode("code", null, "from"), createTextVNode(" is one of:")]),
							createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [createVNode("th", null, [createVNode("code", null, "from")]), createVNode("th", null, "What the runtime does")])]), createVNode("tbody", null, [
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "{ \"npm\": \"<package>\", \"version\": \"1.2.3\" }")]), createVNode("td", null, [
									createTextVNode("starts "),
									createVNode("code", null, "npx -y <package>@1.2.3"),
									createTextVNode(" on the machine")
								])]),
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "{ \"pypi\": \"<project>\", \"version\": \"1.2.3\" }")]), createVNode("td", null, [
									createTextVNode("starts "),
									createVNode("code", null, "uvx <project>==1.2.3"),
									createTextVNode(" on the machine")
								])]),
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "{ \"url\": \"https://…\" }")]), createVNode("td", null, [
									createTextVNode("connects to that online server ("),
									createVNode("code", null, "\"transport\": \"sse\""),
									createTextVNode(" for an older one)")
								])])
							])]),
							createVNode("p", null, [
								createTextVNode("The version is exact: never a range, never "),
								createVNode("code", null, "latest"),
								createTextVNode(" ("),
								createVNode(_component_ErrorRef, { id: "chart.mcp" }),
								createTextVNode("). A chart never ships the server's code and never names a program to run. "),
								createVNode("code", null, "tools"),
								createTextVNode(" lists what the server gives: once written, an agent may name only those.")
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, " issue-scout")
								])])])
							])]),
							createVNode("p", null, [
								createTextVNode("The first line starts with "),
								createVNode("code", null, "FAIL"),
								createTextVNode(": "),
								createVNode(_component_ErrorRef, { id: "external.undeclared" }),
								createTextVNode(" on "),
								createVNode("code", null, "mcp.github.from"),
								createTextVNode(". Downloading the package is a network use at install, and no service covers it yet.")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Declare what reaches the network",
					id: "network"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`<p${_scopeId}>Add <code${_scopeId}>external</code>, with one service per network use: the registry the package comes from, at install, and the API the server calls, at run time, with the account it needs and what leaves the machine.</p><div class="alta-code is-file fold-m" data-lines="26"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>issue-scout/chart.json: external</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>{</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;services&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;id&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;npm&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;name&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;npm&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;purpose&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Downloads the GitHub MCP server once, at its pinned version.&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Télécharge le serveur MCP de GitHub une fois, à sa version épinglée.&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;hosts&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span><span style="color:#9ECBFF;"${_scopeId}>&quot;registry.npmjs.org&quot;</span><span style="color:#E1E4E8;"${_scopeId}>],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;phase&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span><span style="color:#9ECBFF;"${_scopeId}>&quot;install&quot;</span><span style="color:#E1E4E8;"${_scopeId}>]</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    },</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;id&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;github&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;name&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;GitHub&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;purpose&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;The MCP server reads the issues of the repositories the Scout is asked about.&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Le serveur MCP lit les tickets des dépôts sur lesquels l&#39;Éclaireur est interrogé.&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;hosts&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span><span style="color:#9ECBFF;"${_scopeId}>&quot;api.github.com&quot;</span><span style="color:#E1E4E8;"${_scopeId}>],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;phase&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span><span style="color:#9ECBFF;"${_scopeId}>&quot;run&quot;</span><span style="color:#E1E4E8;"${_scopeId}>],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;account&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;free&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;data&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span><span style="color:#9ECBFF;"${_scopeId}>&quot;identifiers&quot;</span><span style="color:#E1E4E8;"${_scopeId}>]</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  ]</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>}</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"${_scopeId}><span class="en"${_scopeId}>Show all 26 lines</span><span class="fr"${_scopeId}>Afficher les 26 lignes</span></button></div><p class="example-source"${_scopeId}><a href="https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/issue-scout/chart.json"${_scopeId}>examples/chart-agent/issue-scout/chart.json#/external</a></p><p${_scopeId}>The agent does not work without GitHub: change <code${_scopeId}>&quot;locality&quot;</code> from <code${_scopeId}>&quot;local-first&quot;</code> to <code${_scopeId}>&quot;cloud&quot;</code>. Then check again:</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> lint</span><span style="color:#9ECBFF;"${_scopeId}> issue-scout</span></span></code></pre></div></div><p${_scopeId}>The first line starts with <code${_scopeId}>ok</code> and the last one counts <code${_scopeId}>0 errors</code>. With <code${_scopeId}>local-first</code> left in place, lint answers `);
							_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.locality-first" }, null, _parent, _scopeId));
							_push(`: a service is required at run time.</p>`);
						} else return [
							createVNode("p", null, [
								createTextVNode("Add "),
								createVNode("code", null, "external"),
								createTextVNode(", with one service per network use: the registry the package comes from, at install, and the API the server calls, at run time, with the account it needs and what leaves the machine.")
							]),
							createVNode("div", {
								class: "alta-code is-file fold-m",
								"data-lines": "26"
							}, [
								createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "issue-scout/chart.json: external")]),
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
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"services\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "      \"id\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"npm\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "      \"name\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"npm\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "      \"purpose\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "        \"en\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Downloads the GitHub MCP server once, at its pinned version.\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "        \"fr\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Télécharge le serveur MCP de GitHub une fois, à sa version épinglée.\"")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      },")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "      \"hosts\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"registry.npmjs.org\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, "],")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "      \"phase\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"install\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, "]")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    },")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "      \"id\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"github\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "      \"name\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"GitHub\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "      \"purpose\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "        \"en\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"The MCP server reads the issues of the repositories the Scout is asked about.\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "        \"fr\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Le serveur MCP lit les tickets des dépôts sur lesquels l'Éclaireur est interrogé.\"")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      },")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "      \"hosts\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"api.github.com\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, "],")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "      \"phase\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"run\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, "],")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "      \"account\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"free\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "      \"data\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"identifiers\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, "]")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    }")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  ]")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "}")])
									])])
								]),
								createVNode("button", {
									class: "alta-code-unfold",
									type: "button",
									"aria-expanded": "false",
									onclick: "this.parentElement.classList.remove('fold-d','fold-m');this.setAttribute('aria-expanded','true')"
								}, [createVNode("span", { class: "en" }, "Show all 26 lines"), createVNode("span", { class: "fr" }, "Afficher les 26 lignes")])
							]),
							createVNode("p", { class: "example-source" }, [createVNode("a", { href: "https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/issue-scout/chart.json" }, "examples/chart-agent/issue-scout/chart.json#/external")]),
							createVNode("p", null, [
								createTextVNode("The agent does not work without GitHub: change "),
								createVNode("code", null, "\"locality\""),
								createTextVNode(" from "),
								createVNode("code", null, "\"local-first\""),
								createTextVNode(" to "),
								createVNode("code", null, "\"cloud\""),
								createTextVNode(". Then check again:")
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, " issue-scout")
								])])])
							])]),
							createVNode("p", null, [
								createTextVNode("The first line starts with "),
								createVNode("code", null, "ok"),
								createTextVNode(" and the last one counts "),
								createVNode("code", null, "0 errors"),
								createTextVNode(". With "),
								createVNode("code", null, "local-first"),
								createTextVNode(" left in place, lint answers "),
								createVNode(_component_ErrorRef, { id: "chart.locality-first" }),
								createTextVNode(": a service is required at run time.")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Allow its tools to the agent",
					id: "tools"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`<p${_scopeId}>In the agent&#39;s <code${_scopeId}>permissions.tools</code>, replace the <code${_scopeId}>allow</code> list with the server&#39;s tools the agent may call. Leave <code${_scopeId}>deny</code> as it is:</p><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>&quot;allow&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span><span style="color:#9ECBFF;"${_scopeId}>&quot;mcp.github.list_issues&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#9ECBFF;"${_scopeId}>&quot;mcp.github.get_issue&quot;</span><span style="color:#E1E4E8;"${_scopeId}>]</span></span></code></pre></div><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> lint</span><span style="color:#9ECBFF;"${_scopeId}> issue-scout</span></span></code></pre></div></div><p${_scopeId}>Still <code${_scopeId}>ok</code>. A tool the server does not list in <code${_scopeId}>tools</code> is an error. A server that no <code${_scopeId}>mcp</code> declares is a warning: the owner would have to register it by hand (`);
							_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.mcp-tool" }, null, _parent, _scopeId));
							_push(`).</p>`);
						} else return [
							createVNode("p", null, [
								createTextVNode("In the agent's "),
								createVNode("code", null, "permissions.tools"),
								createTextVNode(", replace the "),
								createVNode("code", null, "allow"),
								createTextVNode(" list with the server's tools the agent may call. Leave "),
								createVNode("code", null, "deny"),
								createTextVNode(" as it is:")
							]),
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
								}, [createVNode("code", null, [createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"allow\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"mcp.github.list_issues\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"mcp.github.get_issue\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, "]")
								])])])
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, " issue-scout")
								])])])
							])]),
							createVNode("p", null, [
								createTextVNode("Still "),
								createVNode("code", null, "ok"),
								createTextVNode(". A tool the server does not list in "),
								createVNode("code", null, "tools"),
								createTextVNode(" is an error. A server that no "),
								createVNode("code", null, "mcp"),
								createTextVNode(" declares is a warning: the owner would have to register it by hand ("),
								createVNode(_component_ErrorRef, { id: "chart.mcp-tool" }),
								createTextVNode(").")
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
						if (_push) _push(`<div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> template</span><span style="color:#9ECBFF;"${_scopeId}> issue-scout</span></span></code></pre></div></div><p${_scopeId}>Nothing is installed. Four sections of the plan show the server:</p><table tabindex="0"${_scopeId}><thead${_scopeId}><tr${_scopeId}><th${_scopeId}>Section</th><th${_scopeId}>What to look at</th></tr></thead><tbody${_scopeId}><tr${_scopeId}><td${_scopeId}><code${_scopeId}>risk:</code></td><td${_scopeId}><code${_scopeId}>Risk: high</code>: a server from a package registry runs its code on the machine. An online server counts as <code${_scopeId}>medium</code></td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>network:</code></td><td${_scopeId}><code${_scopeId}>npm</code>, with the words <code${_scopeId}>Only to install.</code>, and <code${_scopeId}>GitHub</code>, with what leaves the machine</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>parts:</code></td><td${_scopeId}>the generated part <code${_scopeId}>mcp-github</code>, which runs <code${_scopeId}>mcp.add</code> before <code${_scopeId}>agent</code> and is undone by <code${_scopeId}>mcp.remove</code></td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>proofs:</code></td><td${_scopeId}><code${_scopeId}>mcp</code>, listed first</td></tr></tbody></table><p${_scopeId}>The part runs <code${_scopeId}>mcp.add</code>, whose capability is <code${_scopeId}>install</code>: the skeleton already lists it. After the install, the server is read again every hour, and a failure offers its step again.</p><p${_scopeId}><code${_scopeId}>alta template issue-scout --consent</code> prints the text of the consent step. It counts <code${_scopeId}>1 MCP server</code> and has one line per server, with where it runs, where it comes from and what it asks for.</p>`);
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, " issue-scout")
								])])])
							])]),
							createVNode("p", null, "Nothing is installed. Four sections of the plan show the server:"),
							createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [createVNode("th", null, "Section"), createVNode("th", null, "What to look at")])]), createVNode("tbody", null, [
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "risk:")]), createVNode("td", null, [
									createVNode("code", null, "Risk: high"),
									createTextVNode(": a server from a package registry runs its code on the machine. An online server counts as "),
									createVNode("code", null, "medium")
								])]),
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "network:")]), createVNode("td", null, [
									createVNode("code", null, "npm"),
									createTextVNode(", with the words "),
									createVNode("code", null, "Only to install."),
									createTextVNode(", and "),
									createVNode("code", null, "GitHub"),
									createTextVNode(", with what leaves the machine")
								])]),
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "parts:")]), createVNode("td", null, [
									createTextVNode("the generated part "),
									createVNode("code", null, "mcp-github"),
									createTextVNode(", which runs "),
									createVNode("code", null, "mcp.add"),
									createTextVNode(" before "),
									createVNode("code", null, "agent"),
									createTextVNode(" and is undone by "),
									createVNode("code", null, "mcp.remove")
								])]),
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "proofs:")]), createVNode("td", null, [createVNode("code", null, "mcp"), createTextVNode(", listed first")])])
							])]),
							createVNode("p", null, [
								createTextVNode("The part runs "),
								createVNode("code", null, "mcp.add"),
								createTextVNode(", whose capability is "),
								createVNode("code", null, "install"),
								createTextVNode(": the skeleton already lists it. After the install, the server is read again every hour, and a failure offers its step again.")
							]),
							createVNode("p", null, [
								createVNode("code", null, "alta template issue-scout --consent"),
								createTextVNode(" prints the text of the consent step. It counts "),
								createVNode("code", null, "1 MCP server"),
								createTextVNode(" and has one line per server, with where it runs, where it comes from and what it asks for.")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
			} else return [
				createVNode(_component_Step, {
					title: "Start an agent chart",
					id: "new"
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
							createVNode("span", { style: { "color": "#9ECBFF" } }, " chart"),
							createVNode("span", { style: { "color": "#9ECBFF" } }, " new"),
							createVNode("span", { style: { "color": "#9ECBFF" } }, " issue-scout"),
							createVNode("span", { style: { "color": "#79B8FF" } }, " --kind"),
							createVNode("span", { style: { "color": "#9ECBFF" } }, " agent")
						])])])
					])]), createVNode("p", null, [
						createTextVNode("The command writes "),
						createVNode("code", null, "issue-scout/chart.json"),
						createTextVNode(", a "),
						createVNode("code", null, "README.md"),
						createTextVNode(" and the agent's two files. A complete chart built this way is in the repository, at "),
						createVNode("code", null, "examples/chart-agent/issue-scout"),
						createTextVNode(": the "),
						createVNode("code", null, "mcp"),
						createTextVNode(" and "),
						createVNode("code", null, "external"),
						createTextVNode(" blocks below are drawn from it.")
					])]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Say where the server comes from",
					id: "server"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("Add "),
							createVNode("code", null, "mcp"),
							createTextVNode(" to "),
							createVNode("code", null, "chart.json"),
							createTextVNode(", one entry per server:")
						]),
						createVNode("div", {
							class: "alta-code is-file fold-m",
							"data-lines": "31"
						}, [
							createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "issue-scout/chart.json: mcp")]),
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
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"github\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"title\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "      \"en\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"GitHub issues and pull requests\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "      \"fr\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Les tickets et pull requests de GitHub\"")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    },")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"from\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "      \"npm\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"@modelcontextprotocol/server-github\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "      \"version\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"2025.4.8\"")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    },")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"env\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"GITHUB_PERSONAL_ACCESS_TOKEN\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"secret:token\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"secrets\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "      \"token\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "        \"label\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "          \"en\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"A GitHub token that can read issues\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "          \"fr\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Un jeton GitHub qui peut lire les tickets\"")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "        },")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "        \"hint\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "          \"en\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"github.com, Settings, Developer settings, fine-grained token with read access to issues.\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "          \"fr\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"github.com, Settings, Developer settings, jeton à portée fine avec la lecture des tickets.\"")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "        }")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      }")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    },")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"tools\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "      \"list_issues\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ",")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "      \"get_issue\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ",")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "      \"search_issues\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ",")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "      \"get_issue_comments\"")]),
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
							}, [createVNode("span", { class: "en" }, "Show all 31 lines"), createVNode("span", { class: "fr" }, "Afficher les 31 lignes")])
						]),
						createVNode("p", { class: "example-source" }, [createVNode("a", { href: "https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/issue-scout/chart.json" }, "examples/chart-agent/issue-scout/chart.json#/mcp")]),
						createVNode("p", null, [createVNode("code", null, "from"), createTextVNode(" is one of:")]),
						createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [createVNode("th", null, [createVNode("code", null, "from")]), createVNode("th", null, "What the runtime does")])]), createVNode("tbody", null, [
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "{ \"npm\": \"<package>\", \"version\": \"1.2.3\" }")]), createVNode("td", null, [
								createTextVNode("starts "),
								createVNode("code", null, "npx -y <package>@1.2.3"),
								createTextVNode(" on the machine")
							])]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "{ \"pypi\": \"<project>\", \"version\": \"1.2.3\" }")]), createVNode("td", null, [
								createTextVNode("starts "),
								createVNode("code", null, "uvx <project>==1.2.3"),
								createTextVNode(" on the machine")
							])]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "{ \"url\": \"https://…\" }")]), createVNode("td", null, [
								createTextVNode("connects to that online server ("),
								createVNode("code", null, "\"transport\": \"sse\""),
								createTextVNode(" for an older one)")
							])])
						])]),
						createVNode("p", null, [
							createTextVNode("The version is exact: never a range, never "),
							createVNode("code", null, "latest"),
							createTextVNode(" ("),
							createVNode(_component_ErrorRef, { id: "chart.mcp" }),
							createTextVNode("). A chart never ships the server's code and never names a program to run. "),
							createVNode("code", null, "tools"),
							createTextVNode(" lists what the server gives: once written, an agent may name only those.")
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, " issue-scout")
							])])])
						])]),
						createVNode("p", null, [
							createTextVNode("The first line starts with "),
							createVNode("code", null, "FAIL"),
							createTextVNode(": "),
							createVNode(_component_ErrorRef, { id: "external.undeclared" }),
							createTextVNode(" on "),
							createVNode("code", null, "mcp.github.from"),
							createTextVNode(". Downloading the package is a network use at install, and no service covers it yet.")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Declare what reaches the network",
					id: "network"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("Add "),
							createVNode("code", null, "external"),
							createTextVNode(", with one service per network use: the registry the package comes from, at install, and the API the server calls, at run time, with the account it needs and what leaves the machine.")
						]),
						createVNode("div", {
							class: "alta-code is-file fold-m",
							"data-lines": "26"
						}, [
							createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "issue-scout/chart.json: external")]),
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
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"services\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "      \"id\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"npm\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "      \"name\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"npm\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "      \"purpose\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "        \"en\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Downloads the GitHub MCP server once, at its pinned version.\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "        \"fr\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Télécharge le serveur MCP de GitHub une fois, à sa version épinglée.\"")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      },")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "      \"hosts\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"registry.npmjs.org\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "],")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "      \"phase\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"install\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "]")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    },")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "      \"id\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"github\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "      \"name\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"GitHub\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "      \"purpose\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "        \"en\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"The MCP server reads the issues of the repositories the Scout is asked about.\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "        \"fr\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Le serveur MCP lit les tickets des dépôts sur lesquels l'Éclaireur est interrogé.\"")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      },")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "      \"hosts\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"api.github.com\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "],")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "      \"phase\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"run\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "],")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "      \"account\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"free\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "      \"data\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"identifiers\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "]")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    }")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  ]")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "}")])
								])])
							]),
							createVNode("button", {
								class: "alta-code-unfold",
								type: "button",
								"aria-expanded": "false",
								onclick: "this.parentElement.classList.remove('fold-d','fold-m');this.setAttribute('aria-expanded','true')"
							}, [createVNode("span", { class: "en" }, "Show all 26 lines"), createVNode("span", { class: "fr" }, "Afficher les 26 lignes")])
						]),
						createVNode("p", { class: "example-source" }, [createVNode("a", { href: "https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/issue-scout/chart.json" }, "examples/chart-agent/issue-scout/chart.json#/external")]),
						createVNode("p", null, [
							createTextVNode("The agent does not work without GitHub: change "),
							createVNode("code", null, "\"locality\""),
							createTextVNode(" from "),
							createVNode("code", null, "\"local-first\""),
							createTextVNode(" to "),
							createVNode("code", null, "\"cloud\""),
							createTextVNode(". Then check again:")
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, " issue-scout")
							])])])
						])]),
						createVNode("p", null, [
							createTextVNode("The first line starts with "),
							createVNode("code", null, "ok"),
							createTextVNode(" and the last one counts "),
							createVNode("code", null, "0 errors"),
							createTextVNode(". With "),
							createVNode("code", null, "local-first"),
							createTextVNode(" left in place, lint answers "),
							createVNode(_component_ErrorRef, { id: "chart.locality-first" }),
							createTextVNode(": a service is required at run time.")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Allow its tools to the agent",
					id: "tools"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("In the agent's "),
							createVNode("code", null, "permissions.tools"),
							createTextVNode(", replace the "),
							createVNode("code", null, "allow"),
							createTextVNode(" list with the server's tools the agent may call. Leave "),
							createVNode("code", null, "deny"),
							createTextVNode(" as it is:")
						]),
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
							}, [createVNode("code", null, [createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"allow\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"mcp.github.list_issues\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"mcp.github.get_issue\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, "]")
							])])])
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, " issue-scout")
							])])])
						])]),
						createVNode("p", null, [
							createTextVNode("Still "),
							createVNode("code", null, "ok"),
							createTextVNode(". A tool the server does not list in "),
							createVNode("code", null, "tools"),
							createTextVNode(" is an error. A server that no "),
							createVNode("code", null, "mcp"),
							createTextVNode(" declares is a warning: the owner would have to register it by hand ("),
							createVNode(_component_ErrorRef, { id: "chart.mcp-tool" }),
							createTextVNode(").")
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, " issue-scout")
							])])])
						])]),
						createVNode("p", null, "Nothing is installed. Four sections of the plan show the server:"),
						createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [createVNode("th", null, "Section"), createVNode("th", null, "What to look at")])]), createVNode("tbody", null, [
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "risk:")]), createVNode("td", null, [
								createVNode("code", null, "Risk: high"),
								createTextVNode(": a server from a package registry runs its code on the machine. An online server counts as "),
								createVNode("code", null, "medium")
							])]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "network:")]), createVNode("td", null, [
								createVNode("code", null, "npm"),
								createTextVNode(", with the words "),
								createVNode("code", null, "Only to install."),
								createTextVNode(", and "),
								createVNode("code", null, "GitHub"),
								createTextVNode(", with what leaves the machine")
							])]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "parts:")]), createVNode("td", null, [
								createTextVNode("the generated part "),
								createVNode("code", null, "mcp-github"),
								createTextVNode(", which runs "),
								createVNode("code", null, "mcp.add"),
								createTextVNode(" before "),
								createVNode("code", null, "agent"),
								createTextVNode(" and is undone by "),
								createVNode("code", null, "mcp.remove")
							])]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "proofs:")]), createVNode("td", null, [createVNode("code", null, "mcp"), createTextVNode(", listed first")])])
						])]),
						createVNode("p", null, [
							createTextVNode("The part runs "),
							createVNode("code", null, "mcp.add"),
							createTextVNode(", whose capability is "),
							createVNode("code", null, "install"),
							createTextVNode(": the skeleton already lists it. After the install, the server is read again every hour, and a failure offers its step again.")
						]),
						createVNode("p", null, [
							createVNode("code", null, "alta template issue-scout --consent"),
							createTextVNode(" prints the text of the consent step. It counts "),
							createVNode("code", null, "1 MCP server"),
							createTextVNode(" and has one line per server, with where it runs, where it comes from and what it asks for.")
						])
					]),
					_: 1
				})
			];
		}),
		_: 1
	}, _parent));
	_push(`<h2 id="secrets" tabindex="-1">The key is asked, never written <a class="header-anchor" href="#secrets" aria-label="Permalink to “The key is asked, never written”">​</a></h2><p>A key or a token is a <strong>secret</strong> of the server. Write <code>&quot;secret:&lt;id&gt;&quot;</code> as the whole value of a variable (<code>env</code>) or of a header (<code>headers</code>; <code>&quot;Bearer secret:&lt;id&gt;&quot;</code> works too), and declare it in <code>secrets</code> with the words the owner reads. For an online server:</p><div class="alta-code is-file" data-lines="5"><div class="alta-code-head"><span class="alta-code-label">chart.json: mcp, an online server</span></div><div class="language-json" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#9ECBFF;">&quot;linear&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;from&quot;</span><span style="color:#E1E4E8;">: { </span><span style="color:#79B8FF;">&quot;url&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;https://mcp.linear.app/mcp&quot;</span><span style="color:#E1E4E8;"> },</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;headers&quot;</span><span style="color:#E1E4E8;">: { </span><span style="color:#79B8FF;">&quot;Authorization&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Bearer secret:key&quot;</span><span style="color:#E1E4E8;"> },</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;secrets&quot;</span><span style="color:#E1E4E8;">: { </span><span style="color:#79B8FF;">&quot;key&quot;</span><span style="color:#E1E4E8;">: { </span><span style="color:#79B8FF;">&quot;label&quot;</span><span style="color:#E1E4E8;">: { </span><span style="color:#79B8FF;">&quot;en&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;A Linear API key&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#79B8FF;">&quot;fr&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Une clé d&#39;API Linear&quot;</span><span style="color:#E1E4E8;"> } } }</span></span>
<span class="line"><span style="color:#E1E4E8;">}</span></span></code></pre></div></div><p>At install, the server&#39;s step asks for the secret in a password field. It goes to the owner&#39;s own server, then to the runtime&#39;s own secret store: never into the chart, a value, the runtime&#39;s config or a log. The removal takes away the secrets the chart&#39;s server wrote.</p><p>A value the owner chooses that is not secret (a team, a region) is a value of the chart, written <code>&quot;\$&lt;value&gt;&quot;</code>. An online server takes <code>headers</code>, not <code>env</code>, and its host is a service of the phase <code>run</code>.</p><h2 id="if-alta-lint-refuses-the-chart" tabindex="-1">If alta lint refuses the chart <a class="header-anchor" href="#if-alta-lint-refuses-the-chart" aria-label="Permalink to “If alta lint refuses the chart”">​</a></h2><p><code>alta lint issue-scout --json</code> gives the validator&#39;s full message for each problem, with the hosts to declare.</p><table tabindex="0"><thead><tr><th>Rule</th><th>What it found</th><th>Fix</th></tr></thead><tbody><tr><td>`);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "external.undeclared" }, null, _parent));
	_push(`</td><td>a package to download or an online server, and no service for it</td><td>a service with <code>registry.npmjs.org</code> (npm) or <code>pypi.org</code> and <code>files.pythonhosted.org</code> (PyPI) in the phase <code>install</code>; the server&#39;s host in the phase <code>run</code></td></tr><tr><td>`);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.locality-first" }, null, _parent));
	_push(`</td><td><code>local-first</code>, and a service is required at run time</td><td><code>&quot;locality&quot;: &quot;cloud&quot;</code>, or <code>&quot;required&quot;: false</code> on the service</td></tr><tr><td>`);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.mcp" }, null, _parent));
	_push(`</td><td>a version that is not exact, or an address that is not <code>https</code></td><td>pin the version; write an <code>https</code> address</td></tr><tr><td>`);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.mcp-secret" }, null, _parent));
	_push(`</td><td>a key written in the chart, a <code>secret:&lt;id&gt;</code> that <code>secrets</code> does not declare, or a secret never used</td><td>declare it in <code>secrets</code> and write <code>&quot;secret:&lt;id&gt;&quot;</code> where it goes</td></tr><tr><td>`);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.mcp-tool" }, null, _parent));
	_push(`</td><td>an agent names a tool the server does not list</td><td>add it to the server&#39;s <code>tools</code>, or remove it from <code>allow</code></td></tr><tr><td>`);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.capabilities" }, null, _parent));
	_push(`</td><td><code>capabilities</code> does not list <code>install</code></td><td>add <code>install</code></td></tr></tbody></table>`);
	_push(ssrRenderComponent(_component_NextSteps, { items: [
		{
			title: "Make a connector chart",
			text: "A module that connects a tool or an account to the agents.",
			link: "/charts/guides/connector",
			kind: "guide"
		},
		{
			title: "Declare online services",
			text: "Locality, online services, accounts, what leaves the machine.",
			link: "/charts/guides/declare-services",
			kind: "guide"
		},
		{
			title: "alta.chart/0.1, MCP servers",
			text: "The field mcp, its rules, the secrets, the removal.",
			link: "/reference/advanced/specs/alta-chart-0.1",
			kind: "reference"
		}
	] }, null, _parent));
	_push(`</div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("charts/guides/mcp-servers.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var mcp_servers_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, mcp_servers_default as default };
