import { createTextVNode, createVNode, resolveComponent, useSSRContext, withCtx } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/reference/cli/lint.md
var __pageData = JSON.parse("{\"title\":\"alta lint\",\"description\":\"alta lint: validates every chart and content file (a chart folder, a .json with a 'schema', a folder an app recognises); exit 1 on a problem.\",\"frontmatter\":{\"title\":\"alta lint\",\"type\":\"reference\",\"split\":true,\"aside\":false,\"outline\":[2,2],\"description\":\"alta lint: validates every chart and content file (a chart folder, a .json with a 'schema', a folder an app recognises); exit 1 on a problem.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/reference/cli/lint.md\"}]]},\"headers\":[],\"relativePath\":\"reference/cli/lint.md\",\"filePath\":\"reference/cli/lint.md\"}");
var _sfc_main = { name: "reference/cli/lint.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_ToolTabs = resolveComponent("ToolTabs");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="alta-lint" tabindex="-1"><code>alta lint</code> <a class="header-anchor" href="#alta-lint" aria-label="Permalink to “alta lint”">​</a></h1><p>Validates every chart and content file (a chart folder, a .json with a &quot;schema&quot;, a folder an app recognises); exit 1 on a problem.</p><div class="alta-api"><div class="alta-api-text"><h2 id="usage" tabindex="-1">Usage <a class="header-anchor" href="#usage" aria-label="Permalink to “Usage”">​</a></h2><div class="alta-usage"><div class="language-text" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span>alta lint [path…] [--repo] [--json] [--strict]</span></span></code></pre></div></div><h2 id="arguments" tabindex="-1">Arguments <a class="header-anchor" href="#arguments" aria-label="Permalink to “Arguments”">​</a></h2><div class="alta-params"><table tabindex="0"><thead><tr><th>Name</th><th></th><th>Description</th></tr></thead><tbody><tr><td><code>path…</code></td><td><em>optional</em></td><td>Files or folders to lint; folders are searched for charts and content files.</td></tr></tbody></table></div><h2 id="options" tabindex="-1">Options <a class="header-anchor" href="#options" aria-label="Permalink to “Options”">​</a></h2><div class="alta-params"><table tabindex="0"><thead><tr><th>Name</th><th>Type</th><th>Default</th><th>Description</th></tr></thead><tbody><tr><td><code>--repo</code></td><td><em>flag</em></td><td></td><td>Lint all the content of the Alta OS repository.</td></tr><tr><td><code>--json</code></td><td><em>flag</em></td><td></td><td>Print the report as JSON (alta.check/1).</td></tr><tr><td><code>--strict</code></td><td><em>flag</em></td><td></td><td>Treat warnings as errors.</td></tr></tbody></table></div><h2 id="exit-codes" tabindex="-1">Exit codes <a class="header-anchor" href="#exit-codes" aria-label="Permalink to “Exit codes”">​</a></h2><div class="alta-params is-compact"><table tabindex="0"><thead><tr><th>Name</th><th>Description</th></tr></thead><tbody><tr><td><code>0</code></td><td>ok</td></tr><tr><td><code>1</code></td><td>problems found</td></tr><tr><td><code>2</code></td><td>bad usage</td></tr><tr><td><code>3</code></td><td>not in this version</td></tr></tbody></table></div></div><div class="alta-api-code"><h2 id="examples" tabindex="-1">Examples <a class="header-anchor" href="#examples" aria-label="Permalink to “Examples”">​</a></h2>`);
	_push(ssrRenderComponent(_component_ToolTabs, null, {
		cli: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<p class="alta-api-caption"${_scopeId}>Lint a chart</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> lint</span><span style="color:#9ECBFF;"${_scopeId}> my-agent</span></span></code></pre></div></div><div class="alta-code is-output" data-lines="6"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>ok   my-agent (chart)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])</span></span>
<span class="line"${_scopeId}><span${_scopeId}>     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]</span></span>
<span class="line"${_scopeId}><span${_scopeId}>       fix: Replace them with the commit git prints and the digest alta package prints.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder</span></span>
<span class="line"${_scopeId}><span${_scopeId}>1 checked, 0 errors, 1 warning</span></span></code></pre></div></div><p class="alta-api-caption"${_scopeId}>Warnings fail too</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> lint</span><span style="color:#9ECBFF;"${_scopeId}> my-agent</span><span style="color:#79B8FF;"${_scopeId}> --strict</span></span></code></pre></div></div><div class="alta-code is-file" data-lines="6"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output · exit 1</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>FAIL my-agent (chart)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])</span></span>
<span class="line"${_scopeId}><span${_scopeId}>     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]</span></span>
<span class="line"${_scopeId}><span${_scopeId}>       fix: Replace them with the commit git prints and the digest alta package prints.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder</span></span>
<span class="line"${_scopeId}><span${_scopeId}>1 checked, 0 errors, 1 warning</span></span></code></pre></div></div>`);
			else return [
				createVNode("p", { class: "alta-api-caption" }, "Lint a chart"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " my-agent")
					])])])
				])]),
				createVNode("div", {
					class: "alta-code is-output",
					"data-lines": "6"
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
						createVNode("span", { class: "line" }, [createVNode("span", null, "ok   my-agent (chart)")]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [createVNode("span", null, "     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])")]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [createVNode("span", null, "     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]")]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [createVNode("span", null, "       fix: Replace them with the commit git prints and the digest alta package prints.")]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [createVNode("span", null, "       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder")]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [createVNode("span", null, "1 checked, 0 errors, 1 warning")])
					])])
				])]),
				createVNode("p", { class: "alta-api-caption" }, "Warnings fail too"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " my-agent"),
						createVNode("span", { style: { "color": "#79B8FF" } }, " --strict")
					])])])
				])]),
				createVNode("div", {
					class: "alta-code is-file",
					"data-lines": "6"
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
					}, [createVNode("code", null, [
						createVNode("span", { class: "line" }, [createVNode("span", null, "FAIL my-agent (chart)")]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [createVNode("span", null, "     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])")]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [createVNode("span", null, "     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]")]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [createVNode("span", null, "       fix: Replace them with the commit git prints and the digest alta package prints.")]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [createVNode("span", null, "       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder")]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [createVNode("span", null, "1 checked, 0 errors, 1 warning")])
					])])
				])])
			];
		}),
		json: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<p class="alta-api-caption"${_scopeId}>JSON for a CI or an editor</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> lint</span><span style="color:#9ECBFF;"${_scopeId}> my-agent</span><span style="color:#79B8FF;"${_scopeId}> --json</span></span></code></pre></div></div><div class="alta-code is-output fold-m" data-lines="24"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>{</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;schema&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;alta.check/1&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;ok&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#79B8FF;"${_scopeId}>true</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;files&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;path&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;my-agent&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;kind&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;chart&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;ok&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#79B8FF;"${_scopeId}>true</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;problems&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;warnings&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>        {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>          &quot;level&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;warning&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>          &quot;message&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;source: the source is a placeholder (zeros): \`alta package\` prints the tree digest, git the commit (chart.source-placeholder)&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>          &quot;field&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;source&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>          &quot;rule&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;chart.source-placeholder&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>          &quot;guide&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;https://docs.altasystem.ai/reference/advanced/specs/alta-chart-0.1&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>          &quot;docs&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;https://docs.altasystem.ai/reference/errors#chart-source-placeholder&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>        }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      ],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;runsOn&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  ],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;skipped&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: []</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>}</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"${_scopeId}><span class="en"${_scopeId}>Show all 24 lines</span><span class="fr"${_scopeId}>Afficher les 24 lignes</span></button></div>`);
			else return [
				createVNode("p", { class: "alta-api-caption" }, "JSON for a CI or an editor"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " my-agent"),
						createVNode("span", { style: { "color": "#79B8FF" } }, " --json")
					])])])
				])]),
				createVNode("div", {
					class: "alta-code is-output fold-m",
					"data-lines": "24"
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"alta.check/1\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "  \"ok\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#79B8FF" } }, "true"),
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"my-agent\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "      \"kind\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"chart\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "      \"ok\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#79B8FF" } }, "true"),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "      \"problems\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [],")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "      \"warnings\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "        {")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "          \"level\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"warning\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "          \"message\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"source: the source is a placeholder (zeros): `alta package` prints the tree digest, git the commit (chart.source-placeholder)\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "          \"field\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"source\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "          \"rule\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"chart.source-placeholder\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "          \"guide\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"https://docs.altasystem.ai/reference/advanced/specs/alta-chart-0.1\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "          \"docs\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"https://docs.altasystem.ai/reference/errors#chart-source-placeholder\"")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "        }")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      ],")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "      \"runsOn\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])\"")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    }")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  ],")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"skipped\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": []")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "}")])
						])])
					]),
					createVNode("button", {
						class: "alta-code-unfold",
						type: "button",
						"aria-expanded": "false",
						onclick: "this.parentElement.classList.remove('fold-d','fold-m');this.setAttribute('aria-expanded','true')"
					}, [createVNode("span", { class: "en" }, "Show all 24 lines"), createVNode("span", { class: "fr" }, "Afficher les 24 lignes")])
				])
			];
		}),
		sdk: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<p class="alta-api-caption"${_scopeId}>The same from TypeScript, with <code${_scopeId}>validate</code> from <code${_scopeId}>@altasystem/sdk</code>; run it with <code${_scopeId}>node example.mjs</code>.</p><div class="alta-code is-file" data-lines="11"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>example.mjs</span></div><div class="language-js" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>js</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#818e99;"${_scopeId}>// Validate a document in memory: its kind is read from its \`schema\` field.</span></span>
