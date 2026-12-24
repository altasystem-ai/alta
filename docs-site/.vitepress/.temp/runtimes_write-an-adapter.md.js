import { createTextVNode, createVNode, resolveComponent, useSSRContext, withCtx } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/runtimes/write-an-adapter.md
var __pageData = JSON.parse("{\"title\":\"Write an adapter\",\"description\":\"Add a runtime to Alta OS: alta runtime new writes a skeleton adapter, you fill its manifest and write its verbs, and alta runtime test checks it.\",\"frontmatter\":{\"title\":\"Write an adapter\",\"type\":\"guide\",\"description\":\"Add a runtime to Alta OS: alta runtime new writes a skeleton adapter, you fill its manifest and write its verbs, and alta runtime test checks it.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/runtimes/write-an-adapter.md\"}]]},\"headers\":[],\"relativePath\":\"runtimes/write-an-adapter.md\",\"filePath\":\"runtimes/write-an-adapter.md\"}");
var _sfc_main = { name: "runtimes/write-an-adapter.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_Prereqs = resolveComponent("Prereqs");
	const _component_Steps = resolveComponent("Steps");
	const _component_Step = resolveComponent("Step");
	const _component_NextSteps = resolveComponent("NextSteps");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="write-an-adapter" tabindex="-1">Write an adapter <a class="header-anchor" href="#write-an-adapter" aria-label="Permalink to “Write an adapter”">​</a></h1><p>By the end of this page, a skeleton adapter for your runtime passes the conformance charts, and you know what to write next: its manifest, its verbs, its chart. An adapter lets every chart run on one more runtime, with no change to any chart.</p><p>An adapter is code of the Alta OS repository, reviewed like every closed list: you write it in a checkout and send it as a pull request.</p>`);
	_push(ssrRenderComponent(_component_Prereqs, { time: "30 minutes" }, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<ul${_scopeId}><li${_scopeId}>A checkout of the <a href="https://github.com/altasystem-ai/alta" target="_blank" rel="noreferrer"${_scopeId}>Alta OS repository</a>, with Node 22.18 or later and <code${_scopeId}>npm install</code> done; run the commands below at its root (<a href="/contribute/pull-request"${_scopeId}>Open a first pull request</a>).</li><li${_scopeId}>The words of <a href="/runtimes/"${_scopeId}>Runtimes</a>, and the <a href="/runtimes/reference"${_scopeId}>reference</a> open next to you.</li></ul>`);
			else return [createVNode("ul", null, [createVNode("li", null, [
				createTextVNode("A checkout of the "),
				createVNode("a", {
					href: "https://github.com/altasystem-ai/alta",
					target: "_blank",
					rel: "noreferrer"
				}, "Alta OS repository"),
				createTextVNode(", with Node 22.18 or later and "),
				createVNode("code", null, "npm install"),
				createTextVNode(" done; run the commands below at its root ("),
				createVNode("a", { href: "/contribute/pull-request" }, "Open a first pull request"),
				createTextVNode(").")
			]), createVNode("li", null, [
				createTextVNode("The words of "),
				createVNode("a", { href: "/runtimes/" }, "Runtimes"),
				createTextVNode(", and the "),
				createVNode("a", { href: "/runtimes/reference" }, "reference"),
				createTextVNode(" open next to you.")
			])])];
		}),
		_: 1
	}, _parent));
	_push(ssrRenderComponent(_component_Steps, null, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) {
				_push(ssrRenderComponent(_component_Step, {
					title: "Write the skeleton",
					id: "new"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> runtime</span><span style="color:#9ECBFF;"${_scopeId}> new</span><span style="color:#9ECBFF;"${_scopeId}> my-runtime</span></span></code></pre></div></div><div class="alta-code is-output" data-lines="3"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>created runtimes/my-runtime/runtime.json, runtimes/my-runtime/adapter.mjs, runtimes/my-runtime/adapter.test.mjs, runtimes/my-runtime/runtime-my-runtime/chart.json</span></span>
<span class="line"${_scopeId}><span${_scopeId}>next: fill runtime.json honestly (a capability it cannot enforce stays &quot;none&quot;), write detect, then each verb&#39;s plan first;</span></span>
<span class="line"${_scopeId}><span${_scopeId}>      \`alta runtime test my-runtime\` runs the conformance charts; add the manifest to core/runtimes/registry.ts when it passes</span></span></code></pre></div></div><p${_scopeId}>Look at the first line: the four files written. An id already in the registry, or a folder that already exists, is refused: nothing is overwritten. The last line names a file of the registry: do not edit it by hand, the last step writes it for you.</p>`);
						else return [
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, " runtime"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " new"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " my-runtime")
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
									createVNode("span", { class: "line" }, [createVNode("span", null, "created runtimes/my-runtime/runtime.json, runtimes/my-runtime/adapter.mjs, runtimes/my-runtime/adapter.test.mjs, runtimes/my-runtime/runtime-my-runtime/chart.json")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "next: fill runtime.json honestly (a capability it cannot enforce stays \"none\"), write detect, then each verb's plan first;")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "      `alta runtime test my-runtime` runs the conformance charts; add the manifest to core/runtimes/registry.ts when it passes")])
								])])
							])]),
							createVNode("p", null, "Look at the first line: the four files written. An id already in the registry, or a folder that already exists, is refused: nothing is overwritten. The last line names a file of the registry: do not edit it by hand, the last step writes it for you.")
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Fill the manifest honestly",
					id: "manifest"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>The skeleton&#39;s manifest says the runtime can do nothing: every capability is <code${_scopeId}>none</code>.</p><div class="alta-code is-file fold-d fold-m" data-lines="51"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>runtimes/my-runtime/runtime.json</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>{</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;\$comment&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Fill it honestly (docs/standards/alta-runtime-0.1.md §2): a capability this runtime cannot enforce stays </span><span style="color:#79B8FF;"${_scopeId}>\\&quot;</span><span style="color:#9ECBFF;"${_scopeId}>none</span><span style="color:#79B8FF;"${_scopeId}>\\&quot;</span><span style="color:#9ECBFF;"${_scopeId}>.&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;schema&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;alta.runtime/0.1&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;id&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;my-runtime&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;title&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;My Runtime&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;My Runtime&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;adapter&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;0.1.0&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;runtime&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;&gt;=0.1.0&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;chart&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;runtime-my-runtime&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;hosts&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;platforms&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;os&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;macos&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      },</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;os&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;linux&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    ],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;hosted&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;no&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;local&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#79B8FF;"${_scopeId}>true</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;capabilities&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;agent.persistent&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;none&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;agent.files&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;none&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;skills&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;none&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;schedule&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;none&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;channel&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;none&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;browser&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;none&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;mcp&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;none&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;multi-agent&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;none&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;permissions.tools&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;none&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;exec.allowlist&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;none&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;mind.choice&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;none&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;mind.local&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;none&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;transcription&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;none&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;phones&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;none&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;accounts&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;none&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;provides&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;mind&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;channel&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;browser&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: []</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;repairs&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;tools&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;map&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {}</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;home&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;~/.my-runtime&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>}</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"${_scopeId}><span class="en"${_scopeId}>Show all 51 lines</span><span class="fr"${_scopeId}>Afficher les 51 lignes</span></button></div><p${_scopeId}>Set each capability to the level the runtime really has: <code${_scopeId}>native</code> when it does it itself, <code${_scopeId}>assisted</code> when your adapter does it for it, <code${_scopeId}>none</code> when it cannot. A capability your runtime cannot <strong${_scopeId}>enforce</strong> stays <code${_scopeId}>none</code>: an agent&#39;s denied tools (<code${_scopeId}>permissions.tools</code>) and its list of programs (<code${_scopeId}>exec.allowlist</code>) are never degraded, so a runtime that cannot refuse a tool is refused for every chart with an agent. Then fill <code${_scopeId}>runtime</code> (the versions you tested), <code${_scopeId}>hosts</code>, <code${_scopeId}>local</code>, <code${_scopeId}>provides</code> and <code${_scopeId}>repairs</code>.</p><p${_scopeId}>Last, the tools and the folders. A chart&#39;s permissions name <a href="/runtimes/reference#tools"${_scopeId}>Alta tools</a> (<code${_scopeId}>fs.read</code>, <code${_scopeId}>shell.run</code>, <code${_scopeId}>web.browse</code>…), never your runtime&#39;s own.</p><table tabindex="0"${_scopeId}><thead${_scopeId}><tr${_scopeId}><th${_scopeId}>Field</th><th${_scopeId}>What to write</th></tr></thead><tbody${_scopeId}><tr${_scopeId}><td${_scopeId}><code${_scopeId}>tools.map</code></td><td${_scopeId}>For each Alta tool, the units of your runtime that give it: one tool, or a toolset that gives several. Leave out a tool your runtime does not have.</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>tools.always</code></td><td${_scopeId}>The inner tools your runtime gives every agent and cannot take away.</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>tools.mcp</code></td><td${_scopeId}>How it names an MCP tool, with <code${_scopeId}>{server}</code> and <code${_scopeId}>{tool}</code>.</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>bin</code></td><td${_scopeId}>The folder where your runtime installs programs, if it has one of its own.</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>home</code></td><td${_scopeId}>Where your runtime keeps its state (<code${_scopeId}>~/.my-runtime</code>).</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>profile</code></td><td${_scopeId}>How it keeps a named second install, if it can (<a href="/runtimes/reference#home"${_scopeId}>where the runtime lives</a>).</td></tr></tbody></table><p${_scopeId}>Build every path of that state from <code${_scopeId}>runtimeHome</code> (<code${_scopeId}>runtimes/lib/home.mjs</code>), never from the folder&#39;s name.</p><div class="alta-code is-file" data-lines="7"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>runtimes/my-runtime/runtime.json: tools</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>{</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;tools&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;map&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;fs.read&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;file&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;fs.write&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;file&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;shell.run&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;terminal&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;web.browse&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;browser&quot;</span><span style="color:#E1E4E8;"${_scopeId}> },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;always&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span><span style="color:#9ECBFF;"${_scopeId}>&quot;memory.use&quot;</span><span style="color:#E1E4E8;"${_scopeId}>],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;mcp&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;mcp__{server}__{tool}&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>}</span></span></code></pre></div></div><p${_scopeId}>You never write which tools are the floor, reach the network or reach another agent: that comes from the list of Alta tools. When a unit gives several Alta tools, an agent allowed only some of them is installed without that unit; the consent step names what is left out. Never widened.</p>`);
						else return [
							createVNode("p", null, [
								createTextVNode("The skeleton's manifest says the runtime can do nothing: every capability is "),
								createVNode("code", null, "none"),
								createTextVNode(".")
							]),
							createVNode("div", {
								class: "alta-code is-file fold-d fold-m",
								"data-lines": "51"
							}, [
								createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "runtimes/my-runtime/runtime.json")]),
								createVNode("div", {
									class: "language-json",
									dir: "ltr"
								}, [
									createVNode("button", {
										title: "Copy code",
										"data-copied": "Copied",
										class: "copy"
									}),
									createVNode("span", { class: "lang" }, "json"),
									createVNode("pre", {
										class: "shiki github-dark",
										style: {
											"background-color": "#24292e",
											"color": "#e1e4e8"
										},
										tabindex: "0",
										dir: "ltr"
									}, [createVNode("code", null, [
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "{")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "  \"$comment\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Fill it honestly (docs/standards/alta-runtime-0.1.md §2): a capability this runtime cannot enforce stays "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "\\\""),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "none"),
											createVNode("span", { style: { "color": "#79B8FF" } }, "\\\""),
											createVNode("span", { style: { "color": "#9ECBFF" } }, ".\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "  \"schema\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"alta.runtime/0.1\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "  \"id\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"my-runtime\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"title\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"en\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"My Runtime\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"fr\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"My Runtime\"")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  },")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "  \"adapter\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"0.1.0\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "  \"runtime\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\">=0.1.0\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "  \"chart\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"runtime-my-runtime\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"hosts\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"platforms\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "        \"os\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"macos\"")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      },")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "        \"os\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"linux\"")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      }")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    ],")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"hosted\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"no\"")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  },")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "  \"local\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "true"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"capabilities\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"agent.persistent\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"none\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"agent.files\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"none\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"skills\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"none\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"schedule\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"none\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"channel\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"none\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"browser\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"none\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"mcp\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"none\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"multi-agent\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"none\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"permissions.tools\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"none\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"exec.allowlist\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"none\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"mind.choice\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"none\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"mind.local\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"none\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"transcription\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"none\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"phones\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"none\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"accounts\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"none\"")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  },")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"provides\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"mind\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [],")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"channel\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [],")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"browser\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": []")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  },")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"repairs\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [],")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"tools\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"map\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {}")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  },")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "  \"home\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"~/.my-runtime\"")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "}")])
									])])
								]),
								createVNode("button", {
									class: "alta-code-unfold",
									type: "button",
									"aria-expanded": "false",
									onclick: "this.parentElement.classList.remove('fold-d','fold-m');this.setAttribute('aria-expanded','true')"
								}, [createVNode("span", { class: "en" }, "Show all 51 lines"), createVNode("span", { class: "fr" }, "Afficher les 51 lignes")])
							]),
							createVNode("p", null, [
								createTextVNode("Set each capability to the level the runtime really has: "),
								createVNode("code", null, "native"),
								createTextVNode(" when it does it itself, "),
								createVNode("code", null, "assisted"),
								createTextVNode(" when your adapter does it for it, "),
								createVNode("code", null, "none"),
								createTextVNode(" when it cannot. A capability your runtime cannot "),
								createVNode("strong", null, "enforce"),
								createTextVNode(" stays "),
								createVNode("code", null, "none"),
								createTextVNode(": an agent's denied tools ("),
								createVNode("code", null, "permissions.tools"),
								createTextVNode(") and its list of programs ("),
								createVNode("code", null, "exec.allowlist"),
								createTextVNode(") are never degraded, so a runtime that cannot refuse a tool is refused for every chart with an agent. Then fill "),
								createVNode("code", null, "runtime"),
								createTextVNode(" (the versions you tested), "),
								createVNode("code", null, "hosts"),
								createTextVNode(", "),
								createVNode("code", null, "local"),
								createTextVNode(", "),
								createVNode("code", null, "provides"),
								createTextVNode(" and "),
								createVNode("code", null, "repairs"),
								createTextVNode(".")
							]),
							createVNode("p", null, [
								createTextVNode("Last, the tools and the folders. A chart's permissions name "),
								createVNode("a", { href: "/runtimes/reference#tools" }, "Alta tools"),
								createTextVNode(" ("),
								createVNode("code", null, "fs.read"),
								createTextVNode(", "),
								createVNode("code", null, "shell.run"),
								createTextVNode(", "),
								createVNode("code", null, "web.browse"),
								createTextVNode("…), never your runtime's own.")
							]),
							createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [createVNode("th", null, "Field"), createVNode("th", null, "What to write")])]), createVNode("tbody", null, [
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "tools.map")]), createVNode("td", null, "For each Alta tool, the units of your runtime that give it: one tool, or a toolset that gives several. Leave out a tool your runtime does not have.")]),
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "tools.always")]), createVNode("td", null, "The inner tools your runtime gives every agent and cannot take away.")]),
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "tools.mcp")]), createVNode("td", null, [
									createTextVNode("How it names an MCP tool, with "),
									createVNode("code", null, "{server}"),
									createTextVNode(" and "),
									createVNode("code", null, "{tool}"),
									createTextVNode(".")
								])]),
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "bin")]), createVNode("td", null, "The folder where your runtime installs programs, if it has one of its own.")]),
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "home")]), createVNode("td", null, [
									createTextVNode("Where your runtime keeps its state ("),
									createVNode("code", null, "~/.my-runtime"),
									createTextVNode(").")
								])]),
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "profile")]), createVNode("td", null, [
									createTextVNode("How it keeps a named second install, if it can ("),
									createVNode("a", { href: "/runtimes/reference#home" }, "where the runtime lives"),
									createTextVNode(").")
								])])
							])]),
							createVNode("p", null, [
								createTextVNode("Build every path of that state from "),
								createVNode("code", null, "runtimeHome"),
								createTextVNode(" ("),
								createVNode("code", null, "runtimes/lib/home.mjs"),
								createTextVNode("), never from the folder's name.")
							]),
							createVNode("div", {
								class: "alta-code is-file",
								"data-lines": "7"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "runtimes/my-runtime/runtime.json: tools")]), createVNode("div", {
								class: "language-json",
								dir: "ltr"
							}, [
								createVNode("button", {
									title: "Copy code",
									"data-copied": "Copied",
									class: "copy"
								}),
								createVNode("span", { class: "lang" }, "json"),
								createVNode("pre", {
									class: "shiki github-dark",
									style: {
										"background-color": "#24292e",
										"color": "#e1e4e8"
									},
									tabindex: "0",
									dir: "ltr"
								}, [createVNode("code", null, [
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "{")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"tools\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"map\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"fs.read\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"file\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"fs.write\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"file\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"shell.run\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"terminal\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"web.browse\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"browser\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"always\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"memory.use\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "],")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"mcp\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"mcp__{server}__{tool}\"")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  }")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "}")])
								])])
							])]),
							createVNode("p", null, "You never write which tools are the floor, reach the network or reach another agent: that comes from the list of Alta tools. When a unit gives several Alta tools, an agent allowed only some of them is installed without that unit; the consent step names what is left out. Never widened.")
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Run the conformance charts",
					id: "test"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> runtime</span><span style="color:#9ECBFF;"${_scopeId}> test</span><span style="color:#9ECBFF;"${_scopeId}> my-runtime</span></span></code></pre></div></div><div class="alta-code is-output fold-m" data-lines="21"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>ok   -      manifest                 my-runtime passes the rules of alta.runtime/0.1</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   hello  lint                     passes alta lint</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   hello  capabilities             agent.persistent, agent.files, permissions.tools</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   hello  on my-runtime            blocked (Needs agents; My Runtime cannot keep an agent.)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   hello  case without schedule    skipped: my-runtime lacks more than that</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   hello  case without agent.files blocked (Needs agents; My Runtime cannot keep an agent.)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   clock  lint                     passes alta lint</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   clock  capabilities             agent.persistent, agent.files, schedule (optional), permissions.tools</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   clock  on my-runtime            blocked (Needs agents; My Runtime cannot keep an agent.)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   clock  case without schedule    skipped: my-runtime lacks more than that</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   drill  lint                     passes alta lint</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   drill  capabilities             agent.persistent, agent.files, schedule, channel, multi-agent, permissions.tools</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   drill  on my-runtime            blocked (Needs agents; My Runtime cannot keep an agent.)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   drill  case without schedule    blocked (Needs agents; My Runtime cannot keep an agent.)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   drill  case without multi-agent blocked (Needs agents; My Runtime cannot keep an agent.)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   threads lint threads-lead        passes alta lint</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   threads lint threads-member      passes alta lint</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   threads thread.open              narrowed: left out of the map (the agent answers threads, it opens none)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   threads thread.read              narrowed: left out of the map (the agent answers threads, it opens none)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   -      adapter                  skipped: its code runs only with the sandbox on (ALTA_SANDBOX=1, a temporary ALTA_USER_HOME, the fakes on ALTA_BIN_PATH)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>conformant: 0 failed, 20 checked</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"${_scopeId}><span class="en"${_scopeId}>Show all 21 lines</span><span class="fr"${_scopeId}>Afficher les 21 lignes</span></button></div><p${_scopeId}>Look at the last line: <code${_scopeId}>conformant: 0 failed</code>. Four sets of conformance charts are linted, then bound to your manifest:</p><table tabindex="0"${_scopeId}><thead${_scopeId}><tr${_scopeId}><th${_scopeId}>Charts</th><th${_scopeId}>What they hold</th></tr></thead><tbody${_scopeId}><tr${_scopeId}><td${_scopeId}><code${_scopeId}>hello</code></td><td${_scopeId}>One agent with its files</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>clock</code></td><td${_scopeId}>An agent and an optional daily automation</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>drill</code></td><td${_scopeId}>Two agents, a required automation, a channel</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>threads</code></td><td${_scopeId}>Two charts, <code${_scopeId}>threads-lead</code> and <code${_scopeId}>threads-member</code>: the first opens a thread with the second (<code${_scopeId}>thread.open</code>, <code${_scopeId}>thread.read</code>)</td></tr></tbody></table><p${_scopeId}>Each result must be the one the manifest&#39;s levels promise: with every capability <code${_scopeId}>none</code>, every chart is blocked, and the skeleton is conformant. As you raise a level, the result moves: <code${_scopeId}>clock</code> is installed without its automation on a runtime with no <code${_scopeId}>schedule</code>, <code${_scopeId}>drill</code> is blocked there.</p><p${_scopeId}>The same test on the adapter <code${_scopeId}>openclaw</code>:</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> runtime</span><span style="color:#9ECBFF;"${_scopeId}> test</span><span style="color:#9ECBFF;"${_scopeId}> openclaw</span></span></code></pre></div></div><div class="alta-code is-output fold-m" data-lines="24"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>ok   -      manifest                 openclaw passes the rules of alta.runtime/0.1</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   hello  lint                     passes alta lint</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   hello  capabilities             agent.persistent, agent.files, permissions.tools</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   hello  on openclaw              ok</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   hello  case on openclaw         ok</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   hello  case without schedule    ok</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   hello  case without agent.files blocked (Needs agent files; OpenClaw cannot give an agent its files.)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   clock  lint                     passes alta lint</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   clock  capabilities             agent.persistent, agent.files, schedule (optional), permissions.tools</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   clock  on openclaw              ok</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   clock  case on openclaw         ok</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   clock  case without schedule    degraded without automations[0]</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   drill  lint                     passes alta lint</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   drill  capabilities             agent.persistent, agent.files, schedule, channel, multi-agent, permissions.tools</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   drill  on openclaw              ok</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   drill  case on openclaw         ok</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   drill  case without schedule    blocked (Needs schedules; OpenClaw cannot run them.)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   drill  case without multi-agent blocked (Needs agents that talk to each other; OpenClaw cannot connect them.)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   threads lint threads-lead        passes alta lint</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   threads lint threads-member      passes alta lint</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   threads thread.open              mapped to alta__thread_open, Alta&#39;s own server</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   threads thread.read              mapped to alta__thread_read, Alta&#39;s own server</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   -      adapter                  skipped: its code runs only with the sandbox on (ALTA_SANDBOX=1, a temporary ALTA_USER_HOME, the fakes on ALTA_BIN_PATH)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>conformant: 0 failed, 23 checked</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"${_scopeId}><span class="en"${_scopeId}>Show all 24 lines</span><span class="fr"${_scopeId}>Afficher les 24 lignes</span></button></div>`);
						else return [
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, " runtime"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " test"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " my-runtime")
								])])])
							])]),
							createVNode("div", {
								class: "alta-code is-output fold-m",
								"data-lines": "21"
							}, [
								createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "Output")]),
								createVNode("div", {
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
										createVNode("span", { class: "line" }, [createVNode("span", null, "ok   -      manifest                 my-runtime passes the rules of alta.runtime/0.1")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "ok   hello  lint                     passes alta lint")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "ok   hello  capabilities             agent.persistent, agent.files, permissions.tools")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "ok   hello  on my-runtime            blocked (Needs agents; My Runtime cannot keep an agent.)")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "ok   hello  case without schedule    skipped: my-runtime lacks more than that")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "ok   hello  case without agent.files blocked (Needs agents; My Runtime cannot keep an agent.)")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "ok   clock  lint                     passes alta lint")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "ok   clock  capabilities             agent.persistent, agent.files, schedule (optional), permissions.tools")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "ok   clock  on my-runtime            blocked (Needs agents; My Runtime cannot keep an agent.)")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "ok   clock  case without schedule    skipped: my-runtime lacks more than that")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "ok   drill  lint                     passes alta lint")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "ok   drill  capabilities             agent.persistent, agent.files, schedule, channel, multi-agent, permissions.tools")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "ok   drill  on my-runtime            blocked (Needs agents; My Runtime cannot keep an agent.)")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "ok   drill  case without schedule    blocked (Needs agents; My Runtime cannot keep an agent.)")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "ok   drill  case without multi-agent blocked (Needs agents; My Runtime cannot keep an agent.)")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "ok   threads lint threads-lead        passes alta lint")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "ok   threads lint threads-member      passes alta lint")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "ok   threads thread.open              narrowed: left out of the map (the agent answers threads, it opens none)")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "ok   threads thread.read              narrowed: left out of the map (the agent answers threads, it opens none)")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "ok   -      adapter                  skipped: its code runs only with the sandbox on (ALTA_SANDBOX=1, a temporary ALTA_USER_HOME, the fakes on ALTA_BIN_PATH)")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "conformant: 0 failed, 20 checked")])
									])])
								]),
								createVNode("button", {
									class: "alta-code-unfold",
									type: "button",
									"aria-expanded": "false",
									onclick: "this.parentElement.classList.remove('fold-d','fold-m');this.setAttribute('aria-expanded','true')"
								}, [createVNode("span", { class: "en" }, "Show all 21 lines"), createVNode("span", { class: "fr" }, "Afficher les 21 lignes")])
							]),
							createVNode("p", null, [
								createTextVNode("Look at the last line: "),
								createVNode("code", null, "conformant: 0 failed"),
								createTextVNode(". Four sets of conformance charts are linted, then bound to your manifest:")
							]),
							createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [createVNode("th", null, "Charts"), createVNode("th", null, "What they hold")])]), createVNode("tbody", null, [
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "hello")]), createVNode("td", null, "One agent with its files")]),
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "clock")]), createVNode("td", null, "An agent and an optional daily automation")]),
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "drill")]), createVNode("td", null, "Two agents, a required automation, a channel")]),
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "threads")]), createVNode("td", null, [
									createTextVNode("Two charts, "),
									createVNode("code", null, "threads-lead"),
									createTextVNode(" and "),
									createVNode("code", null, "threads-member"),
									createTextVNode(": the first opens a thread with the second ("),
									createVNode("code", null, "thread.open"),
									createTextVNode(", "),
									createVNode("code", null, "thread.read"),
									createTextVNode(")")
								])])
							])]),
							createVNode("p", null, [
								createTextVNode("Each result must be the one the manifest's levels promise: with every capability "),
								createVNode("code", null, "none"),
								createTextVNode(", every chart is blocked, and the skeleton is conformant. As you raise a level, the result moves: "),
								createVNode("code", null, "clock"),
								createTextVNode(" is installed without its automation on a runtime with no "),
								createVNode("code", null, "schedule"),
								createTextVNode(", "),
								createVNode("code", null, "drill"),
								createTextVNode(" is blocked there.")
							]),
							createVNode("p", null, [
								createTextVNode("The same test on the adapter "),
								createVNode("code", null, "openclaw"),
								createTextVNode(":")
							]),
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, " runtime"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " test"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " openclaw")
								])])])
							])]),
							createVNode("div", {
								class: "alta-code is-output fold-m",
								"data-lines": "24"
							}, [
								createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "Output")]),
								createVNode("div", {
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
										createVNode("span", { class: "line" }, [createVNode("span", null, "ok   -      manifest                 openclaw passes the rules of alta.runtime/0.1")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "ok   hello  lint                     passes alta lint")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "ok   hello  capabilities             agent.persistent, agent.files, permissions.tools")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "ok   hello  on openclaw              ok")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "ok   hello  case on openclaw         ok")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "ok   hello  case without schedule    ok")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "ok   hello  case without agent.files blocked (Needs agent files; OpenClaw cannot give an agent its files.)")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "ok   clock  lint                     passes alta lint")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "ok   clock  capabilities             agent.persistent, agent.files, schedule (optional), permissions.tools")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "ok   clock  on openclaw              ok")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "ok   clock  case on openclaw         ok")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "ok   clock  case without schedule    degraded without automations[0]")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "ok   drill  lint                     passes alta lint")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "ok   drill  capabilities             agent.persistent, agent.files, schedule, channel, multi-agent, permissions.tools")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "ok   drill  on openclaw              ok")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "ok   drill  case on openclaw         ok")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "ok   drill  case without schedule    blocked (Needs schedules; OpenClaw cannot run them.)")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "ok   drill  case without multi-agent blocked (Needs agents that talk to each other; OpenClaw cannot connect them.)")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "ok   threads lint threads-lead        passes alta lint")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "ok   threads lint threads-member      passes alta lint")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "ok   threads thread.open              mapped to alta__thread_open, Alta's own server")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "ok   threads thread.read              mapped to alta__thread_read, Alta's own server")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "ok   -      adapter                  skipped: its code runs only with the sandbox on (ALTA_SANDBOX=1, a temporary ALTA_USER_HOME, the fakes on ALTA_BIN_PATH)")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "conformant: 0 failed, 23 checked")])
									])])
								]),
								createVNode("button", {
									class: "alta-code-unfold",
									type: "button",
									"aria-expanded": "false",
									onclick: "this.parentElement.classList.remove('fold-d','fold-m');this.setAttribute('aria-expanded','true')"
								}, [createVNode("span", { class: "en" }, "Show all 24 lines"), createVNode("span", { class: "fr" }, "Afficher les 24 lignes")])
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Write the verbs",
					id: "verbs"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>The skeleton&#39;s <code${_scopeId}>adapter.mjs</code> answers <code${_scopeId}>describe</code> and <code${_scopeId}>detect</code>; every other verb answers &quot;not yet&quot;.</p><div class="alta-code is-file fold-m" data-lines="38"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>runtimes/my-runtime/adapter.mjs</span></div><div class="language-js" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>js</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#818e99;"${_scopeId}>// The adapter my-runtime (alta.runtime/0.1, docs/standards/alta-runtime-0.1.md §3), a skeleton of \`alta runtime new\`.</span></span>
