import { createVNode, resolveComponent, useSSRContext, withCtx } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/reference/cli/space.md
var __pageData = JSON.parse("{\"title\":\"alta space\",\"description\":\"alta space: the spaces of this machine, through its server: each keeps its charts, its knowledge, its connections and its place to talk apart from the others.\",\"frontmatter\":{\"title\":\"alta space\",\"type\":\"reference\",\"split\":true,\"aside\":false,\"outline\":[2,2],\"description\":\"alta space: the spaces of this machine, through its server: each keeps its charts, its knowledge, its connections and its place to talk apart from the others.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/reference/cli/space.md\"}]]},\"headers\":[],\"relativePath\":\"reference/cli/space.md\",\"filePath\":\"reference/cli/space.md\"}");
var _sfc_main = { name: "reference/cli/space.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_ToolTabs = resolveComponent("ToolTabs");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="alta-space" tabindex="-1"><code>alta space</code> <a class="header-anchor" href="#alta-space" aria-label="Permalink to “alta space”">​</a></h1><p>The spaces of this machine, through its server: each keeps its charts, its knowledge, its connections and its place to talk apart from the others; list them, add one, rename one, remove one once its charts are removed (its folders go to the archive, nothing is deleted).</p><div class="alta-api"><div class="alta-api-text"><h2 id="usage" tabindex="-1">Usage <a class="header-anchor" href="#usage" aria-label="Permalink to “Usage”">​</a></h2><div class="alta-usage"><div class="language-text" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span>alta space list [--json] | add &lt;id&gt; --title &quot;&lt;title&gt;&quot; | rename &lt;id&gt; &quot;&lt;title&gt;&quot; | talk &lt;id&gt; &lt;group&gt; --title &quot;&lt;title&gt;&quot; --provider &lt;id&gt; --for lead|members|all | channel &lt;id&gt; &lt;provider&gt; --uses talk,read [--layout per-person|per-agent] | remove &lt;id&gt; [--yes] [--server &lt;url&gt;]</span></span></code></pre></div></div><h2 id="arguments" tabindex="-1">Arguments <a class="header-anchor" href="#arguments" aria-label="Permalink to “Arguments”">​</a></h2><div class="alta-params"><table tabindex="0"><thead><tr><th>Name</th><th></th><th>Description</th></tr></thead><tbody><tr><td>\`list</td><td>add</td><td>rename</td></tr><tr><td><code>id</code></td><td><em>optional</em></td><td>add, rename, talk, remove: the space&#39;s id, 2 to 32 lower-case letters, digits and dashes, starting with a letter, with no -- (default, machine, all, any, member, spaces and charts are reserved).</td></tr><tr><td>\`title</td><td>group</td><td>provider\`</td></tr></tbody></table></div><h2 id="options" tabindex="-1">Options <a class="header-anchor" href="#options" aria-label="Permalink to “Options”">​</a></h2><div class="alta-params"><table tabindex="0"><thead><tr><th>Name</th><th>Type</th><th>Default</th><th>Description</th></tr></thead><tbody><tr><td><code>--title</code></td><td><em>string</em></td><td></td><td>add: the space&#39;s title; talk: the group&#39;s title. One line, 1 to 60 characters, shown as written.</td></tr><tr><td><code>--provider</code></td><td><em>string</em></td><td></td><td>talk: the group&#39;s channel provider (telegram, inbox, …).</td></tr><tr><td><code>--for</code></td><td><em>string</em></td><td></td><td>talk: who the group is for: lead, members or all.</td></tr><tr><td><code>--uses</code></td><td><em>string</em></td><td></td><td>channel: what the provider is used for, comma-separated: talk (the agents talk with the owner there), read (they read its messages), or both; empty to take it out.</td></tr><tr><td><code>--layout</code></td><td><em>string</em></td><td></td><td>channel: how the agents are laid out, for a provider that offers several: per-person (one group per person, a topic per agent) or per-agent (a private chat per agent, one bot each).</td></tr><tr><td><code>--yes</code></td><td><em>flag</em></td><td></td><td>remove: the owner&#39;s yes. Without it, nothing changes.</td></tr><tr><td><code>--json</code></td><td><em>flag</em></td><td></td><td>Print the server&#39;s answer as JSON.</td></tr><tr><td><code>--server</code></td><td><em>string</em></td><td></td><td>The machine&#39;s server. By default the one this Mac runs, found by itself; for another, its token comes from the ALTA_TOKEN environment variable, never from an argument.</td></tr></tbody></table></div><h2 id="exit-codes" tabindex="-1">Exit codes <a class="header-anchor" href="#exit-codes" aria-label="Permalink to “Exit codes”">​</a></h2><div class="alta-params is-compact"><table tabindex="0"><thead><tr><th>Name</th><th>Description</th></tr></thead><tbody><tr><td><code>0</code></td><td>ok</td></tr><tr><td><code>1</code></td><td>problems found</td></tr><tr><td><code>2</code></td><td>bad usage</td></tr><tr><td><code>3</code></td><td>not in this version</td></tr></tbody></table></div></div><div class="alta-api-code"><h2 id="examples" tabindex="-1">Examples <a class="header-anchor" href="#examples" aria-label="Permalink to “Examples”">​</a></h2>`);
	_push(ssrRenderComponent(_component_ToolTabs, null, {
		cli: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<p class="alta-api-caption"${_scopeId}>The spaces here</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> space</span><span style="color:#9ECBFF;"${_scopeId}> list</span></span></code></pre></div></div><p class="alta-api-caption is-note"${_scopeId}>Reads the machine&#39;s state document from its server (GET /api/system), with the time it was computed; it changes nothing.</p><p class="alta-api-caption"${_scopeId}>Add a space</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> space</span><span style="color:#9ECBFF;"${_scopeId}> add</span><span style="color:#9ECBFF;"${_scopeId}> atelier-nord</span><span style="color:#79B8FF;"${_scopeId}> --title</span><span style="color:#9ECBFF;"${_scopeId}> &quot;Atelier Nord&quot;</span></span></code></pre></div></div><p class="alta-api-caption is-note"${_scopeId}>Talks to the machine&#39;s server (ALTA_TOKEN set): it prints the plan, then each change and the proofs.</p><p class="alta-api-caption"${_scopeId}>Rename it</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> space</span><span style="color:#9ECBFF;"${_scopeId}> rename</span><span style="color:#9ECBFF;"${_scopeId}> atelier-nord</span><span style="color:#9ECBFF;"${_scopeId}> &quot;Atelier du Nord&quot;</span></span></code></pre></div></div><p class="alta-api-caption is-note"${_scopeId}>Talks to the machine&#39;s server (ALTA_TOKEN set): it prints the plan, then each change and the proofs.</p><p class="alta-api-caption"${_scopeId}>Give it a group for everyone</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> space</span><span style="color:#9ECBFF;"${_scopeId}> talk</span><span style="color:#9ECBFF;"${_scopeId}> atelier-nord</span><span style="color:#9ECBFF;"${_scopeId}> main</span><span style="color:#79B8FF;"${_scopeId}> --title</span><span style="color:#9ECBFF;"${_scopeId}> &quot;Atelier Nord&quot;</span><span style="color:#79B8FF;"${_scopeId}> --provider</span><span style="color:#9ECBFF;"${_scopeId}> telegram</span><span style="color:#79B8FF;"${_scopeId}> --for</span><span style="color:#9ECBFF;"${_scopeId}> all</span></span></code></pre></div></div><p class="alta-api-caption is-note"${_scopeId}>Talks to the machine&#39;s server (ALTA_TOKEN set): it prints the plan, then each change and the proofs.</p><p class="alta-api-caption"${_scopeId}>Talk with the agents on Telegram, one group per person</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> space</span><span style="color:#9ECBFF;"${_scopeId}> channel</span><span style="color:#9ECBFF;"${_scopeId}> default</span><span style="color:#9ECBFF;"${_scopeId}> telegram</span><span style="color:#79B8FF;"${_scopeId}> --uses</span><span style="color:#9ECBFF;"${_scopeId}> talk</span><span style="color:#79B8FF;"${_scopeId}> --layout</span><span style="color:#9ECBFF;"${_scopeId}> per-person</span></span></code></pre></div></div><p class="alta-api-caption is-note"${_scopeId}>Talks to the machine&#39;s server (ALTA_TOKEN set): it prints the plan, then each change and the proofs.</p><p class="alta-api-caption"${_scopeId}>What removing it does, nothing changed</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> space</span><span style="color:#9ECBFF;"${_scopeId}> remove</span><span style="color:#9ECBFF;"${_scopeId}> atelier-nord</span></span></code></pre></div></div><p class="alta-api-caption is-note"${_scopeId}>Talks to the machine&#39;s server (ALTA_TOKEN set): it prints the plan, then each change and the proofs.</p><p class="alta-api-caption"${_scopeId}>Remove it</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> space</span><span style="color:#9ECBFF;"${_scopeId}> remove</span><span style="color:#9ECBFF;"${_scopeId}> atelier-nord</span><span style="color:#79B8FF;"${_scopeId}> --yes</span></span></code></pre></div></div><p class="alta-api-caption is-note"${_scopeId}>Talks to the machine&#39;s server (ALTA_TOKEN set): it prints the plan, then each change and the proofs.</p>`);
			else return [
				createVNode("p", { class: "alta-api-caption" }, "The spaces here"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " space"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " list")
					])])])
				])]),
				createVNode("p", { class: "alta-api-caption is-note" }, "Reads the machine's state document from its server (GET /api/system), with the time it was computed; it changes nothing."),
				createVNode("p", { class: "alta-api-caption" }, "Add a space"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " space"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " add"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " atelier-nord"),
						createVNode("span", { style: { "color": "#79B8FF" } }, " --title"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " \"Atelier Nord\"")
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " space"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " rename"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " atelier-nord"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " \"Atelier du Nord\"")
					])])])
				])]),
				createVNode("p", { class: "alta-api-caption is-note" }, "Talks to the machine's server (ALTA_TOKEN set): it prints the plan, then each change and the proofs."),
				createVNode("p", { class: "alta-api-caption" }, "Give it a group for everyone"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " space"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " talk"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " atelier-nord"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " main"),
						createVNode("span", { style: { "color": "#79B8FF" } }, " --title"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " \"Atelier Nord\""),
						createVNode("span", { style: { "color": "#79B8FF" } }, " --provider"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " telegram"),
						createVNode("span", { style: { "color": "#79B8FF" } }, " --for"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " all")
					])])])
				])]),
				createVNode("p", { class: "alta-api-caption is-note" }, "Talks to the machine's server (ALTA_TOKEN set): it prints the plan, then each change and the proofs."),
				createVNode("p", { class: "alta-api-caption" }, "Talk with the agents on Telegram, one group per person"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " space"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " channel"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " default"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " telegram"),
						createVNode("span", { style: { "color": "#79B8FF" } }, " --uses"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " talk"),
						createVNode("span", { style: { "color": "#79B8FF" } }, " --layout"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " per-person")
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " space"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " remove"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " space"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " remove"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " atelier-nord"),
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
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("reference/cli/space.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var space_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, space_default as default };