<span class="line"${_scopeId}><span style="color:#F97583;"${_scopeId}>import</span><span style="color:#E1E4E8;"${_scopeId}> { chartScaffold, validate } </span><span style="color:#F97583;"${_scopeId}>from</span><span style="color:#9ECBFF;"${_scopeId}> &quot;@altasystem/sdk&quot;</span><span style="color:#E1E4E8;"${_scopeId}>;</span></span>
<span class="line"${_scopeId}></span>
<span class="line"${_scopeId}><span style="color:#F97583;"${_scopeId}>const</span><span style="color:#79B8FF;"${_scopeId}> chart</span><span style="color:#F97583;"${_scopeId}> =</span><span style="color:#79B8FF;"${_scopeId}> JSON</span><span style="color:#E1E4E8;"${_scopeId}>.</span><span style="color:#B392F0;"${_scopeId}>parse</span><span style="color:#E1E4E8;"${_scopeId}>(</span><span style="color:#B392F0;"${_scopeId}>chartScaffold</span><span style="color:#E1E4E8;"${_scopeId}>(</span><span style="color:#9ECBFF;"${_scopeId}>&quot;my-agent&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#9ECBFF;"${_scopeId}>&quot;agent&quot;</span><span style="color:#E1E4E8;"${_scopeId}>).</span><span style="color:#B392F0;"${_scopeId}>find</span><span style="color:#E1E4E8;"${_scopeId}>(</span><span style="color:#FFAB70;"${_scopeId}>f</span><span style="color:#F97583;"${_scopeId}> =&gt;</span><span style="color:#E1E4E8;"${_scopeId}> f.path </span><span style="color:#F97583;"${_scopeId}>===</span><span style="color:#9ECBFF;"${_scopeId}> &quot;chart.json&quot;</span><span style="color:#E1E4E8;"${_scopeId}>).content);</span></span>
<span class="line"${_scopeId}></span>
<span class="line"${_scopeId}><span style="color:#F97583;"${_scopeId}>const</span><span style="color:#79B8FF;"${_scopeId}> ok</span><span style="color:#F97583;"${_scopeId}> =</span><span style="color:#B392F0;"${_scopeId}> validate</span><span style="color:#E1E4E8;"${_scopeId}>(chart);</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>console.</span><span style="color:#B392F0;"${_scopeId}>log</span><span style="color:#E1E4E8;"${_scopeId}>(ok.kind, ok.ok, ok.problems.</span><span style="color:#79B8FF;"${_scopeId}>length</span><span style="color:#E1E4E8;"${_scopeId}>);</span></span>
<span class="line"${_scopeId}></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>chart.version </span><span style="color:#F97583;"${_scopeId}>=</span><span style="color:#9ECBFF;"${_scopeId}> &quot;1.0&quot;</span><span style="color:#E1E4E8;"${_scopeId}>;</span></span>
<span class="line"${_scopeId}><span style="color:#F97583;"${_scopeId}>const</span><span style="color:#79B8FF;"${_scopeId}> bad</span><span style="color:#F97583;"${_scopeId}> =</span><span style="color:#B392F0;"${_scopeId}> validate</span><span style="color:#E1E4E8;"${_scopeId}>(chart);</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>console.</span><span style="color:#B392F0;"${_scopeId}>log</span><span style="color:#E1E4E8;"${_scopeId}>(bad.ok, bad.problems[</span><span style="color:#79B8FF;"${_scopeId}>0</span><span style="color:#E1E4E8;"${_scopeId}>].rule, bad.problems[</span><span style="color:#79B8FF;"${_scopeId}>0</span><span style="color:#E1E4E8;"${_scopeId}>].field);</span></span></code></pre></div></div><p class="example-source"${_scopeId}><a href="https://github.com/altasystem-ai/alta/blob/main/examples/sdk/validate.mjs"${_scopeId}>examples/sdk/validate.mjs</a></p><div class="alta-code is-output" data-lines="2"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>chart true 0</span></span>
<span class="line"${_scopeId}><span${_scopeId}>false chart.version version</span></span></code></pre></div></div>`);
			else return [
				createVNode("p", { class: "alta-api-caption" }, [
					createTextVNode("The same from TypeScript, with "),
					createVNode("code", null, "validate"),
					createTextVNode(" from "),
					createVNode("code", null, "@altasystem/sdk"),
					createTextVNode("; run it with "),
					createVNode("code", null, "node example.mjs"),
					createTextVNode(".")
				]),
				createVNode("div", {
					class: "alta-code is-file",
					"data-lines": "11"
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
						createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#818e99" } }, "// Validate a document in memory: its kind is read from its `schema` field.")]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [
							createVNode("span", { style: { "color": "#F97583" } }, "import"),
							createVNode("span", { style: { "color": "#E1E4E8" } }, " { chartScaffold, validate } "),
							createVNode("span", { style: { "color": "#F97583" } }, "from"),
							createVNode("span", { style: { "color": "#9ECBFF" } }, " \"@altasystem/sdk\""),
							createVNode("span", { style: { "color": "#E1E4E8" } }, ";")
						]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [
							createVNode("span", { style: { "color": "#F97583" } }, "const"),
							createVNode("span", { style: { "color": "#79B8FF" } }, " chart"),
							createVNode("span", { style: { "color": "#F97583" } }, " ="),
							createVNode("span", { style: { "color": "#79B8FF" } }, " JSON"),
							createVNode("span", { style: { "color": "#E1E4E8" } }, "."),
							createVNode("span", { style: { "color": "#B392F0" } }, "parse"),
							createVNode("span", { style: { "color": "#E1E4E8" } }, "("),
							createVNode("span", { style: { "color": "#B392F0" } }, "chartScaffold"),
							createVNode("span", { style: { "color": "#E1E4E8" } }, "("),
							createVNode("span", { style: { "color": "#9ECBFF" } }, "\"my-agent\""),
							createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
							createVNode("span", { style: { "color": "#9ECBFF" } }, "\"agent\""),
							createVNode("span", { style: { "color": "#E1E4E8" } }, ")."),
							createVNode("span", { style: { "color": "#B392F0" } }, "find"),
							createVNode("span", { style: { "color": "#E1E4E8" } }, "("),
							createVNode("span", { style: { "color": "#FFAB70" } }, "f"),
							createVNode("span", { style: { "color": "#F97583" } }, " =>"),
							createVNode("span", { style: { "color": "#E1E4E8" } }, " f.path "),
							createVNode("span", { style: { "color": "#F97583" } }, "==="),
							createVNode("span", { style: { "color": "#9ECBFF" } }, " \"chart.json\""),
							createVNode("span", { style: { "color": "#E1E4E8" } }, ").content);")
						]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [
							createVNode("span", { style: { "color": "#F97583" } }, "const"),
							createVNode("span", { style: { "color": "#79B8FF" } }, " ok"),
							createVNode("span", { style: { "color": "#F97583" } }, " ="),
							createVNode("span", { style: { "color": "#B392F0" } }, " validate"),
							createVNode("span", { style: { "color": "#E1E4E8" } }, "(chart);")
						]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [
							createVNode("span", { style: { "color": "#E1E4E8" } }, "console."),
							createVNode("span", { style: { "color": "#B392F0" } }, "log"),
							createVNode("span", { style: { "color": "#E1E4E8" } }, "(ok.kind, ok.ok, ok.problems."),
							createVNode("span", { style: { "color": "#79B8FF" } }, "length"),
							createVNode("span", { style: { "color": "#E1E4E8" } }, ");")
						]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [
							createVNode("span", { style: { "color": "#E1E4E8" } }, "chart.version "),
							createVNode("span", { style: { "color": "#F97583" } }, "="),
							createVNode("span", { style: { "color": "#9ECBFF" } }, " \"1.0\""),
							createVNode("span", { style: { "color": "#E1E4E8" } }, ";")
						]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [
							createVNode("span", { style: { "color": "#F97583" } }, "const"),
							createVNode("span", { style: { "color": "#79B8FF" } }, " bad"),
							createVNode("span", { style: { "color": "#F97583" } }, " ="),
							createVNode("span", { style: { "color": "#B392F0" } }, " validate"),
							createVNode("span", { style: { "color": "#E1E4E8" } }, "(chart);")
						]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [
							createVNode("span", { style: { "color": "#E1E4E8" } }, "console."),
							createVNode("span", { style: { "color": "#B392F0" } }, "log"),
							createVNode("span", { style: { "color": "#E1E4E8" } }, "(bad.ok, bad.problems["),
							createVNode("span", { style: { "color": "#79B8FF" } }, "0"),
							createVNode("span", { style: { "color": "#E1E4E8" } }, "].rule, bad.problems["),
							createVNode("span", { style: { "color": "#79B8FF" } }, "0"),
							createVNode("span", { style: { "color": "#E1E4E8" } }, "].field);")
						])
					])])
				])]),
				createVNode("p", { class: "example-source" }, [createVNode("a", { href: "https://github.com/altasystem-ai/alta/blob/main/examples/sdk/validate.mjs" }, "examples/sdk/validate.mjs")]),
				createVNode("div", {
					class: "alta-code is-output",
					"data-lines": "2"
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
						createVNode("span", { class: "line" }, [createVNode("span", null, "chart true 0")]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [createVNode("span", null, "false chart.version version")])
					])])
				])])
			];
		}),
		_: 1
	}, _parent));
	_push(`</div></div><h2 id="see-also" tabindex="-1">See also <a class="header-anchor" href="#see-also" aria-label="Permalink to “See also”">​</a></h2><ul><li><a href="/reference/errors">Errors</a></li><li><a href="/recipes/ci-github-actions">Check a repository in GitHub Actions</a></li><li><a href="/reference/sdk/validate"><code>validate</code> (SDK)</a></li></ul></div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("reference/cli/lint.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var lint_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, lint_default as default };
