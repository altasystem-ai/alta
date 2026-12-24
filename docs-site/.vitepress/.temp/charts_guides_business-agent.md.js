import { createTextVNode, createVNode, resolveComponent, useSSRContext, withCtx } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/charts/guides/business-agent.md
var __pageData = JSON.parse("{\"title\":\"Build a business agent\",\"description\":\"Read the video editor example field by field: where it works, its agent and automation, its parts and proofs, its data for apps. Selling is not open yet.\",\"frontmatter\":{\"title\":\"Build a business agent\",\"type\":\"guide\",\"split\":true,\"aside\":false,\"description\":\"Read the video editor example field by field: where it works, its agent and automation, its parts and proofs, its data for apps. Selling is not open yet.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/charts/guides/business-agent.md\"}]]},\"headers\":[],\"relativePath\":\"charts/guides/business-agent.md\",\"filePath\":\"charts/guides/business-agent.md\"}");
var _sfc_main = { name: "charts/guides/business-agent.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_Callout = resolveComponent("Callout");
	const _component_ErrorRef = resolveComponent("ErrorRef");
	const _component_Prereqs = resolveComponent("Prereqs");
	const _component_Steps = resolveComponent("Steps");
	const _component_Step = resolveComponent("Step");
	const _component_TryIt = resolveComponent("TryIt");
	const _component_NextSteps = resolveComponent("NextSteps");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="build-a-business-agent" tabindex="-1">Build a business agent <a class="header-anchor" href="#build-a-business-agent" aria-label="Permalink to “Build a business agent”">​</a></h1><p>By the end of this page, you have read a complete business agent chart, the video editor, and checked it with <code>alta lint</code>. A person drops rushes in a folder and gets a cut teaser back. Every part of it is a field of the standard, so your own agent can be written the same way.</p>`);
	_push(ssrRenderComponent(_component_Callout, { type: "soon" }, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) {
				_push(`<p${_scopeId}><strong${_scopeId}>Paid charts are not open yet.</strong> The example says <code${_scopeId}>&quot;price&quot;: &quot;paid&quot;</code>: the standard has the field, and <code${_scopeId}>alta lint</code> accepts it. Selling a chart is not available. Every chart of the store is free, and a community repository refuses a paid version (`);
				_push(ssrRenderComponent(_component_ErrorRef, { id: "index.price" }, null, _parent, _scopeId));
				_push(`). See <a href="#today"${_scopeId}>what works today</a>.</p>`);
			} else return [createVNode("p", null, [
				createVNode("strong", null, "Paid charts are not open yet."),
				createTextVNode(" The example says "),
				createVNode("code", null, "\"price\": \"paid\""),
				createTextVNode(": the standard has the field, and "),
				createVNode("code", null, "alta lint"),
				createTextVNode(" accepts it. Selling a chart is not available. Every chart of the store is free, and a community repository refuses a paid version ("),
				createVNode(_component_ErrorRef, { id: "index.price" }),
				createTextVNode("). See "),
				createVNode("a", { href: "#today" }, "what works today"),
				createTextVNode(".")
			])];
		}),
		_: 1
	}, _parent));
	_push(ssrRenderComponent(_component_Prereqs, { time: "25 minutes" }, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<ul${_scopeId}><li${_scopeId}>The <a href="/start/quickstart"${_scopeId}>Quickstart</a>: <code${_scopeId}>alta chart new</code>, <code${_scopeId}>alta lint</code> and <code${_scopeId}>alta template</code>.</li><li${_scopeId}>A clone of the repository (<code${_scopeId}>git clone https://github.com/altasystem-ai/alta.git</code>): the example is in <code${_scopeId}>examples/chart-agent/teaser-editor/</code>, and the commands of this page run from the repository folder.</li></ul>`);
			else return [createVNode("ul", null, [createVNode("li", null, [
				createTextVNode("The "),
				createVNode("a", { href: "/start/quickstart" }, "Quickstart"),
				createTextVNode(": "),
				createVNode("code", null, "alta chart new"),
				createTextVNode(", "),
				createVNode("code", null, "alta lint"),
				createTextVNode(" and "),
				createVNode("code", null, "alta template"),
				createTextVNode(".")
			]), createVNode("li", null, [
				createTextVNode("A clone of the repository ("),
				createVNode("code", null, "git clone https://github.com/altasystem-ai/alta.git"),
				createTextVNode("): the example is in "),
				createVNode("code", null, "examples/chart-agent/teaser-editor/"),
				createTextVNode(", and the commands of this page run from the repository folder.")
			])])];
		}),
		_: 1
	}, _parent));
	_push(ssrRenderComponent(_component_Steps, null, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) {
				_push(ssrRenderComponent(_component_Step, {
					title: "Say where it works",
					id: "support"
				}, {
					code: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<div class="alta-code is-file fold-m" data-lines="13"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>teaser-editor/chart.json</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>{</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;platforms&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    { </span><span style="color:#79B8FF;"${_scopeId}>&quot;os&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;macos&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;arch&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span><span style="color:#9ECBFF;"${_scopeId}>&quot;arm64&quot;</span><span style="color:#E1E4E8;"${_scopeId}>], </span><span style="color:#79B8FF;"${_scopeId}>&quot;min&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;14&quot;</span><span style="color:#E1E4E8;"${_scopeId}> },</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    { </span><span style="color:#79B8FF;"${_scopeId}>&quot;os&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;linux&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;arch&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span><span style="color:#9ECBFF;"${_scopeId}>&quot;x64&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#9ECBFF;"${_scopeId}>&quot;arm64&quot;</span><span style="color:#E1E4E8;"${_scopeId}>] }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  ],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;hosted&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;limited&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;notes&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;linux&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;On a hosted machine, rushes are uploaded to that machine first.&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Sur une machine hébergée, les rushes sont d&#39;abord envoyés sur cette machine.&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>}</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"${_scopeId}><span class="en"${_scopeId}>Show all 13 lines</span><span class="fr"${_scopeId}>Afficher les 13 lignes</span></button></div><p class="example-source"${_scopeId}><a href="https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/teaser-editor/chart.json"${_scopeId}>examples/chart-agent/teaser-editor/chart.json#/support</a></p>`);
						else return [createVNode("div", {
							class: "alta-code is-file fold-m",
							"data-lines": "13"
						}, [
							createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "teaser-editor/chart.json")]),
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
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"platforms\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#E1E4E8" } }, "    { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"os\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"macos\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"arch\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"arm64\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "], "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"min\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"14\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#E1E4E8" } }, "    { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"os\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"linux\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"arch\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"x64\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"arm64\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "] }")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  ],")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"hosted\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"limited\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"notes\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"linux\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "      \"en\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"On a hosted machine, rushes are uploaded to that machine first.\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "      \"fr\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Sur une machine hébergée, les rushes sont d'abord envoyés sur cette machine.\"")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    }")]),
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
							}, [createVNode("span", { class: "en" }, "Show all 13 lines"), createVNode("span", { class: "fr" }, "Afficher les 13 lignes")])
						]), createVNode("p", { class: "example-source" }, [createVNode("a", { href: "https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/teaser-editor/chart.json" }, "examples/chart-agent/teaser-editor/chart.json#/support")])];
					}),
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>This agent works on a Mac with Apple silicon, macOS 14 or later, and on Linux. On a hosted machine it is <code${_scopeId}>limited</code>: the note says what changes, in words the owner reads on the consent step.</p>`);
						else return [createVNode("p", null, [
							createTextVNode("This agent works on a Mac with Apple silicon, macOS 14 or later, and on Linux. On a hosted machine it is "),
							createVNode("code", null, "limited"),
							createTextVNode(": the note says what changes, in words the owner reads on the consent step.")
						])];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Declare the agent and its automation",
					id: "agent"
				}, {
					code: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<div class="alta-code is-file fold-m" data-lines="24"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>teaser-editor/chart.json</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>[</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;id&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;editor&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;name&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Editor&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Monteur&quot;</span><span style="color:#E1E4E8;"${_scopeId}> },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;role&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;operator&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;files&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span><span style="color:#9ECBFF;"${_scopeId}>&quot;SOUL.md&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#9ECBFF;"${_scopeId}>&quot;AGENTS.md&quot;</span><span style="color:#E1E4E8;"${_scopeId}>],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;model&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;need:mind&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;permissions&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;tools&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;allow&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>          &quot;fs.read&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>          &quot;fs.write&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>          &quot;channel.send&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>        ],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;deny&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>          &quot;web.browse&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>          &quot;secrets.use&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>          &quot;shell.run&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>        ]</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;wake&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span><span style="color:#9ECBFF;"${_scopeId}>&quot;teaser-editor-watch&quot;</span><span style="color:#E1E4E8;"${_scopeId}>]</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>]</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"${_scopeId}><span class="en"${_scopeId}>Show all 24 lines</span><span class="fr"${_scopeId}>Afficher les 24 lignes</span></button></div><p class="example-source"${_scopeId}><a href="https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/teaser-editor/chart.json"${_scopeId}>examples/chart-agent/teaser-editor/chart.json#/agents</a></p><div class="alta-code is-file" data-lines="10"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>teaser-editor/chart.json</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>[</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;key&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;teaser-editor-watch&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;title&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Watch the rushes&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Surveiller les rushes&quot;</span><span style="color:#E1E4E8;"${_scopeId}> },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;agent&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;editor&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;schedule&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;every&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;15m&quot;</span><span style="color:#E1E4E8;"${_scopeId}> },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;message&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;automations/teaser-editor-watch.message.md&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;spends&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;model&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>]</span></span></code></pre></div></div><p class="example-source"${_scopeId}><a href="https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/teaser-editor/chart.json"${_scopeId}>examples/chart-agent/teaser-editor/chart.json#/automations</a></p>`);
						else return [
							createVNode("div", {
								class: "alta-code is-file fold-m",
								"data-lines": "24"
							}, [
								createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "teaser-editor/chart.json")]),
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
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "[")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"id\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"editor\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"name\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "\"en\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Editor\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "\"fr\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Monteur\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"role\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"operator\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"files\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"SOUL.md\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"AGENTS.md\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, "],")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"model\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"need:mind\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"permissions\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "      \"tools\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "        \"allow\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "          \"fs.read\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ",")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "          \"fs.write\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ",")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "          \"channel.send\"")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "        ],")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "        \"deny\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "          \"web.browse\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ",")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "          \"secrets.use\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ",")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "          \"shell.run\"")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "        ]")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      }")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    },")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"wake\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"teaser-editor-watch\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, "]")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  }")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "]")])
									])])
								]),
								createVNode("button", {
									class: "alta-code-unfold",
									type: "button",
									"aria-expanded": "false",
									onclick: "this.parentElement.classList.remove('fold-d','fold-m');this.setAttribute('aria-expanded','true')"
								}, [createVNode("span", { class: "en" }, "Show all 24 lines"), createVNode("span", { class: "fr" }, "Afficher les 24 lignes")])
							]),
							createVNode("p", { class: "example-source" }, [createVNode("a", { href: "https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/teaser-editor/chart.json" }, "examples/chart-agent/teaser-editor/chart.json#/agents")]),
							createVNode("div", {
								class: "alta-code is-file",
								"data-lines": "10"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "teaser-editor/chart.json")]), createVNode("div", {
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
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "[")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"key\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"teaser-editor-watch\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"title\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"en\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Watch the rushes\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"fr\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Surveiller les rushes\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"agent\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"editor\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"schedule\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"every\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"15m\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"message\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"automations/teaser-editor-watch.message.md\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"spends\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"model\"")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  }")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "]")])
								])])
							])]),
							createVNode("p", { class: "example-source" }, [createVNode("a", { href: "https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/teaser-editor/chart.json" }, "examples/chart-agent/teaser-editor/chart.json#/automations")])
						];
					}),
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}><code${_scopeId}>agents</code> declares the agent itself: its name, the files of its folder (<code${_scopeId}>agents/editor/</code>), its mind (a need the owner binds) and the tools it may and may not use. <code${_scopeId}>automations</code> declares what wakes it up: here, every 15 minutes, a message from a file of the chart.</p><p${_scopeId}>Nothing is created yet: these are declarations the parts use.</p>`);
						else return [createVNode("p", null, [
							createVNode("code", null, "agents"),
							createTextVNode(" declares the agent itself: its name, the files of its folder ("),
							createVNode("code", null, "agents/editor/"),
							createTextVNode("), its mind (a need the owner binds) and the tools it may and may not use. "),
							createVNode("code", null, "automations"),
							createTextVNode(" declares what wakes it up: here, every 15 minutes, a message from a file of the chart.")
						]), createVNode("p", null, "Nothing is created yet: these are declarations the parts use.")];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Give each part an undo and a proof",
					id: "parts"
				}, {
					code: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<div class="alta-code is-file fold-m" data-lines="23"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>teaser-editor/chart.json</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>[</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;id&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;agent&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;do&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;agent.create&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;args&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;agent&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;editor&quot;</span><span style="color:#E1E4E8;"${_scopeId}> },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;undo&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;archive&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;proof&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [{ </span><span style="color:#79B8FF;"${_scopeId}>&quot;type&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;agent&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;id&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;editor&quot;</span><span style="color:#E1E4E8;"${_scopeId}> }]</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  },</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;id&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;watch&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;do&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;automation.enable&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;args&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;key&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;teaser-editor-watch&quot;</span><span style="color:#E1E4E8;"${_scopeId}> },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;requires&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span><span style="color:#9ECBFF;"${_scopeId}>&quot;agent&quot;</span><span style="color:#E1E4E8;"${_scopeId}>],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;undo&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;auto&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;proof&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;type&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;automation&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;key&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;teaser-editor-watch&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;enabled&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#79B8FF;"${_scopeId}>true</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    ]</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>]</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"${_scopeId}><span class="en"${_scopeId}>Show all 23 lines</span><span class="fr"${_scopeId}>Afficher les 23 lignes</span></button></div><p class="example-source"${_scopeId}><a href="https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/teaser-editor/chart.json"${_scopeId}>examples/chart-agent/teaser-editor/chart.json#/parts</a></p><div class="alta-code is-file fold-m" data-lines="21"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>teaser-editor/chart.json</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>{</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;installed&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [{ </span><span style="color:#79B8FF;"${_scopeId}>&quot;type&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;agent&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;id&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;editor&quot;</span><span style="color:#E1E4E8;"${_scopeId}> }],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;ready&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;type&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;automation&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;key&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;teaser-editor-watch&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;enabled&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#79B8FF;"${_scopeId}>true</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  ],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;alive&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;id&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;watching&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;check&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;type&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;automation&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;key&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;teaser-editor-watch&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;ranWithinHours&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#79B8FF;"${_scopeId}>2</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;every&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;1h&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  ]</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>}</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"${_scopeId}><span class="en"${_scopeId}>Show all 21 lines</span><span class="fr"${_scopeId}>Afficher les 21 lignes</span></button></div><p class="example-source"${_scopeId}><a href="https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/teaser-editor/chart.json"${_scopeId}>examples/chart-agent/teaser-editor/chart.json#/proofs</a></p>`);
						else return [
							createVNode("div", {
								class: "alta-code is-file fold-m",
								"data-lines": "23"
							}, [
								createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "teaser-editor/chart.json")]),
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
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "[")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"id\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"agent\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"do\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"agent.create\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"args\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "\"agent\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"editor\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"undo\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"archive\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"proof\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": [{ "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "\"type\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"agent\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "\"id\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"editor\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, " }]")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  },")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"id\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"watch\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"do\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"automation.enable\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"args\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "\"key\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"teaser-editor-watch\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"requires\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"agent\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, "],")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"undo\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"auto\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"proof\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "        \"type\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"automation\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "        \"key\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"teaser-editor-watch\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "        \"enabled\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "true")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      }")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    ]")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  }")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "]")])
									])])
								]),
								createVNode("button", {
									class: "alta-code-unfold",
									type: "button",
									"aria-expanded": "false",
									onclick: "this.parentElement.classList.remove('fold-d','fold-m');this.setAttribute('aria-expanded','true')"
								}, [createVNode("span", { class: "en" }, "Show all 23 lines"), createVNode("span", { class: "fr" }, "Afficher les 23 lignes")])
							]),
							createVNode("p", { class: "example-source" }, [createVNode("a", { href: "https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/teaser-editor/chart.json" }, "examples/chart-agent/teaser-editor/chart.json#/parts")]),
							createVNode("div", {
								class: "alta-code is-file fold-m",
								"data-lines": "21"
							}, [
								createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "teaser-editor/chart.json")]),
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
											createVNode("span", { style: { "color": "#79B8FF" } }, "  \"installed\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": [{ "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "\"type\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"agent\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "\"id\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"editor\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, " }],")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"ready\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "      \"type\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"automation\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "      \"key\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"teaser-editor-watch\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "      \"enabled\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "true")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    }")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  ],")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"alive\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "      \"id\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"watching\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "      \"check\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "        \"type\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"automation\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "        \"key\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"teaser-editor-watch\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "        \"ranWithinHours\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "2")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      },")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "      \"every\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"1h\"")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    }")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  ]")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "}")])
									])])
								]),
								createVNode("button", {
									class: "alta-code-unfold",
									type: "button",
									"aria-expanded": "false",
									onclick: "this.parentElement.classList.remove('fold-d','fold-m');this.setAttribute('aria-expanded','true')"
								}, [createVNode("span", { class: "en" }, "Show all 21 lines"), createVNode("span", { class: "fr" }, "Afficher les 21 lignes")])
							]),
							createVNode("p", { class: "example-source" }, [createVNode("a", { href: "https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/teaser-editor/chart.json" }, "examples/chart-agent/teaser-editor/chart.json#/proofs")])
						];
					}),
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}><code${_scopeId}>parts</code> lists the steps of the plan, each an executor of the <a href="/reference/standards/executors"${_scopeId}>closed list</a>: create the agent, then turn on the automation. Each part says how it is undone (<code${_scopeId}>archive</code> moves the agent to the archive; nothing is deleted) and the read-only checks that prove it holds.</p><p${_scopeId}><code${_scopeId}>proofs</code> says when the chart is installed, ready and still alive. See <a href="/charts/concepts/proofs"${_scopeId}>Proofs</a>.</p>`);
						else return [createVNode("p", null, [
							createVNode("code", null, "parts"),
							createTextVNode(" lists the steps of the plan, each an executor of the "),
							createVNode("a", { href: "/reference/standards/executors" }, "closed list"),
							createTextVNode(": create the agent, then turn on the automation. Each part says how it is undone ("),
							createVNode("code", null, "archive"),
							createTextVNode(" moves the agent to the archive; nothing is deleted) and the read-only checks that prove it holds.")
						]), createVNode("p", null, [
							createVNode("code", null, "proofs"),
							createTextVNode(" says when the chart is installed, ready and still alive. See "),
							createVNode("a", { href: "/charts/concepts/proofs" }, "Proofs"),
							createTextVNode(".")
						])];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Carry data for an app",
					id: "extensions"
				}, {
					code: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<div class="alta-code is-file" data-lines="8"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>teaser-editor/chart.json</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>{</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;entity&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;id&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;module:teaser-editor&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;kind&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;module&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;name&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;teaser-editor&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;role&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;operator&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>}</span></span></code></pre></div></div><p class="example-source"${_scopeId}><a href="https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/teaser-editor/chart.json"${_scopeId}>examples/chart-agent/teaser-editor/chart.json#/extensions/alta.world/spawn</a></p>`);
						else return [createVNode("div", {
							class: "alta-code is-file",
							"data-lines": "8"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "teaser-editor/chart.json")]), createVNode("div", {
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
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"entity\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "    \"id\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"module:teaser-editor\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "    \"kind\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"module\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "    \"name\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"teaser-editor\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "    \"role\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"operator\"")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  }")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "}")])
							])])
						])]), createVNode("p", { class: "example-source" }, [createVNode("a", { href: "https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/teaser-editor/chart.json" }, "examples/chart-agent/teaser-editor/chart.json#/extensions/alta.world/spawn")])];
					}),
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}><code${_scopeId}>extensions</code> holds data for the apps that read it, under each app&#39;s id: here, what an app shows of the editor once the chart is installed. The protocol checks only its envelope; the app that reads it says what it holds and checks it.</p><p${_scopeId}>It is data: nothing in it is run, and it never changes what the chart does on the machine.</p>`);
						else return [createVNode("p", null, [createVNode("code", null, "extensions"), createTextVNode(" holds data for the apps that read it, under each app's id: here, what an app shows of the editor once the chart is installed. The protocol checks only its envelope; the app that reads it says what it holds and checks it.")]), createVNode("p", null, "It is data: nothing in it is run, and it never changes what the chart does on the machine.")];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Check it",
					id: "verify"
				}, {
					code: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> lint</span><span style="color:#9ECBFF;"${_scopeId}> examples/chart-agent/teaser-editor</span></span></code></pre></div></div><div class="alta-code is-output" data-lines="3"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>ok   examples/chart-agent/teaser-editor (chart)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1], agents[0].permissions.tools.allow[2])</span></span>
