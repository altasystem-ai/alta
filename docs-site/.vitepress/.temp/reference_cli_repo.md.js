import { createTextVNode, createVNode, resolveComponent, useSSRContext, withCtx } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/reference/cli/repo.md
var __pageData = JSON.parse("{\"title\":\"alta repo\",\"description\":\"alta repo: where this machine installs charts from: its folders and the repositories you add; update fetches their indexes (the only network use, with pull).\",\"frontmatter\":{\"title\":\"alta repo\",\"type\":\"reference\",\"split\":true,\"aside\":false,\"outline\":[2,2],\"description\":\"alta repo: where this machine installs charts from: its folders and the repositories you add; update fetches their indexes (the only network use, with pull).\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/reference/cli/repo.md\"}]]},\"headers\":[],\"relativePath\":\"reference/cli/repo.md\",\"filePath\":\"reference/cli/repo.md\"}");
var _sfc_main = { name: "reference/cli/repo.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_ToolTabs = resolveComponent("ToolTabs");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="alta-repo" tabindex="-1"><code>alta repo</code> <a class="header-anchor" href="#alta-repo" aria-label="Permalink to “alta repo”">​</a></h1><p>Where this machine installs charts from: its folders and the repositories you add; update fetches their indexes (the only network use, with pull).</p><div class="alta-api"><div class="alta-api-text"><h2 id="usage" tabindex="-1">Usage <a class="header-anchor" href="#usage" aria-label="Permalink to “Usage”">​</a></h2><div class="alta-usage"><div class="language-text" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span>alta repo list | add &lt;name&gt; &lt;url&gt; [--key &lt;file&gt;] [--insecure-unsigned] | remove &lt;name&gt; | update [&lt;name&gt;] | index &lt;folder&gt; [--out &lt;file&gt;] [--archives &lt;url&gt;] [--checkouts &lt;dir&gt;] [--commit &lt;sha&gt;] [--previous &lt;file&gt;] | sign &lt;index.json&gt; --key &lt;private key file&gt; [--out &lt;file&gt;] | search [&lt;words&gt;] [--json]</span></span></code></pre></div></div><h2 id="arguments" tabindex="-1">Arguments <a class="header-anchor" href="#arguments" aria-label="Permalink to “Arguments”">​</a></h2><div class="alta-params"><table tabindex="0"><thead><tr><th>Name</th><th></th><th>Description</th></tr></thead><tbody><tr><td>\`list</td><td>add</td><td>remove</td></tr><tr><td><code>name</code></td><td><em>optional</em></td><td>add, remove, update: the repository&#39;s name, lower-case letters, digits and dashes.</td></tr><tr><td><code>url</code></td><td><em>optional</em></td><td>add: the https address of its index.json (no user name or password in it).</td></tr></tbody></table></div><h2 id="options" tabindex="-1">Options <a class="header-anchor" href="#options" aria-label="Permalink to “Options”">​</a></h2><div class="alta-params"><table tabindex="0"><thead><tr><th>Name</th><th>Type</th><th>Default</th><th>Description</th></tr></thead><tbody><tr><td><code>--key</code></td><td><em>string</em></td><td></td><td>add: a file holding the repository&#39;s Ed25519 public key; every index is checked against it. sign: the file of the private key (or ALTA_SIGNING_KEY_FILE), readable by its owner only.</td></tr><tr><td><code>--insecure-unsigned</code></td><td><em>flag</em></td><td></td><td>add: accept its index without a signature; a warning is printed at every use.</td></tr><tr><td><code>--out</code></td><td><em>string</em></td><td><em>Default: <code>&lt;folder&gt;/index.json</code></em></td><td>index: where to write the index. sign: where to write the signature (default <code>&lt;index.json&gt;</code>.sig).</td></tr><tr><td><code>--archives</code></td><td><em>string</em></td><td></td><td>index: the https address the archives will be served from; writes them next to the index.</td></tr><tr><td><code>--checkouts</code></td><td><em>string</em></td><td></td><td>index: a folder holding, per chart of sources/, its content at the pointed commit.</td></tr><tr><td><code>--commit</code></td><td><em>string</em></td><td></td><td>index: the full commit of the repository, for the charts kept in it.</td></tr><tr><td><code>--previous</code></td><td><em>string</em></td><td></td><td>index: an earlier index whose older versions are kept.</td></tr><tr><td><code>--locality</code></td><td><em>string</em></td><td></td><td>search: local, local-first or cloud.</td></tr><tr><td><code>--kind</code></td><td><em>string</em></td><td></td><td>search: one kind of chart.</td></tr><tr><td><code>--tier</code></td><td><em>string</em></td><td></td><td>search: official, verified or community.</td></tr><tr><td><code>--free</code></td><td><em>flag</em></td><td></td><td>search: free charts only.</td></tr><tr><td><code>--fits</code></td><td><em>flag</em></td><td></td><td>search: charts that support this machine only.</td></tr><tr><td><code>--repo</code></td><td><em>string</em></td><td></td><td>search: one repository only.</td></tr><tr><td><code>--json</code></td><td><em>flag</em></td><td></td><td>Print the result as JSON.</td></tr></tbody></table></div><h2 id="exit-codes" tabindex="-1">Exit codes <a class="header-anchor" href="#exit-codes" aria-label="Permalink to “Exit codes”">​</a></h2><div class="alta-params is-compact"><table tabindex="0"><thead><tr><th>Name</th><th>Description</th></tr></thead><tbody><tr><td><code>0</code></td><td>ok</td></tr><tr><td><code>1</code></td><td>problems found</td></tr><tr><td><code>2</code></td><td>bad usage</td></tr><tr><td><code>3</code></td><td>not in this version</td></tr></tbody></table></div></div><div class="alta-api-code"><h2 id="examples" tabindex="-1">Examples <a class="header-anchor" href="#examples" aria-label="Permalink to “Examples”">​</a></h2>`);
	_push(ssrRenderComponent(_component_ToolTabs, null, {
		cli: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<p class="alta-api-caption"${_scopeId}>Where charts come from</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> repo</span><span style="color:#9ECBFF;"${_scopeId}> list</span></span></code></pre></div></div><div class="alta-code is-output" data-lines="5"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>modules         25 charts  this repository: modules/</span></span>
<span class="line"${_scopeId}><span${_scopeId}>agents           1 charts  this repository: agents/</span></span>
<span class="line"${_scopeId}><span${_scopeId}>engine           1 charts  this repository: engine/</span></span>
<span class="line"${_scopeId}><span${_scopeId}>announced        1 charts  this repository: announced/</span></span>
<span class="line"${_scopeId}><span${_scopeId}>alta             - charts  https://registry.altasystem.ai/index.json  never updated (alta repo update)</span></span></code></pre></div></div><p class="alta-api-caption"${_scopeId}>Add a repository, with its public key</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> repo</span><span style="color:#9ECBFF;"${_scopeId}> add</span><span style="color:#9ECBFF;"${_scopeId}> community</span><span style="color:#9ECBFF;"${_scopeId}> https://charts.example.org/index.json</span><span style="color:#79B8FF;"${_scopeId}> --key</span><span style="color:#9ECBFF;"${_scopeId}> community.pub</span></span></code></pre></div></div><p class="alta-api-caption is-note"${_scopeId}>Reaches the repository&#39;s address (the only commands that use the network): it prints what it fetched and checked.</p><p class="alta-api-caption"${_scopeId}>Fetch its index</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> repo</span><span style="color:#9ECBFF;"${_scopeId}> update</span><span style="color:#9ECBFF;"${_scopeId}> community</span></span></code></pre></div></div><p class="alta-api-caption is-note"${_scopeId}>Reaches the repository&#39;s address (the only commands that use the network): it prints what it fetched and checked.</p><p class="alta-api-caption"${_scopeId}>Find a chart</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> repo</span><span style="color:#9ECBFF;"${_scopeId}> search</span><span style="color:#9ECBFF;"${_scopeId}> brief</span></span></code></pre></div></div><div class="alta-code is-output" data-lines="3"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>CHART                    VERSION    KIND        LOCALITY        REPO           SUMMARY</span></span>
<span class="line"${_scopeId}><span${_scopeId}>briefing                 0.3.4      module      cloud           modules        Morning and bedtime A5 briefs and the morning podcast, delivered to the tablet, annotations watched.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>people-digest            0.3.1      module      cloud           modules        A daily private digest of close ones: WhatsApp history, and what they post on Facebook, Instagram and X, read in the browser, for the morning brief.</span></span></code></pre></div></div>`);
			else return [
				createVNode("p", { class: "alta-api-caption" }, "Where charts come from"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " repo"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " list")
					])])])
				])]),
				createVNode("div", {
					class: "alta-code is-output",
					"data-lines": "5"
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
						createVNode("span", { class: "line" }, [createVNode("span", null, "modules         25 charts  this repository: modules/")]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [createVNode("span", null, "agents           1 charts  this repository: agents/")]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [createVNode("span", null, "engine           1 charts  this repository: engine/")]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [createVNode("span", null, "announced        1 charts  this repository: announced/")]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [createVNode("span", null, "alta             - charts  https://registry.altasystem.ai/index.json  never updated (alta repo update)")])
					])])
				])]),
				createVNode("p", { class: "alta-api-caption" }, "Add a repository, with its public key"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " repo"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " add"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " community"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " https://charts.example.org/index.json"),
						createVNode("span", { style: { "color": "#79B8FF" } }, " --key"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " community.pub")
					])])])
				])]),
				createVNode("p", { class: "alta-api-caption is-note" }, "Reaches the repository's address (the only commands that use the network): it prints what it fetched and checked."),
				createVNode("p", { class: "alta-api-caption" }, "Fetch its index"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " repo"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " update"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " community")
					])])])
				])]),
				createVNode("p", { class: "alta-api-caption is-note" }, "Reaches the repository's address (the only commands that use the network): it prints what it fetched and checked."),
				createVNode("p", { class: "alta-api-caption" }, "Find a chart"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " repo"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " search"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " brief")
					])])])
				])]),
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
						createVNode("span", { class: "line" }, [createVNode("span", null, "CHART                    VERSION    KIND        LOCALITY        REPO           SUMMARY")]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [createVNode("span", null, "briefing                 0.3.4      module      cloud           modules        Morning and bedtime A5 briefs and the morning podcast, delivered to the tablet, annotations watched.")]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [createVNode("span", null, "people-digest            0.3.1      module      cloud           modules        A daily private digest of close ones: WhatsApp history, and what they post on Facebook, Instagram and X, read in the browser, for the morning brief.")])
					])])
				])])
			];
		}),
		_: 1
	}, _parent));
	_push(`</div></div><h2 id="see-also" tabindex="-1">See also <a class="header-anchor" href="#see-also" aria-label="Permalink to “See also”">​</a></h2><ul><li><a href="/marketplace/add-a-repository">Add a repository</a></li><li><a href="/marketplace/run-a-repository">Run a charts repository</a></li><li><a href="/reference/cli/search">alta search</a></li><li><a href="/reference/cli/pull">alta pull</a></li></ul></div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("reference/cli/repo.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var repo_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, repo_default as default };
