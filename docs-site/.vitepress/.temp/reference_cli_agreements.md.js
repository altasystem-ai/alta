import { createVNode, resolveComponent, useSSRContext, withCtx } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/reference/cli/agreements.md
var __pageData = JSON.parse("{\"title\":\"alta agreements\",\"description\":\"alta agreements: standing agreements: the owner's yes, given once, to one review of one flow of one instance.\",\"frontmatter\":{\"title\":\"alta agreements\",\"type\":\"reference\",\"split\":true,\"aside\":false,\"outline\":[2,2],\"description\":\"alta agreements: standing agreements: the owner's yes, given once, to one review of one flow of one instance.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/reference/cli/agreements.md\"}]]},\"headers\":[],\"relativePath\":\"reference/cli/agreements.md\",\"filePath\":\"reference/cli/agreements.md\"}");
var _sfc_main = { name: "reference/cli/agreements.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_ToolTabs = resolveComponent("ToolTabs");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="alta-agreements" tabindex="-1"><code>alta agreements</code> <a class="header-anchor" href="#alta-agreements" aria-label="Permalink to “alta agreements”">​</a></h1><p>Standing agreements: the owner&#39;s yes, given once, to one review of one flow of one instance, at most so many times per window and until a date; never past a payment, a sign-in or a new destination of data.</p><div class="alta-api"><div class="alta-api-text"><h2 id="usage" tabindex="-1">Usage <a class="header-anchor" href="#usage" aria-label="Permalink to “Usage”">​</a></h2><div class="alta-usage"><div class="language-text" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span>alta agreements list | give &lt;space&gt;/&lt;chart&gt; &lt;flow&gt; &lt;step&gt; --uses n --per 1d|7d|30d --until &lt;date&gt; | revoke &lt;id&gt; | pause | resume [--json] [--server &lt;url&gt;]</span></span></code></pre></div></div><h2 id="arguments" tabindex="-1">Arguments <a class="header-anchor" href="#arguments" aria-label="Permalink to “Arguments”">​</a></h2><div class="alta-params"><table tabindex="0"><thead><tr><th>Name</th><th></th><th>Description</th></tr></thead><tbody><tr><td>\`list</td><td>give</td><td>revoke</td></tr><tr><td><code>space/chart</code></td><td><em>optional</em></td><td>give: the instance, <code>&lt;space&gt;</code>/<code>&lt;chart&gt;</code> (machine/<code>&lt;chart&gt;</code> for the machine scope).</td></tr><tr><td><code>flow</code></td><td><em>optional</em></td><td>give: the flow&#39;s id.</td></tr><tr><td><code>step</code></td><td><em>optional</em></td><td>give: the review&#39;s step id.</td></tr><tr><td><code>id</code></td><td><em>optional</em></td><td>revoke: the agreement&#39;s id (alta agreements list).</td></tr></tbody></table></div><h2 id="options" tabindex="-1">Options <a class="header-anchor" href="#options" aria-label="Permalink to “Options”">​</a></h2><div class="alta-params"><table tabindex="0"><thead><tr><th>Name</th><th>Type</th><th>Default</th><th>Description</th></tr></thead><tbody><tr><td><code>--uses</code></td><td><em>string</em></td><td></td><td>give: how many answers at most in a window, 1 to 20.</td></tr><tr><td><code>--per</code></td><td><em>string</em></td><td></td><td>give: the window, 1d, 7d or 30d.</td></tr><tr><td><code>--until</code></td><td><em>string</em></td><td></td><td>give: the end, a date (YYYY-MM-DD) or an ISO time, 90 days ahead at most.</td></tr><tr><td><code>--json</code></td><td><em>flag</em></td><td></td><td>Print the answer as JSON.</td></tr><tr><td><code>--server</code></td><td><em>string</em></td><td></td><td>The machine&#39;s server. By default the one this Mac runs, found by itself; for another, its token comes from the ALTA_TOKEN environment variable, never from an argument.</td></tr></tbody></table></div><h2 id="exit-codes" tabindex="-1">Exit codes <a class="header-anchor" href="#exit-codes" aria-label="Permalink to “Exit codes”">​</a></h2><div class="alta-params is-compact"><table tabindex="0"><thead><tr><th>Name</th><th>Description</th></tr></thead><tbody><tr><td><code>0</code></td><td>ok</td></tr><tr><td><code>1</code></td><td>problems found</td></tr><tr><td><code>2</code></td><td>bad usage</td></tr><tr><td><code>3</code></td><td>not in this version</td></tr></tbody></table></div></div><div class="alta-api-code"><h2 id="examples" tabindex="-1">Examples <a class="header-anchor" href="#examples" aria-label="Permalink to “Examples”">​</a></h2>`);
	_push(ssrRenderComponent(_component_ToolTabs, null, {
		cli: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<p class="alta-api-caption"${_scopeId}>The agreements of this machine</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> agreements</span><span style="color:#9ECBFF;"${_scopeId}> list</span></span></code></pre></div></div><p class="alta-api-caption is-note"${_scopeId}>Talks to the machine&#39;s server (ALTA_TOKEN set): it prints the plan, then each change and the proofs.</p><p class="alta-api-caption"${_scopeId}>Let the review of drafts go, three times a week, until the end of January</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> agreements</span><span style="color:#9ECBFF;"${_scopeId}> give</span><span style="color:#9ECBFF;"${_scopeId}> acme/social-posts</span><span style="color:#9ECBFF;"${_scopeId}> weekly-posts</span><span style="color:#9ECBFF;"${_scopeId}> review-drafts</span><span style="color:#79B8FF;"${_scopeId}> --uses</span><span style="color:#79B8FF;"${_scopeId}> 3</span><span style="color:#79B8FF;"${_scopeId}> --per</span><span style="color:#9ECBFF;"${_scopeId}> 7d</span><span style="color:#79B8FF;"${_scopeId}> --until</span><span style="color:#9ECBFF;"${_scopeId}> 2027-01-31</span></span></code></pre></div></div><p class="alta-api-caption is-note"${_scopeId}>Talks to the machine&#39;s server (ALTA_TOKEN set): it prints the plan, then each change and the proofs.</p><p class="alta-api-caption"${_scopeId}>Stop them all</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> agreements</span><span style="color:#9ECBFF;"${_scopeId}> pause</span></span></code></pre></div></div><p class="alta-api-caption is-note"${_scopeId}>Talks to the machine&#39;s server (ALTA_TOKEN set): it prints the plan, then each change and the proofs.</p>`);
			else return [
				createVNode("p", { class: "alta-api-caption" }, "The agreements of this machine"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " agreements"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " list")
					])])])
				])]),
				createVNode("p", { class: "alta-api-caption is-note" }, "Talks to the machine's server (ALTA_TOKEN set): it prints the plan, then each change and the proofs."),
				createVNode("p", { class: "alta-api-caption" }, "Let the review of drafts go, three times a week, until the end of January"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " agreements"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " give"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " acme/social-posts"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " weekly-posts"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " review-drafts"),
						createVNode("span", { style: { "color": "#79B8FF" } }, " --uses"),
						createVNode("span", { style: { "color": "#79B8FF" } }, " 3"),
						createVNode("span", { style: { "color": "#79B8FF" } }, " --per"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " 7d"),
						createVNode("span", { style: { "color": "#79B8FF" } }, " --until"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " 2027-01-31")
					])])])
				])]),
				createVNode("p", { class: "alta-api-caption is-note" }, "Talks to the machine's server (ALTA_TOKEN set): it prints the plan, then each change and the proofs."),
				createVNode("p", { class: "alta-api-caption" }, "Stop them all"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " agreements"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " pause")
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
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("reference/cli/agreements.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var agreements_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, agreements_default as default };
