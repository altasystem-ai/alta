import { createTextVNode, createVNode, resolveComponent, useSSRContext, withCtx } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/reference/cli/publish.md
var __pageData = JSON.parse("{\"title\":\"alta publish\",\"description\":\"alta publish: dry run: checks the folder is committed and pushed, prints the source block; sends nothing.\",\"frontmatter\":{\"title\":\"alta publish\",\"type\":\"reference\",\"split\":true,\"aside\":false,\"outline\":[2,2],\"description\":\"alta publish: dry run: checks the folder is committed and pushed, prints the source block; sends nothing.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/reference/cli/publish.md\"}]]},\"headers\":[],\"relativePath\":\"reference/cli/publish.md\",\"filePath\":\"reference/cli/publish.md\"}");
var _sfc_main = { name: "reference/cli/publish.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_ToolTabs = resolveComponent("ToolTabs");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="alta-publish" tabindex="-1"><code>alta publish</code> <a class="header-anchor" href="#alta-publish" aria-label="Permalink to “alta publish”">​</a></h1><p>Dry run: checks the folder is committed and pushed, prints the source block; sends nothing.</p><div class="alta-api"><div class="alta-api-text"><h2 id="usage" tabindex="-1">Usage <a class="header-anchor" href="#usage" aria-label="Permalink to “Usage”">​</a></h2><div class="alta-usage"><div class="language-text" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span>alta publish &lt;dir&gt; [--json]</span></span></code></pre></div></div><h2 id="arguments" tabindex="-1">Arguments <a class="header-anchor" href="#arguments" aria-label="Permalink to “Arguments”">​</a></h2><div class="alta-params"><table tabindex="0"><thead><tr><th>Name</th><th></th><th>Description</th></tr></thead><tbody><tr><td><code>dir</code></td><td><strong>required</strong></td><td>A folder inside a git repository.</td></tr></tbody></table></div><h2 id="options" tabindex="-1">Options <a class="header-anchor" href="#options" aria-label="Permalink to “Options”">​</a></h2><div class="alta-params"><table tabindex="0"><thead><tr><th>Name</th><th>Type</th><th>Default</th><th>Description</th></tr></thead><tbody><tr><td><code>--json</code></td><td><em>flag</em></td><td></td><td>Print the result as JSON.</td></tr></tbody></table></div><h2 id="exit-codes" tabindex="-1">Exit codes <a class="header-anchor" href="#exit-codes" aria-label="Permalink to “Exit codes”">​</a></h2><div class="alta-params is-compact"><table tabindex="0"><thead><tr><th>Name</th><th>Description</th></tr></thead><tbody><tr><td><code>0</code></td><td>ok</td></tr><tr><td><code>1</code></td><td>problems found</td></tr><tr><td><code>2</code></td><td>bad usage</td></tr><tr><td><code>3</code></td><td>not in this version</td></tr></tbody></table></div></div><div class="alta-api-code"><h2 id="examples" tabindex="-1">Examples <a class="header-anchor" href="#examples" aria-label="Permalink to “Examples”">​</a></h2>`);
	_push(ssrRenderComponent(_component_ToolTabs, null, {
		cli: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<p class="alta-api-caption"${_scopeId}>Print the source block of a pushed folder</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> publish</span><span style="color:#9ECBFF;"${_scopeId}> my-pack</span></span></code></pre></div></div><div class="alta-code is-file" data-lines="4"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output · exit 1</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>not ready (dry run: nothing sent)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  problem: the content does not pass \`alta lint\`</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  problem: my-pack is not in a git repository</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  1. Nothing was sent. Fix the problems above, then run \`alta publish\` again.</span></span></code></pre></div></div>`);
			else return [
				createVNode("p", { class: "alta-api-caption" }, "Print the source block of a pushed folder"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " publish"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " my-pack")
					])])])
				])]),
				createVNode("div", {
					class: "alta-code is-file",
					"data-lines": "4"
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
						createVNode("span", { class: "line" }, [createVNode("span", null, "not ready (dry run: nothing sent)")]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [createVNode("span", null, "  problem: the content does not pass `alta lint`")]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [createVNode("span", null, "  problem: my-pack is not in a git repository")]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [createVNode("span", null, "  1. Nothing was sent. Fix the problems above, then run `alta publish` again.")])
					])])
				])])
			];
		}),
		_: 1
	}, _parent));
	_push(`</div></div><h2 id="see-also" tabindex="-1">See also <a class="header-anchor" href="#see-also" aria-label="Permalink to “See also”">​</a></h2><ul><li><a href="/marketplace/publish">Publish a chart</a></li><li><a href="/marketplace/review">How charts are reviewed</a></li><li><a href="/recipes/pin-commit">Pin a commit and fill source</a></li></ul></div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("reference/cli/publish.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var publish_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, publish_default as default };
