import { createVNode, resolveComponent, useSSRContext, withCtx } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/reference/cli/status.md
var __pageData = JSON.parse("{\"title\":\"alta status\",\"description\":\"alta status: this machine's state from its server: per release, then per object with what differs, sync (as installed?) and health (does it work?).\",\"frontmatter\":{\"title\":\"alta status\",\"type\":\"reference\",\"split\":true,\"aside\":false,\"outline\":[2,2],\"description\":\"alta status: this machine's state from its server: per release, then per object with what differs, sync (as installed?) and health (does it work?).\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/reference/cli/status.md\"}]]},\"headers\":[],\"relativePath\":\"reference/cli/status.md\",\"filePath\":\"reference/cli/status.md\"}");
var _sfc_main = { name: "reference/cli/status.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_ToolTabs = resolveComponent("ToolTabs");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="alta-status" tabindex="-1"><code>alta status</code> <a class="header-anchor" href="#alta-status" aria-label="Permalink to “alta status”">​</a></h1><p>This machine&#39;s state from its server: per release, then per object with what differs, sync (as installed?) and health (does it work?), with the time it was read; --todo: what is left to do; --history: each revision of one release (read only).</p><div class="alta-api"><div class="alta-api-text"><h2 id="usage" tabindex="-1">Usage <a class="header-anchor" href="#usage" aria-label="Permalink to “Usage”">​</a></h2><div class="alta-usage"><div class="language-text" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span>alta status [&lt;chart|folder&gt;] [--space &lt;id&gt;] [--todo] [--json] [--server &lt;url&gt;] | --history &lt;chart&gt; [--space &lt;id&gt;] [--json]</span></span></code></pre></div></div><h2 id="arguments" tabindex="-1">Arguments <a class="header-anchor" href="#arguments" aria-label="Permalink to “Arguments”">​</a></h2><div class="alta-params"><table tabindex="0"><thead><tr><th>Name</th><th></th><th>Description</th></tr></thead><tbody><tr><td>\`chart</td><td>folder\`</td><td><em>optional</em></td></tr></tbody></table></div><h2 id="options" tabindex="-1">Options <a class="header-anchor" href="#options" aria-label="Permalink to “Options”">​</a></h2><div class="alta-params"><table tabindex="0"><thead><tr><th>Name</th><th>Type</th><th>Default</th><th>Description</th></tr></thead><tbody><tr><td><code>--space</code></td><td><em>string</em></td><td></td><td>One space only (its id, or machine for what is installed once per machine). With two spaces or more, the releases are grouped by space.</td></tr><tr><td><code>--todo</code></td><td><em>flag</em></td><td></td><td>What is left to do: each todo&#39;s title, its reason and why it is not done by itself.</td></tr><tr><td><code>--history</code></td><td><em>string</em></td><td></td><td>Each revision of this release: its version, date, why it was made (install, upgrade, rollback), its digest, and whether its files are kept for a rollback. Read from this machine&#39;s records, not from the server.</td></tr><tr><td><code>--json</code></td><td><em>flag</em></td><td></td><td>Print the state document as the server serves it (alta.system/1), or the history (alta.history/1) as JSON.</td></tr><tr><td><code>--server</code></td><td><em>string</em></td><td></td><td>The machine&#39;s server. By default the one this Mac runs, found by itself; for another, its token comes from the ALTA_TOKEN environment variable, never from an argument.</td></tr></tbody></table></div><h2 id="exit-codes" tabindex="-1">Exit codes <a class="header-anchor" href="#exit-codes" aria-label="Permalink to “Exit codes”">​</a></h2><div class="alta-params is-compact"><table tabindex="0"><thead><tr><th>Name</th><th>Description</th></tr></thead><tbody><tr><td><code>0</code></td><td>ok</td></tr><tr><td><code>1</code></td><td>problems found</td></tr><tr><td><code>2</code></td><td>bad usage</td></tr><tr><td><code>3</code></td><td>not in this version</td></tr></tbody></table></div></div><div class="alta-api-code"><h2 id="examples" tabindex="-1">Examples <a class="header-anchor" href="#examples" aria-label="Permalink to “Examples”">​</a></h2>`);
	_push(ssrRenderComponent(_component_ToolTabs, null, {
		cli: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<p class="alta-api-caption"${_scopeId}>The releases here</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> status</span></span></code></pre></div></div><p class="alta-api-caption is-note"${_scopeId}>Reads the machine&#39;s state document from its server (GET /api/system), with the time it was computed; it changes nothing.</p><p class="alta-api-caption"${_scopeId}>One release, object by object</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> status</span><span style="color:#9ECBFF;"${_scopeId}> morning-brief</span></span></code></pre></div></div><p class="alta-api-caption is-note"${_scopeId}>Reads the machine&#39;s state document from its server (GET /api/system), with the time it was computed; it changes nothing.</p><p class="alta-api-caption"${_scopeId}>What is left to do</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> status</span><span style="color:#79B8FF;"${_scopeId}> --todo</span></span></code></pre></div></div><p class="alta-api-caption is-note"${_scopeId}>Reads the machine&#39;s state document from its server (GET /api/system), with the time it was computed; it changes nothing.</p><p class="alta-api-caption"${_scopeId}>The revisions of one release</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> status</span><span style="color:#79B8FF;"${_scopeId}> --history</span><span style="color:#9ECBFF;"${_scopeId}> morning-brief</span></span></code></pre></div></div><p class="alta-api-caption is-note"${_scopeId}>Talks to the machine&#39;s server (ALTA_TOKEN set): it prints the plan, then each change and the proofs.</p>`);
			else return [
				createVNode("p", { class: "alta-api-caption" }, "The releases here"),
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
					}, [createVNode("code", null, [createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#B392F0" } }, "alta"), createVNode("span", { style: { "color": "#9ECBFF" } }, " status")])])])
				])]),
				createVNode("p", { class: "alta-api-caption is-note" }, "Reads the machine's state document from its server (GET /api/system), with the time it was computed; it changes nothing."),
				createVNode("p", { class: "alta-api-caption" }, "One release, object by object"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " status"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief")
					])])])
				])]),
				createVNode("p", { class: "alta-api-caption is-note" }, "Reads the machine's state document from its server (GET /api/system), with the time it was computed; it changes nothing."),
				createVNode("p", { class: "alta-api-caption" }, "What is left to do"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " status"),
						createVNode("span", { style: { "color": "#79B8FF" } }, " --todo")
					])])])
				])]),
				createVNode("p", { class: "alta-api-caption is-note" }, "Reads the machine's state document from its server (GET /api/system), with the time it was computed; it changes nothing."),
				createVNode("p", { class: "alta-api-caption" }, "The revisions of one release"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " status"),
						createVNode("span", { style: { "color": "#79B8FF" } }, " --history"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief")
					])])])
				])]),
				createVNode("p", { class: "alta-api-caption is-note" }, "Talks to the machine's server (ALTA_TOKEN set): it prints the plan, then each change and the proofs.")
			];
		}),
		json: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<p class="alta-api-caption"${_scopeId}>For a script</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> status</span><span style="color:#79B8FF;"${_scopeId}> --json</span></span></code></pre></div></div><p class="alta-api-caption is-note"${_scopeId}>Reads the machine&#39;s state document from its server (GET /api/system), with the time it was computed; it changes nothing.</p>`);
			else return [
				createVNode("p", { class: "alta-api-caption" }, "For a script"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " status"),
						createVNode("span", { style: { "color": "#79B8FF" } }, " --json")
					])])])
				])]),
				createVNode("p", { class: "alta-api-caption is-note" }, "Reads the machine's state document from its server (GET /api/system), with the time it was computed; it changes nothing.")
			];
		}),
		_: 1
	}, _parent));
	_push(`</div></div><h2 id="see-also" tabindex="-1">See also <a class="header-anchor" href="#see-also" aria-label="Permalink to “See also”">​</a></h2><ul><li><a href="/reference/cli/install">alta install</a></li></ul></div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("reference/cli/status.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var status_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, status_default as default };