<span class="line"${_scopeId}><span${_scopeId}>1 checked, 0 errors, 0 warnings</span></span></code></pre></div></div>`);
						else return [createVNode("div", {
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, " lint"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " examples/chart-agent/teaser-editor")
							])])])
						])]), createVNode("div", {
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
								createVNode("span", { class: "line" }, [createVNode("span", null, "ok   examples/chart-agent/teaser-editor (chart)")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1], agents[0].permissions.tools.allow[2])")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "1 checked, 0 errors, 0 warnings")])
							])])
						])])];
					}),
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>Run the check from the repository folder. It checks the folder&#39;s files, the parts against the closed list, the proofs, and each extension against the checks of the app that reads it.</p><p${_scopeId}>The first line starts with <code${_scopeId}>ok</code>, and the last one counts no error and no warning. A chart that fails prints <code${_scopeId}>FAIL</code>, then one line per problem with its rule and how to fix it: <a href="/reference/errors#standard-chart"${_scopeId}>Errors</a>.</p>`);
						else return [createVNode("p", null, "Run the check from the repository folder. It checks the folder's files, the parts against the closed list, the proofs, and each extension against the checks of the app that reads it."), createVNode("p", null, [
							createTextVNode("The first line starts with "),
							createVNode("code", null, "ok"),
							createTextVNode(", and the last one counts no error and no warning. A chart that fails prints "),
							createVNode("code", null, "FAIL"),
							createTextVNode(", then one line per problem with its rule and how to fix it: "),
							createVNode("a", { href: "/reference/errors#standard-chart" }, "Errors"),
							createTextVNode(".")
						])];
					}),
					_: 1
				}, _parent, _scopeId));
			} else return [
				createVNode(_component_Step, {
					title: "Say where it works",
					id: "support"
				}, {
					code: withCtx(() => [createVNode("div", {
						class: "alta-code is-file fold-m",
						"data-lines": "13"
					}, [
						createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "teaser-editor/chart.json")]),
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
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"platforms\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#E1E4E8" } }, "    { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"os\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"macos\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"arch\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"arm64\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, "], "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"min\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"14\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#E1E4E8" } }, "    { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"os\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"linux\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"arch\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"x64\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"arm64\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, "] }")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  ],")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "  \"hosted\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"limited\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"notes\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"linux\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "      \"en\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"On a hosted machine, rushes are uploaded to that machine first.\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "      \"fr\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Sur une machine hébergée, les rushes sont d'abord envoyés sur cette machine.\"")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    }")]),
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
						}, [createVNode("span", { class: "en" }, "Show all 13 lines"), createVNode("span", { class: "fr" }, "Afficher les 13 lignes")])
					]), createVNode("p", { class: "example-source" }, [createVNode("a", { href: "https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/teaser-editor/chart.json" }, "examples/chart-agent/teaser-editor/chart.json#/support")])]),
					default: withCtx(() => [createVNode("p", null, [
						createTextVNode("This agent works on a Mac with Apple silicon, macOS 14 or later, and on Linux. On a hosted machine it is "),
						createVNode("code", null, "limited"),
						createTextVNode(": the note says what changes, in words the owner reads on the consent step.")
					])]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Declare the agent and its automation",
					id: "agent"
				}, {
					code: withCtx(() => [
						createVNode("div", {
							class: "alta-code is-file fold-m",
							"data-lines": "24"
						}, [
							createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "teaser-editor/chart.json")]),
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
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "[")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"id\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"editor\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"name\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"en\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Editor\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"fr\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Monteur\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"role\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"operator\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"files\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"SOUL.md\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"AGENTS.md\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "],")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"model\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"need:mind\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"permissions\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "      \"tools\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "        \"allow\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "          \"fs.read\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ",")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "          \"fs.write\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ",")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "          \"channel.send\"")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "        ],")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "        \"deny\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "          \"web.browse\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ",")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "          \"secrets.use\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ",")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "          \"shell.run\"")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "        ]")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      }")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    },")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"wake\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"teaser-editor-watch\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "]")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  }")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "]")])
								])])
							]),
							createVNode("button", {
								class: "alta-code-unfold",
								type: "button",
								"aria-expanded": "false",
								onclick: "this.parentElement.classList.remove('fold-d','fold-m');this.setAttribute('aria-expanded','true')"
							}, [createVNode("span", { class: "en" }, "Show all 24 lines"), createVNode("span", { class: "fr" }, "Afficher les 24 lignes")])
						]),
						createVNode("p", { class: "example-source" }, [createVNode("a", { href: "https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/teaser-editor/chart.json" }, "examples/chart-agent/teaser-editor/chart.json#/agents")]),
						createVNode("div", {
							class: "alta-code is-file",
							"data-lines": "10"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "teaser-editor/chart.json")]), createVNode("div", {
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
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "[")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  {")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "    \"key\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"teaser-editor-watch\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "    \"title\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"en\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Watch the rushes\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"fr\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Surveiller les rushes\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "    \"agent\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"editor\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "    \"schedule\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"every\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"15m\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "    \"message\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"automations/teaser-editor-watch.message.md\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "    \"spends\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"model\"")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  }")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "]")])
							])])
						])]),
						createVNode("p", { class: "example-source" }, [createVNode("a", { href: "https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/teaser-editor/chart.json" }, "examples/chart-agent/teaser-editor/chart.json#/automations")])
					]),
					default: withCtx(() => [createVNode("p", null, [
						createVNode("code", null, "agents"),
						createTextVNode(" declares the agent itself: its name, the files of its folder ("),
						createVNode("code", null, "agents/editor/"),
						createTextVNode("), its mind (a need the owner binds) and the tools it may and may not use. "),
						createVNode("code", null, "automations"),
						createTextVNode(" declares what wakes it up: here, every 15 minutes, a message from a file of the chart.")
					]), createVNode("p", null, "Nothing is created yet: these are declarations the parts use.")]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Give each part an undo and a proof",
					id: "parts"
				}, {
					code: withCtx(() => [
						createVNode("div", {
							class: "alta-code is-file fold-m",
							"data-lines": "23"
						}, [
							createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "teaser-editor/chart.json")]),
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
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "[")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"id\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"agent\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"do\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"agent.create\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"args\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"agent\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"editor\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"undo\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"archive\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"proof\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": [{ "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"type\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"agent\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"id\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"editor\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " }]")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  },")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"id\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"watch\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"do\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"automation.enable\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"args\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"key\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"teaser-editor-watch\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"requires\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"agent\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "],")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"undo\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"auto\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"proof\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "        \"type\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"automation\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "        \"key\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"teaser-editor-watch\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "        \"enabled\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "true")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      }")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    ]")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  }")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "]")])
								])])
							]),
							createVNode("button", {
								class: "alta-code-unfold",
								type: "button",
								"aria-expanded": "false",
								onclick: "this.parentElement.classList.remove('fold-d','fold-m');this.setAttribute('aria-expanded','true')"
							}, [createVNode("span", { class: "en" }, "Show all 23 lines"), createVNode("span", { class: "fr" }, "Afficher les 23 lignes")])
						]),
						createVNode("p", { class: "example-source" }, [createVNode("a", { href: "https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/teaser-editor/chart.json" }, "examples/chart-agent/teaser-editor/chart.json#/parts")]),
						createVNode("div", {
							class: "alta-code is-file fold-m",
							"data-lines": "21"
						}, [
							createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "teaser-editor/chart.json")]),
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
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"installed\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": [{ "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"type\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"agent\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"id\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"editor\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " }],")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"ready\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "      \"type\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"automation\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "      \"key\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"teaser-editor-watch\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "      \"enabled\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "true")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    }")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  ],")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"alive\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "      \"id\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"watching\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "      \"check\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "        \"type\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"automation\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "        \"key\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"teaser-editor-watch\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "        \"ranWithinHours\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "2")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      },")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "      \"every\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"1h\"")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    }")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  ]")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "}")])
								])])
							]),
							createVNode("button", {
								class: "alta-code-unfold",
								type: "button",
								"aria-expanded": "false",
								onclick: "this.parentElement.classList.remove('fold-d','fold-m');this.setAttribute('aria-expanded','true')"
							}, [createVNode("span", { class: "en" }, "Show all 21 lines"), createVNode("span", { class: "fr" }, "Afficher les 21 lignes")])
						]),
						createVNode("p", { class: "example-source" }, [createVNode("a", { href: "https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/teaser-editor/chart.json" }, "examples/chart-agent/teaser-editor/chart.json#/proofs")])
					]),
					default: withCtx(() => [createVNode("p", null, [
						createVNode("code", null, "parts"),
						createTextVNode(" lists the steps of the plan, each an executor of the "),
						createVNode("a", { href: "/reference/standards/executors" }, "closed list"),
						createTextVNode(": create the agent, then turn on the automation. Each part says how it is undone ("),
						createVNode("code", null, "archive"),
						createTextVNode(" moves the agent to the archive; nothing is deleted) and the read-only checks that prove it holds.")
					]), createVNode("p", null, [
						createVNode("code", null, "proofs"),
						createTextVNode(" says when the chart is installed, ready and still alive. See "),
						createVNode("a", { href: "/charts/concepts/proofs" }, "Proofs"),
						createTextVNode(".")
					])]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Carry data for an app",
					id: "extensions"
				}, {
					code: withCtx(() => [createVNode("div", {
						class: "alta-code is-file",
						"data-lines": "8"
					}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "teaser-editor/chart.json")]), createVNode("div", {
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
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"entity\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "    \"id\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"module:teaser-editor\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "    \"kind\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"module\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "    \"name\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"teaser-editor\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "    \"role\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"operator\"")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  }")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "}")])
						])])
					])]), createVNode("p", { class: "example-source" }, [createVNode("a", { href: "https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/teaser-editor/chart.json" }, "examples/chart-agent/teaser-editor/chart.json#/extensions/alta.world/spawn")])]),
					default: withCtx(() => [createVNode("p", null, [createVNode("code", null, "extensions"), createTextVNode(" holds data for the apps that read it, under each app's id: here, what an app shows of the editor once the chart is installed. The protocol checks only its envelope; the app that reads it says what it holds and checks it.")]), createVNode("p", null, "It is data: nothing in it is run, and it never changes what the chart does on the machine.")]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Check it",
					id: "verify"
				}, {
					code: withCtx(() => [createVNode("div", {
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
							createVNode("span", { style: { "color": "#9ECBFF" } }, " lint"),
							createVNode("span", { style: { "color": "#9ECBFF" } }, " examples/chart-agent/teaser-editor")
						])])])
					])]), createVNode("div", {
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
							createVNode("span", { class: "line" }, [createVNode("span", null, "ok   examples/chart-agent/teaser-editor (chart)")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1], agents[0].permissions.tools.allow[2])")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "1 checked, 0 errors, 0 warnings")])
						])])
					])])]),
					default: withCtx(() => [createVNode("p", null, "Run the check from the repository folder. It checks the folder's files, the parts against the closed list, the proofs, and each extension against the checks of the app that reads it."), createVNode("p", null, [
						createTextVNode("The first line starts with "),
						createVNode("code", null, "ok"),
						createTextVNode(", and the last one counts no error and no warning. A chart that fails prints "),
						createVNode("code", null, "FAIL"),
						createTextVNode(", then one line per problem with its rule and how to fix it: "),
						createVNode("a", { href: "/reference/errors#standard-chart" }, "Errors"),
						createTextVNode(".")
					])]),
					_: 1
				})
			];
		}),
		_: 1
	}, _parent));
	_push(ssrRenderComponent(_component_TryIt, { cmd: "alta template examples/chart-agent/teaser-editor" }, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<p${_scopeId}>It prints the plan an owner reads before installing: the runtime, the need and its sign-in, the value <code${_scopeId}>rushes</code>, three parts and how each is undone, and the proofs. Nothing is installed.</p>`);
			else return [createVNode("p", null, [
				createTextVNode("It prints the plan an owner reads before installing: the runtime, the need and its sign-in, the value "),
				createVNode("code", null, "rushes"),
				createTextVNode(", three parts and how each is undone, and the proofs. Nothing is installed.")
			])];
		}),
		_: 1
	}, _parent));
	_push(`<h2 id="today" tabindex="-1">What works today, and what does not <a class="header-anchor" href="#today" aria-label="Permalink to “What works today, and what does not”">​</a></h2><table tabindex="0"><thead><tr><th>Today</th><th>Not open yet</th></tr></thead><tbody><tr><td>Write a chart like this one and check it with <code>alta lint</code></td><td>Selling a chart: no payment exists for charts</td></tr><tr><td>Read its plan with <code>alta template</code></td><td>A paid version in the store: every chart there is free</td></tr><tr><td>Package it with <code>alta package</code>, and <a href="/charts/guides/share">share it</a></td><td>A paid version in a community repository: its index refuses it</td></tr><tr><td><a href="/marketplace/publish">Publish it</a> with <code>&quot;price&quot;: &quot;free&quot;</code></td><td></td></tr></tbody></table><p>To publish a chart today, write <code>&quot;price&quot;: &quot;free&quot;</code>. The field takes <code>free</code> or <code>paid</code> and never an amount: an amount belongs to a catalog. What an owner is shown about where a chart comes from: <a href="/marketplace/badges">Badges</a>.</p><h2 id="pitfalls" tabindex="-1">Pitfalls <a class="header-anchor" href="#pitfalls" aria-label="Permalink to “Pitfalls”">​</a></h2><table tabindex="0"><thead><tr><th>Do</th><th>Avoid</th></tr></thead><tbody><tr><td>A proof that reads a result the machine shows</td><td>A proof that trusts what the agent says it did</td></tr><tr><td><code>support</code> that says <code>limited</code>, with a note, where a path differs</td><td>A chart that claims every system and fails on one</td></tr><tr><td>A proof for every part that writes</td><td>A part without proof: refused (`);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.part-proof" }, null, _parent));
	_push(`)</td></tr><tr><td>The price as <code>free</code> or <code>paid</code></td><td>An amount in the chart (`);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.price" }, null, _parent));
	_push(`)</td></tr></tbody></table>`);
	_push(ssrRenderComponent(_component_NextSteps, { items: [
		{
			title: "Declare repairs",
			text: "An alive proof, and what may be fixed without asking.",
			link: "/charts/guides/repairs",
			kind: "guide"
		},
		{
			title: "Publish a chart",
			text: "List a free chart in a charts repository.",
			link: "/marketplace/publish",
			kind: "guide"
		},
		{
			title: "Agent Chart",
			text: "Every field, the parts and the proofs.",
			link: "/reference/standards/chart",
			kind: "reference"
		}
	] }, null, _parent));
	_push(`</div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("charts/guides/business-agent.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var business_agent_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, business_agent_default as default };
