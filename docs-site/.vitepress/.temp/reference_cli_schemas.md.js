import { createTextVNode, createVNode, resolveComponent, useSSRContext, withCtx } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/reference/cli/schemas.md
var __pageData = JSON.parse("{\"title\":\"alta schemas\",\"description\":\"alta schemas: writes the JSON Schemas (default docs/standards/schemas/).\",\"frontmatter\":{\"title\":\"alta schemas\",\"type\":\"reference\",\"split\":true,\"aside\":false,\"outline\":[2,2],\"description\":\"alta schemas: writes the JSON Schemas (default docs/standards/schemas/).\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/reference/cli/schemas.md\"}]]},\"headers\":[],\"relativePath\":\"reference/cli/schemas.md\",\"filePath\":\"reference/cli/schemas.md\"}");
var _sfc_main = { name: "reference/cli/schemas.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_ToolTabs = resolveComponent("ToolTabs");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="alta-schemas" tabindex="-1"><code>alta schemas</code> <a class="header-anchor" href="#alta-schemas" aria-label="Permalink to “alta schemas”">​</a></h1><p>Writes the JSON Schemas (default docs/standards/schemas/).</p><div class="alta-api"><div class="alta-api-text"><h2 id="usage" tabindex="-1">Usage <a class="header-anchor" href="#usage" aria-label="Permalink to “Usage”">​</a></h2><div class="alta-usage"><div class="language-text" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span>alta schemas [--out &lt;dir&gt;] [--check]</span></span></code></pre></div></div><h2 id="options" tabindex="-1">Options <a class="header-anchor" href="#options" aria-label="Permalink to “Options”">​</a></h2><div class="alta-params"><table tabindex="0"><thead><tr><th>Name</th><th>Type</th><th>Default</th><th>Description</th></tr></thead><tbody><tr><td><code>--out</code></td><td><em>string</em></td><td><em>Default: docs/standards/schemas/</em></td><td>Where to write the schemas.</td></tr><tr><td><code>--check</code></td><td><em>flag</em></td><td></td><td>Write nothing; exit 1 if a schema on disk is out of date.</td></tr></tbody></table></div><h2 id="exit-codes" tabindex="-1">Exit codes <a class="header-anchor" href="#exit-codes" aria-label="Permalink to “Exit codes”">​</a></h2><div class="alta-params is-compact"><table tabindex="0"><thead><tr><th>Name</th><th>Description</th></tr></thead><tbody><tr><td><code>0</code></td><td>ok</td></tr><tr><td><code>1</code></td><td>problems found</td></tr><tr><td><code>2</code></td><td>bad usage</td></tr><tr><td><code>3</code></td><td>not in this version</td></tr></tbody></table></div></div><div class="alta-api-code"><h2 id="examples" tabindex="-1">Examples <a class="header-anchor" href="#examples" aria-label="Permalink to “Examples”">​</a></h2>`);
	_push(ssrRenderComponent(_component_ToolTabs, null, {
		cli: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<p class="alta-api-caption"${_scopeId}>Write the schemas for your editor</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> schemas</span><span style="color:#79B8FF;"${_scopeId}> --out</span><span style="color:#9ECBFF;"${_scopeId}> schemas</span></span></code></pre></div></div><div class="alta-code is-output" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>wrote 24 schemas to schemas</span></span></code></pre></div></div>`);
			else return [
				createVNode("p", { class: "alta-api-caption" }, "Write the schemas for your editor"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " schemas"),
						createVNode("span", { style: { "color": "#79B8FF" } }, " --out"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " schemas")
					])])])
				])]),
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
					}, [createVNode("code", null, [createVNode("span", { class: "line" }, [createVNode("span", null, "wrote 24 schemas to schemas")])])])
				])])
			];
		}),
		sdk: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<p class="alta-api-caption"${_scopeId}>The same from TypeScript, with <code${_scopeId}>schemas</code> from <code${_scopeId}>@altasystem/sdk</code>; run it with <code${_scopeId}>node example.mjs</code>.</p><div class="alta-code is-file" data-lines="9"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>example.mjs</span></div><div class="language-js" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>js</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#818e99;"${_scopeId}>// The JSON Schema of a document, and its problems against it (what an editor underlines).</span></span>
<span class="line"${_scopeId}><span style="color:#F97583;"${_scopeId}>import</span><span style="color:#E1E4E8;"${_scopeId}> { chartScaffold, schemaFields, schemaFor, validateSchema } </span><span style="color:#F97583;"${_scopeId}>from</span><span style="color:#9ECBFF;"${_scopeId}> &quot;@altasystem/sdk&quot;</span><span style="color:#E1E4E8;"${_scopeId}>;</span></span>
<span class="line"${_scopeId}></span>
<span class="line"${_scopeId}><span style="color:#F97583;"${_scopeId}>const</span><span style="color:#79B8FF;"${_scopeId}> schema</span><span style="color:#F97583;"${_scopeId}> =</span><span style="color:#B392F0;"${_scopeId}> schemaFor</span><span style="color:#E1E4E8;"${_scopeId}>(</span><span style="color:#9ECBFF;"${_scopeId}>&quot;alta.chart/0.1&quot;</span><span style="color:#E1E4E8;"${_scopeId}>);</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>console.</span><span style="color:#B392F0;"${_scopeId}>log</span><span style="color:#E1E4E8;"${_scopeId}>(schema.\$id);</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>console.</span><span style="color:#B392F0;"${_scopeId}>log</span><span style="color:#E1E4E8;"${_scopeId}>(</span><span style="color:#B392F0;"${_scopeId}>schemaFields</span><span style="color:#E1E4E8;"${_scopeId}>(schema).</span><span style="color:#79B8FF;"${_scopeId}>length</span><span style="color:#F97583;"${_scopeId}> &gt;</span><span style="color:#79B8FF;"${_scopeId}> 50</span><span style="color:#E1E4E8;"${_scopeId}>);</span></span>
<span class="line"${_scopeId}></span>
<span class="line"${_scopeId}><span style="color:#F97583;"${_scopeId}>const</span><span style="color:#79B8FF;"${_scopeId}> chart</span><span style="color:#F97583;"${_scopeId}> =</span><span style="color:#79B8FF;"${_scopeId}> JSON</span><span style="color:#E1E4E8;"${_scopeId}>.</span><span style="color:#B392F0;"${_scopeId}>parse</span><span style="color:#E1E4E8;"${_scopeId}>(</span><span style="color:#B392F0;"${_scopeId}>chartScaffold</span><span style="color:#E1E4E8;"${_scopeId}>(</span><span style="color:#9ECBFF;"${_scopeId}>&quot;my-agent&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#9ECBFF;"${_scopeId}>&quot;agent&quot;</span><span style="color:#E1E4E8;"${_scopeId}>).</span><span style="color:#B392F0;"${_scopeId}>find</span><span style="color:#E1E4E8;"${_scopeId}>(</span><span style="color:#FFAB70;"${_scopeId}>f</span><span style="color:#F97583;"${_scopeId}> =&gt;</span><span style="color:#E1E4E8;"${_scopeId}> f.path </span><span style="color:#F97583;"${_scopeId}>===</span><span style="color:#9ECBFF;"${_scopeId}> &quot;chart.json&quot;</span><span style="color:#E1E4E8;"${_scopeId}>).content);</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>console.</span><span style="color:#B392F0;"${_scopeId}>log</span><span style="color:#E1E4E8;"${_scopeId}>(</span><span style="color:#B392F0;"${_scopeId}>validateSchema</span><span style="color:#E1E4E8;"${_scopeId}>(schema, { </span><span style="color:#F97583;"${_scopeId}>...</span><span style="color:#E1E4E8;"${_scopeId}>chart, parts: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;none&quot;</span><span style="color:#E1E4E8;"${_scopeId}> }));</span></span></code></pre></div></div><p class="example-source"${_scopeId}><a href="https://github.com/altasystem-ai/alta/blob/main/examples/sdk/schemas.mjs"${_scopeId}>examples/sdk/schemas.mjs</a></p><div class="alta-code is-output" data-lines="3"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>alta.chart.schema.json</span></span>
<span class="line"${_scopeId}><span${_scopeId}>true</span></span>
<span class="line"${_scopeId}><span${_scopeId}>[ &#39;parts: must be array&#39; ]</span></span></code></pre></div></div>`);
			else return [
				createVNode("p", { class: "alta-api-caption" }, [
					createTextVNode("The same from TypeScript, with "),
					createVNode("code", null, "schemas"),
					createTextVNode(" from "),
					createVNode("code", null, "@altasystem/sdk"),
					createTextVNode("; run it with "),
					createVNode("code", null, "node example.mjs"),
					createTextVNode(".")
				]),
				createVNode("div", {
					class: "alta-code is-file",
					"data-lines": "9"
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
						createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#818e99" } }, "// The JSON Schema of a document, and its problems against it (what an editor underlines).")]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [
							createVNode("span", { style: { "color": "#F97583" } }, "import"),
							createVNode("span", { style: { "color": "#E1E4E8" } }, " { chartScaffold, schemaFields, schemaFor, validateSchema } "),
							createVNode("span", { style: { "color": "#F97583" } }, "from"),
							createVNode("span", { style: { "color": "#9ECBFF" } }, " \"@altasystem/sdk\""),
							createVNode("span", { style: { "color": "#E1E4E8" } }, ";")
						]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [
							createVNode("span", { style: { "color": "#F97583" } }, "const"),
							createVNode("span", { style: { "color": "#79B8FF" } }, " schema"),
							createVNode("span", { style: { "color": "#F97583" } }, " ="),
							createVNode("span", { style: { "color": "#B392F0" } }, " schemaFor"),
							createVNode("span", { style: { "color": "#E1E4E8" } }, "("),
							createVNode("span", { style: { "color": "#9ECBFF" } }, "\"alta.chart/0.1\""),
							createVNode("span", { style: { "color": "#E1E4E8" } }, ");")
						]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [
							createVNode("span", { style: { "color": "#E1E4E8" } }, "console."),
							createVNode("span", { style: { "color": "#B392F0" } }, "log"),
							createVNode("span", { style: { "color": "#E1E4E8" } }, "(schema.$id);")
						]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [
							createVNode("span", { style: { "color": "#E1E4E8" } }, "console."),
							createVNode("span", { style: { "color": "#B392F0" } }, "log"),
							createVNode("span", { style: { "color": "#E1E4E8" } }, "("),
							createVNode("span", { style: { "color": "#B392F0" } }, "schemaFields"),
							createVNode("span", { style: { "color": "#E1E4E8" } }, "(schema)."),
							createVNode("span", { style: { "color": "#79B8FF" } }, "length"),
							createVNode("span", { style: { "color": "#F97583" } }, " >"),
							createVNode("span", { style: { "color": "#79B8FF" } }, " 50"),
							createVNode("span", { style: { "color": "#E1E4E8" } }, ");")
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
						createVNode("span", { class: "line" }, [
							createVNode("span", { style: { "color": "#E1E4E8" } }, "console."),
							createVNode("span", { style: { "color": "#B392F0" } }, "log"),
							createVNode("span", { style: { "color": "#E1E4E8" } }, "("),
							createVNode("span", { style: { "color": "#B392F0" } }, "validateSchema"),
							createVNode("span", { style: { "color": "#E1E4E8" } }, "(schema, { "),
							createVNode("span", { style: { "color": "#F97583" } }, "..."),
							createVNode("span", { style: { "color": "#E1E4E8" } }, "chart, parts: "),
							createVNode("span", { style: { "color": "#9ECBFF" } }, "\"none\""),
							createVNode("span", { style: { "color": "#E1E4E8" } }, " }));")
						])
					])])
				])]),
				createVNode("p", { class: "example-source" }, [createVNode("a", { href: "https://github.com/altasystem-ai/alta/blob/main/examples/sdk/schemas.mjs" }, "examples/sdk/schemas.mjs")]),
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
						createVNode("span", { class: "line" }, [createVNode("span", null, "alta.chart.schema.json")]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [createVNode("span", null, "true")]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [createVNode("span", null, "[ 'parts: must be array' ]")])
					])])
				])])
			];
		}),
		_: 1
	}, _parent));
	_push(`</div></div><h2 id="see-also" tabindex="-1">See also <a class="header-anchor" href="#see-also" aria-label="Permalink to “See also”">​</a></h2><ul><li><a href="/recipes/editor-schemas">Get autocomplete in an editor</a></li><li><a href="/reference/sdk/schemas"><code>schemas</code> (SDK)</a></li></ul></div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("reference/cli/schemas.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var schemas_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, schemas_default as default };
