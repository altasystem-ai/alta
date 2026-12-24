import { createVNode, resolveComponent, useSSRContext, withCtx } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/reference/cli/verify.md
var __pageData = JSON.parse("{\"title\":\"alta verify\",\"description\":\"alta verify: recomputes the tree digest, checks it is the one an attestation signed and who signed it (offline); prints the chart's risk level.\",\"frontmatter\":{\"title\":\"alta verify\",\"type\":\"reference\",\"split\":true,\"aside\":false,\"outline\":[2,2],\"description\":\"alta verify: recomputes the tree digest, checks it is the one an attestation signed and who signed it (offline); prints the chart's risk level.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/reference/cli/verify.md\"}]]},\"headers\":[],\"relativePath\":\"reference/cli/verify.md\",\"filePath\":\"reference/cli/verify.md\"}");
var _sfc_main = { name: "reference/cli/verify.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_ToolTabs = resolveComponent("ToolTabs");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="alta-verify" tabindex="-1"><code>alta verify</code> <a class="header-anchor" href="#alta-verify" aria-label="Permalink to “alta verify”">​</a></h1><p>Recomputes the tree digest, checks it is the one an attestation signed and who signed it (offline); prints the chart&#39;s risk level; exit 1 if not verified.</p><div class="alta-api"><div class="alta-api-text"><h2 id="usage" tabindex="-1">Usage <a class="header-anchor" href="#usage" aria-label="Permalink to “Usage”">​</a></h2><div class="alta-usage"><div class="language-text" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span>alta verify &lt;chart folder | archive | index.json&gt; [--attestation &lt;file&gt;] [--key &lt;public key file&gt; | --repo &lt;name&gt;] [--json]</span></span></code></pre></div></div><h2 id="arguments" tabindex="-1">Arguments <a class="header-anchor" href="#arguments" aria-label="Permalink to “Arguments”">​</a></h2><div class="alta-params"><table tabindex="0"><thead><tr><th>Name</th><th></th><th>Description</th></tr></thead><tbody><tr><td><code>path</code></td><td><strong>required</strong></td><td>A chart folder, an archive of alta package, or an index.json (then its index.json.sig is checked).</td></tr></tbody></table></div><h2 id="options" tabindex="-1">Options <a class="header-anchor" href="#options" aria-label="Permalink to “Options”">​</a></h2><div class="alta-params"><table tabindex="0"><thead><tr><th>Name</th><th>Type</th><th>Default</th><th>Description</th></tr></thead><tbody><tr><td><code>--attestation</code></td><td><em>string</em></td><td><em>Default: <code>&lt;id&gt;-&lt;version&gt;.publish.intoto.json next to it, or here</code></em></td><td>The attestation file (a DSSE envelope).</td></tr><tr><td><code>--key</code></td><td><em>string</em></td><td></td><td>A file holding the Ed25519 public key to trust (32 bytes in base64, or a PEM &quot;PUBLIC KEY&quot;).</td></tr><tr><td><code>--repo</code></td><td><em>string</em></td><td></td><td>Trust the keys a repository added here gives: its publishers&#39; keys (a revoked key is refused) and the key given to alta repo add.</td></tr><tr><td><code>--json</code></td><td><em>flag</em></td><td></td><td>Print the result (alta.verify/1) as JSON.</td></tr></tbody></table></div><h2 id="exit-codes" tabindex="-1">Exit codes <a class="header-anchor" href="#exit-codes" aria-label="Permalink to “Exit codes”">​</a></h2><div class="alta-params is-compact"><table tabindex="0"><thead><tr><th>Name</th><th>Description</th></tr></thead><tbody><tr><td><code>0</code></td><td>ok</td></tr><tr><td><code>1</code></td><td>problems found</td></tr><tr><td><code>2</code></td><td>bad usage</td></tr><tr><td><code>3</code></td><td>not in this version</td></tr></tbody></table></div></div><div class="alta-api-code"><h2 id="examples" tabindex="-1">Examples <a class="header-anchor" href="#examples" aria-label="Permalink to “Examples”">​</a></h2>`);
	_push(ssrRenderComponent(_component_ToolTabs, null, {
		cli: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<p class="alta-api-caption"${_scopeId}>Check a chart against its publisher&#39;s key</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> verify</span><span style="color:#9ECBFF;"${_scopeId}> reading-log</span><span style="color:#79B8FF;"${_scopeId}> --key</span><span style="color:#9ECBFF;"${_scopeId}> quiet-lab.pub</span></span></code></pre></div></div><p class="alta-api-caption is-note"${_scopeId}>Reaches the repository&#39;s address (the only commands that use the network): it prints what it fetched and checked.</p><p class="alta-api-caption"${_scopeId}>Against the keys of a repository added here</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> verify</span><span style="color:#9ECBFF;"${_scopeId}> reading-log-0.2.0.alta.tar</span><span style="color:#79B8FF;"${_scopeId}> --repo</span><span style="color:#9ECBFF;"${_scopeId}> community</span></span></code></pre></div></div><p class="alta-api-caption is-note"${_scopeId}>Reaches the repository&#39;s address (the only commands that use the network): it prints what it fetched and checked.</p>`);
			else return [
				createVNode("p", { class: "alta-api-caption" }, "Check a chart against its publisher's key"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " verify"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " reading-log"),
						createVNode("span", { style: { "color": "#79B8FF" } }, " --key"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " quiet-lab.pub")
					])])])
				])]),
				createVNode("p", { class: "alta-api-caption is-note" }, "Reaches the repository's address (the only commands that use the network): it prints what it fetched and checked."),
				createVNode("p", { class: "alta-api-caption" }, "Against the keys of a repository added here"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " verify"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " reading-log-0.2.0.alta.tar"),
						createVNode("span", { style: { "color": "#79B8FF" } }, " --repo"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " community")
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
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("reference/cli/verify.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var verify_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, verify_default as default };
