import { createVNode, resolveComponent, useSSRContext, withCtx } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/reference/cli/project.md
var __pageData = JSON.parse("{\"title\":\"alta project\",\"description\":\"alta project: the projects of a space, through its server: the folders of the owner's, under git, that the space works on.\",\"frontmatter\":{\"title\":\"alta project\",\"type\":\"reference\",\"split\":true,\"aside\":false,\"outline\":[2,2],\"description\":\"alta project: the projects of a space, through its server: the folders of the owner's, under git, that the space works on.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/reference/cli/project.md\"}]]},\"headers\":[],\"relativePath\":\"reference/cli/project.md\",\"filePath\":\"reference/cli/project.md\"}");
var _sfc_main = { name: "reference/cli/project.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_ToolTabs = resolveComponent("ToolTabs");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="alta-project" tabindex="-1"><code>alta project</code> <a class="header-anchor" href="#alta-project" aria-label="Permalink to “alta project”">​</a></h1><p>The projects of a space, through its server: the folders of the owner&#39;s, under git, that the space works on; a chart installed once per project (a development team) goes into one. Add one, rename one, remove one once its charts are removed (its folder is never moved or deleted), ask its development team to do something.</p><div class="alta-api"><div class="alta-api-text"><h2 id="usage" tabindex="-1">Usage <a class="header-anchor" href="#usage" aria-label="Permalink to “Usage”">​</a></h2><div class="alta-usage"><div class="language-text" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span>alta project list --space &lt;id&gt; [--json] | add &lt;id&gt; --space &lt;id&gt; --title &quot;&lt;title&gt;&quot; --path &lt;dir&gt; | rename &lt;id&gt; --space &lt;id&gt; &quot;&lt;title&gt;&quot; | remove &lt;id&gt; --space &lt;id&gt; [--yes] | ask &lt;id&gt; --space &lt;id&gt; &quot;&lt;request&gt;&quot; | --file &lt;path&gt; [--tool &lt;tool&gt;] [--yes] [--server &lt;url&gt;]</span></span></code></pre></div></div><h2 id="arguments" tabindex="-1">Arguments <a class="header-anchor" href="#arguments" aria-label="Permalink to “Arguments”">​</a></h2><div class="alta-params"><table tabindex="0"><thead><tr><th>Name</th><th></th><th>Description</th></tr></thead><tbody><tr><td>\`list</td><td>add</td><td>rename</td></tr><tr><td><code>id</code></td><td><em>optional</em></td><td>add, rename, remove, ask: the project&#39;s id, 2 to 32 lower-case letters, digits and dashes, starting with a letter, with no -- (the reserved words of a space id are refused).</td></tr><tr><td>\`title</td><td>request\`</td><td><em>optional</em></td></tr></tbody></table></div><h2 id="options" tabindex="-1">Options <a class="header-anchor" href="#options" aria-label="Permalink to “Options”">​</a></h2><div class="alta-params"><table tabindex="0"><thead><tr><th>Name</th><th>Type</th><th>Default</th><th>Description</th></tr></thead><tbody><tr><td><code>--space</code></td><td><em>string</em></td><td></td><td>The space of the project (its id; alta space list).</td></tr><tr><td><code>--title</code></td><td><em>string</em></td><td></td><td>add: the project&#39;s title, one line, 1 to 60 characters, shown as written.</td></tr><tr><td><code>--path</code></td><td><em>string</em></td><td></td><td>add: the project&#39;s folder, the top of a git work tree inside the home folder (a relative path is read from the current folder).</td></tr><tr><td><code>--file</code></td><td><em>string</em></td><td></td><td>ask: a text file holding the request, read by the command and sent in the body of the plan.</td></tr><tr><td><code>--tool</code></td><td><em>string</em></td><td></td><td>ask: the coding tool of the team (claude-code, the only one verified). By default, the project&#39;s own tool list says.</td></tr><tr><td><code>--yes</code></td><td><em>flag</em></td><td></td><td>remove, ask: the owner&#39;s yes. Without it, nothing changes (ask asks it on a terminal).</td></tr><tr><td><code>--json</code></td><td><em>flag</em></td><td></td><td>Print the server&#39;s answer as JSON.</td></tr><tr><td><code>--server</code></td><td><em>string</em></td><td></td><td>The machine&#39;s server. By default the one this Mac runs, found by itself; for another, its token comes from the ALTA_TOKEN environment variable, never from an argument.</td></tr></tbody></table></div><h2 id="exit-codes" tabindex="-1">Exit codes <a class="header-anchor" href="#exit-codes" aria-label="Permalink to “Exit codes”">​</a></h2><div class="alta-params is-compact"><table tabindex="0"><thead><tr><th>Name</th><th>Description</th></tr></thead><tbody><tr><td><code>0</code></td><td>ok</td></tr><tr><td><code>1</code></td><td>problems found</td></tr><tr><td><code>2</code></td><td>bad usage</td></tr><tr><td><code>3</code></td><td>not in this version</td></tr></tbody></table></div></div><div class="alta-api-code"><h2 id="examples" tabindex="-1">Examples <a class="header-anchor" href="#examples" aria-label="Permalink to “Examples”">​</a></h2>`);
	_push(ssrRenderComponent(_component_ToolTabs, null, {
		cli: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<p class="alta-api-caption"${_scopeId}>The projects of a space</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> project</span><span style="color:#9ECBFF;"${_scopeId}> list</span><span style="color:#79B8FF;"${_scopeId}> --space</span><span style="color:#9ECBFF;"${_scopeId}> atelier-nord</span></span></code></pre></div></div><p class="alta-api-caption is-note"${_scopeId}>Reads the machine&#39;s state document from its server (GET /api/system), with the time it was computed; it changes nothing.</p><p class="alta-api-caption"${_scopeId}>Add a project</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> project</span><span style="color:#9ECBFF;"${_scopeId}> add</span><span style="color:#9ECBFF;"${_scopeId}> site</span><span style="color:#79B8FF;"${_scopeId}> --space</span><span style="color:#9ECBFF;"${_scopeId}> atelier-nord</span><span style="color:#79B8FF;"${_scopeId}> --title</span><span style="color:#9ECBFF;"${_scopeId}> &quot;Site&quot;</span><span style="color:#79B8FF;"${_scopeId}> --path</span><span style="color:#9ECBFF;"${_scopeId}> ~/code/atelier-site</span></span></code></pre></div></div><p class="alta-api-caption is-note"${_scopeId}>Talks to the machine&#39;s server (ALTA_TOKEN set): it prints the plan, then each change and the proofs.</p><p class="alta-api-caption"${_scopeId}>Rename it</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> project</span><span style="color:#9ECBFF;"${_scopeId}> rename</span><span style="color:#9ECBFF;"${_scopeId}> site</span><span style="color:#79B8FF;"${_scopeId}> --space</span><span style="color:#9ECBFF;"${_scopeId}> atelier-nord</span><span style="color:#9ECBFF;"${_scopeId}> &quot;Site vitrine&quot;</span></span></code></pre></div></div><p class="alta-api-caption is-note"${_scopeId}>Talks to the machine&#39;s server (ALTA_TOKEN set): it prints the plan, then each change and the proofs.</p><p class="alta-api-caption"${_scopeId}>What removing it does, nothing changed</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> project</span><span style="color:#9ECBFF;"${_scopeId}> remove</span><span style="color:#9ECBFF;"${_scopeId}> site</span><span style="color:#79B8FF;"${_scopeId}> --space</span><span style="color:#9ECBFF;"${_scopeId}> atelier-nord</span></span></code></pre></div></div><p class="alta-api-caption is-note"${_scopeId}>Talks to the machine&#39;s server (ALTA_TOKEN set): it prints the plan, then each change and the proofs.</p><p class="alta-api-caption"${_scopeId}>Remove it</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> project</span><span style="color:#9ECBFF;"${_scopeId}> remove</span><span style="color:#9ECBFF;"${_scopeId}> site</span><span style="color:#79B8FF;"${_scopeId}> --space</span><span style="color:#9ECBFF;"${_scopeId}> atelier-nord</span><span style="color:#79B8FF;"${_scopeId}> --yes</span></span></code></pre></div></div><p class="alta-api-caption is-note"${_scopeId}>Talks to the machine&#39;s server (ALTA_TOKEN set): it prints the plan, then each change and the proofs.</p><p class="alta-api-caption"${_scopeId}>Ask its development team</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> project</span><span style="color:#9ECBFF;"${_scopeId}> ask</span><span style="color:#9ECBFF;"${_scopeId}> site</span><span style="color:#79B8FF;"${_scopeId}> --space</span><span style="color:#9ECBFF;"${_scopeId}> atelier-nord</span><span style="color:#9ECBFF;"${_scopeId}> &quot;Add a contact page&quot;</span></span></code></pre></div></div><p class="alta-api-caption is-note"${_scopeId}>Talks to the machine&#39;s server (ALTA_TOKEN set): it prints the plan, then each change and the proofs.</p><p class="alta-api-caption"${_scopeId}>A longer request, from a file</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> project</span><span style="color:#9ECBFF;"${_scopeId}> ask</span><span style="color:#9ECBFF;"${_scopeId}> site</span><span style="color:#79B8FF;"${_scopeId}> --space</span><span style="color:#9ECBFF;"${_scopeId}> atelier-nord</span><span style="color:#79B8FF;"${_scopeId}> --file</span><span style="color:#9ECBFF;"${_scopeId}> request.md</span><span style="color:#79B8FF;"${_scopeId}> --yes</span></span></code></pre></div></div><p class="alta-api-caption is-note"${_scopeId}>Talks to the machine&#39;s server (ALTA_TOKEN set): it prints the plan, then each change and the proofs.</p>`);
			else return [
				createVNode("p", { class: "alta-api-caption" }, "The projects of a space"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " project"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " list"),
						createVNode("span", { style: { "color": "#79B8FF" } }, " --space"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " atelier-nord")
					])])])
				])]),
				createVNode("p", { class: "alta-api-caption is-note" }, "Reads the machine's state document from its server (GET /api/system), with the time it was computed; it changes nothing."),
				createVNode("p", { class: "alta-api-caption" }, "Add a project"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " project"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " add"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " site"),
						createVNode("span", { style: { "color": "#79B8FF" } }, " --space"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " atelier-nord"),
						createVNode("span", { style: { "color": "#79B8FF" } }, " --title"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " \"Site\""),
						createVNode("span", { style: { "color": "#79B8FF" } }, " --path"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " ~/code/atelier-site")
					])])])
				])]),
				createVNode("p", { class: "alta-api-caption is-note" }, "Talks to the machine's server (ALTA_TOKEN set): it prints the plan, then each change and the proofs."),
				createVNode("p", { class: "alta-api-caption" }, "Rename it"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " project"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " rename"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " site"),
						createVNode("span", { style: { "color": "#79B8FF" } }, " --space"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " atelier-nord"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " \"Site vitrine\"")
					])])])
				])]),
				createVNode("p", { class: "alta-api-caption is-note" }, "Talks to the machine's server (ALTA_TOKEN set): it prints the plan, then each change and the proofs."),
				createVNode("p", { class: "alta-api-caption" }, "What removing it does, nothing changed"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " project"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " remove"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " site"),
						createVNode("span", { style: { "color": "#79B8FF" } }, " --space"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " atelier-nord")
					])])])
				])]),
				createVNode("p", { class: "alta-api-caption is-note" }, "Talks to the machine's server (ALTA_TOKEN set): it prints the plan, then each change and the proofs."),
				createVNode("p", { class: "alta-api-caption" }, "Remove it"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " project"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " remove"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " site"),
						createVNode("span", { style: { "color": "#79B8FF" } }, " --space"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " atelier-nord"),
						createVNode("span", { style: { "color": "#79B8FF" } }, " --yes")
					])])])
				])]),
				createVNode("p", { class: "alta-api-caption is-note" }, "Talks to the machine's server (ALTA_TOKEN set): it prints the plan, then each change and the proofs."),
				createVNode("p", { class: "alta-api-caption" }, "Ask its development team"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " project"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " ask"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " site"),
						createVNode("span", { style: { "color": "#79B8FF" } }, " --space"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " atelier-nord"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " \"Add a contact page\"")
					])])])
				])]),
				createVNode("p", { class: "alta-api-caption is-note" }, "Talks to the machine's server (ALTA_TOKEN set): it prints the plan, then each change and the proofs."),
				createVNode("p", { class: "alta-api-caption" }, "A longer request, from a file"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " project"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " ask"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " site"),
						createVNode("span", { style: { "color": "#79B8FF" } }, " --space"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " atelier-nord"),
						createVNode("span", { style: { "color": "#79B8FF" } }, " --file"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " request.md"),
						createVNode("span", { style: { "color": "#79B8FF" } }, " --yes")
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
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("reference/cli/project.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var project_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, project_default as default };