<span class="line"${_scopeId}><span style="color:#818e99;"${_scopeId}>// describe and detect answer; every other verb answers &quot;not yet&quot; until it is written. A writing verb has three modes:</span></span>
<span class="line"${_scopeId}><span style="color:#818e99;"${_scopeId}>// plan (reads the live state, returns the plan card, writes nothing), apply (after the owner&#39;s yes), check (proofs).</span></span>
<span class="line"${_scopeId}><span style="color:#818e99;"${_scopeId}>// Inputs and outputs are JSON. Nothing is deleted (it moves to the archive), no secret in any answer.</span></span>
<span class="line"${_scopeId}><span style="color:#F97583;"${_scopeId}>import</span><span style="color:#E1E4E8;"${_scopeId}> { readFileSync } </span><span style="color:#F97583;"${_scopeId}>from</span><span style="color:#9ECBFF;"${_scopeId}> &quot;node:fs&quot;</span><span style="color:#E1E4E8;"${_scopeId}>;</span></span>
<span class="line"${_scopeId}><span style="color:#F97583;"${_scopeId}>import</span><span style="color:#E1E4E8;"${_scopeId}> { homedir } </span><span style="color:#F97583;"${_scopeId}>from</span><span style="color:#9ECBFF;"${_scopeId}> &quot;node:os&quot;</span><span style="color:#E1E4E8;"${_scopeId}>;</span></span>
<span class="line"${_scopeId}><span style="color:#F97583;"${_scopeId}>import</span><span style="color:#E1E4E8;"${_scopeId}> { join } </span><span style="color:#F97583;"${_scopeId}>from</span><span style="color:#9ECBFF;"${_scopeId}> &quot;node:path&quot;</span><span style="color:#E1E4E8;"${_scopeId}>;</span></span>
<span class="line"${_scopeId}></span>
<span class="line"${_scopeId}><span style="color:#F97583;"${_scopeId}>const</span><span style="color:#79B8FF;"${_scopeId}> manifest</span><span style="color:#F97583;"${_scopeId}> =</span><span style="color:#79B8FF;"${_scopeId}> JSON</span><span style="color:#E1E4E8;"${_scopeId}>.</span><span style="color:#B392F0;"${_scopeId}>parse</span><span style="color:#E1E4E8;"${_scopeId}>(</span><span style="color:#B392F0;"${_scopeId}>readFileSync</span><span style="color:#E1E4E8;"${_scopeId}>(</span><span style="color:#F97583;"${_scopeId}>new</span><span style="color:#B392F0;"${_scopeId}> URL</span><span style="color:#E1E4E8;"${_scopeId}>(</span><span style="color:#9ECBFF;"${_scopeId}>&quot;./runtime.json&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#F97583;"${_scopeId}>import</span><span style="color:#E1E4E8;"${_scopeId}>.</span><span style="color:#79B8FF;"${_scopeId}>meta</span><span style="color:#E1E4E8;"${_scopeId}>.url), </span><span style="color:#9ECBFF;"${_scopeId}>&quot;utf8&quot;</span><span style="color:#E1E4E8;"${_scopeId}>));</span></span>
<span class="line"${_scopeId}><span style="color:#818e99;"${_scopeId}>// Where the runtime keeps its state (§2.3): the manifest&#39;s home, ~/ expanded. ctx.profile, when the owner chose one and</span></span>
<span class="line"${_scopeId}><span style="color:#818e99;"${_scopeId}>// the manifest has a profile block, selects a named second install.</span></span>
<span class="line"${_scopeId}><span style="color:#F97583;"${_scopeId}>const</span><span style="color:#B392F0;"${_scopeId}> home</span><span style="color:#F97583;"${_scopeId}> =</span><span style="color:#E1E4E8;"${_scopeId}> (</span><span style="color:#FFAB70;"${_scopeId}>ctx</span><span style="color:#F97583;"${_scopeId}> =</span><span style="color:#E1E4E8;"${_scopeId}> {}) </span><span style="color:#F97583;"${_scopeId}>=&gt;</span><span style="color:#E1E4E8;"${_scopeId}> {</span></span>
<span class="line"${_scopeId}><span style="color:#F97583;"${_scopeId}>  const</span><span style="color:#79B8FF;"${_scopeId}> p</span><span style="color:#F97583;"${_scopeId}> =</span><span style="color:#E1E4E8;"${_scopeId}> ctx.profile </span><span style="color:#F97583;"${_scopeId}>&amp;&amp;</span><span style="color:#E1E4E8;"${_scopeId}> manifest.profile </span><span style="color:#F97583;"${_scopeId}>?</span><span style="color:#E1E4E8;"${_scopeId}> manifest.profile.home.</span><span style="color:#B392F0;"${_scopeId}>split</span><span style="color:#E1E4E8;"${_scopeId}>(</span><span style="color:#9ECBFF;"${_scopeId}>&quot;{profile}&quot;</span><span style="color:#E1E4E8;"${_scopeId}>).</span><span style="color:#B392F0;"${_scopeId}>join</span><span style="color:#E1E4E8;"${_scopeId}>(ctx.profile) </span><span style="color:#F97583;"${_scopeId}>:</span><span style="color:#E1E4E8;"${_scopeId}> manifest.home;</span></span>
<span class="line"${_scopeId}><span style="color:#F97583;"${_scopeId}>  return</span><span style="color:#E1E4E8;"${_scopeId}> p.</span><span style="color:#B392F0;"${_scopeId}>startsWith</span><span style="color:#E1E4E8;"${_scopeId}>(</span><span style="color:#9ECBFF;"${_scopeId}>&quot;~/&quot;</span><span style="color:#E1E4E8;"${_scopeId}>) </span><span style="color:#F97583;"${_scopeId}>?</span><span style="color:#B392F0;"${_scopeId}> join</span><span style="color:#E1E4E8;"${_scopeId}>(process.env.</span><span style="color:#79B8FF;"${_scopeId}>ALTA_USER_HOME</span><span style="color:#F97583;"${_scopeId}> ??</span><span style="color:#B392F0;"${_scopeId}> homedir</span><span style="color:#E1E4E8;"${_scopeId}>(), p.</span><span style="color:#B392F0;"${_scopeId}>slice</span><span style="color:#E1E4E8;"${_scopeId}>(</span><span style="color:#79B8FF;"${_scopeId}>2</span><span style="color:#E1E4E8;"${_scopeId}>)) </span><span style="color:#F97583;"${_scopeId}>:</span><span style="color:#E1E4E8;"${_scopeId}> p;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>};</span></span>
<span class="line"${_scopeId}><span style="color:#F97583;"${_scopeId}>const</span><span style="color:#B392F0;"${_scopeId}> notYet</span><span style="color:#F97583;"${_scopeId}> =</span><span style="color:#F97583;"${_scopeId}> async</span><span style="color:#E1E4E8;"${_scopeId}> () </span><span style="color:#F97583;"${_scopeId}>=&gt;</span><span style="color:#E1E4E8;"${_scopeId}> ({ ok: </span><span style="color:#79B8FF;"${_scopeId}>false</span><span style="color:#E1E4E8;"${_scopeId}>, error: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;not yet&quot;</span><span style="color:#E1E4E8;"${_scopeId}> });</span></span>
<span class="line"${_scopeId}><span style="color:#F97583;"${_scopeId}>const</span><span style="color:#B392F0;"${_scopeId}> writing</span><span style="color:#F97583;"${_scopeId}> =</span><span style="color:#E1E4E8;"${_scopeId}> () </span><span style="color:#F97583;"${_scopeId}>=&gt;</span><span style="color:#E1E4E8;"${_scopeId}> ({ plan: notYet, apply: notYet, check: notYet });</span></span>
<span class="line"${_scopeId}></span>
<span class="line"${_scopeId}><span style="color:#F97583;"${_scopeId}>const</span><span style="color:#79B8FF;"${_scopeId}> verbs</span><span style="color:#F97583;"${_scopeId}> =</span><span style="color:#E1E4E8;"${_scopeId}> {</span></span>
<span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>  describe</span><span style="color:#E1E4E8;"${_scopeId}>: () </span><span style="color:#F97583;"${_scopeId}>=&gt;</span><span style="color:#E1E4E8;"${_scopeId}> manifest,</span></span>
<span class="line"${_scopeId}><span style="color:#818e99;"${_scopeId}>  // Read only: the runtime&#39;s version and whether it answers. Never a model call, never the network.</span></span>
<span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>  detect</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#F97583;"${_scopeId}>async</span><span style="color:#E1E4E8;"${_scopeId}> () </span><span style="color:#F97583;"${_scopeId}>=&gt;</span><span style="color:#E1E4E8;"${_scopeId}> ({ present: </span><span style="color:#79B8FF;"${_scopeId}>false</span><span style="color:#E1E4E8;"${_scopeId}>, detail: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;not yet: detect does not read the runtime yet&quot;</span><span style="color:#E1E4E8;"${_scopeId}> }),</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>  &quot;runtime.install&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#B392F0;"${_scopeId}>writing</span><span style="color:#E1E4E8;"${_scopeId}>(),</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>  &quot;runtime.update&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#B392F0;"${_scopeId}>writing</span><span style="color:#E1E4E8;"${_scopeId}>(),</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>  &quot;agent.render&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#B392F0;"${_scopeId}>writing</span><span style="color:#E1E4E8;"${_scopeId}>(),</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>  &quot;agent.remove&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#B392F0;"${_scopeId}>writing</span><span style="color:#E1E4E8;"${_scopeId}>(),</span></span>
<span class="line"${_scopeId}><span style="color:#818e99;"${_scopeId}>  // Read only, answered at once (no promise): where the runtime keeps its state and, for an agent, where its folders</span></span>
<span class="line"${_scopeId}><span style="color:#818e99;"${_scopeId}>  // and chart files are, absolute.</span></span>
<span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>  locate</span><span style="color:#E1E4E8;"${_scopeId}>: (</span><span style="color:#FFAB70;"${_scopeId}>i</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#FFAB70;"${_scopeId}>ctx</span><span style="color:#F97583;"${_scopeId}> =</span><span style="color:#E1E4E8;"${_scopeId}> {}) </span><span style="color:#F97583;"${_scopeId}>=&gt;</span><span style="color:#E1E4E8;"${_scopeId}> ({ runtime: { home: </span><span style="color:#B392F0;"${_scopeId}>home</span><span style="color:#E1E4E8;"${_scopeId}>(ctx), </span><span style="color:#F97583;"${_scopeId}>...</span><span style="color:#E1E4E8;"${_scopeId}>(ctx.profile </span><span style="color:#F97583;"${_scopeId}>?</span><span style="color:#E1E4E8;"${_scopeId}> { profile: ctx.profile } </span><span style="color:#F97583;"${_scopeId}>:</span><span style="color:#E1E4E8;"${_scopeId}> {}) }, </span><span style="color:#F97583;"${_scopeId}>...</span><span style="color:#E1E4E8;"${_scopeId}>(i?.agent </span><span style="color:#F97583;"${_scopeId}>?</span><span style="color:#E1E4E8;"${_scopeId}> { home: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, work: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, files: [] } </span><span style="color:#F97583;"${_scopeId}>:</span><span style="color:#E1E4E8;"${_scopeId}> {}) }),</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  bind: </span><span style="color:#B392F0;"${_scopeId}>writing</span><span style="color:#E1E4E8;"${_scopeId}>(),</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>  &quot;automation.set&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#B392F0;"${_scopeId}>writing</span><span style="color:#E1E4E8;"${_scopeId}>(),</span></span>
<span class="line"${_scopeId}><span style="color:#818e99;"${_scopeId}>  // A check this adapter does not answer is unverifiable, never pass.</span></span>
<span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>  check</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#F97583;"${_scopeId}>async</span><span style="color:#E1E4E8;"${_scopeId}> () </span><span style="color:#F97583;"${_scopeId}>=&gt;</span><span style="color:#E1E4E8;"${_scopeId}> ({ status: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;unverifiable&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, detail: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;not yet&quot;</span><span style="color:#E1E4E8;"${_scopeId}> }),</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  repair: </span><span style="color:#B392F0;"${_scopeId}>writing</span><span style="color:#E1E4E8;"${_scopeId}>(),</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  send: notYet,</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>};</span></span>
<span class="line"${_scopeId}></span>
<span class="line"${_scopeId}><span style="color:#F97583;"${_scopeId}>export</span><span style="color:#F97583;"${_scopeId}> default</span><span style="color:#E1E4E8;"${_scopeId}> { manifest, verbs };</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"${_scopeId}><span class="en"${_scopeId}>Show all 38 lines</span><span class="fr"${_scopeId}>Afficher les 38 lignes</span></button></div><p${_scopeId}>Write <code${_scopeId}>detect</code> first: read only, the runtime&#39;s version and whether it answers, never a model call. Then <code${_scopeId}>locate</code>: where your runtime keeps its state (<code${_scopeId}>runtime: { home, profile? }</code>) and, for an agent, where its folder, its working folder and each of its chart files are. Then each writing verb, its <code${_scopeId}>plan</code> before its <code${_scopeId}>apply</code>: <code${_scopeId}>plan</code> reads the live state and returns the card the owner agrees to, and writes nothing. Keep to the rules of the <a href="/runtimes/reference#verbs"${_scopeId}>reference</a>: idempotent, nothing deleted, no secret in any answer, every input and output in JSON.</p><ul${_scopeId}><li${_scopeId}><code${_scopeId}>agent.render</code> gets a <code${_scopeId}>RenderInput</code>: the agent&#39;s files, its model, its tools as Alta tools, its skills and its automations, all resolved by the server. Your adapter never reads Alta&#39;s own files.</li><li${_scopeId}>A secret is never in a verb&#39;s input: read it from <code${_scopeId}>ctx.secrets</code>, and give it to the runtime on its standard input or its own secret store, never in its arguments or a log.</li><li${_scopeId}><code${_scopeId}>runtime.install</code> and <code${_scopeId}>runtime.update</code> run as jobs. If your install takes more than a few seconds, answer <code${_scopeId}>apply</code> with <code${_scopeId}>{ ok: true, job }</code>.</li><li${_scopeId}><code${_scopeId}>automation.set</code> names the agent and the automation&#39;s key: keep your own map from them to the runtime&#39;s job.</li></ul><p${_scopeId}>With the sandbox on, <code${_scopeId}>alta runtime test</code> also loads your code: it checks the verbs, that <code${_scopeId}>describe</code> answers the manifest, and calls <code${_scopeId}>detect</code> on the fake programs only. Run it with <code${_scopeId}>ALTA_SANDBOX=1</code>, a temporary <code${_scopeId}>ALTA_USER_HOME</code> and the fakes of the repository on <code${_scopeId}>ALTA_BIN_PATH</code>; the skeleton&#39;s own test runs with <code${_scopeId}>node --test runtimes/my-runtime/</code>.</p><p${_scopeId}>When the verbs are written, <code${_scopeId}>alta runtime test my-runtime --live</code> drives them through the server on the runtime itself: for each conformance chart it can run, it renders each agent, checks it, locates its files, turns its automations on and off, then removes it. It also checks that two instances of one space are kept apart.</p><p${_scopeId}>The live test writes to the runtime in the home <code${_scopeId}>ALTA_USER_HOME</code> names, so run it in a test machine (a virtual machine), or with the sandbox on and the fakes.</p>`);
						else return [
							createVNode("p", null, [
								createTextVNode("The skeleton's "),
								createVNode("code", null, "adapter.mjs"),
								createTextVNode(" answers "),
								createVNode("code", null, "describe"),
								createTextVNode(" and "),
								createVNode("code", null, "detect"),
								createTextVNode("; every other verb answers \"not yet\".")
							]),
							createVNode("div", {
								class: "alta-code is-file fold-m",
								"data-lines": "38"
							}, [
								createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "runtimes/my-runtime/adapter.mjs")]),
								createVNode("div", {
									class: "language-js",
									dir: "ltr"
								}, [
									createVNode("button", {
										title: "Copy code",
										"data-copied": "Copied",
										class: "copy"
									}),
									createVNode("span", { class: "lang" }, "js"),
									createVNode("pre", {
										class: "shiki github-dark",
										style: {
											"background-color": "#24292e",
											"color": "#e1e4e8"
										},
										tabindex: "0",
										dir: "ltr"
									}, [createVNode("code", null, [
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#818e99" } }, "// The adapter my-runtime (alta.runtime/0.1, docs/standards/alta-runtime-0.1.md §3), a skeleton of `alta runtime new`.")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#818e99" } }, "// describe and detect answer; every other verb answers \"not yet\" until it is written. A writing verb has three modes:")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#818e99" } }, "// plan (reads the live state, returns the plan card, writes nothing), apply (after the owner's yes), check (proofs).")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#818e99" } }, "// Inputs and outputs are JSON. Nothing is deleted (it moves to the archive), no secret in any answer.")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#F97583" } }, "import"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, " { readFileSync } "),
											createVNode("span", { style: { "color": "#F97583" } }, "from"),
											createVNode("span", { style: { "color": "#9ECBFF" } }, " \"node:fs\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ";")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#F97583" } }, "import"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, " { homedir } "),
											createVNode("span", { style: { "color": "#F97583" } }, "from"),
											createVNode("span", { style: { "color": "#9ECBFF" } }, " \"node:os\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ";")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#F97583" } }, "import"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, " { join } "),
											createVNode("span", { style: { "color": "#F97583" } }, "from"),
											createVNode("span", { style: { "color": "#9ECBFF" } }, " \"node:path\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ";")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#F97583" } }, "const"),
											createVNode("span", { style: { "color": "#79B8FF" } }, " manifest"),
											createVNode("span", { style: { "color": "#F97583" } }, " ="),
											createVNode("span", { style: { "color": "#79B8FF" } }, " JSON"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, "."),
											createVNode("span", { style: { "color": "#B392F0" } }, "parse"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, "("),
											createVNode("span", { style: { "color": "#B392F0" } }, "readFileSync"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, "("),
											createVNode("span", { style: { "color": "#F97583" } }, "new"),
											createVNode("span", { style: { "color": "#B392F0" } }, " URL"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, "("),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"./runtime.json\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
											createVNode("span", { style: { "color": "#F97583" } }, "import"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, "."),
											createVNode("span", { style: { "color": "#79B8FF" } }, "meta"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ".url), "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"utf8\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, "));")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#818e99" } }, "// Where the runtime keeps its state (§2.3): the manifest's home, ~/ expanded. ctx.profile, when the owner chose one and")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#818e99" } }, "// the manifest has a profile block, selects a named second install.")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#F97583" } }, "const"),
											createVNode("span", { style: { "color": "#B392F0" } }, " home"),
											createVNode("span", { style: { "color": "#F97583" } }, " ="),
											createVNode("span", { style: { "color": "#E1E4E8" } }, " ("),
											createVNode("span", { style: { "color": "#FFAB70" } }, "ctx"),
											createVNode("span", { style: { "color": "#F97583" } }, " ="),
											createVNode("span", { style: { "color": "#E1E4E8" } }, " {}) "),
											createVNode("span", { style: { "color": "#F97583" } }, "=>"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, " {")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#F97583" } }, "  const"),
											createVNode("span", { style: { "color": "#79B8FF" } }, " p"),
											createVNode("span", { style: { "color": "#F97583" } }, " ="),
											createVNode("span", { style: { "color": "#E1E4E8" } }, " ctx.profile "),
											createVNode("span", { style: { "color": "#F97583" } }, "&&"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, " manifest.profile "),
											createVNode("span", { style: { "color": "#F97583" } }, "?"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, " manifest.profile.home."),
											createVNode("span", { style: { "color": "#B392F0" } }, "split"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, "("),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"{profile}\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ")."),
											createVNode("span", { style: { "color": "#B392F0" } }, "join"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, "(ctx.profile) "),
											createVNode("span", { style: { "color": "#F97583" } }, ":"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, " manifest.home;")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#F97583" } }, "  return"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, " p."),
											createVNode("span", { style: { "color": "#B392F0" } }, "startsWith"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, "("),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"~/\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ") "),
											createVNode("span", { style: { "color": "#F97583" } }, "?"),
											createVNode("span", { style: { "color": "#B392F0" } }, " join"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, "(process.env."),
											createVNode("span", { style: { "color": "#79B8FF" } }, "ALTA_USER_HOME"),
											createVNode("span", { style: { "color": "#F97583" } }, " ??"),
											createVNode("span", { style: { "color": "#B392F0" } }, " homedir"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, "(), p."),
											createVNode("span", { style: { "color": "#B392F0" } }, "slice"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, "("),
											createVNode("span", { style: { "color": "#79B8FF" } }, "2"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ")) "),
											createVNode("span", { style: { "color": "#F97583" } }, ":"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, " p;")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "};")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#F97583" } }, "const"),
											createVNode("span", { style: { "color": "#B392F0" } }, " notYet"),
											createVNode("span", { style: { "color": "#F97583" } }, " ="),
											createVNode("span", { style: { "color": "#F97583" } }, " async"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, " () "),
											createVNode("span", { style: { "color": "#F97583" } }, "=>"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, " ({ ok: "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "false"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ", error: "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"not yet\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, " });")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#F97583" } }, "const"),
											createVNode("span", { style: { "color": "#B392F0" } }, " writing"),
											createVNode("span", { style: { "color": "#F97583" } }, " ="),
											createVNode("span", { style: { "color": "#E1E4E8" } }, " () "),
											createVNode("span", { style: { "color": "#F97583" } }, "=>"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, " ({ plan: notYet, apply: notYet, check: notYet });")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#F97583" } }, "const"),
											createVNode("span", { style: { "color": "#79B8FF" } }, " verbs"),
											createVNode("span", { style: { "color": "#F97583" } }, " ="),
											createVNode("span", { style: { "color": "#E1E4E8" } }, " {")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#B392F0" } }, "  describe"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": () "),
											createVNode("span", { style: { "color": "#F97583" } }, "=>"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, " manifest,")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#818e99" } }, "  // Read only: the runtime's version and whether it answers. Never a model call, never the network.")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#B392F0" } }, "  detect"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#F97583" } }, "async"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, " () "),
											createVNode("span", { style: { "color": "#F97583" } }, "=>"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, " ({ present: "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "false"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ", detail: "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"not yet: detect does not read the runtime yet\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, " }),")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#9ECBFF" } }, "  \"runtime.install\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#B392F0" } }, "writing"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, "(),")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#9ECBFF" } }, "  \"runtime.update\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#B392F0" } }, "writing"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, "(),")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#9ECBFF" } }, "  \"agent.render\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#B392F0" } }, "writing"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, "(),")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#9ECBFF" } }, "  \"agent.remove\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#B392F0" } }, "writing"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, "(),")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#818e99" } }, "  // Read only, answered at once (no promise): where the runtime keeps its state and, for an agent, where its folders")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#818e99" } }, "  // and chart files are, absolute.")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#B392F0" } }, "  locate"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": ("),
											createVNode("span", { style: { "color": "#FFAB70" } }, "i"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
											createVNode("span", { style: { "color": "#FFAB70" } }, "ctx"),
											createVNode("span", { style: { "color": "#F97583" } }, " ="),
											createVNode("span", { style: { "color": "#E1E4E8" } }, " {}) "),
											createVNode("span", { style: { "color": "#F97583" } }, "=>"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, " ({ runtime: { home: "),
											createVNode("span", { style: { "color": "#B392F0" } }, "home"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, "(ctx), "),
											createVNode("span", { style: { "color": "#F97583" } }, "..."),
											createVNode("span", { style: { "color": "#E1E4E8" } }, "(ctx.profile "),
											createVNode("span", { style: { "color": "#F97583" } }, "?"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, " { profile: ctx.profile } "),
											createVNode("span", { style: { "color": "#F97583" } }, ":"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, " {}) }, "),
											createVNode("span", { style: { "color": "#F97583" } }, "..."),
											createVNode("span", { style: { "color": "#E1E4E8" } }, "(i?.agent "),
											createVNode("span", { style: { "color": "#F97583" } }, "?"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, " { home: "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ", work: "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ", files: [] } "),
											createVNode("span", { style: { "color": "#F97583" } }, ":"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, " {}) }),")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#E1E4E8" } }, "  bind: "),
											createVNode("span", { style: { "color": "#B392F0" } }, "writing"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, "(),")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#9ECBFF" } }, "  \"automation.set\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#B392F0" } }, "writing"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, "(),")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#818e99" } }, "  // A check this adapter does not answer is unverifiable, never pass.")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#B392F0" } }, "  check"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#F97583" } }, "async"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, " () "),
											createVNode("span", { style: { "color": "#F97583" } }, "=>"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, " ({ status: "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"unverifiable\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ", detail: "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"not yet\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, " }),")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#E1E4E8" } }, "  repair: "),
											createVNode("span", { style: { "color": "#B392F0" } }, "writing"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, "(),")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  send: notYet,")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "};")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#F97583" } }, "export"),
											createVNode("span", { style: { "color": "#F97583" } }, " default"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, " { manifest, verbs };")
										])
									])])
								]),
								createVNode("button", {
									class: "alta-code-unfold",
									type: "button",
									"aria-expanded": "false",
									onclick: "this.parentElement.classList.remove('fold-d','fold-m');this.setAttribute('aria-expanded','true')"
								}, [createVNode("span", { class: "en" }, "Show all 38 lines"), createVNode("span", { class: "fr" }, "Afficher les 38 lignes")])
							]),
							createVNode("p", null, [
								createTextVNode("Write "),
								createVNode("code", null, "detect"),
								createTextVNode(" first: read only, the runtime's version and whether it answers, never a model call. Then "),
								createVNode("code", null, "locate"),
								createTextVNode(": where your runtime keeps its state ("),
								createVNode("code", null, "runtime: { home, profile? }"),
								createTextVNode(") and, for an agent, where its folder, its working folder and each of its chart files are. Then each writing verb, its "),
								createVNode("code", null, "plan"),
								createTextVNode(" before its "),
								createVNode("code", null, "apply"),
								createTextVNode(": "),
								createVNode("code", null, "plan"),
								createTextVNode(" reads the live state and returns the card the owner agrees to, and writes nothing. Keep to the rules of the "),
								createVNode("a", { href: "/runtimes/reference#verbs" }, "reference"),
								createTextVNode(": idempotent, nothing deleted, no secret in any answer, every input and output in JSON.")
							]),
							createVNode("ul", null, [
								createVNode("li", null, [
									createVNode("code", null, "agent.render"),
									createTextVNode(" gets a "),
									createVNode("code", null, "RenderInput"),
									createTextVNode(": the agent's files, its model, its tools as Alta tools, its skills and its automations, all resolved by the server. Your adapter never reads Alta's own files.")
								]),
								createVNode("li", null, [
									createTextVNode("A secret is never in a verb's input: read it from "),
									createVNode("code", null, "ctx.secrets"),
									createTextVNode(", and give it to the runtime on its standard input or its own secret store, never in its arguments or a log.")
								]),
								createVNode("li", null, [
									createVNode("code", null, "runtime.install"),
									createTextVNode(" and "),
									createVNode("code", null, "runtime.update"),
									createTextVNode(" run as jobs. If your install takes more than a few seconds, answer "),
									createVNode("code", null, "apply"),
									createTextVNode(" with "),
									createVNode("code", null, "{ ok: true, job }"),
									createTextVNode(".")
								]),
								createVNode("li", null, [createVNode("code", null, "automation.set"), createTextVNode(" names the agent and the automation's key: keep your own map from them to the runtime's job.")])
							]),
							createVNode("p", null, [
								createTextVNode("With the sandbox on, "),
								createVNode("code", null, "alta runtime test"),
								createTextVNode(" also loads your code: it checks the verbs, that "),
								createVNode("code", null, "describe"),
								createTextVNode(" answers the manifest, and calls "),
								createVNode("code", null, "detect"),
								createTextVNode(" on the fake programs only. Run it with "),
								createVNode("code", null, "ALTA_SANDBOX=1"),
								createTextVNode(", a temporary "),
								createVNode("code", null, "ALTA_USER_HOME"),
								createTextVNode(" and the fakes of the repository on "),
								createVNode("code", null, "ALTA_BIN_PATH"),
								createTextVNode("; the skeleton's own test runs with "),
								createVNode("code", null, "node --test runtimes/my-runtime/"),
								createTextVNode(".")
							]),
							createVNode("p", null, [
								createTextVNode("When the verbs are written, "),
								createVNode("code", null, "alta runtime test my-runtime --live"),
								createTextVNode(" drives them through the server on the runtime itself: for each conformance chart it can run, it renders each agent, checks it, locates its files, turns its automations on and off, then removes it. It also checks that two instances of one space are kept apart.")
							]),
							createVNode("p", null, [
								createTextVNode("The live test writes to the runtime in the home "),
								createVNode("code", null, "ALTA_USER_HOME"),
								createTextVNode(" names, so run it in a test machine (a virtual machine), or with the sandbox on and the fakes.")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Give the owner its sessions",
					id: "sessions"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>This step is optional. Without it, the owner still installs charts on your runtime, and sees no session of its agents.</p><p${_scopeId}>A session is a conversation with one agent that the owner follows live. The contract is ACP, the <a href="https://agentclientprotocol.com" target="_blank" rel="noreferrer"${_scopeId}>Agent Client Protocol</a>: if your runtime has a program that speaks ACP on standard input and output, the seven session verbs are that program&#39;s argv and the names of its sessions. <code${_scopeId}>runtimes/lib/acp.mjs</code> is the client: <code${_scopeId}>connect({ program, args, onUpdate, onAsk })</code> starts the program with a constant argv and gives you <code${_scopeId}>request</code> and <code${_scopeId}>notify</code>; <code${_scopeId}>initializeParams</code> says the client reads no file and opens no terminal for the agent.</p><p${_scopeId}>Answer <code${_scopeId}>session.list</code>, <code${_scopeId}>session.new</code>, <code${_scopeId}>session.load</code>, <code${_scopeId}>session.prompt</code>, <code${_scopeId}>session.mode</code>, <code${_scopeId}>session.cancel</code> and <code${_scopeId}>session.close</code>, all seven. Pass each ACP update to <code${_scopeId}>ctx.update</code> unchanged, and each permission request to <code${_scopeId}>ctx.ask</code>; when nobody can be asked, answer <code${_scopeId}>{ outcome: &quot;cancelled&quot; }</code>, never a yes. The <a href="/runtimes/reference#session-verbs"${_scopeId}>reference</a> lists each verb&#39;s input and output; <code${_scopeId}>runtimes/openclaw/lib/sessions.mjs</code> is a complete example.</p>`);
						else return [
							createVNode("p", null, "This step is optional. Without it, the owner still installs charts on your runtime, and sees no session of its agents."),
							createVNode("p", null, [
								createTextVNode("A session is a conversation with one agent that the owner follows live. The contract is ACP, the "),
								createVNode("a", {
									href: "https://agentclientprotocol.com",
									target: "_blank",
									rel: "noreferrer"
								}, "Agent Client Protocol"),
								createTextVNode(": if your runtime has a program that speaks ACP on standard input and output, the seven session verbs are that program's argv and the names of its sessions. "),
								createVNode("code", null, "runtimes/lib/acp.mjs"),
								createTextVNode(" is the client: "),
								createVNode("code", null, "connect({ program, args, onUpdate, onAsk })"),
								createTextVNode(" starts the program with a constant argv and gives you "),
								createVNode("code", null, "request"),
								createTextVNode(" and "),
								createVNode("code", null, "notify"),
								createTextVNode("; "),
								createVNode("code", null, "initializeParams"),
								createTextVNode(" says the client reads no file and opens no terminal for the agent.")
							]),
							createVNode("p", null, [
								createTextVNode("Answer "),
								createVNode("code", null, "session.list"),
								createTextVNode(", "),
								createVNode("code", null, "session.new"),
								createTextVNode(", "),
								createVNode("code", null, "session.load"),
								createTextVNode(", "),
								createVNode("code", null, "session.prompt"),
								createTextVNode(", "),
								createVNode("code", null, "session.mode"),
								createTextVNode(", "),
								createVNode("code", null, "session.cancel"),
								createTextVNode(" and "),
								createVNode("code", null, "session.close"),
								createTextVNode(", all seven. Pass each ACP update to "),
								createVNode("code", null, "ctx.update"),
								createTextVNode(" unchanged, and each permission request to "),
								createVNode("code", null, "ctx.ask"),
								createTextVNode("; when nobody can be asked, answer "),
								createVNode("code", null, "{ outcome: \"cancelled\" }"),
								createTextVNode(", never a yes. The "),
								createVNode("a", { href: "/runtimes/reference#session-verbs" }, "reference"),
								createTextVNode(" lists each verb's input and output; "),
								createVNode("code", null, "runtimes/openclaw/lib/sessions.mjs"),
								createTextVNode(" is a complete example.")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Give the owner its automations",
					id: "automations"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>This step is optional. Without it, the automations of a chart still run on the runtime, and no page lists them.</p><p${_scopeId}>An automation is what an agent does on its own, at a time the runtime keeps. Answer <code${_scopeId}>automation.list</code>, <code${_scopeId}>automation.runs</code>, <code${_scopeId}>automation.write</code> and <code${_scopeId}>automation.remove</code>, all four, over the runtime&#39;s own scheduler. Name each automation by the key <code${_scopeId}>observe</code> gives it, give its owner label when a chart made it, and refuse to write or remove such an automation (<code${_scopeId}>code: &quot;ChartOwned&quot;</code>) unless the input carries the same <code${_scopeId}>owner</code>. Translate the runtime&#39;s schedule to <code${_scopeId}>when</code>: five cron fields, an interval or one time; leave <code${_scopeId}>when</code> out for what the clock does not start. Build every argv from constants and checked values, never a shell string. The <a href="/runtimes/reference#automation-verbs"${_scopeId}>reference</a> lists each verb&#39;s input and output; <code${_scopeId}>runtimes/openclaw/lib/automations.mjs</code> is a complete example.</p>`);
						else return [createVNode("p", null, "This step is optional. Without it, the automations of a chart still run on the runtime, and no page lists them."), createVNode("p", null, [
							createTextVNode("An automation is what an agent does on its own, at a time the runtime keeps. Answer "),
							createVNode("code", null, "automation.list"),
							createTextVNode(", "),
							createVNode("code", null, "automation.runs"),
							createTextVNode(", "),
							createVNode("code", null, "automation.write"),
							createTextVNode(" and "),
							createVNode("code", null, "automation.remove"),
							createTextVNode(", all four, over the runtime's own scheduler. Name each automation by the key "),
							createVNode("code", null, "observe"),
							createTextVNode(" gives it, give its owner label when a chart made it, and refuse to write or remove such an automation ("),
							createVNode("code", null, "code: \"ChartOwned\""),
							createTextVNode(") unless the input carries the same "),
							createVNode("code", null, "owner"),
							createTextVNode(". Translate the runtime's schedule to "),
							createVNode("code", null, "when"),
							createTextVNode(": five cron fields, an interval or one time; leave "),
							createVNode("code", null, "when"),
							createTextVNode(" out for what the clock does not start. Build every argv from constants and checked values, never a shell string. The "),
							createVNode("a", { href: "/runtimes/reference#automation-verbs" }, "reference"),
							createTextVNode(" lists each verb's input and output; "),
							createVNode("code", null, "runtimes/openclaw/lib/automations.mjs"),
							createTextVNode(" is a complete example.")
						])];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Write its chart, then register it",
					id: "chart"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>The skeleton wrote the runtime chart, <code${_scopeId}>runtime-my-runtime</code>, the chart of kind <code${_scopeId}>runtime</code> that installs your runtime and proves it alive:</p><div class="alta-code is-file fold-d fold-m" data-lines="78"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>runtimes/my-runtime/runtime-my-runtime/chart.json</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>{</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;schema&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;alta.chart/0.1&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;id&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;runtime-my-runtime&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;version&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;0.1.0&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;kind&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;runtime&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;runtime&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;my-runtime&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;title&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;My Runtime&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;My Runtime&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;summary&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;The runtime the agents run on: My Runtime, installed on this machine and kept alive.&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Le runtime sur lequel tournent les agents : My Runtime, installé sur cette machine et maintenu en vie.&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;author&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Alta&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;license&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Apache-2.0&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;price&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;free&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;origin&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;alta&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;locality&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;local&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;support&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;platforms&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;os&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;macos&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      },</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;os&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;linux&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    ]</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;capabilities&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>    &quot;install&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  ],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;parts&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;id&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;runtime&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;title&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;My Runtime&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;My Runtime&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;do&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;runtime.install&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;args&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;runtime&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;my-runtime&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;undo&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;command&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;proof&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>        {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>          &quot;type&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;runtime&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>          &quot;id&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;my-runtime&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>        }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      ]</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  ],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;proofs&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;installed&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;type&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;runtime&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;id&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;my-runtime&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    ],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;ready&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;type&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;runtime&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;id&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;my-runtime&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    ],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;alive&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;id&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;runtime-alive&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;check&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>          &quot;type&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;runtime&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>          &quot;id&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;my-runtime&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>          &quot;state&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;alive&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>        },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;every&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;5m&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    ]</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>}</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"${_scopeId}><span class="en"${_scopeId}>Show all 78 lines</span><span class="fr"${_scopeId}>Afficher les 78 lignes</span></button></div><p${_scopeId}>Add its repairs, its online services and its support notes. When <code${_scopeId}>alta runtime test my-runtime</code> passes, run <code${_scopeId}>npm run runtimes:gen</code>. It writes the registry again from every <code${_scopeId}>runtimes/*/runtime.json</code>, so you never edit it by hand; a test fails while the registry is stale.</p><p${_scopeId}>From then on <code${_scopeId}>alta runtime list</code> shows the adapter, <code${_scopeId}>alta lint</code> says which charts run on it, and the engine can bind a machine to it.</p>`);
						else return [
							createVNode("p", null, [
								createTextVNode("The skeleton wrote the runtime chart, "),
								createVNode("code", null, "runtime-my-runtime"),
								createTextVNode(", the chart of kind "),
								createVNode("code", null, "runtime"),
								createTextVNode(" that installs your runtime and proves it alive:")
							]),
							createVNode("div", {
								class: "alta-code is-file fold-d fold-m",
								"data-lines": "78"
							}, [
								createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "runtimes/my-runtime/runtime-my-runtime/chart.json")]),
								createVNode("div", {
									class: "language-json",
									dir: "ltr"
								}, [
									createVNode("button", {
										title: "Copy code",
										"data-copied": "Copied",
										class: "copy"
									}),
									createVNode("span", { class: "lang" }, "json"),
									createVNode("pre", {
										class: "shiki github-dark",
										style: {
											"background-color": "#24292e",
											"color": "#e1e4e8"
										},
										tabindex: "0",
										dir: "ltr"
									}, [createVNode("code", null, [
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "{")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "  \"schema\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"alta.chart/0.1\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "  \"id\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"runtime-my-runtime\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "  \"version\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"0.1.0\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "  \"kind\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"runtime\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "  \"runtime\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"my-runtime\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"title\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"en\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"My Runtime\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"fr\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"My Runtime\"")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  },")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"summary\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"en\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"The runtime the agents run on: My Runtime, installed on this machine and kept alive.\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"fr\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Le runtime sur lequel tournent les agents : My Runtime, installé sur cette machine et maintenu en vie.\"")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  },")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "  \"author\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Alta\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "  \"license\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Apache-2.0\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "  \"price\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"free\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "  \"origin\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"alta\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "  \"locality\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"local\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"support\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"platforms\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "        \"os\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"macos\"")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      },")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "        \"os\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"linux\"")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      }")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    ]")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  },")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"capabilities\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "    \"install\"")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  ],")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"parts\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "      \"id\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"runtime\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "      \"title\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "        \"en\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"My Runtime\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "        \"fr\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"My Runtime\"")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      },")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "      \"do\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"runtime.install\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "      \"args\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "        \"runtime\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"my-runtime\"")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      },")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "      \"undo\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"command\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "      \"proof\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "        {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "          \"type\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"runtime\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "          \"id\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"my-runtime\"")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "        }")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      ]")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    }")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  ],")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"proofs\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"installed\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "        \"type\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"runtime\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "        \"id\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"my-runtime\"")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      }")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    ],")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"ready\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "        \"type\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"runtime\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "        \"id\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"my-runtime\"")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      }")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    ],")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"alive\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "        \"id\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"runtime-alive\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "        \"check\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "          \"type\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"runtime\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "          \"id\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"my-runtime\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "          \"state\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"alive\"")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "        },")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "        \"every\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"5m\"")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      }")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    ]")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  }")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "}")])
									])])
								]),
								createVNode("button", {
									class: "alta-code-unfold",
									type: "button",
									"aria-expanded": "false",
									onclick: "this.parentElement.classList.remove('fold-d','fold-m');this.setAttribute('aria-expanded','true')"
								}, [createVNode("span", { class: "en" }, "Show all 78 lines"), createVNode("span", { class: "fr" }, "Afficher les 78 lignes")])
							]),
							createVNode("p", null, [
								createTextVNode("Add its repairs, its online services and its support notes. When "),
								createVNode("code", null, "alta runtime test my-runtime"),
								createTextVNode(" passes, run "),
								createVNode("code", null, "npm run runtimes:gen"),
								createTextVNode(". It writes the registry again from every "),
								createVNode("code", null, "runtimes/*/runtime.json"),
								createTextVNode(", so you never edit it by hand; a test fails while the registry is stale.")
							]),
							createVNode("p", null, [
								createTextVNode("From then on "),
								createVNode("code", null, "alta runtime list"),
								createTextVNode(" shows the adapter, "),
								createVNode("code", null, "alta lint"),
								createTextVNode(" says which charts run on it, and the engine can bind a machine to it.")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
			} else return [
				createVNode(_component_Step, {
					title: "Write the skeleton",
					id: "new"
				}, {
					default: withCtx(() => [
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, " runtime"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " new"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " my-runtime")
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
								createVNode("span", { class: "line" }, [createVNode("span", null, "created runtimes/my-runtime/runtime.json, runtimes/my-runtime/adapter.mjs, runtimes/my-runtime/adapter.test.mjs, runtimes/my-runtime/runtime-my-runtime/chart.json")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "next: fill runtime.json honestly (a capability it cannot enforce stays \"none\"), write detect, then each verb's plan first;")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "      `alta runtime test my-runtime` runs the conformance charts; add the manifest to core/runtimes/registry.ts when it passes")])
							])])
						])]),
						createVNode("p", null, "Look at the first line: the four files written. An id already in the registry, or a folder that already exists, is refused: nothing is overwritten. The last line names a file of the registry: do not edit it by hand, the last step writes it for you.")
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Fill the manifest honestly",
					id: "manifest"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("The skeleton's manifest says the runtime can do nothing: every capability is "),
							createVNode("code", null, "none"),
							createTextVNode(".")
						]),
						createVNode("div", {
							class: "alta-code is-file fold-d fold-m",
							"data-lines": "51"
						}, [
							createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "runtimes/my-runtime/runtime.json")]),
							createVNode("div", {
								class: "language-json",
								dir: "ltr"
							}, [
								createVNode("button", {
									title: "Copy code",
									"data-copied": "Copied",
									class: "copy"
								}),
								createVNode("span", { class: "lang" }, "json"),
								createVNode("pre", {
									class: "shiki github-dark",
									style: {
										"background-color": "#24292e",
										"color": "#e1e4e8"
									},
									tabindex: "0",
									dir: "ltr"
								}, [createVNode("code", null, [
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "{")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"$comment\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Fill it honestly (docs/standards/alta-runtime-0.1.md §2): a capability this runtime cannot enforce stays "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\\\""),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "none"),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\\\""),
										createVNode("span", { style: { "color": "#9ECBFF" } }, ".\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"schema\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"alta.runtime/0.1\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"id\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"my-runtime\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"title\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"en\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"My Runtime\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"fr\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"My Runtime\"")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  },")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"adapter\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"0.1.0\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"runtime\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\">=0.1.0\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"chart\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"runtime-my-runtime\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"hosts\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"platforms\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "        \"os\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"macos\"")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      },")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "        \"os\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"linux\"")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      }")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    ],")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"hosted\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"no\"")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  },")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"local\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "true"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"capabilities\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"agent.persistent\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"none\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"agent.files\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"none\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"skills\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"none\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"schedule\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"none\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"channel\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"none\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"browser\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"none\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"mcp\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"none\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"multi-agent\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"none\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"permissions.tools\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"none\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"exec.allowlist\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"none\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"mind.choice\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"none\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"mind.local\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"none\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"transcription\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"none\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"phones\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"none\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"accounts\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"none\"")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  },")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"provides\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"mind\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [],")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"channel\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [],")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"browser\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": []")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  },")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"repairs\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [],")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"tools\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"map\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {}")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  },")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"home\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"~/.my-runtime\"")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "}")])
								])])
							]),
							createVNode("button", {
								class: "alta-code-unfold",
								type: "button",
								"aria-expanded": "false",
								onclick: "this.parentElement.classList.remove('fold-d','fold-m');this.setAttribute('aria-expanded','true')"
							}, [createVNode("span", { class: "en" }, "Show all 51 lines"), createVNode("span", { class: "fr" }, "Afficher les 51 lignes")])
						]),
						createVNode("p", null, [
							createTextVNode("Set each capability to the level the runtime really has: "),
							createVNode("code", null, "native"),
							createTextVNode(" when it does it itself, "),
							createVNode("code", null, "assisted"),
							createTextVNode(" when your adapter does it for it, "),
							createVNode("code", null, "none"),
							createTextVNode(" when it cannot. A capability your runtime cannot "),
							createVNode("strong", null, "enforce"),
							createTextVNode(" stays "),
							createVNode("code", null, "none"),
							createTextVNode(": an agent's denied tools ("),
							createVNode("code", null, "permissions.tools"),
							createTextVNode(") and its list of programs ("),
							createVNode("code", null, "exec.allowlist"),
							createTextVNode(") are never degraded, so a runtime that cannot refuse a tool is refused for every chart with an agent. Then fill "),
							createVNode("code", null, "runtime"),
							createTextVNode(" (the versions you tested), "),
							createVNode("code", null, "hosts"),
							createTextVNode(", "),
							createVNode("code", null, "local"),
							createTextVNode(", "),
							createVNode("code", null, "provides"),
							createTextVNode(" and "),
							createVNode("code", null, "repairs"),
							createTextVNode(".")
						]),
						createVNode("p", null, [
							createTextVNode("Last, the tools and the folders. A chart's permissions name "),
							createVNode("a", { href: "/runtimes/reference#tools" }, "Alta tools"),
							createTextVNode(" ("),
							createVNode("code", null, "fs.read"),
							createTextVNode(", "),
							createVNode("code", null, "shell.run"),
							createTextVNode(", "),
							createVNode("code", null, "web.browse"),
							createTextVNode("…), never your runtime's own.")
						]),
						createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [createVNode("th", null, "Field"), createVNode("th", null, "What to write")])]), createVNode("tbody", null, [
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "tools.map")]), createVNode("td", null, "For each Alta tool, the units of your runtime that give it: one tool, or a toolset that gives several. Leave out a tool your runtime does not have.")]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "tools.always")]), createVNode("td", null, "The inner tools your runtime gives every agent and cannot take away.")]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "tools.mcp")]), createVNode("td", null, [
								createTextVNode("How it names an MCP tool, with "),
								createVNode("code", null, "{server}"),
								createTextVNode(" and "),
								createVNode("code", null, "{tool}"),
								createTextVNode(".")
							])]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "bin")]), createVNode("td", null, "The folder where your runtime installs programs, if it has one of its own.")]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "home")]), createVNode("td", null, [
								createTextVNode("Where your runtime keeps its state ("),
								createVNode("code", null, "~/.my-runtime"),
								createTextVNode(").")
							])]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "profile")]), createVNode("td", null, [
								createTextVNode("How it keeps a named second install, if it can ("),
								createVNode("a", { href: "/runtimes/reference#home" }, "where the runtime lives"),
								createTextVNode(").")
							])])
						])]),
						createVNode("p", null, [
							createTextVNode("Build every path of that state from "),
							createVNode("code", null, "runtimeHome"),
							createTextVNode(" ("),
							createVNode("code", null, "runtimes/lib/home.mjs"),
							createTextVNode("), never from the folder's name.")
						]),
						createVNode("div", {
							class: "alta-code is-file",
							"data-lines": "7"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "runtimes/my-runtime/runtime.json: tools")]), createVNode("div", {
							class: "language-json",
							dir: "ltr"
						}, [
							createVNode("button", {
								title: "Copy code",
								"data-copied": "Copied",
								class: "copy"
							}),
							createVNode("span", { class: "lang" }, "json"),
							createVNode("pre", {
								class: "shiki github-dark",
								style: {
									"background-color": "#24292e",
									"color": "#e1e4e8"
								},
								tabindex: "0",
								dir: "ltr"
							}, [createVNode("code", null, [
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "{")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"tools\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "    \"map\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"fs.read\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"file\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"fs.write\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"file\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"shell.run\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"terminal\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"web.browse\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"browser\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "    \"always\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"memory.use\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, "],")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "    \"mcp\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"mcp__{server}__{tool}\"")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  }")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "}")])
							])])
						])]),
						createVNode("p", null, "You never write which tools are the floor, reach the network or reach another agent: that comes from the list of Alta tools. When a unit gives several Alta tools, an agent allowed only some of them is installed without that unit; the consent step names what is left out. Never widened.")
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Run the conformance charts",
					id: "test"
				}, {
					default: withCtx(() => [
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, " runtime"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " test"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " my-runtime")
							])])])
						])]),
						createVNode("div", {
							class: "alta-code is-output fold-m",
							"data-lines": "21"
						}, [
							createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "Output")]),
							createVNode("div", {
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
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   -      manifest                 my-runtime passes the rules of alta.runtime/0.1")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   hello  lint                     passes alta lint")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   hello  capabilities             agent.persistent, agent.files, permissions.tools")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   hello  on my-runtime            blocked (Needs agents; My Runtime cannot keep an agent.)")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   hello  case without schedule    skipped: my-runtime lacks more than that")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   hello  case without agent.files blocked (Needs agents; My Runtime cannot keep an agent.)")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   clock  lint                     passes alta lint")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   clock  capabilities             agent.persistent, agent.files, schedule (optional), permissions.tools")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   clock  on my-runtime            blocked (Needs agents; My Runtime cannot keep an agent.)")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   clock  case without schedule    skipped: my-runtime lacks more than that")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   drill  lint                     passes alta lint")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   drill  capabilities             agent.persistent, agent.files, schedule, channel, multi-agent, permissions.tools")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   drill  on my-runtime            blocked (Needs agents; My Runtime cannot keep an agent.)")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   drill  case without schedule    blocked (Needs agents; My Runtime cannot keep an agent.)")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   drill  case without multi-agent blocked (Needs agents; My Runtime cannot keep an agent.)")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   threads lint threads-lead        passes alta lint")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   threads lint threads-member      passes alta lint")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   threads thread.open              narrowed: left out of the map (the agent answers threads, it opens none)")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   threads thread.read              narrowed: left out of the map (the agent answers threads, it opens none)")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   -      adapter                  skipped: its code runs only with the sandbox on (ALTA_SANDBOX=1, a temporary ALTA_USER_HOME, the fakes on ALTA_BIN_PATH)")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "conformant: 0 failed, 20 checked")])
								])])
							]),
							createVNode("button", {
								class: "alta-code-unfold",
								type: "button",
								"aria-expanded": "false",
								onclick: "this.parentElement.classList.remove('fold-d','fold-m');this.setAttribute('aria-expanded','true')"
							}, [createVNode("span", { class: "en" }, "Show all 21 lines"), createVNode("span", { class: "fr" }, "Afficher les 21 lignes")])
						]),
						createVNode("p", null, [
							createTextVNode("Look at the last line: "),
							createVNode("code", null, "conformant: 0 failed"),
							createTextVNode(". Four sets of conformance charts are linted, then bound to your manifest:")
						]),
						createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [createVNode("th", null, "Charts"), createVNode("th", null, "What they hold")])]), createVNode("tbody", null, [
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "hello")]), createVNode("td", null, "One agent with its files")]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "clock")]), createVNode("td", null, "An agent and an optional daily automation")]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "drill")]), createVNode("td", null, "Two agents, a required automation, a channel")]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "threads")]), createVNode("td", null, [
								createTextVNode("Two charts, "),
								createVNode("code", null, "threads-lead"),
								createTextVNode(" and "),
								createVNode("code", null, "threads-member"),
								createTextVNode(": the first opens a thread with the second ("),
								createVNode("code", null, "thread.open"),
								createTextVNode(", "),
								createVNode("code", null, "thread.read"),
								createTextVNode(")")
							])])
						])]),
						createVNode("p", null, [
							createTextVNode("Each result must be the one the manifest's levels promise: with every capability "),
							createVNode("code", null, "none"),
							createTextVNode(", every chart is blocked, and the skeleton is conformant. As you raise a level, the result moves: "),
							createVNode("code", null, "clock"),
							createTextVNode(" is installed without its automation on a runtime with no "),
							createVNode("code", null, "schedule"),
							createTextVNode(", "),
							createVNode("code", null, "drill"),
							createTextVNode(" is blocked there.")
						]),
						createVNode("p", null, [
							createTextVNode("The same test on the adapter "),
							createVNode("code", null, "openclaw"),
							createTextVNode(":")
						]),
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, " runtime"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " test"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " openclaw")
							])])])
						])]),
						createVNode("div", {
							class: "alta-code is-output fold-m",
							"data-lines": "24"
						}, [
							createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "Output")]),
							createVNode("div", {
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
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   -      manifest                 openclaw passes the rules of alta.runtime/0.1")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   hello  lint                     passes alta lint")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   hello  capabilities             agent.persistent, agent.files, permissions.tools")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   hello  on openclaw              ok")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   hello  case on openclaw         ok")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   hello  case without schedule    ok")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   hello  case without agent.files blocked (Needs agent files; OpenClaw cannot give an agent its files.)")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   clock  lint                     passes alta lint")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   clock  capabilities             agent.persistent, agent.files, schedule (optional), permissions.tools")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   clock  on openclaw              ok")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   clock  case on openclaw         ok")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   clock  case without schedule    degraded without automations[0]")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   drill  lint                     passes alta lint")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   drill  capabilities             agent.persistent, agent.files, schedule, channel, multi-agent, permissions.tools")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   drill  on openclaw              ok")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   drill  case on openclaw         ok")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   drill  case without schedule    blocked (Needs schedules; OpenClaw cannot run them.)")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   drill  case without multi-agent blocked (Needs agents that talk to each other; OpenClaw cannot connect them.)")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   threads lint threads-lead        passes alta lint")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   threads lint threads-member      passes alta lint")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   threads thread.open              mapped to alta__thread_open, Alta's own server")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   threads thread.read              mapped to alta__thread_read, Alta's own server")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   -      adapter                  skipped: its code runs only with the sandbox on (ALTA_SANDBOX=1, a temporary ALTA_USER_HOME, the fakes on ALTA_BIN_PATH)")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "conformant: 0 failed, 23 checked")])
								])])
							]),
							createVNode("button", {
								class: "alta-code-unfold",
								type: "button",
								"aria-expanded": "false",
								onclick: "this.parentElement.classList.remove('fold-d','fold-m');this.setAttribute('aria-expanded','true')"
							}, [createVNode("span", { class: "en" }, "Show all 24 lines"), createVNode("span", { class: "fr" }, "Afficher les 24 lignes")])
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Write the verbs",
					id: "verbs"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("The skeleton's "),
							createVNode("code", null, "adapter.mjs"),
							createTextVNode(" answers "),
							createVNode("code", null, "describe"),
							createTextVNode(" and "),
							createVNode("code", null, "detect"),
							createTextVNode("; every other verb answers \"not yet\".")
						]),
						createVNode("div", {
							class: "alta-code is-file fold-m",
							"data-lines": "38"
						}, [
							createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "runtimes/my-runtime/adapter.mjs")]),
							createVNode("div", {
								class: "language-js",
								dir: "ltr"
							}, [
								createVNode("button", {
									title: "Copy code",
									"data-copied": "Copied",
									class: "copy"
								}),
								createVNode("span", { class: "lang" }, "js"),
								createVNode("pre", {
									class: "shiki github-dark",
									style: {
										"background-color": "#24292e",
										"color": "#e1e4e8"
									},
									tabindex: "0",
									dir: "ltr"
								}, [createVNode("code", null, [
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#818e99" } }, "// The adapter my-runtime (alta.runtime/0.1, docs/standards/alta-runtime-0.1.md §3), a skeleton of `alta runtime new`.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#818e99" } }, "// describe and detect answer; every other verb answers \"not yet\" until it is written. A writing verb has three modes:")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#818e99" } }, "// plan (reads the live state, returns the plan card, writes nothing), apply (after the owner's yes), check (proofs).")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#818e99" } }, "// Inputs and outputs are JSON. Nothing is deleted (it moves to the archive), no secret in any answer.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#F97583" } }, "import"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " { readFileSync } "),
										createVNode("span", { style: { "color": "#F97583" } }, "from"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " \"node:fs\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ";")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#F97583" } }, "import"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " { homedir } "),
										createVNode("span", { style: { "color": "#F97583" } }, "from"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " \"node:os\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ";")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#F97583" } }, "import"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " { join } "),
										createVNode("span", { style: { "color": "#F97583" } }, "from"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " \"node:path\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ";")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#F97583" } }, "const"),
										createVNode("span", { style: { "color": "#79B8FF" } }, " manifest"),
										createVNode("span", { style: { "color": "#F97583" } }, " ="),
										createVNode("span", { style: { "color": "#79B8FF" } }, " JSON"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "."),
										createVNode("span", { style: { "color": "#B392F0" } }, "parse"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "("),
										createVNode("span", { style: { "color": "#B392F0" } }, "readFileSync"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "("),
										createVNode("span", { style: { "color": "#F97583" } }, "new"),
										createVNode("span", { style: { "color": "#B392F0" } }, " URL"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "("),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"./runtime.json\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#F97583" } }, "import"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "."),
										createVNode("span", { style: { "color": "#79B8FF" } }, "meta"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ".url), "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"utf8\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "));")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#818e99" } }, "// Where the runtime keeps its state (§2.3): the manifest's home, ~/ expanded. ctx.profile, when the owner chose one and")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#818e99" } }, "// the manifest has a profile block, selects a named second install.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#F97583" } }, "const"),
										createVNode("span", { style: { "color": "#B392F0" } }, " home"),
										createVNode("span", { style: { "color": "#F97583" } }, " ="),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " ("),
										createVNode("span", { style: { "color": "#FFAB70" } }, "ctx"),
										createVNode("span", { style: { "color": "#F97583" } }, " ="),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " {}) "),
										createVNode("span", { style: { "color": "#F97583" } }, "=>"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " {")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#F97583" } }, "  const"),
										createVNode("span", { style: { "color": "#79B8FF" } }, " p"),
										createVNode("span", { style: { "color": "#F97583" } }, " ="),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " ctx.profile "),
										createVNode("span", { style: { "color": "#F97583" } }, "&&"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " manifest.profile "),
										createVNode("span", { style: { "color": "#F97583" } }, "?"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " manifest.profile.home."),
										createVNode("span", { style: { "color": "#B392F0" } }, "split"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "("),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"{profile}\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ")."),
										createVNode("span", { style: { "color": "#B392F0" } }, "join"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "(ctx.profile) "),
										createVNode("span", { style: { "color": "#F97583" } }, ":"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " manifest.home;")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#F97583" } }, "  return"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " p."),
										createVNode("span", { style: { "color": "#B392F0" } }, "startsWith"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "("),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"~/\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ") "),
										createVNode("span", { style: { "color": "#F97583" } }, "?"),
										createVNode("span", { style: { "color": "#B392F0" } }, " join"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "(process.env."),
										createVNode("span", { style: { "color": "#79B8FF" } }, "ALTA_USER_HOME"),
										createVNode("span", { style: { "color": "#F97583" } }, " ??"),
										createVNode("span", { style: { "color": "#B392F0" } }, " homedir"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "(), p."),
										createVNode("span", { style: { "color": "#B392F0" } }, "slice"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "("),
										createVNode("span", { style: { "color": "#79B8FF" } }, "2"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ")) "),
										createVNode("span", { style: { "color": "#F97583" } }, ":"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " p;")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "};")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#F97583" } }, "const"),
										createVNode("span", { style: { "color": "#B392F0" } }, " notYet"),
										createVNode("span", { style: { "color": "#F97583" } }, " ="),
										createVNode("span", { style: { "color": "#F97583" } }, " async"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " () "),
										createVNode("span", { style: { "color": "#F97583" } }, "=>"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " ({ ok: "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "false"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", error: "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"not yet\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " });")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#F97583" } }, "const"),
										createVNode("span", { style: { "color": "#B392F0" } }, " writing"),
										createVNode("span", { style: { "color": "#F97583" } }, " ="),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " () "),
										createVNode("span", { style: { "color": "#F97583" } }, "=>"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " ({ plan: notYet, apply: notYet, check: notYet });")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#F97583" } }, "const"),
										createVNode("span", { style: { "color": "#79B8FF" } }, " verbs"),
										createVNode("span", { style: { "color": "#F97583" } }, " ="),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " {")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#B392F0" } }, "  describe"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": () "),
										createVNode("span", { style: { "color": "#F97583" } }, "=>"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " manifest,")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#818e99" } }, "  // Read only: the runtime's version and whether it answers. Never a model call, never the network.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#B392F0" } }, "  detect"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#F97583" } }, "async"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " () "),
										createVNode("span", { style: { "color": "#F97583" } }, "=>"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " ({ present: "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "false"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", detail: "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"not yet: detect does not read the runtime yet\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " }),")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#9ECBFF" } }, "  \"runtime.install\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#B392F0" } }, "writing"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "(),")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#9ECBFF" } }, "  \"runtime.update\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#B392F0" } }, "writing"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "(),")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#9ECBFF" } }, "  \"agent.render\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#B392F0" } }, "writing"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "(),")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#9ECBFF" } }, "  \"agent.remove\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#B392F0" } }, "writing"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "(),")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#818e99" } }, "  // Read only, answered at once (no promise): where the runtime keeps its state and, for an agent, where its folders")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#818e99" } }, "  // and chart files are, absolute.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#B392F0" } }, "  locate"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": ("),
										createVNode("span", { style: { "color": "#FFAB70" } }, "i"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#FFAB70" } }, "ctx"),
										createVNode("span", { style: { "color": "#F97583" } }, " ="),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " {}) "),
										createVNode("span", { style: { "color": "#F97583" } }, "=>"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " ({ runtime: { home: "),
										createVNode("span", { style: { "color": "#B392F0" } }, "home"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "(ctx), "),
										createVNode("span", { style: { "color": "#F97583" } }, "..."),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "(ctx.profile "),
										createVNode("span", { style: { "color": "#F97583" } }, "?"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " { profile: ctx.profile } "),
										createVNode("span", { style: { "color": "#F97583" } }, ":"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " {}) }, "),
										createVNode("span", { style: { "color": "#F97583" } }, "..."),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "(i?.agent "),
										createVNode("span", { style: { "color": "#F97583" } }, "?"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " { home: "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", work: "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", files: [] } "),
										createVNode("span", { style: { "color": "#F97583" } }, ":"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " {}) }),")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#E1E4E8" } }, "  bind: "),
										createVNode("span", { style: { "color": "#B392F0" } }, "writing"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "(),")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#9ECBFF" } }, "  \"automation.set\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#B392F0" } }, "writing"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "(),")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#818e99" } }, "  // A check this adapter does not answer is unverifiable, never pass.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#B392F0" } }, "  check"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#F97583" } }, "async"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " () "),
										createVNode("span", { style: { "color": "#F97583" } }, "=>"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " ({ status: "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"unverifiable\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", detail: "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"not yet\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " }),")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#E1E4E8" } }, "  repair: "),
										createVNode("span", { style: { "color": "#B392F0" } }, "writing"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "(),")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  send: notYet,")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "};")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#F97583" } }, "export"),
										createVNode("span", { style: { "color": "#F97583" } }, " default"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " { manifest, verbs };")
									])
								])])
							]),
							createVNode("button", {
								class: "alta-code-unfold",
								type: "button",
								"aria-expanded": "false",
								onclick: "this.parentElement.classList.remove('fold-d','fold-m');this.setAttribute('aria-expanded','true')"
							}, [createVNode("span", { class: "en" }, "Show all 38 lines"), createVNode("span", { class: "fr" }, "Afficher les 38 lignes")])
						]),
						createVNode("p", null, [
							createTextVNode("Write "),
							createVNode("code", null, "detect"),
							createTextVNode(" first: read only, the runtime's version and whether it answers, never a model call. Then "),
							createVNode("code", null, "locate"),
							createTextVNode(": where your runtime keeps its state ("),
							createVNode("code", null, "runtime: { home, profile? }"),
							createTextVNode(") and, for an agent, where its folder, its working folder and each of its chart files are. Then each writing verb, its "),
							createVNode("code", null, "plan"),
							createTextVNode(" before its "),
							createVNode("code", null, "apply"),
							createTextVNode(": "),
							createVNode("code", null, "plan"),
							createTextVNode(" reads the live state and returns the card the owner agrees to, and writes nothing. Keep to the rules of the "),
							createVNode("a", { href: "/runtimes/reference#verbs" }, "reference"),
							createTextVNode(": idempotent, nothing deleted, no secret in any answer, every input and output in JSON.")
						]),
						createVNode("ul", null, [
							createVNode("li", null, [
								createVNode("code", null, "agent.render"),
								createTextVNode(" gets a "),
								createVNode("code", null, "RenderInput"),
								createTextVNode(": the agent's files, its model, its tools as Alta tools, its skills and its automations, all resolved by the server. Your adapter never reads Alta's own files.")
							]),
							createVNode("li", null, [
								createTextVNode("A secret is never in a verb's input: read it from "),
								createVNode("code", null, "ctx.secrets"),
								createTextVNode(", and give it to the runtime on its standard input or its own secret store, never in its arguments or a log.")
							]),
							createVNode("li", null, [
								createVNode("code", null, "runtime.install"),
								createTextVNode(" and "),
								createVNode("code", null, "runtime.update"),
								createTextVNode(" run as jobs. If your install takes more than a few seconds, answer "),
								createVNode("code", null, "apply"),
								createTextVNode(" with "),
								createVNode("code", null, "{ ok: true, job }"),
								createTextVNode(".")
							]),
							createVNode("li", null, [createVNode("code", null, "automation.set"), createTextVNode(" names the agent and the automation's key: keep your own map from them to the runtime's job.")])
						]),
						createVNode("p", null, [
							createTextVNode("With the sandbox on, "),
							createVNode("code", null, "alta runtime test"),
							createTextVNode(" also loads your code: it checks the verbs, that "),
							createVNode("code", null, "describe"),
							createTextVNode(" answers the manifest, and calls "),
							createVNode("code", null, "detect"),
							createTextVNode(" on the fake programs only. Run it with "),
							createVNode("code", null, "ALTA_SANDBOX=1"),
							createTextVNode(", a temporary "),
							createVNode("code", null, "ALTA_USER_HOME"),
							createTextVNode(" and the fakes of the repository on "),
							createVNode("code", null, "ALTA_BIN_PATH"),
							createTextVNode("; the skeleton's own test runs with "),
							createVNode("code", null, "node --test runtimes/my-runtime/"),
							createTextVNode(".")
						]),
						createVNode("p", null, [
							createTextVNode("When the verbs are written, "),
							createVNode("code", null, "alta runtime test my-runtime --live"),
							createTextVNode(" drives them through the server on the runtime itself: for each conformance chart it can run, it renders each agent, checks it, locates its files, turns its automations on and off, then removes it. It also checks that two instances of one space are kept apart.")
						]),
						createVNode("p", null, [
							createTextVNode("The live test writes to the runtime in the home "),
							createVNode("code", null, "ALTA_USER_HOME"),
							createTextVNode(" names, so run it in a test machine (a virtual machine), or with the sandbox on and the fakes.")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Give the owner its sessions",
					id: "sessions"
				}, {
					default: withCtx(() => [
						createVNode("p", null, "This step is optional. Without it, the owner still installs charts on your runtime, and sees no session of its agents."),
						createVNode("p", null, [
							createTextVNode("A session is a conversation with one agent that the owner follows live. The contract is ACP, the "),
							createVNode("a", {
								href: "https://agentclientprotocol.com",
								target: "_blank",
								rel: "noreferrer"
							}, "Agent Client Protocol"),
							createTextVNode(": if your runtime has a program that speaks ACP on standard input and output, the seven session verbs are that program's argv and the names of its sessions. "),
							createVNode("code", null, "runtimes/lib/acp.mjs"),
							createTextVNode(" is the client: "),
							createVNode("code", null, "connect({ program, args, onUpdate, onAsk })"),
							createTextVNode(" starts the program with a constant argv and gives you "),
							createVNode("code", null, "request"),
							createTextVNode(" and "),
							createVNode("code", null, "notify"),
							createTextVNode("; "),
							createVNode("code", null, "initializeParams"),
							createTextVNode(" says the client reads no file and opens no terminal for the agent.")
						]),
						createVNode("p", null, [
							createTextVNode("Answer "),
							createVNode("code", null, "session.list"),
							createTextVNode(", "),
							createVNode("code", null, "session.new"),
							createTextVNode(", "),
							createVNode("code", null, "session.load"),
							createTextVNode(", "),
							createVNode("code", null, "session.prompt"),
							createTextVNode(", "),
							createVNode("code", null, "session.mode"),
							createTextVNode(", "),
							createVNode("code", null, "session.cancel"),
							createTextVNode(" and "),
							createVNode("code", null, "session.close"),
							createTextVNode(", all seven. Pass each ACP update to "),
							createVNode("code", null, "ctx.update"),
							createTextVNode(" unchanged, and each permission request to "),
							createVNode("code", null, "ctx.ask"),
							createTextVNode("; when nobody can be asked, answer "),
							createVNode("code", null, "{ outcome: \"cancelled\" }"),
							createTextVNode(", never a yes. The "),
							createVNode("a", { href: "/runtimes/reference#session-verbs" }, "reference"),
							createTextVNode(" lists each verb's input and output; "),
							createVNode("code", null, "runtimes/openclaw/lib/sessions.mjs"),
							createTextVNode(" is a complete example.")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Give the owner its automations",
					id: "automations"
				}, {
					default: withCtx(() => [createVNode("p", null, "This step is optional. Without it, the automations of a chart still run on the runtime, and no page lists them."), createVNode("p", null, [
						createTextVNode("An automation is what an agent does on its own, at a time the runtime keeps. Answer "),
						createVNode("code", null, "automation.list"),
						createTextVNode(", "),
						createVNode("code", null, "automation.runs"),
						createTextVNode(", "),
						createVNode("code", null, "automation.write"),
						createTextVNode(" and "),
						createVNode("code", null, "automation.remove"),
						createTextVNode(", all four, over the runtime's own scheduler. Name each automation by the key "),
						createVNode("code", null, "observe"),
						createTextVNode(" gives it, give its owner label when a chart made it, and refuse to write or remove such an automation ("),
						createVNode("code", null, "code: \"ChartOwned\""),
						createTextVNode(") unless the input carries the same "),
						createVNode("code", null, "owner"),
						createTextVNode(". Translate the runtime's schedule to "),
						createVNode("code", null, "when"),
						createTextVNode(": five cron fields, an interval or one time; leave "),
						createVNode("code", null, "when"),
						createTextVNode(" out for what the clock does not start. Build every argv from constants and checked values, never a shell string. The "),
						createVNode("a", { href: "/runtimes/reference#automation-verbs" }, "reference"),
						createTextVNode(" lists each verb's input and output; "),
						createVNode("code", null, "runtimes/openclaw/lib/automations.mjs"),
						createTextVNode(" is a complete example.")
					])]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Write its chart, then register it",
					id: "chart"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("The skeleton wrote the runtime chart, "),
							createVNode("code", null, "runtime-my-runtime"),
							createTextVNode(", the chart of kind "),
							createVNode("code", null, "runtime"),
							createTextVNode(" that installs your runtime and proves it alive:")
						]),
						createVNode("div", {
							class: "alta-code is-file fold-d fold-m",
							"data-lines": "78"
						}, [
							createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "runtimes/my-runtime/runtime-my-runtime/chart.json")]),
							createVNode("div", {
								class: "language-json",
								dir: "ltr"
							}, [
								createVNode("button", {
									title: "Copy code",
									"data-copied": "Copied",
									class: "copy"
								}),
								createVNode("span", { class: "lang" }, "json"),
								createVNode("pre", {
									class: "shiki github-dark",
									style: {
										"background-color": "#24292e",
										"color": "#e1e4e8"
									},
									tabindex: "0",
									dir: "ltr"
								}, [createVNode("code", null, [
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "{")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"schema\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"alta.chart/0.1\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"id\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"runtime-my-runtime\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"version\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"0.1.0\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"kind\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"runtime\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"runtime\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"my-runtime\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"title\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"en\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"My Runtime\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"fr\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"My Runtime\"")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  },")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"summary\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"en\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"The runtime the agents run on: My Runtime, installed on this machine and kept alive.\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"fr\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Le runtime sur lequel tournent les agents : My Runtime, installé sur cette machine et maintenu en vie.\"")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  },")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"author\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Alta\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"license\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Apache-2.0\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"price\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"free\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"origin\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"alta\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"locality\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"local\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"support\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"platforms\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "        \"os\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"macos\"")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      },")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "        \"os\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"linux\"")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      }")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    ]")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  },")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"capabilities\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "    \"install\"")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  ],")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"parts\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "      \"id\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"runtime\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "      \"title\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "        \"en\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"My Runtime\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "        \"fr\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"My Runtime\"")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      },")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "      \"do\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"runtime.install\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "      \"args\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "        \"runtime\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"my-runtime\"")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      },")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "      \"undo\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"command\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "      \"proof\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "        {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "          \"type\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"runtime\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "          \"id\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"my-runtime\"")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "        }")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      ]")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    }")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  ],")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"proofs\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"installed\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "        \"type\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"runtime\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "        \"id\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"my-runtime\"")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      }")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    ],")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"ready\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "        \"type\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"runtime\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "        \"id\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"my-runtime\"")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      }")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    ],")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"alive\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "        \"id\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"runtime-alive\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "        \"check\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "          \"type\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"runtime\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "          \"id\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"my-runtime\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "          \"state\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"alive\"")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "        },")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "        \"every\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"5m\"")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      }")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    ]")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  }")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "}")])
								])])
							]),
							createVNode("button", {
								class: "alta-code-unfold",
								type: "button",
								"aria-expanded": "false",
								onclick: "this.parentElement.classList.remove('fold-d','fold-m');this.setAttribute('aria-expanded','true')"
							}, [createVNode("span", { class: "en" }, "Show all 78 lines"), createVNode("span", { class: "fr" }, "Afficher les 78 lignes")])
						]),
						createVNode("p", null, [
							createTextVNode("Add its repairs, its online services and its support notes. When "),
							createVNode("code", null, "alta runtime test my-runtime"),
							createTextVNode(" passes, run "),
							createVNode("code", null, "npm run runtimes:gen"),
							createTextVNode(". It writes the registry again from every "),
							createVNode("code", null, "runtimes/*/runtime.json"),
							createTextVNode(", so you never edit it by hand; a test fails while the registry is stale.")
						]),
						createVNode("p", null, [
							createTextVNode("From then on "),
							createVNode("code", null, "alta runtime list"),
							createTextVNode(" shows the adapter, "),
							createVNode("code", null, "alta lint"),
							createTextVNode(" says which charts run on it, and the engine can bind a machine to it.")
						])
					]),
					_: 1
				})
			];
		}),
		_: 1
	}, _parent));
	_push(ssrRenderComponent(_component_NextSteps, { items: [
		{
			title: "Adapter reference",
			text: "The manifest, the verbs, the routing.",
			link: "/runtimes/reference",
			kind: "reference"
		},
		{
			title: "alta runtime",
			text: "list, new and test, every option.",
			link: "/reference/cli/runtime",
			kind: "reference"
		},
		{
			title: "Propose a change to a standard",
			text: "When a runtime needs a capability the list does not have.",
			link: "/contribute/standards",
			kind: "guide"
		}
	] }, null, _parent));
	_push(`</div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("runtimes/write-an-adapter.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var write_an_adapter_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, write_an_adapter_default as default };
