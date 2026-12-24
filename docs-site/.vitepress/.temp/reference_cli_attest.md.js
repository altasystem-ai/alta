import { createVNode, resolveComponent, useSSRContext, withCtx } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/reference/cli/attest.md
var __pageData = JSON.parse("{\"title\":\"alta attest\",\"description\":\"alta attest: for publishers and reviewers: signs a statement that names the chart's id, version and tree digest; writes <id>-<version>.<type>.intoto.json.\",\"frontmatter\":{\"title\":\"alta attest\",\"type\":\"reference\",\"split\":true,\"aside\":false,\"outline\":[2,2],\"description\":\"alta attest: for publishers and reviewers: signs a statement that names the chart's id, version and tree digest; writes <id>-<version>.<type>.intoto.json.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/reference/cli/attest.md\"}]]},\"headers\":[],\"relativePath\":\"reference/cli/attest.md\",\"filePath\":\"reference/cli/attest.md\"}");
var _sfc_main = { name: "reference/cli/attest.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_ToolTabs = resolveComponent("ToolTabs");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="alta-attest" tabindex="-1"><code>alta attest</code> <a class="header-anchor" href="#alta-attest" aria-label="Permalink to “alta attest”">​</a></h1><p>For publishers and reviewers: signs a statement that names the chart&#39;s id, version and tree digest; writes <code>&lt;id&gt;</code>-<code>&lt;version&gt;</code>.<code>&lt;type&gt;</code>.intoto.json.</p><div class="alta-api"><div class="alta-api-text"><h2 id="usage" tabindex="-1">Usage <a class="header-anchor" href="#usage" aria-label="Permalink to “Usage”">​</a></h2><div class="alta-usage"><div class="language-text" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span>alta attest &lt;dir|archive&gt; --key &lt;private key file&gt; [--type publish|review] [--audit &lt;status&gt;] [--tier &lt;tier&gt;] [--out &lt;file&gt;] [--json]</span></span></code></pre></div></div><h2 id="arguments" tabindex="-1">Arguments <a class="header-anchor" href="#arguments" aria-label="Permalink to “Arguments”">​</a></h2><div class="alta-params"><table tabindex="0"><thead><tr><th>Name</th><th></th><th>Description</th></tr></thead><tbody><tr><td>\`dir</td><td>archive\`</td><td><strong>required</strong></td></tr></tbody></table></div><h2 id="options" tabindex="-1">Options <a class="header-anchor" href="#options" aria-label="Permalink to “Options”">​</a></h2><div class="alta-params"><table tabindex="0"><thead><tr><th>Name</th><th>Type</th><th>Default</th><th>Description</th></tr></thead><tbody><tr><td><code>--key</code></td><td><em>string</em></td><td><em>Default: ALTA_SIGNING_KEY_FILE</em></td><td>The file of your Ed25519 private key (PEM), readable by you only. Never the key itself.</td></tr><tr><td><code>--type</code></td><td><em>string</em></td><td><em>Default: publish</em></td><td>publish: you publish these files. review: you reviewed them (needs --audit and --tier).</td></tr><tr><td><code>--audit</code></td><td><em>string</em></td><td></td><td>review: the audit status, pass, review, warn, malicious, pending or error.</td></tr><tr><td><code>--tier</code></td><td><em>string</em></td><td></td><td>review: official, verified or community.</td></tr><tr><td><code>--out</code></td><td><em>string</em></td><td><em>Default: <code>&lt;id&gt;-&lt;version&gt;.&lt;type&gt;.intoto.json</code></em></td><td>Where to write the attestation (never inside the chart folder: it would change the digest).</td></tr><tr><td><code>--json</code></td><td><em>flag</em></td><td></td><td>Print the result (alta.attest/1) as JSON.</td></tr></tbody></table></div><h2 id="exit-codes" tabindex="-1">Exit codes <a class="header-anchor" href="#exit-codes" aria-label="Permalink to “Exit codes”">​</a></h2><div class="alta-params is-compact"><table tabindex="0"><thead><tr><th>Name</th><th>Description</th></tr></thead><tbody><tr><td><code>0</code></td><td>ok</td></tr><tr><td><code>1</code></td><td>problems found</td></tr><tr><td><code>2</code></td><td>bad usage</td></tr><tr><td><code>3</code></td><td>not in this version</td></tr></tbody></table></div></div><div class="alta-api-code"><h2 id="examples" tabindex="-1">Examples <a class="header-anchor" href="#examples" aria-label="Permalink to “Examples”">​</a></h2>`);
	_push(ssrRenderComponent(_component_ToolTabs, null, {
		cli: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<p class="alta-api-caption"${_scopeId}>Sign what you publish</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> attest</span><span style="color:#9ECBFF;"${_scopeId}> my-agent</span><span style="color:#79B8FF;"${_scopeId}> --key</span><span style="color:#9ECBFF;"${_scopeId}> ~/.config/alta/keys/publisher.key</span></span></code></pre></div></div><p class="alta-api-caption is-note"${_scopeId}>Reaches the repository&#39;s address (the only commands that use the network): it prints what it fetched and checked.</p>`);
			else return [
				createVNode("p", { class: "alta-api-caption" }, "Sign what you publish"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " attest"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " my-agent"),
						createVNode("span", { style: { "color": "#79B8FF" } }, " --key"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " ~/.config/alta/keys/publisher.key")
					])])])
				])]),
				createVNode("p", { class: "alta-api-caption is-note" }, "Reaches the repository's address (the only commands that use the network): it prints what it fetched and checked.")
			];
		}),
		_: 1
	}, _parent));
	_push(`</div></div></div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("reference/cli/attest.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var attest_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, attest_default as default };
