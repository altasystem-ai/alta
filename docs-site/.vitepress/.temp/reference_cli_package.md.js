import { createTextVNode, createVNode, resolveComponent, useSSRContext, withCtx } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/reference/cli/package.md
var __pageData = JSON.parse("{\"title\":\"alta package\",\"description\":\"alta package: lints, then writes a deterministic archive; prints its sha256 and the tree digest (source.sha256).\",\"frontmatter\":{\"title\":\"alta package\",\"type\":\"reference\",\"split\":true,\"aside\":false,\"outline\":[2,2],\"description\":\"alta package: lints, then writes a deterministic archive; prints its sha256 and the tree digest (source.sha256).\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/reference/cli/package.md\"}]]},\"headers\":[],\"relativePath\":\"reference/cli/package.md\",\"filePath\":\"reference/cli/package.md\"}");
var _sfc_main = { name: "reference/cli/package.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_ToolTabs = resolveComponent("ToolTabs");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="alta-package" tabindex="-1"><code>alta package</code> <a class="header-anchor" href="#alta-package" aria-label="Permalink to “alta package”">​</a></h1><p>Lints, then writes a deterministic archive; prints its sha256 and the tree digest (source.sha256).</p><div class="alta-api"><div class="alta-api-text"><h2 id="usage" tabindex="-1">Usage <a class="header-anchor" href="#usage" aria-label="Permalink to “Usage”">​</a></h2><div class="alta-usage"><div class="language-text" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span>alta package &lt;dir&gt; [--out &lt;file.alta.tar&gt;] [--public] [--json]</span></span></code></pre></div></div><h2 id="arguments" tabindex="-1">Arguments <a class="header-anchor" href="#arguments" aria-label="Permalink to “Arguments”">​</a></h2><div class="alta-params"><table tabindex="0"><thead><tr><th>Name</th><th></th><th>Description</th></tr></thead><tbody><tr><td><code>dir</code></td><td><strong>required</strong></td><td>The folder to package.</td></tr></tbody></table></div><h2 id="options" tabindex="-1">Options <a class="header-anchor" href="#options" aria-label="Permalink to “Options”">​</a></h2><div class="alta-params"><table tabindex="0"><thead><tr><th>Name</th><th>Type</th><th>Default</th><th>Description</th></tr></thead><tbody><tr><td><code>--out</code></td><td><em>string</em></td><td><em>Default: <code>&lt;dir&gt;.alta.tar</code></em></td><td>Where to write the archive.</td></tr><tr><td><code>--public</code></td><td><em>flag</em></td><td></td><td>The archive is for a public repository: refused unless the chart says &quot;privacy&quot;: &quot;shareable&quot;.</td></tr><tr><td><code>--json</code></td><td><em>flag</em></td><td></td><td>Print the result (alta.pack/1) as JSON.</td></tr></tbody></table></div><h2 id="exit-codes" tabindex="-1">Exit codes <a class="header-anchor" href="#exit-codes" aria-label="Permalink to “Exit codes”">​</a></h2><div class="alta-params is-compact"><table tabindex="0"><thead><tr><th>Name</th><th>Description</th></tr></thead><tbody><tr><td><code>0</code></td><td>ok</td></tr><tr><td><code>1</code></td><td>problems found</td></tr><tr><td><code>2</code></td><td>bad usage</td></tr><tr><td><code>3</code></td><td>not in this version</td></tr></tbody></table></div></div><div class="alta-api-code"><h2 id="examples" tabindex="-1">Examples <a class="header-anchor" href="#examples" aria-label="Permalink to “Examples”">​</a></h2>`);
	_push(ssrRenderComponent(_component_ToolTabs, null, {
		cli: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<p class="alta-api-caption"${_scopeId}>Package a chart</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> package</span><span style="color:#9ECBFF;"${_scopeId}> my-agent</span></span></code></pre></div></div><div class="alta-code is-output" data-lines="9"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>packaged 4 files into my-agent.alta.tar (7168 bytes)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  archive sha256: d55b4ce7e299554895fcff23df1f7ef07c53962cc7496ddfea9714f66b760b4d</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  tree digest (the source.sha256 of a chart): 5af8c0443e0762e28c793ff63e3905b3b9475c7b77ba5cd89a562b21e4bec1df</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  source block (the commit and the address come from \`alta publish\`):</span></span>
<span class="line"${_scopeId}><span${_scopeId}>    {</span></span>
<span class="line"${_scopeId}><span${_scopeId}>      &quot;git&quot;: &quot;https://&lt;your repository&gt;&quot;,</span></span>
<span class="line"${_scopeId}><span${_scopeId}>      &quot;commit&quot;: &quot;&lt;full commit of the push&gt;&quot;,</span></span>
<span class="line"${_scopeId}><span${_scopeId}>      &quot;sha256&quot;: &quot;5af8c0443e0762e28c793ff63e3905b3b9475c7b77ba5cd89a562b21e4bec1df&quot;</span></span>
<span class="line"${_scopeId}><span${_scopeId}>    }</span></span></code></pre></div></div><p class="alta-api-caption"${_scopeId}>For a public repository (a shareable chart only)</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> package</span><span style="color:#9ECBFF;"${_scopeId}> my-agent</span><span style="color:#79B8FF;"${_scopeId}> --public</span></span></code></pre></div></div><div class="alta-code is-file" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output · exit 1</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>not packaged: this chart is personal (privacy: &quot;personal&quot;); set &quot;privacy&quot;: &quot;shareable&quot; in chart.json to package it for a public repository — see https://docs.altasystem.ai/charts/guides/share</span></span></code></pre></div></div>`);
			else return [
				createVNode("p", { class: "alta-api-caption" }, "Package a chart"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " package"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " my-agent")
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
						createVNode("span", { class: "line" }, [createVNode("span", null, "packaged 4 files into my-agent.alta.tar (7168 bytes)")]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [createVNode("span", null, "  archive sha256: d55b4ce7e299554895fcff23df1f7ef07c53962cc7496ddfea9714f66b760b4d")]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [createVNode("span", null, "  tree digest (the source.sha256 of a chart): 5af8c0443e0762e28c793ff63e3905b3b9475c7b77ba5cd89a562b21e4bec1df")]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [createVNode("span", null, "  source block (the commit and the address come from `alta publish`):")]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [createVNode("span", null, "    {")]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [createVNode("span", null, "      \"git\": \"https://<your repository>\",")]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [createVNode("span", null, "      \"commit\": \"<full commit of the push>\",")]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [createVNode("span", null, "      \"sha256\": \"5af8c0443e0762e28c793ff63e3905b3b9475c7b77ba5cd89a562b21e4bec1df\"")]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [createVNode("span", null, "    }")])
					])])
				])]),
				createVNode("p", { class: "alta-api-caption" }, "For a public repository (a shareable chart only)"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " package"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " my-agent"),
						createVNode("span", { style: { "color": "#79B8FF" } }, " --public")
					])])])
				])]),
				createVNode("div", {
					class: "alta-code is-file",
					"data-lines": "1"
				}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "Output · exit 1")]), createVNode("div", {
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
					}, [createVNode("code", null, [createVNode("span", { class: "line" }, [createVNode("span", null, "not packaged: this chart is personal (privacy: \"personal\"); set \"privacy\": \"shareable\" in chart.json to package it for a public repository — see https://docs.altasystem.ai/charts/guides/share")])])])
				])])
			];
		}),
		json: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<p class="alta-api-caption"${_scopeId}>JSON, to fill a chart&#39;s source</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> package</span><span style="color:#9ECBFF;"${_scopeId}> my-agent</span><span style="color:#79B8FF;"${_scopeId}> --json</span></span></code></pre></div></div><div class="alta-code is-output fold-m" data-lines="34"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>{</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;schema&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;alta.pack/1&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;archive&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;my-agent.alta.tar&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;bytes&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#79B8FF;"${_scopeId}>7168</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;sha256&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;d55b4ce7e299554895fcff23df1f7ef07c53962cc7496ddfea9714f66b760b4d&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;tree&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;5af8c0443e0762e28c793ff63e3905b3b9475c7b77ba5cd89a562b21e4bec1df&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;files&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;path&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;README.md&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;size&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#79B8FF;"${_scopeId}>184</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;sha256&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;310cd55acbf3cd9c8a5a150ae89288d3fdcf0932e3f11dc7aa105c154e4b4370&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    },</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;path&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;agents/my-agent/AGENTS.md&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;size&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#79B8FF;"${_scopeId}>96</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;sha256&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;fd3bd50964a08bf8bb9e3ff9cb32446c2baf2293b66c67ee0080fa48cf5bc450&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    },</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;path&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;agents/my-agent/SOUL.md&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;size&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#79B8FF;"${_scopeId}>134</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;sha256&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;9dec2143f83387f464e0a8f797cb44ec00e0de5a3661a32f92fe9c88ecf9b518&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    },</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;path&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;chart.json&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;size&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#79B8FF;"${_scopeId}>2074</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;sha256&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;63cc1b684db28aed4282c14d7fdee4b468f8d607a5dd05697bcc56cc3018a12b&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  ],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;source&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;git&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;https://&lt;your repository&gt;&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;commit&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;&lt;full commit of the push&gt;&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;sha256&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;5af8c0443e0762e28c793ff63e3905b3b9475c7b77ba5cd89a562b21e4bec1df&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>}</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"${_scopeId}><span class="en"${_scopeId}>Show all 34 lines</span><span class="fr"${_scopeId}>Afficher les 34 lignes</span></button></div>`);
			else return [
				createVNode("p", { class: "alta-api-caption" }, "JSON, to fill a chart's source"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " package"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " my-agent"),
						createVNode("span", { style: { "color": "#79B8FF" } }, " --json")
					])])])
				])]),
				createVNode("div", {
					class: "alta-code is-output fold-m",
					"data-lines": "34"
				}, [
					createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "Output")]),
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
								createVNode("span", { style: { "color": "#79B8FF" } }, "  \"schema\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"alta.pack/1\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "  \"archive\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"my-agent.alta.tar\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "  \"bytes\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#79B8FF" } }, "7168"),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "  \"sha256\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"d55b4ce7e299554895fcff23df1f7ef07c53962cc7496ddfea9714f66b760b4d\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "  \"tree\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"5af8c0443e0762e28c793ff63e3905b3b9475c7b77ba5cd89a562b21e4bec1df\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"files\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    {")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "      \"path\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"README.md\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "      \"size\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#79B8FF" } }, "184"),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "      \"sha256\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"310cd55acbf3cd9c8a5a150ae89288d3fdcf0932e3f11dc7aa105c154e4b4370\"")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    },")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    {")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "      \"path\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"agents/my-agent/AGENTS.md\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "      \"size\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#79B8FF" } }, "96"),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "      \"sha256\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"fd3bd50964a08bf8bb9e3ff9cb32446c2baf2293b66c67ee0080fa48cf5bc450\"")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    },")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    {")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "      \"path\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"agents/my-agent/SOUL.md\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "      \"size\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#79B8FF" } }, "134"),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "      \"sha256\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"9dec2143f83387f464e0a8f797cb44ec00e0de5a3661a32f92fe9c88ecf9b518\"")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    },")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    {")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "      \"path\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"chart.json\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "      \"size\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#79B8FF" } }, "2074"),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "      \"sha256\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"63cc1b684db28aed4282c14d7fdee4b468f8d607a5dd05697bcc56cc3018a12b\"")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    }")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  ],")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"source\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "    \"git\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"https://<your repository>\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "    \"commit\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"<full commit of the push>\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "    \"sha256\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"5af8c0443e0762e28c793ff63e3905b3b9475c7b77ba5cd89a562b21e4bec1df\"")
							]),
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
					}, [createVNode("span", { class: "en" }, "Show all 34 lines"), createVNode("span", { class: "fr" }, "Afficher les 34 lignes")])
				])
			];
		}),
		sdk: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<p class="alta-api-caption"${_scopeId}>The same from TypeScript, with <code${_scopeId}>pack</code> from <code${_scopeId}>@altasystem/sdk</code>; run it with <code${_scopeId}>node example.mjs</code>.</p><div class="alta-code is-file" data-lines="12"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>example.mjs</span></div><div class="language-js" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>js</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#818e99;"${_scopeId}>// Pack files into a deterministic archive: the same files always give the same digests.</span></span>
