import { createVNode, resolveComponent, useSSRContext, withCtx } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/reference/cli/pull.md
var __pageData = JSON.parse("{\"title\":\"alta pull\",\"description\":\"alta pull: downloads a chart from a repository added here, checks its sha256 and its tree digest against the index, lints it and keeps it for alta install.\",\"frontmatter\":{\"title\":\"alta pull\",\"type\":\"reference\",\"split\":true,\"aside\":false,\"outline\":[2,2],\"description\":\"alta pull: downloads a chart from a repository added here, checks its sha256 and its tree digest against the index, lints it and keeps it for alta install.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/reference/cli/pull.md\"}]]},\"headers\":[],\"relativePath\":\"reference/cli/pull.md\",\"filePath\":\"reference/cli/pull.md\"}");
var _sfc_main = { name: "reference/cli/pull.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_ToolTabs = resolveComponent("ToolTabs");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="alta-pull" tabindex="-1"><code>alta pull</code> <a class="header-anchor" href="#alta-pull" aria-label="Permalink to “alta pull”">​</a></h1><p>Downloads a chart from a repository added here, checks its sha256 and its tree digest against the index, lints it and keeps it for alta install.</p><div class="alta-api"><div class="alta-api-text"><h2 id="usage" tabindex="-1">Usage <a class="header-anchor" href="#usage" aria-label="Permalink to “Usage”">​</a></h2><div class="alta-usage"><div class="language-text" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span>alta pull &lt;id&gt;[@&lt;version&gt;] [--repo &lt;name&gt;] [--json]</span></span></code></pre></div></div><h2 id="arguments" tabindex="-1">Arguments <a class="header-anchor" href="#arguments" aria-label="Permalink to “Arguments”">​</a></h2><div class="alta-params"><table tabindex="0"><thead><tr><th>Name</th><th></th><th>Description</th></tr></thead><tbody><tr><td><code>id[@version]</code></td><td><strong>required</strong></td><td>The chart&#39;s id, and a version of the index (default: the newest installable one).</td></tr></tbody></table></div><h2 id="options" tabindex="-1">Options <a class="header-anchor" href="#options" aria-label="Permalink to “Options”">​</a></h2><div class="alta-params"><table tabindex="0"><thead><tr><th>Name</th><th>Type</th><th>Default</th><th>Description</th></tr></thead><tbody><tr><td><code>--repo</code></td><td><em>string</em></td><td></td><td>The repository, when two list the same id.</td></tr><tr><td><code>--json</code></td><td><em>flag</em></td><td></td><td>Print the result (alta.pull/1) as JSON.</td></tr></tbody></table></div><h2 id="exit-codes" tabindex="-1">Exit codes <a class="header-anchor" href="#exit-codes" aria-label="Permalink to “Exit codes”">​</a></h2><div class="alta-params is-compact"><table tabindex="0"><thead><tr><th>Name</th><th>Description</th></tr></thead><tbody><tr><td><code>0</code></td><td>ok</td></tr><tr><td><code>1</code></td><td>problems found</td></tr><tr><td><code>2</code></td><td>bad usage</td></tr><tr><td><code>3</code></td><td>not in this version</td></tr></tbody></table></div></div><div class="alta-api-code"><h2 id="examples" tabindex="-1">Examples <a class="header-anchor" href="#examples" aria-label="Permalink to “Examples”">​</a></h2>`);
	_push(ssrRenderComponent(_component_ToolTabs, null, {
		cli: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<p class="alta-api-caption"${_scopeId}>Download a chart, then install it</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> pull</span><span style="color:#9ECBFF;"${_scopeId}> reading-log</span></span></code></pre></div></div><p class="alta-api-caption is-note"${_scopeId}>Reaches the repository&#39;s address (the only commands that use the network): it prints what it fetched and checked.</p><p class="alta-api-caption"${_scopeId}>One version of one repository</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> pull</span><span style="color:#9ECBFF;"${_scopeId}> reading-log@0.2.0</span><span style="color:#79B8FF;"${_scopeId}> --repo</span><span style="color:#9ECBFF;"${_scopeId}> community</span></span></code></pre></div></div><p class="alta-api-caption is-note"${_scopeId}>Reaches the repository&#39;s address (the only commands that use the network): it prints what it fetched and checked.</p>`);
			else return [
				createVNode("p", { class: "alta-api-caption" }, "Download a chart, then install it"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " pull"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " reading-log")
					])])])
				])]),
				createVNode("p", { class: "alta-api-caption is-note" }, "Reaches the repository's address (the only commands that use the network): it prints what it fetched and checked."),
				createVNode("p", { class: "alta-api-caption" }, "One version of one repository"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " pull"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " reading-log@0.2.0"),
						createVNode("span", { style: { "color": "#79B8FF" } }, " --repo"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " community")
					])])])
				])]),
				createVNode("p", { class: "alta-api-caption is-note" }, "Reaches the repository's address (the only commands that use the network): it prints what it fetched and checked.")
			];
		}),
		_: 1
	}, _parent));
	_push(`</div></div><h2 id="see-also" tabindex="-1">See also <a class="header-anchor" href="#see-also" aria-label="Permalink to “See also”">​</a></h2><ul><li><a href="/marketplace/find-and-install">Find and install a chart</a></li><li><a href="/reference/cli/install">alta install</a></li><li><a href="/reference/cli/search">alta search</a></li></ul></div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("reference/cli/pull.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var pull_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, pull_default as default };
