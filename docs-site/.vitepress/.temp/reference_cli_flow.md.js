import { createVNode, resolveComponent, useSSRContext, withCtx } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/reference/cli/flow.md
var __pageData = JSON.parse("{\"title\":\"alta flow\",\"description\":\"alta flow: the flows of this machine and their runs, through its server: start a run, follow it step by step, answer the step that waits for a person.\",\"frontmatter\":{\"title\":\"alta flow\",\"type\":\"reference\",\"split\":true,\"aside\":false,\"outline\":[2,2],\"description\":\"alta flow: the flows of this machine and their runs, through its server: start a run, follow it step by step, answer the step that waits for a person.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/reference/cli/flow.md\"}]]},\"headers\":[],\"relativePath\":\"reference/cli/flow.md\",\"filePath\":\"reference/cli/flow.md\"}");
var _sfc_main = { name: "reference/cli/flow.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_ToolTabs = resolveComponent("ToolTabs");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="alta-flow" tabindex="-1"><code>alta flow</code> <a class="header-anchor" href="#alta-flow" aria-label="Permalink to “alta flow”">​</a></h1><p>The flows of this machine and their runs, through its server: start a run, follow it step by step, answer the step that waits for a person, take a failed run up again, cancel it.</p><div class="alta-api"><div class="alta-api-text"><h2 id="usage" tabindex="-1">Usage <a class="header-anchor" href="#usage" aria-label="Permalink to “Usage”">​</a></h2><div class="alta-usage"><div class="language-text" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span>alta flow list | show &lt;flow&gt; | start &lt;flow&gt; [name=value…] [--title &lt;words&gt;] [--engine local|inngest] | runs [&lt;flow&gt;] | status &lt;run&gt; [--watch] | answer &lt;run&gt; &lt;step[@item]&gt; yes | no &quot;&lt;comment&gt;&quot; | --text &quot;&lt;text&gt;&quot; | --files &lt;path&gt;… | --pick &lt;id,id&gt; [&quot;&lt;comment&gt;&quot;] | retry &lt;run&gt; | cancel &lt;run&gt; | approve &lt;flow&gt; [--yes] [--space &lt;id&gt;] [--json] [--server &lt;url&gt;]</span></span></code></pre></div></div><h2 id="arguments" tabindex="-1">Arguments <a class="header-anchor" href="#arguments" aria-label="Permalink to “Arguments”">​</a></h2><div class="alta-params"><table tabindex="0"><thead><tr><th>Name</th><th></th><th>Description</th></tr></thead><tbody><tr><td>\`list</td><td>show</td><td>start</td></tr><tr><td>\`flow</td><td>run\`</td><td><em>optional</em></td></tr><tr><td><code>name=value…</code></td><td><em>optional</em></td><td>start: the inputs. choices and files take a,b. file and files take local paths. answer: the step (step@item for a step run per item), then yes, or no &quot;<code>&lt;comment&gt;</code>&quot; (what to change), or the paths after --files.</td></tr></tbody></table></div><h2 id="options" tabindex="-1">Options <a class="header-anchor" href="#options" aria-label="Permalink to “Options”">​</a></h2><div class="alta-params"><table tabindex="0"><thead><tr><th>Name</th><th>Type</th><th>Default</th><th>Description</th></tr></thead><tbody><tr><td><code>--title</code></td><td><em>string</em></td><td></td><td>start: a few words that name the run.</td></tr><tr><td><code>--engine</code></td><td><em>string</em></td><td></td><td>start: local (inside the machine&#39;s server) or inngest. Absent: the engine the server marks as default (Inngest where its module is installed and answers, else local).</td></tr><tr><td><code>--watch</code></td><td><em>flag</em></td><td></td><td>status: print the run again each time it changes, until it ends (exit 0 done, 1 failed or cancelled) or waits for a person (exit 0).</td></tr><tr><td><code>--text</code></td><td><em>string</em></td><td></td><td>answer: the text a step asks for.</td></tr><tr><td><code>--files</code></td><td><em>flag</em></td><td></td><td>answer: the files a step asks for: the local paths that follow, each sent to the server first.</td></tr><tr><td><code>--pick</code></td><td><em>string</em></td><td></td><td>answer: a step that asks to choose among items: the ids kept, a,b (none: an empty string). A comment may follow, in quotes.</td></tr><tr><td><code>--yes</code></td><td><em>flag</em></td><td></td><td>approve: approve the files shown. Without it, nothing changes.</td></tr><tr><td><code>--space</code></td><td><em>string</em></td><td></td><td>show, start, runs, approve: the space of the flow given by its id (alta space list): the same flow as its key <code>&lt;space&gt;</code>--<code>&lt;id&gt;</code>. default, or absent: the flow of the machine.</td></tr><tr><td><code>--json</code></td><td><em>flag</em></td><td></td><td>Print the server&#39;s document as JSON.</td></tr><tr><td><code>--server</code></td><td><em>string</em></td><td></td><td>The machine&#39;s server. By default the one this Mac runs, found by itself; for another, its token comes from the ALTA_TOKEN environment variable, never from an argument.</td></tr></tbody></table></div><h2 id="exit-codes" tabindex="-1">Exit codes <a class="header-anchor" href="#exit-codes" aria-label="Permalink to “Exit codes”">​</a></h2><div class="alta-params is-compact"><table tabindex="0"><thead><tr><th>Name</th><th>Description</th></tr></thead><tbody><tr><td><code>0</code></td><td>ok</td></tr><tr><td><code>1</code></td><td>problems found</td></tr><tr><td><code>2</code></td><td>bad usage</td></tr><tr><td><code>3</code></td><td>not in this version</td></tr></tbody></table></div></div><div class="alta-api-code"><h2 id="examples" tabindex="-1">Examples <a class="header-anchor" href="#examples" aria-label="Permalink to “Examples”">​</a></h2>`);
	_push(ssrRenderComponent(_component_ToolTabs, null, {
		cli: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<p class="alta-api-caption"${_scopeId}>The flows of this machine, and what waits for a person</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> flow</span><span style="color:#9ECBFF;"${_scopeId}> list</span></span></code></pre></div></div><p class="alta-api-caption is-note"${_scopeId}>Talks to the machine&#39;s server (its flows API, /api/flows/…): it prints what the server answers.</p><p class="alta-api-caption"${_scopeId}>One flow: its inputs and its steps</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> flow</span><span style="color:#9ECBFF;"${_scopeId}> show</span><span style="color:#9ECBFF;"${_scopeId}> translate-review</span></span></code></pre></div></div><p class="alta-api-caption is-note"${_scopeId}>Talks to the machine&#39;s server (its flows API, /api/flows/…): it prints what the server answers.</p><p class="alta-api-caption"${_scopeId}>Start a run: the file is sent to the server first</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> flow</span><span style="color:#9ECBFF;"${_scopeId}> start</span><span style="color:#9ECBFF;"${_scopeId}> translate-review</span><span style="color:#9ECBFF;"${_scopeId}> source=./notes.md</span><span style="color:#9ECBFF;"${_scopeId}> languages=en,nl</span><span style="color:#79B8FF;"${_scopeId}> --title</span><span style="color:#9ECBFF;"${_scopeId}> &quot;Release notes&quot;</span></span></code></pre></div></div><p class="alta-api-caption is-note"${_scopeId}>Talks to the machine&#39;s server (its flows API, /api/flows/…): it prints what the server answers.</p><p class="alta-api-caption"${_scopeId}>Follow it until it ends or asks a person</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> flow</span><span style="color:#9ECBFF;"${_scopeId}> status</span><span style="color:#9ECBFF;"${_scopeId}> 20261212-k3f9q2</span><span style="color:#79B8FF;"${_scopeId}> --watch</span></span></code></pre></div></div><p class="alta-api-caption is-note"${_scopeId}>Talks to the machine&#39;s server (its flows API, /api/flows/…): it prints what the server answers.</p><p class="alta-api-caption"${_scopeId}>Approve one language</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> flow</span><span style="color:#9ECBFF;"${_scopeId}> answer</span><span style="color:#9ECBFF;"${_scopeId}> 20261212-k3f9q2</span><span style="color:#9ECBFF;"${_scopeId}> approve@en</span><span style="color:#9ECBFF;"${_scopeId}> yes</span></span></code></pre></div></div><p class="alta-api-caption is-note"${_scopeId}>Talks to the machine&#39;s server (its flows API, /api/flows/…): it prints what the server answers.</p><p class="alta-api-caption"${_scopeId}>Send the other back with a comment</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> flow</span><span style="color:#9ECBFF;"${_scopeId}> answer</span><span style="color:#9ECBFF;"${_scopeId}> 20261212-k3f9q2</span><span style="color:#9ECBFF;"${_scopeId}> approve@nl</span><span style="color:#9ECBFF;"${_scopeId}> no</span><span style="color:#9ECBFF;"${_scopeId}> &quot;keep the product names in English&quot;</span></span></code></pre></div></div><p class="alta-api-caption is-note"${_scopeId}>Talks to the machine&#39;s server (its flows API, /api/flows/…): it prints what the server answers.</p><p class="alta-api-caption"${_scopeId}>A flow of a space: by its key, or by its id and its space</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> flow</span><span style="color:#9ECBFF;"${_scopeId}> start</span><span style="color:#9ECBFF;"${_scopeId}> atelier--weekly-report</span><span style="color:#79B8FF;"${_scopeId}> --title</span><span style="color:#9ECBFF;"${_scopeId}> &quot;Week 51&quot;</span></span></code></pre></div></div><p class="alta-api-caption is-note"${_scopeId}>Talks to the machine&#39;s server (its flows API, /api/flows/…): it prints what the server answers.</p>`);
			else return [
				createVNode("p", { class: "alta-api-caption" }, "The flows of this machine, and what waits for a person"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " flow"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " list")
					])])])
				])]),
				createVNode("p", { class: "alta-api-caption is-note" }, "Talks to the machine's server (its flows API, /api/flows/…): it prints what the server answers."),
				createVNode("p", { class: "alta-api-caption" }, "One flow: its inputs and its steps"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " flow"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " show"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " translate-review")
					])])])
				])]),
				createVNode("p", { class: "alta-api-caption is-note" }, "Talks to the machine's server (its flows API, /api/flows/…): it prints what the server answers."),
				createVNode("p", { class: "alta-api-caption" }, "Start a run: the file is sent to the server first"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " flow"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " start"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " translate-review"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " source=./notes.md"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " languages=en,nl"),
						createVNode("span", { style: { "color": "#79B8FF" } }, " --title"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " \"Release notes\"")
					])])])
				])]),
				createVNode("p", { class: "alta-api-caption is-note" }, "Talks to the machine's server (its flows API, /api/flows/…): it prints what the server answers."),
				createVNode("p", { class: "alta-api-caption" }, "Follow it until it ends or asks a person"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " flow"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " status"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " 20261212-k3f9q2"),
						createVNode("span", { style: { "color": "#79B8FF" } }, " --watch")
					])])])
				])]),
				createVNode("p", { class: "alta-api-caption is-note" }, "Talks to the machine's server (its flows API, /api/flows/…): it prints what the server answers."),
				createVNode("p", { class: "alta-api-caption" }, "Approve one language"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " flow"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " answer"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " 20261212-k3f9q2"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " approve@en"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " yes")
					])])])
				])]),
				createVNode("p", { class: "alta-api-caption is-note" }, "Talks to the machine's server (its flows API, /api/flows/…): it prints what the server answers."),
				createVNode("p", { class: "alta-api-caption" }, "Send the other back with a comment"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " flow"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " answer"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " 20261212-k3f9q2"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " approve@nl"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " no"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " \"keep the product names in English\"")
					])])])
				])]),
				createVNode("p", { class: "alta-api-caption is-note" }, "Talks to the machine's server (its flows API, /api/flows/…): it prints what the server answers."),
				createVNode("p", { class: "alta-api-caption" }, "A flow of a space: by its key, or by its id and its space"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " flow"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " start"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " atelier--weekly-report"),
						createVNode("span", { style: { "color": "#79B8FF" } }, " --title"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " \"Week 51\"")
					])])])
				])]),
				createVNode("p", { class: "alta-api-caption is-note" }, "Talks to the machine's server (its flows API, /api/flows/…): it prints what the server answers.")
			];
		}),
		json: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<p class="alta-api-caption"${_scopeId}>The runs, for a script</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> flow</span><span style="color:#9ECBFF;"${_scopeId}> runs</span><span style="color:#79B8FF;"${_scopeId}> --json</span></span></code></pre></div></div><p class="alta-api-caption is-note"${_scopeId}>Talks to the machine&#39;s server (its flows API, /api/flows/…): it prints what the server answers.</p>`);
			else return [
				createVNode("p", { class: "alta-api-caption" }, "The runs, for a script"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " flow"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " runs"),
						createVNode("span", { style: { "color": "#79B8FF" } }, " --json")
					])])])
				])]),
				createVNode("p", { class: "alta-api-caption is-note" }, "Talks to the machine's server (its flows API, /api/flows/…): it prints what the server answers.")
			];
		}),
		_: 1
	}, _parent));
	_push(`</div></div><h2 id="see-also" tabindex="-1">See also <a class="header-anchor" href="#see-also" aria-label="Permalink to “See also”">​</a></h2><ul><li><a href="/charts/guides/ship-flows">Ship flows and triggers</a></li></ul></div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("reference/cli/flow.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var flow_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, flow_default as default };