<span class="line"${_scopeId}><span style="color:#F97583;"${_scopeId}>import</span><span style="color:#E1E4E8;"${_scopeId}> { pack, treeDigest } </span><span style="color:#F97583;"${_scopeId}>from</span><span style="color:#9ECBFF;"${_scopeId}> &quot;@altasystem/sdk&quot;</span><span style="color:#E1E4E8;"${_scopeId}>;</span></span>
<span class="line"${_scopeId}></span>
<span class="line"${_scopeId}><span style="color:#F97583;"${_scopeId}>const</span><span style="color:#79B8FF;"${_scopeId}> files</span><span style="color:#F97583;"${_scopeId}> =</span><span style="color:#E1E4E8;"${_scopeId}> [</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  { path: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;chart.json&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, bytes: </span><span style="color:#F97583;"${_scopeId}>new</span><span style="color:#B392F0;"${_scopeId}> TextEncoder</span><span style="color:#E1E4E8;"${_scopeId}>().</span><span style="color:#B392F0;"${_scopeId}>encode</span><span style="color:#E1E4E8;"${_scopeId}>(</span><span style="color:#9ECBFF;"${_scopeId}>&#39;{ &quot;schema&quot;: &quot;alta.chart/0.1&quot; }</span><span style="color:#79B8FF;"${_scopeId}>\\n</span><span style="color:#9ECBFF;"${_scopeId}>&#39;</span><span style="color:#E1E4E8;"${_scopeId}>) },</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  { path: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;README.md&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, bytes: </span><span style="color:#F97583;"${_scopeId}>new</span><span style="color:#B392F0;"${_scopeId}> TextEncoder</span><span style="color:#E1E4E8;"${_scopeId}>().</span><span style="color:#B392F0;"${_scopeId}>encode</span><span style="color:#E1E4E8;"${_scopeId}>(</span><span style="color:#9ECBFF;"${_scopeId}>&quot;# My chart</span><span style="color:#79B8FF;"${_scopeId}>\\n</span><span style="color:#9ECBFF;"${_scopeId}>&quot;</span><span style="color:#E1E4E8;"${_scopeId}>) },</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>];</span></span>
<span class="line"${_scopeId}></span>
<span class="line"${_scopeId}><span style="color:#F97583;"${_scopeId}>const</span><span style="color:#79B8FF;"${_scopeId}> packed</span><span style="color:#F97583;"${_scopeId}> =</span><span style="color:#B392F0;"${_scopeId}> pack</span><span style="color:#E1E4E8;"${_scopeId}>(files);</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>console.</span><span style="color:#B392F0;"${_scopeId}>log</span><span style="color:#E1E4E8;"${_scopeId}>(packed.files.</span><span style="color:#B392F0;"${_scopeId}>map</span><span style="color:#E1E4E8;"${_scopeId}>(</span><span style="color:#FFAB70;"${_scopeId}>f</span><span style="color:#F97583;"${_scopeId}> =&gt;</span><span style="color:#E1E4E8;"${_scopeId}> f.path).</span><span style="color:#B392F0;"${_scopeId}>join</span><span style="color:#E1E4E8;"${_scopeId}>(</span><span style="color:#9ECBFF;"${_scopeId}>&quot;, &quot;</span><span style="color:#E1E4E8;"${_scopeId}>));</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>console.</span><span style="color:#B392F0;"${_scopeId}>log</span><span style="color:#E1E4E8;"${_scopeId}>(</span><span style="color:#9ECBFF;"${_scopeId}>&quot;tree:&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, packed.tree </span><span style="color:#F97583;"${_scopeId}>===</span><span style="color:#B392F0;"${_scopeId}> treeDigest</span><span style="color:#E1E4E8;"${_scopeId}>(files));</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>console.</span><span style="color:#B392F0;"${_scopeId}>log</span><span style="color:#E1E4E8;"${_scopeId}>(</span><span style="color:#9ECBFF;"${_scopeId}>&quot;same archive twice:&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#B392F0;"${_scopeId}>pack</span><span style="color:#E1E4E8;"${_scopeId}>(files).sha256 </span><span style="color:#F97583;"${_scopeId}>===</span><span style="color:#E1E4E8;"${_scopeId}> packed.sha256);</span></span></code></pre></div></div><p class="example-source"${_scopeId}><a href="https://github.com/altasystem-ai/alta/blob/main/examples/sdk/pack.mjs"${_scopeId}>examples/sdk/pack.mjs</a></p><div class="alta-code is-output" data-lines="3"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>README.md, chart.json</span></span>
<span class="line"${_scopeId}><span${_scopeId}>tree: true</span></span>
<span class="line"${_scopeId}><span${_scopeId}>same archive twice: true</span></span></code></pre></div></div>`);
			else return [
				createVNode("p", { class: "alta-api-caption" }, [
					createTextVNode("The same from TypeScript, with "),
					createVNode("code", null, "pack"),
					createTextVNode(" from "),
					createVNode("code", null, "@altasystem/sdk"),
					createTextVNode("; run it with "),
					createVNode("code", null, "node example.mjs"),
					createTextVNode(".")
				]),
				createVNode("div", {
					class: "alta-code is-file",
					"data-lines": "12"
				}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "example.mjs")]), createVNode("div", {
					class: "language-js",
					dir: "ltr"
				}, [
					createVNode("button", {
						title: "Copy code",
						"data-copied": "Copied",
						class: "copy"
					}),
					createVNode("span", { class: "lang" }, "js"),
					createVNode("pre", {
						class: "shiki github-dark",
						style: {
							"background-color": "#24292e",
							"color": "#e1e4e8"
						},
						tabindex: "0",
						dir: "ltr"
					}, [createVNode("code", null, [
						createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#818e99" } }, "// Pack files into a deterministic archive: the same files always give the same digests.")]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [
							createVNode("span", { style: { "color": "#F97583" } }, "import"),
							createVNode("span", { style: { "color": "#E1E4E8" } }, " { pack, treeDigest } "),
							createVNode("span", { style: { "color": "#F97583" } }, "from"),
							createVNode("span", { style: { "color": "#9ECBFF" } }, " \"@altasystem/sdk\""),
							createVNode("span", { style: { "color": "#E1E4E8" } }, ";")
						]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [
							createVNode("span", { style: { "color": "#F97583" } }, "const"),
							createVNode("span", { style: { "color": "#79B8FF" } }, " files"),
							createVNode("span", { style: { "color": "#F97583" } }, " ="),
							createVNode("span", { style: { "color": "#E1E4E8" } }, " [")
						]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [
							createVNode("span", { style: { "color": "#E1E4E8" } }, "  { path: "),
							createVNode("span", { style: { "color": "#9ECBFF" } }, "\"chart.json\""),
							createVNode("span", { style: { "color": "#E1E4E8" } }, ", bytes: "),
							createVNode("span", { style: { "color": "#F97583" } }, "new"),
							createVNode("span", { style: { "color": "#B392F0" } }, " TextEncoder"),
							createVNode("span", { style: { "color": "#E1E4E8" } }, "()."),
							createVNode("span", { style: { "color": "#B392F0" } }, "encode"),
							createVNode("span", { style: { "color": "#E1E4E8" } }, "("),
							createVNode("span", { style: { "color": "#9ECBFF" } }, "'{ \"schema\": \"alta.chart/0.1\" }"),
							createVNode("span", { style: { "color": "#79B8FF" } }, "\\n"),
							createVNode("span", { style: { "color": "#9ECBFF" } }, "'"),
							createVNode("span", { style: { "color": "#E1E4E8" } }, ") },")
						]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [
							createVNode("span", { style: { "color": "#E1E4E8" } }, "  { path: "),
							createVNode("span", { style: { "color": "#9ECBFF" } }, "\"README.md\""),
							createVNode("span", { style: { "color": "#E1E4E8" } }, ", bytes: "),
							createVNode("span", { style: { "color": "#F97583" } }, "new"),
							createVNode("span", { style: { "color": "#B392F0" } }, " TextEncoder"),
							createVNode("span", { style: { "color": "#E1E4E8" } }, "()."),
							createVNode("span", { style: { "color": "#B392F0" } }, "encode"),
							createVNode("span", { style: { "color": "#E1E4E8" } }, "("),
							createVNode("span", { style: { "color": "#9ECBFF" } }, "\"# My chart"),
							createVNode("span", { style: { "color": "#79B8FF" } }, "\\n"),
							createVNode("span", { style: { "color": "#9ECBFF" } }, "\""),
							createVNode("span", { style: { "color": "#E1E4E8" } }, ") },")
						]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "];")]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [
							createVNode("span", { style: { "color": "#F97583" } }, "const"),
							createVNode("span", { style: { "color": "#79B8FF" } }, " packed"),
							createVNode("span", { style: { "color": "#F97583" } }, " ="),
							createVNode("span", { style: { "color": "#B392F0" } }, " pack"),
							createVNode("span", { style: { "color": "#E1E4E8" } }, "(files);")
						]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [
							createVNode("span", { style: { "color": "#E1E4E8" } }, "console."),
							createVNode("span", { style: { "color": "#B392F0" } }, "log"),
							createVNode("span", { style: { "color": "#E1E4E8" } }, "(packed.files."),
							createVNode("span", { style: { "color": "#B392F0" } }, "map"),
							createVNode("span", { style: { "color": "#E1E4E8" } }, "("),
							createVNode("span", { style: { "color": "#FFAB70" } }, "f"),
							createVNode("span", { style: { "color": "#F97583" } }, " =>"),
							createVNode("span", { style: { "color": "#E1E4E8" } }, " f.path)."),
							createVNode("span", { style: { "color": "#B392F0" } }, "join"),
							createVNode("span", { style: { "color": "#E1E4E8" } }, "("),
							createVNode("span", { style: { "color": "#9ECBFF" } }, "\", \""),
							createVNode("span", { style: { "color": "#E1E4E8" } }, "));")
						]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [
							createVNode("span", { style: { "color": "#E1E4E8" } }, "console."),
							createVNode("span", { style: { "color": "#B392F0" } }, "log"),
							createVNode("span", { style: { "color": "#E1E4E8" } }, "("),
							createVNode("span", { style: { "color": "#9ECBFF" } }, "\"tree:\""),
							createVNode("span", { style: { "color": "#E1E4E8" } }, ", packed.tree "),
							createVNode("span", { style: { "color": "#F97583" } }, "==="),
							createVNode("span", { style: { "color": "#B392F0" } }, " treeDigest"),
							createVNode("span", { style: { "color": "#E1E4E8" } }, "(files));")
						]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [
							createVNode("span", { style: { "color": "#E1E4E8" } }, "console."),
							createVNode("span", { style: { "color": "#B392F0" } }, "log"),
							createVNode("span", { style: { "color": "#E1E4E8" } }, "("),
							createVNode("span", { style: { "color": "#9ECBFF" } }, "\"same archive twice:\""),
							createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
							createVNode("span", { style: { "color": "#B392F0" } }, "pack"),
							createVNode("span", { style: { "color": "#E1E4E8" } }, "(files).sha256 "),
							createVNode("span", { style: { "color": "#F97583" } }, "==="),
							createVNode("span", { style: { "color": "#E1E4E8" } }, " packed.sha256);")
						])
					])])
				])]),
				createVNode("p", { class: "example-source" }, [createVNode("a", { href: "https://github.com/altasystem-ai/alta/blob/main/examples/sdk/pack.mjs" }, "examples/sdk/pack.mjs")]),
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
						createVNode("span", { class: "line" }, [createVNode("span", null, "README.md, chart.json")]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [createVNode("span", null, "tree: true")]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [createVNode("span", null, "same archive twice: true")])
					])])
				])])
			];
		}),
		_: 1
	}, _parent));
	_push(`</div></div><h2 id="see-also" tabindex="-1">See also <a class="header-anchor" href="#see-also" aria-label="Permalink to “See also”">​</a></h2><ul><li><a href="/marketplace/publish">Publish a chart</a></li><li><a href="/recipes/chart-digest">Compute a chart&#39;s digest</a></li><li><a href="/reference/sdk/pack"><code>pack</code> (SDK)</a></li></ul></div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("reference/cli/package.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var package_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, package_default as default };
