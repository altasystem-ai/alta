import { createVNode, resolveComponent, useSSRContext, withCtx } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/reference/cli/knowledge.md
var __pageData = JSON.parse("{\"title\":\"alta knowledge\",\"description\":\"alta knowledge: what a space knows, through the machine's server: the blocks of its profile and their states, its documents, a search by words.\",\"frontmatter\":{\"title\":\"alta knowledge\",\"type\":\"reference\",\"split\":true,\"aside\":false,\"outline\":[2,2],\"description\":\"alta knowledge: what a space knows, through the machine's server: the blocks of its profile and their states, its documents, a search by words.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/reference/cli/knowledge.md\"}]]},\"headers\":[],\"relativePath\":\"reference/cli/knowledge.md\",\"filePath\":\"reference/cli/knowledge.md\"}");
var _sfc_main = { name: "reference/cli/knowledge.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_ToolTabs = resolveComponent("ToolTabs");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="alta-knowledge" tabindex="-1"><code>alta knowledge</code> <a class="header-anchor" href="#alta-knowledge" aria-label="Permalink to “alta knowledge”">​</a></h1><p>What a space knows, through the machine&#39;s server: the blocks of its profile and their states, its documents, a search by words, the owner&#39;s confirmation of a proposed block.</p><div class="alta-api"><div class="alta-api-text"><h2 id="usage" tabindex="-1">Usage <a class="header-anchor" href="#usage" aria-label="Permalink to “Usage”">​</a></h2><div class="alta-usage"><div class="language-text" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span>alta knowledge show &lt;space&gt; | search &lt;space&gt; &lt;words…&gt; [--from &lt;n&gt;] | confirm &lt;space&gt; &lt;block&gt; | reindex &lt;space&gt; [--json] [--server &lt;url&gt;]</span></span></code></pre></div></div><h2 id="arguments" tabindex="-1">Arguments <a class="header-anchor" href="#arguments" aria-label="Permalink to “Arguments”">​</a></h2><div class="alta-params"><table tabindex="0"><thead><tr><th>Name</th><th></th><th>Description</th></tr></thead><tbody><tr><td>\`show</td><td>search</td><td>confirm</td></tr><tr><td><code>space</code></td><td><strong>required</strong></td><td>The space&#39;s id (default, when the machine has one space).</td></tr><tr><td>\`words…</td><td>block\`</td><td><em>optional</em></td></tr></tbody></table></div><h2 id="options" tabindex="-1">Options <a class="header-anchor" href="#options" aria-label="Permalink to “Options”">​</a></h2><div class="alta-params"><table tabindex="0"><thead><tr><th>Name</th><th>Type</th><th>Default</th><th>Description</th></tr></thead><tbody><tr><td><code>--from</code></td><td><em>string</em></td><td></td><td>search: the rank of the first document shown, from 0 (the next page: what the last line says).</td></tr><tr><td><code>--json</code></td><td><em>flag</em></td><td></td><td>Print the server&#39;s answer as JSON.</td></tr><tr><td><code>--server</code></td><td><em>string</em></td><td></td><td>The machine&#39;s server. By default the one this Mac runs, found by itself; for another, its token comes from the ALTA_TOKEN environment variable, never from an argument.</td></tr></tbody></table></div><h2 id="exit-codes" tabindex="-1">Exit codes <a class="header-anchor" href="#exit-codes" aria-label="Permalink to “Exit codes”">​</a></h2><div class="alta-params is-compact"><table tabindex="0"><thead><tr><th>Name</th><th>Description</th></tr></thead><tbody><tr><td><code>0</code></td><td>ok</td></tr><tr><td><code>1</code></td><td>problems found</td></tr><tr><td><code>2</code></td><td>bad usage</td></tr><tr><td><code>3</code></td><td>not in this version</td></tr></tbody></table></div></div><div class="alta-api-code"><h2 id="examples" tabindex="-1">Examples <a class="header-anchor" href="#examples" aria-label="Permalink to “Examples”">​</a></h2>`);
	_push(ssrRenderComponent(_component_ToolTabs, null, {
		cli: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<p class="alta-api-caption"${_scopeId}>What the space knows</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> knowledge</span><span style="color:#9ECBFF;"${_scopeId}> show</span><span style="color:#9ECBFF;"${_scopeId}> default</span></span></code></pre></div></div><p class="alta-api-caption is-note"${_scopeId}>Reads the machine&#39;s state document from its server (GET /api/system), with the time it was computed; it changes nothing.</p><p class="alta-api-caption"${_scopeId}>Search its documents</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> knowledge</span><span style="color:#9ECBFF;"${_scopeId}> search</span><span style="color:#9ECBFF;"${_scopeId}> default</span><span style="color:#9ECBFF;"${_scopeId}> brunch</span><span style="color:#9ECBFF;"${_scopeId}> box</span></span></code></pre></div></div><p class="alta-api-caption is-note"${_scopeId}>Reads the machine&#39;s state document from its server (GET /api/system), with the time it was computed; it changes nothing.</p><p class="alta-api-caption"${_scopeId}>The next 20</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> knowledge</span><span style="color:#9ECBFF;"${_scopeId}> search</span><span style="color:#9ECBFF;"${_scopeId}> default</span><span style="color:#9ECBFF;"${_scopeId}> brunch</span><span style="color:#9ECBFF;"${_scopeId}> box</span><span style="color:#79B8FF;"${_scopeId}> --from</span><span style="color:#79B8FF;"${_scopeId}> 20</span></span></code></pre></div></div><p class="alta-api-caption is-note"${_scopeId}>Reads the machine&#39;s state document from its server (GET /api/system), with the time it was computed; it changes nothing.</p><p class="alta-api-caption"${_scopeId}>Confirm what an agent proposed</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> knowledge</span><span style="color:#9ECBFF;"${_scopeId}> confirm</span><span style="color:#9ECBFF;"${_scopeId}> default</span><span style="color:#9ECBFF;"${_scopeId}> offer</span></span></code></pre></div></div><p class="alta-api-caption is-note"${_scopeId}>Talks to the machine&#39;s server (ALTA_TOKEN set): it prints the plan, then each change and the proofs.</p><p class="alta-api-caption"${_scopeId}>Rebuild the index</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> knowledge</span><span style="color:#9ECBFF;"${_scopeId}> reindex</span><span style="color:#9ECBFF;"${_scopeId}> default</span></span></code></pre></div></div><p class="alta-api-caption is-note"${_scopeId}>Talks to the machine&#39;s server (ALTA_TOKEN set): it prints the plan, then each change and the proofs.</p>`);
			else return [
				createVNode("p", { class: "alta-api-caption" }, "What the space knows"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " knowledge"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " show"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " default")
					])])])
				])]),
				createVNode("p", { class: "alta-api-caption is-note" }, "Reads the machine's state document from its server (GET /api/system), with the time it was computed; it changes nothing."),
				createVNode("p", { class: "alta-api-caption" }, "Search its documents"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " knowledge"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " search"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " default"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " brunch"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " box")
					])])])
				])]),
				createVNode("p", { class: "alta-api-caption is-note" }, "Reads the machine's state document from its server (GET /api/system), with the time it was computed; it changes nothing."),
				createVNode("p", { class: "alta-api-caption" }, "The next 20"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " knowledge"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " search"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " default"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " brunch"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " box"),
						createVNode("span", { style: { "color": "#79B8FF" } }, " --from"),
						createVNode("span", { style: { "color": "#79B8FF" } }, " 20")
					])])])
				])]),
				createVNode("p", { class: "alta-api-caption is-note" }, "Reads the machine's state document from its server (GET /api/system), with the time it was computed; it changes nothing."),
				createVNode("p", { class: "alta-api-caption" }, "Confirm what an agent proposed"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " knowledge"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " confirm"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " default"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " offer")
					])])])
				])]),
				createVNode("p", { class: "alta-api-caption is-note" }, "Talks to the machine's server (ALTA_TOKEN set): it prints the plan, then each change and the proofs."),
				createVNode("p", { class: "alta-api-caption" }, "Rebuild the index"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " knowledge"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " reindex"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " default")
					])])])
				])]),
				createVNode("p", { class: "alta-api-caption is-note" }, "Talks to the machine's server (ALTA_TOKEN set): it prints the plan, then each change and the proofs.")
			];
		}),
		_: 1
	}, _parent));
	_push(`</div></div></div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("reference/cli/knowledge.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var knowledge_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, knowledge_default as default };
