import { createTextVNode, createVNode, resolveComponent, useSSRContext, withCtx } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/start/quickstart.md
var __pageData = JSON.parse("{\"title\":\"Quickstart\",\"description\":\"Create an Agent Chart, check it, break it and fix it, read its plan and package it. About 5 minutes on macOS, Linux or Windows, with nothing but the CLI.\",\"frontmatter\":{\"title\":\"Quickstart\",\"type\":\"tutorial\",\"description\":\"Create an Agent Chart, check it, break it and fix it, read its plan and package it. About 5 minutes on macOS, Linux or Windows, with nothing but the CLI.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/start/quickstart.md\"}]]},\"headers\":[],\"relativePath\":\"start/quickstart.md\",\"filePath\":\"start/quickstart.md\"}");
var _sfc_main = { name: "start/quickstart.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_Prereqs = resolveComponent("Prereqs");
	const _component_Steps = resolveComponent("Steps");
	const _component_Step = resolveComponent("Step");
	const _component_ErrorRef = resolveComponent("ErrorRef");
	const _component_NextSteps = resolveComponent("NextSteps");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="quickstart" tabindex="-1">Quickstart <a class="header-anchor" href="#quickstart" aria-label="Permalink to “Quickstart”">​</a></h1><p>By the end of this page, you have an Agent Chart that passes <code>alta lint</code>, you have read the plan of its install, and you hold its archive with its digest.</p><p>The page needs no Mac and no Alta OS. Its commands write one folder and one archive where you run them; they install nothing and start nothing.</p>`);
	_push(ssrRenderComponent(_component_Prereqs, { time: "5 minutes" }, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<ul${_scopeId}><li${_scopeId}>macOS, Linux or Windows.</li><li${_scopeId}>Node 20 or later (<code${_scopeId}>node --version</code>).</li></ul>`);
			else return [createVNode("ul", null, [createVNode("li", null, "macOS, Linux or Windows."), createVNode("li", null, [
				createTextVNode("Node 20 or later ("),
				createVNode("code", null, "node --version"),
				createTextVNode(").")
			])])];
		}),
		_: 1
	}, _parent));
	_push(ssrRenderComponent(_component_Steps, null, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) {
				_push(ssrRenderComponent(_component_Step, {
					title: "Install the CLI",
					id: "install-the-cli"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<div class="alta-code is-terminal" data-lines="2"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>npm</span><span style="color:#9ECBFF;"${_scopeId}> install</span><span style="color:#79B8FF;"${_scopeId}> --global</span><span style="color:#9ECBFF;"${_scopeId}> @altasystem/cli</span></span>
<span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> help</span></span></code></pre></div></div><p${_scopeId}><code${_scopeId}>alta help</code> prints the version on its first line, then the commands: the CLI is installed.</p><p${_scopeId}>Without a global install, write <code${_scopeId}>npx @altasystem/cli</code> in place of <code${_scopeId}>alta</code> in every command of this page. Details: <a href="/start/install"${_scopeId}>Install the CLI</a>.</p>`);
						else return [
							createVNode("div", {
								class: "alta-code is-terminal",
								"data-lines": "2"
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
								}, [createVNode("code", null, [
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#B392F0" } }, "npm"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " install"),
										createVNode("span", { style: { "color": "#79B8FF" } }, " --global"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " @altasystem/cli")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#B392F0" } }, "alta"), createVNode("span", { style: { "color": "#9ECBFF" } }, " help")])
								])])
							])]),
							createVNode("p", null, [createVNode("code", null, "alta help"), createTextVNode(" prints the version on its first line, then the commands: the CLI is installed.")]),
							createVNode("p", null, [
								createTextVNode("Without a global install, write "),
								createVNode("code", null, "npx @altasystem/cli"),
								createTextVNode(" in place of "),
								createVNode("code", null, "alta"),
								createTextVNode(" in every command of this page. Details: "),
								createVNode("a", { href: "/start/install" }, "Install the CLI"),
								createTextVNode(".")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Create a chart",
					id: "create-a-chart"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>A chart is one folder that says what an agent needs. In a folder of your choice:</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> chart</span><span style="color:#9ECBFF;"${_scopeId}> new</span><span style="color:#9ECBFF;"${_scopeId}> morning-brief</span><span style="color:#79B8FF;"${_scopeId}> --kind</span><span style="color:#9ECBFF;"${_scopeId}> agent</span></span></code></pre></div></div><p${_scopeId}>On its first run in a terminal, <code${_scopeId}>alta</code> asks one question before it answers: whether to send anonymous usage counts. <code${_scopeId}>n</code> says no, Enter says yes; <a href="/reference/cli/telemetry"${_scopeId}><code${_scopeId}>alta telemetry</code></a> shows and changes the answer.</p><div class="alta-code is-output" data-lines="2"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>created morning-brief/chart.json, morning-brief/README.md, morning-brief/agents/morning-brief/SOUL.md, morning-brief/agents/morning-brief/AGENTS.md (chart, id morning-brief)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>next: edit the texts, then \`alta lint ./morning-brief\`, then \`alta install ./morning-brief\`</span></span></code></pre></div></div><p${_scopeId}>The first line names the four files of the new folder <code${_scopeId}>morning-brief/</code>:</p><table tabindex="0"${_scopeId}><thead${_scopeId}><tr${_scopeId}><th${_scopeId}>File</th><th${_scopeId}>What it holds</th></tr></thead><tbody${_scopeId}><tr${_scopeId}><td${_scopeId}><code${_scopeId}>chart.json</code></td><td${_scopeId}>What the chart installs, what it needs and how it proves that it works.</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>README.md</code></td><td${_scopeId}>What the owner reads first.</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>agents/morning-brief/SOUL.md</code></td><td${_scopeId}>Who the agent is, what it does, what it never does.</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>agents/morning-brief/AGENTS.md</code></td><td${_scopeId}>Its routine, the tools it may use, when it asks first.</td></tr></tbody></table><p${_scopeId}><code${_scopeId}>chart.json</code> is the only file the engine reads as structure. Its <code${_scopeId}>parts</code> section lists the changes an install makes, here one:</p><div class="alta-code is-file" data-lines="10"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>chart.json: parts</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>[</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;id&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;agent&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;do&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;agent.create&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;args&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;agent&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;morning-brief&quot;</span><span style="color:#E1E4E8;"${_scopeId}> },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;requires&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span><span style="color:#9ECBFF;"${_scopeId}>&quot;need:mind&quot;</span><span style="color:#E1E4E8;"${_scopeId}>],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;undo&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;archive&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;proof&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [{ </span><span style="color:#79B8FF;"${_scopeId}>&quot;type&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;agent&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;id&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;morning-brief&quot;</span><span style="color:#E1E4E8;"${_scopeId}> }]</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>]</span></span></code></pre></div></div><p${_scopeId}><code${_scopeId}>do</code> names an executor: an action from a closed list, never a command. <code${_scopeId}>undo</code> says how the part is taken back, and <code${_scopeId}>proof</code> is the read-only check that shows the agent is there. Every field: <a href="/charts/concepts/anatomy"${_scopeId}>Anatomy of a chart</a>.</p>`);
						else return [
							createVNode("p", null, "A chart is one folder that says what an agent needs. In a folder of your choice:"),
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, " chart"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " new"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief"),
									createVNode("span", { style: { "color": "#79B8FF" } }, " --kind"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " agent")
								])])])
							])]),
							createVNode("p", null, [
								createTextVNode("On its first run in a terminal, "),
								createVNode("code", null, "alta"),
								createTextVNode(" asks one question before it answers: whether to send anonymous usage counts. "),
								createVNode("code", null, "n"),
								createTextVNode(" says no, Enter says yes; "),
								createVNode("a", { href: "/reference/cli/telemetry" }, [createVNode("code", null, "alta telemetry")]),
								createTextVNode(" shows and changes the answer.")
							]),
							createVNode("div", {
								class: "alta-code is-output",
								"data-lines": "2"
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
									createVNode("span", { class: "line" }, [createVNode("span", null, "created morning-brief/chart.json, morning-brief/README.md, morning-brief/agents/morning-brief/SOUL.md, morning-brief/agents/morning-brief/AGENTS.md (chart, id morning-brief)")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "next: edit the texts, then `alta lint ./morning-brief`, then `alta install ./morning-brief`")])
								])])
							])]),
							createVNode("p", null, [
								createTextVNode("The first line names the four files of the new folder "),
								createVNode("code", null, "morning-brief/"),
								createTextVNode(":")
							]),
							createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [createVNode("th", null, "File"), createVNode("th", null, "What it holds")])]), createVNode("tbody", null, [
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "chart.json")]), createVNode("td", null, "What the chart installs, what it needs and how it proves that it works.")]),
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "README.md")]), createVNode("td", null, "What the owner reads first.")]),
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "agents/morning-brief/SOUL.md")]), createVNode("td", null, "Who the agent is, what it does, what it never does.")]),
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "agents/morning-brief/AGENTS.md")]), createVNode("td", null, "Its routine, the tools it may use, when it asks first.")])
							])]),
							createVNode("p", null, [
								createVNode("code", null, "chart.json"),
								createTextVNode(" is the only file the engine reads as structure. Its "),
								createVNode("code", null, "parts"),
								createTextVNode(" section lists the changes an install makes, here one:")
							]),
							createVNode("div", {
								class: "alta-code is-file",
								"data-lines": "10"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json: parts")]), createVNode("div", {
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
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"morning-brief\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"requires\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"need:mind\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "],")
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
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"morning-brief\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " }]")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  }")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "]")])
								])])
							])]),
							createVNode("p", null, [
								createVNode("code", null, "do"),
								createTextVNode(" names an executor: an action from a closed list, never a command. "),
								createVNode("code", null, "undo"),
								createTextVNode(" says how the part is taken back, and "),
								createVNode("code", null, "proof"),
								createTextVNode(" is the read-only check that shows the agent is there. Every field: "),
								createVNode("a", { href: "/charts/concepts/anatomy" }, "Anatomy of a chart"),
								createTextVNode(".")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Check it",
					id: "lint-it"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`<p${_scopeId}><code${_scopeId}>alta lint</code> applies the same rules as the engine. A chart that passes is a chart the engine accepts.</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> lint</span><span style="color:#9ECBFF;"${_scopeId}> morning-brief</span></span></code></pre></div></div><div class="alta-code is-output" data-lines="6"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>ok   morning-brief (chart)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])</span></span>
<span class="line"${_scopeId}><span${_scopeId}>     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]</span></span>
<span class="line"${_scopeId}><span${_scopeId}>       fix: Replace them with the commit git prints and the digest alta package prints.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder</span></span>
<span class="line"${_scopeId}><span${_scopeId}>1 checked, 0 errors, 1 warning</span></span></code></pre></div></div><p${_scopeId}>The line that matters is the last one: <code${_scopeId}>0 errors</code>. <code${_scopeId}>runs on</code> lists the runtimes that can run the chart; the parentheses after <code${_scopeId}>hermes</code> name what that runtime leaves out.</p><p${_scopeId}>The warning is expected: `);
							_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.source-placeholder" }, null, _parent, _scopeId));
							_push(` says that <code${_scopeId}>source</code> still holds zeros. It is filled when the chart is <a href="/marketplace/publish"${_scopeId}>published</a>.</p>`);
						} else return [
							createVNode("p", null, [createVNode("code", null, "alta lint"), createTextVNode(" applies the same rules as the engine. A chart that passes is a chart the engine accepts.")]),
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, " lint"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief")
								])])])
							])]),
							createVNode("div", {
								class: "alta-code is-output",
								"data-lines": "6"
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
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   morning-brief (chart)")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "       fix: Replace them with the commit git prints and the digest alta package prints.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "1 checked, 0 errors, 1 warning")])
								])])
							])]),
							createVNode("p", null, [
								createTextVNode("The line that matters is the last one: "),
								createVNode("code", null, "0 errors"),
								createTextVNode(". "),
								createVNode("code", null, "runs on"),
								createTextVNode(" lists the runtimes that can run the chart; the parentheses after "),
								createVNode("code", null, "hermes"),
								createTextVNode(" name what that runtime leaves out.")
							]),
							createVNode("p", null, [
								createTextVNode("The warning is expected: "),
								createVNode(_component_ErrorRef, { id: "chart.source-placeholder" }),
								createTextVNode(" says that "),
								createVNode("code", null, "source"),
								createTextVNode(" still holds zeros. It is filled when the chart is "),
								createVNode("a", { href: "/marketplace/publish" }, "published"),
								createTextVNode(".")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Break it, then fix it",
					id: "break-it"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`<p${_scopeId}>In <code${_scopeId}>morning-brief/chart.json</code>, replace <code${_scopeId}>&quot;do&quot;: &quot;agent.create&quot;</code> with <code${_scopeId}>&quot;do&quot;: &quot;shell.run&quot;</code>, then check again:</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> lint</span><span style="color:#9ECBFF;"${_scopeId}> morning-brief</span></span></code></pre></div></div><div class="alta-code is-output fold-m" data-lines="13"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>FAIL morning-brief (chart)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])</span></span>
<span class="line"${_scopeId}><span${_scopeId}>     error: parts[0].do: A part runs an executor that is not in the closed list. [chart.part-executor]</span></span>
<span class="line"${_scopeId}><span${_scopeId}>       detail: parts[0].do: shell.run is not in the closed list of executors (chart.part-executor)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>       fix: Use an executor of the closed list in do.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>       docs: https://docs.altasystem.ai/reference/errors#chart-part-executor</span></span>
<span class="line"${_scopeId}><span${_scopeId}>     error: capabilities: capabilities differs from what the named executors need, or holds forge or pay. [chart.capabilities]</span></span>
<span class="line"${_scopeId}><span${_scopeId}>       fix: List exactly the capabilities the message gives.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>       docs: https://docs.altasystem.ai/reference/errors#chart-capabilities</span></span>
<span class="line"${_scopeId}><span${_scopeId}>     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]</span></span>
<span class="line"${_scopeId}><span${_scopeId}>       fix: Replace them with the commit git prints and the digest alta package prints.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder</span></span>
<span class="line"${_scopeId}><span${_scopeId}>1 checked, 2 errors, 1 warning</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"${_scopeId}><span class="en"${_scopeId}>Show all 13 lines</span><span class="fr"${_scopeId}>Afficher les 13 lignes</span></button></div><p${_scopeId}>The last line now counts <code${_scopeId}>2 errors</code>, and the command exits with code 1. Each problem reads the same way:</p><table tabindex="0"${_scopeId}><thead${_scopeId}><tr${_scopeId}><th${_scopeId}>Line</th><th${_scopeId}>What it gives</th></tr></thead><tbody${_scopeId}><tr${_scopeId}><td${_scopeId}><code${_scopeId}>error:</code> or <code${_scopeId}>warning:</code></td><td${_scopeId}>The field (<code${_scopeId}>parts[0].do</code>), what is wrong, and the id of the rule in brackets.</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>detail:</code></td><td${_scopeId}>The value found, when the rule has more to say.</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>fix:</code></td><td${_scopeId}>What to change.</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>docs:</code></td><td${_scopeId}>The address of the rule on the <a href="/reference/errors"${_scopeId}>errors page</a>.</td></tr></tbody></table><p${_scopeId}>The first error is `);
							_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.part-executor" }, null, _parent, _scopeId));
							_push(`: <code${_scopeId}>shell.run</code> is not an executor. The second, `);
							_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.capabilities" }, null, _parent, _scopeId));
							_push(`, follows from it: <code${_scopeId}>capabilities</code> must list what the chart&#39;s executors need, no more and no less.</p><p${_scopeId}>Put <code${_scopeId}>&quot;do&quot;: &quot;agent.create&quot;</code> back and run <code${_scopeId}>alta lint morning-brief</code> again: the last line counts <code${_scopeId}>0 errors</code>.</p>`);
						} else return [
							createVNode("p", null, [
								createTextVNode("In "),
								createVNode("code", null, "morning-brief/chart.json"),
								createTextVNode(", replace "),
								createVNode("code", null, "\"do\": \"agent.create\""),
								createTextVNode(" with "),
								createVNode("code", null, "\"do\": \"shell.run\""),
								createTextVNode(", then check again:")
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, " lint"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief")
								])])])
							])]),
							createVNode("div", {
								class: "alta-code is-output fold-m",
								"data-lines": "13"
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
										createVNode("span", { class: "line" }, [createVNode("span", null, "FAIL morning-brief (chart)")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "     error: parts[0].do: A part runs an executor that is not in the closed list. [chart.part-executor]")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "       detail: parts[0].do: shell.run is not in the closed list of executors (chart.part-executor)")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "       fix: Use an executor of the closed list in do.")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "       docs: https://docs.altasystem.ai/reference/errors#chart-part-executor")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "     error: capabilities: capabilities differs from what the named executors need, or holds forge or pay. [chart.capabilities]")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "       fix: List exactly the capabilities the message gives.")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "       docs: https://docs.altasystem.ai/reference/errors#chart-capabilities")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "       fix: Replace them with the commit git prints and the digest alta package prints.")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "1 checked, 2 errors, 1 warning")])
									])])
								]),
								createVNode("button", {
									class: "alta-code-unfold",
									type: "button",
									"aria-expanded": "false",
									onclick: "this.parentElement.classList.remove('fold-d','fold-m');this.setAttribute('aria-expanded','true')"
								}, [createVNode("span", { class: "en" }, "Show all 13 lines"), createVNode("span", { class: "fr" }, "Afficher les 13 lignes")])
							]),
							createVNode("p", null, [
								createTextVNode("The last line now counts "),
								createVNode("code", null, "2 errors"),
								createTextVNode(", and the command exits with code 1. Each problem reads the same way:")
							]),
							createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [createVNode("th", null, "Line"), createVNode("th", null, "What it gives")])]), createVNode("tbody", null, [
								createVNode("tr", null, [createVNode("td", null, [
									createVNode("code", null, "error:"),
									createTextVNode(" or "),
									createVNode("code", null, "warning:")
								]), createVNode("td", null, [
									createTextVNode("The field ("),
									createVNode("code", null, "parts[0].do"),
									createTextVNode("), what is wrong, and the id of the rule in brackets.")
								])]),
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "detail:")]), createVNode("td", null, "The value found, when the rule has more to say.")]),
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "fix:")]), createVNode("td", null, "What to change.")]),
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "docs:")]), createVNode("td", null, [
									createTextVNode("The address of the rule on the "),
									createVNode("a", { href: "/reference/errors" }, "errors page"),
									createTextVNode(".")
								])])
							])]),
							createVNode("p", null, [
								createTextVNode("The first error is "),
								createVNode(_component_ErrorRef, { id: "chart.part-executor" }),
								createTextVNode(": "),
								createVNode("code", null, "shell.run"),
								createTextVNode(" is not an executor. The second, "),
								createVNode(_component_ErrorRef, { id: "chart.capabilities" }),
								createTextVNode(", follows from it: "),
								createVNode("code", null, "capabilities"),
								createTextVNode(" must list what the chart's executors need, no more and no less.")
							]),
							createVNode("p", null, [
								createTextVNode("Put "),
								createVNode("code", null, "\"do\": \"agent.create\""),
								createTextVNode(" back and run "),
								createVNode("code", null, "alta lint morning-brief"),
								createTextVNode(" again: the last line counts "),
								createVNode("code", null, "0 errors"),
								createTextVNode(".")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Read the plan",
					id: "read-the-plan"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}><code${_scopeId}>alta template</code> prints what installing the chart would do. It reads the folder and installs nothing.</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> template</span><span style="color:#9ECBFF;"${_scopeId}> morning-brief</span></span></code></pre></div></div><div class="alta-code is-output fold-m" data-lines="28"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>morning-brief 0.1.0 (agent) on local: installable</span></span>
<span class="line"${_scopeId}><span${_scopeId}>runtime: Morning Brief will run on OpenClaw (openclaw)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  requires: agent.persistent, agent.files, permissions.tools</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  result: ok</span></span>
<span class="line"${_scopeId}><span${_scopeId}>needs:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  Thinking with the Claude subscription, a strong model · change</span></span>
<span class="line"${_scopeId}><span${_scopeId}>risk:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  Risk: medium. The reasons are below.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - It installs programs on this machine.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - It needs a sign-in (Claude).</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - An agent may reach the network where it chooses (channel.send).</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - It talks to online services while it runs (Claude).</span></span>
<span class="line"${_scopeId}><span${_scopeId}>network:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  Needs online services to work.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - Claude: It thinks with the Claude subscription: what it is asked goes to Claude. A paid account is needed. What leaves this machine: what it is asked.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>requires:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  alta-os</span></span>
<span class="line"${_scopeId}><span${_scopeId}>sign-ins:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  need-claude          signin.cli</span></span>
<span class="line"${_scopeId}><span${_scopeId}>parts:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  bind-need-mind       runtime.bind {&quot;kind&quot;:&quot;mind&quot;,&quot;provider&quot;:&quot;claude&quot;}   no undo</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  agent                agent.create {&quot;agent&quot;:&quot;morning-brief&quot;,&quot;chart&quot;:&quot;morning-brief&quot;}   undo: agent.archive</span></span>
<span class="line"${_scopeId}><span${_scopeId}>proofs:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  model</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  agent morning-brief</span></span>
<span class="line"${_scopeId}><span${_scopeId}>repairs (policy auto, the default):</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  Always asked:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - Sign in to Claude again: a person must act.</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"${_scopeId}><span class="en"${_scopeId}>Show all 28 lines</span><span class="fr"${_scopeId}>Afficher les 28 lignes</span></button></div><p${_scopeId}>The first line ends with <code${_scopeId}>installable</code>. <code${_scopeId}>on local</code> names the machine the plan is computed for: a reference Mac with Apple silicon, not yours. The output is the same on every computer.</p><table tabindex="0"${_scopeId}><thead${_scopeId}><tr${_scopeId}><th${_scopeId}>Section</th><th${_scopeId}>What it says</th></tr></thead><tbody${_scopeId}><tr${_scopeId}><td${_scopeId}><code${_scopeId}>runtime</code></td><td${_scopeId}>The runtime the agent would run on, and what the chart asks of it.</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>needs</code></td><td${_scopeId}>What each need is bound to. Here the mind: the AI the agent thinks with.</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>risk</code></td><td${_scopeId}>The level and its reasons, computed from the chart, never declared by its author.</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>network</code></td><td${_scopeId}>The online services the chart talks to, and what leaves the machine.</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>requires</code></td><td${_scopeId}>The charts that must be installed first.</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>sign-ins</code></td><td${_scopeId}>The accounts the owner connects.</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>parts</code></td><td${_scopeId}>Each change in order, with its executor and its undo.</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>proofs</code></td><td${_scopeId}>The read-only checks that show it works.</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>repairs</code></td><td${_scopeId}>What is fixed without asking, and what is always asked.</td></tr></tbody></table><p${_scopeId}><code${_scopeId}>parts</code> has two lines for one part in <code${_scopeId}>chart.json</code>: the need <code${_scopeId}>mind</code> adds its own part, <code${_scopeId}>bind-need-mind</code>.</p>`);
						else return [
							createVNode("p", null, [createVNode("code", null, "alta template"), createTextVNode(" prints what installing the chart would do. It reads the folder and installs nothing.")]),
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, " template"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief")
								])])])
							])]),
							createVNode("div", {
								class: "alta-code is-output fold-m",
								"data-lines": "28"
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
										createVNode("span", { class: "line" }, [createVNode("span", null, "morning-brief 0.1.0 (agent) on local: installable")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "runtime: Morning Brief will run on OpenClaw (openclaw)")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  requires: agent.persistent, agent.files, permissions.tools")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  result: ok")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "needs:")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  Thinking with the Claude subscription, a strong model · change")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "risk:")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  Risk: medium. The reasons are below.")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  - It installs programs on this machine.")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  - It needs a sign-in (Claude).")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  - An agent may reach the network where it chooses (channel.send).")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  - It talks to online services while it runs (Claude).")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "network:")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  Needs online services to work.")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  - Claude: It thinks with the Claude subscription: what it is asked goes to Claude. A paid account is needed. What leaves this machine: what it is asked.")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "requires:")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  alta-os")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "sign-ins:")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  need-claude          signin.cli")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "parts:")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  bind-need-mind       runtime.bind {\"kind\":\"mind\",\"provider\":\"claude\"}   no undo")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  agent                agent.create {\"agent\":\"morning-brief\",\"chart\":\"morning-brief\"}   undo: agent.archive")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "proofs:")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  model")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  agent morning-brief")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "repairs (policy auto, the default):")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  Always asked:")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  - Sign in to Claude again: a person must act.")])
									])])
								]),
								createVNode("button", {
									class: "alta-code-unfold",
									type: "button",
									"aria-expanded": "false",
									onclick: "this.parentElement.classList.remove('fold-d','fold-m');this.setAttribute('aria-expanded','true')"
								}, [createVNode("span", { class: "en" }, "Show all 28 lines"), createVNode("span", { class: "fr" }, "Afficher les 28 lignes")])
							]),
							createVNode("p", null, [
								createTextVNode("The first line ends with "),
								createVNode("code", null, "installable"),
								createTextVNode(". "),
								createVNode("code", null, "on local"),
								createTextVNode(" names the machine the plan is computed for: a reference Mac with Apple silicon, not yours. The output is the same on every computer.")
							]),
							createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [createVNode("th", null, "Section"), createVNode("th", null, "What it says")])]), createVNode("tbody", null, [
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "runtime")]), createVNode("td", null, "The runtime the agent would run on, and what the chart asks of it.")]),
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "needs")]), createVNode("td", null, "What each need is bound to. Here the mind: the AI the agent thinks with.")]),
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "risk")]), createVNode("td", null, "The level and its reasons, computed from the chart, never declared by its author.")]),
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "network")]), createVNode("td", null, "The online services the chart talks to, and what leaves the machine.")]),
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "requires")]), createVNode("td", null, "The charts that must be installed first.")]),
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "sign-ins")]), createVNode("td", null, "The accounts the owner connects.")]),
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "parts")]), createVNode("td", null, "Each change in order, with its executor and its undo.")]),
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "proofs")]), createVNode("td", null, "The read-only checks that show it works.")]),
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "repairs")]), createVNode("td", null, "What is fixed without asking, and what is always asked.")])
							])]),
							createVNode("p", null, [
								createVNode("code", null, "parts"),
								createTextVNode(" has two lines for one part in "),
								createVNode("code", null, "chart.json"),
								createTextVNode(": the need "),
								createVNode("code", null, "mind"),
								createTextVNode(" adds its own part, "),
								createVNode("code", null, "bind-need-mind"),
								createTextVNode(".")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Package it",
					id: "package-it"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}><code${_scopeId}>alta package</code> checks the chart again, then writes one archive.</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> package</span><span style="color:#9ECBFF;"${_scopeId}> morning-brief</span></span></code></pre></div></div><div class="alta-code is-output" data-lines="9"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>packaged 4 files into ./morning-brief.alta.tar (7168 bytes)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  archive sha256: 07204c8d7ca16689bdee428fb7cf62c247542a1a63d8984489ccc9ad67a6228a</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  tree digest (the source.sha256 of a chart): 8fe9a59505cf1e87372f9a4403485c66760870d7be2e37dfc674d12743e5e3d9</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  source block (the commit and the address come from \`alta publish\`):</span></span>
<span class="line"${_scopeId}><span${_scopeId}>    {</span></span>
<span class="line"${_scopeId}><span${_scopeId}>      &quot;git&quot;: &quot;https://&lt;your repository&gt;&quot;,</span></span>
<span class="line"${_scopeId}><span${_scopeId}>      &quot;commit&quot;: &quot;&lt;full commit of the push&gt;&quot;,</span></span>
<span class="line"${_scopeId}><span${_scopeId}>      &quot;sha256&quot;: &quot;8fe9a59505cf1e87372f9a4403485c66760870d7be2e37dfc674d12743e5e3d9&quot;</span></span>
<span class="line"${_scopeId}><span${_scopeId}>    }</span></span></code></pre></div></div><p${_scopeId}>The first line gives the archive, with its full path on your machine. The archive is deterministic: the same files always give the same archive, and so the same two digests.</p><p${_scopeId}><code${_scopeId}>tree digest</code> is the digest of the chart&#39;s files. It becomes <code${_scopeId}>source.sha256</code> when the chart is published, and it is what <code${_scopeId}>alta pull</code> checks against the index when a machine downloads the chart.</p>`);
						else return [
							createVNode("p", null, [createVNode("code", null, "alta package"), createTextVNode(" checks the chart again, then writes one archive.")]),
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, " package"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief")
								])])])
							])]),
							createVNode("div", {
								class: "alta-code is-output",
								"data-lines": "9"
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
									createVNode("span", { class: "line" }, [createVNode("span", null, "packaged 4 files into ./morning-brief.alta.tar (7168 bytes)")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  archive sha256: 07204c8d7ca16689bdee428fb7cf62c247542a1a63d8984489ccc9ad67a6228a")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  tree digest (the source.sha256 of a chart): 8fe9a59505cf1e87372f9a4403485c66760870d7be2e37dfc674d12743e5e3d9")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  source block (the commit and the address come from `alta publish`):")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "    {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "      \"git\": \"https://<your repository>\",")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "      \"commit\": \"<full commit of the push>\",")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "      \"sha256\": \"8fe9a59505cf1e87372f9a4403485c66760870d7be2e37dfc674d12743e5e3d9\"")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "    }")])
								])])
							])]),
							createVNode("p", null, "The first line gives the archive, with its full path on your machine. The archive is deterministic: the same files always give the same archive, and so the same two digests."),
							createVNode("p", null, [
								createVNode("code", null, "tree digest"),
								createTextVNode(" is the digest of the chart's files. It becomes "),
								createVNode("code", null, "source.sha256"),
								createTextVNode(" when the chart is published, and it is what "),
								createVNode("code", null, "alta pull"),
								createTextVNode(" checks against the index when a machine downloads the chart.")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
			} else return [
				createVNode(_component_Step, {
					title: "Install the CLI",
					id: "install-the-cli"
				}, {
					default: withCtx(() => [
						createVNode("div", {
							class: "alta-code is-terminal",
							"data-lines": "2"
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
							}, [createVNode("code", null, [
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#B392F0" } }, "npm"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " install"),
									createVNode("span", { style: { "color": "#79B8FF" } }, " --global"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " @altasystem/cli")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#B392F0" } }, "alta"), createVNode("span", { style: { "color": "#9ECBFF" } }, " help")])
							])])
						])]),
						createVNode("p", null, [createVNode("code", null, "alta help"), createTextVNode(" prints the version on its first line, then the commands: the CLI is installed.")]),
						createVNode("p", null, [
							createTextVNode("Without a global install, write "),
							createVNode("code", null, "npx @altasystem/cli"),
							createTextVNode(" in place of "),
							createVNode("code", null, "alta"),
							createTextVNode(" in every command of this page. Details: "),
							createVNode("a", { href: "/start/install" }, "Install the CLI"),
							createTextVNode(".")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Create a chart",
					id: "create-a-chart"
				}, {
					default: withCtx(() => [
						createVNode("p", null, "A chart is one folder that says what an agent needs. In a folder of your choice:"),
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, " chart"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " new"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief"),
								createVNode("span", { style: { "color": "#79B8FF" } }, " --kind"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " agent")
							])])])
						])]),
						createVNode("p", null, [
							createTextVNode("On its first run in a terminal, "),
							createVNode("code", null, "alta"),
							createTextVNode(" asks one question before it answers: whether to send anonymous usage counts. "),
							createVNode("code", null, "n"),
							createTextVNode(" says no, Enter says yes; "),
							createVNode("a", { href: "/reference/cli/telemetry" }, [createVNode("code", null, "alta telemetry")]),
							createTextVNode(" shows and changes the answer.")
						]),
						createVNode("div", {
							class: "alta-code is-output",
							"data-lines": "2"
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
								createVNode("span", { class: "line" }, [createVNode("span", null, "created morning-brief/chart.json, morning-brief/README.md, morning-brief/agents/morning-brief/SOUL.md, morning-brief/agents/morning-brief/AGENTS.md (chart, id morning-brief)")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "next: edit the texts, then `alta lint ./morning-brief`, then `alta install ./morning-brief`")])
							])])
						])]),
						createVNode("p", null, [
							createTextVNode("The first line names the four files of the new folder "),
							createVNode("code", null, "morning-brief/"),
							createTextVNode(":")
						]),
						createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [createVNode("th", null, "File"), createVNode("th", null, "What it holds")])]), createVNode("tbody", null, [
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "chart.json")]), createVNode("td", null, "What the chart installs, what it needs and how it proves that it works.")]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "README.md")]), createVNode("td", null, "What the owner reads first.")]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "agents/morning-brief/SOUL.md")]), createVNode("td", null, "Who the agent is, what it does, what it never does.")]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "agents/morning-brief/AGENTS.md")]), createVNode("td", null, "Its routine, the tools it may use, when it asks first.")])
						])]),
						createVNode("p", null, [
							createVNode("code", null, "chart.json"),
							createTextVNode(" is the only file the engine reads as structure. Its "),
							createVNode("code", null, "parts"),
							createTextVNode(" section lists the changes an install makes, here one:")
						]),
						createVNode("div", {
							class: "alta-code is-file",
							"data-lines": "10"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json: parts")]), createVNode("div", {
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"morning-brief\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "    \"requires\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"need:mind\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, "],")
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"morning-brief\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " }]")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  }")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "]")])
							])])
						])]),
						createVNode("p", null, [
							createVNode("code", null, "do"),
							createTextVNode(" names an executor: an action from a closed list, never a command. "),
							createVNode("code", null, "undo"),
							createTextVNode(" says how the part is taken back, and "),
							createVNode("code", null, "proof"),
							createTextVNode(" is the read-only check that shows the agent is there. Every field: "),
							createVNode("a", { href: "/charts/concepts/anatomy" }, "Anatomy of a chart"),
							createTextVNode(".")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Check it",
					id: "lint-it"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [createVNode("code", null, "alta lint"), createTextVNode(" applies the same rules as the engine. A chart that passes is a chart the engine accepts.")]),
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, " lint"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief")
							])])])
						])]),
						createVNode("div", {
							class: "alta-code is-output",
							"data-lines": "6"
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
								createVNode("span", { class: "line" }, [createVNode("span", null, "ok   morning-brief (chart)")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "       fix: Replace them with the commit git prints and the digest alta package prints.")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "1 checked, 0 errors, 1 warning")])
							])])
						])]),
						createVNode("p", null, [
							createTextVNode("The line that matters is the last one: "),
							createVNode("code", null, "0 errors"),
							createTextVNode(". "),
							createVNode("code", null, "runs on"),
							createTextVNode(" lists the runtimes that can run the chart; the parentheses after "),
							createVNode("code", null, "hermes"),
							createTextVNode(" name what that runtime leaves out.")
						]),
						createVNode("p", null, [
							createTextVNode("The warning is expected: "),
							createVNode(_component_ErrorRef, { id: "chart.source-placeholder" }),
							createTextVNode(" says that "),
							createVNode("code", null, "source"),
							createTextVNode(" still holds zeros. It is filled when the chart is "),
							createVNode("a", { href: "/marketplace/publish" }, "published"),
							createTextVNode(".")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Break it, then fix it",
					id: "break-it"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("In "),
							createVNode("code", null, "morning-brief/chart.json"),
							createTextVNode(", replace "),
							createVNode("code", null, "\"do\": \"agent.create\""),
							createTextVNode(" with "),
							createVNode("code", null, "\"do\": \"shell.run\""),
							createTextVNode(", then check again:")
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, " lint"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief")
							])])])
						])]),
						createVNode("div", {
							class: "alta-code is-output fold-m",
							"data-lines": "13"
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
									createVNode("span", { class: "line" }, [createVNode("span", null, "FAIL morning-brief (chart)")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "     error: parts[0].do: A part runs an executor that is not in the closed list. [chart.part-executor]")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "       detail: parts[0].do: shell.run is not in the closed list of executors (chart.part-executor)")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "       fix: Use an executor of the closed list in do.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "       docs: https://docs.altasystem.ai/reference/errors#chart-part-executor")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "     error: capabilities: capabilities differs from what the named executors need, or holds forge or pay. [chart.capabilities]")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "       fix: List exactly the capabilities the message gives.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "       docs: https://docs.altasystem.ai/reference/errors#chart-capabilities")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "       fix: Replace them with the commit git prints and the digest alta package prints.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "1 checked, 2 errors, 1 warning")])
								])])
							]),
							createVNode("button", {
								class: "alta-code-unfold",
								type: "button",
								"aria-expanded": "false",
								onclick: "this.parentElement.classList.remove('fold-d','fold-m');this.setAttribute('aria-expanded','true')"
							}, [createVNode("span", { class: "en" }, "Show all 13 lines"), createVNode("span", { class: "fr" }, "Afficher les 13 lignes")])
						]),
						createVNode("p", null, [
							createTextVNode("The last line now counts "),
							createVNode("code", null, "2 errors"),
							createTextVNode(", and the command exits with code 1. Each problem reads the same way:")
						]),
						createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [createVNode("th", null, "Line"), createVNode("th", null, "What it gives")])]), createVNode("tbody", null, [
							createVNode("tr", null, [createVNode("td", null, [
								createVNode("code", null, "error:"),
								createTextVNode(" or "),
								createVNode("code", null, "warning:")
							]), createVNode("td", null, [
								createTextVNode("The field ("),
								createVNode("code", null, "parts[0].do"),
								createTextVNode("), what is wrong, and the id of the rule in brackets.")
							])]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "detail:")]), createVNode("td", null, "The value found, when the rule has more to say.")]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "fix:")]), createVNode("td", null, "What to change.")]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "docs:")]), createVNode("td", null, [
								createTextVNode("The address of the rule on the "),
								createVNode("a", { href: "/reference/errors" }, "errors page"),
								createTextVNode(".")
							])])
						])]),
						createVNode("p", null, [
							createTextVNode("The first error is "),
							createVNode(_component_ErrorRef, { id: "chart.part-executor" }),
							createTextVNode(": "),
							createVNode("code", null, "shell.run"),
							createTextVNode(" is not an executor. The second, "),
							createVNode(_component_ErrorRef, { id: "chart.capabilities" }),
							createTextVNode(", follows from it: "),
							createVNode("code", null, "capabilities"),
							createTextVNode(" must list what the chart's executors need, no more and no less.")
						]),
						createVNode("p", null, [
							createTextVNode("Put "),
							createVNode("code", null, "\"do\": \"agent.create\""),
							createTextVNode(" back and run "),
							createVNode("code", null, "alta lint morning-brief"),
							createTextVNode(" again: the last line counts "),
							createVNode("code", null, "0 errors"),
							createTextVNode(".")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Read the plan",
					id: "read-the-plan"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [createVNode("code", null, "alta template"), createTextVNode(" prints what installing the chart would do. It reads the folder and installs nothing.")]),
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, " template"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief")
							])])])
						])]),
						createVNode("div", {
							class: "alta-code is-output fold-m",
							"data-lines": "28"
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
									createVNode("span", { class: "line" }, [createVNode("span", null, "morning-brief 0.1.0 (agent) on local: installable")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "runtime: Morning Brief will run on OpenClaw (openclaw)")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  requires: agent.persistent, agent.files, permissions.tools")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  result: ok")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "needs:")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  Thinking with the Claude subscription, a strong model · change")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "risk:")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  Risk: medium. The reasons are below.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - It installs programs on this machine.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - It needs a sign-in (Claude).")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - An agent may reach the network where it chooses (channel.send).")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - It talks to online services while it runs (Claude).")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "network:")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  Needs online services to work.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - Claude: It thinks with the Claude subscription: what it is asked goes to Claude. A paid account is needed. What leaves this machine: what it is asked.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "requires:")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  alta-os")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "sign-ins:")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  need-claude          signin.cli")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "parts:")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  bind-need-mind       runtime.bind {\"kind\":\"mind\",\"provider\":\"claude\"}   no undo")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  agent                agent.create {\"agent\":\"morning-brief\",\"chart\":\"morning-brief\"}   undo: agent.archive")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "proofs:")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  model")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  agent morning-brief")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "repairs (policy auto, the default):")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  Always asked:")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - Sign in to Claude again: a person must act.")])
								])])
							]),
							createVNode("button", {
								class: "alta-code-unfold",
								type: "button",
								"aria-expanded": "false",
								onclick: "this.parentElement.classList.remove('fold-d','fold-m');this.setAttribute('aria-expanded','true')"
							}, [createVNode("span", { class: "en" }, "Show all 28 lines"), createVNode("span", { class: "fr" }, "Afficher les 28 lignes")])
						]),
						createVNode("p", null, [
							createTextVNode("The first line ends with "),
							createVNode("code", null, "installable"),
							createTextVNode(". "),
							createVNode("code", null, "on local"),
							createTextVNode(" names the machine the plan is computed for: a reference Mac with Apple silicon, not yours. The output is the same on every computer.")
						]),
						createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [createVNode("th", null, "Section"), createVNode("th", null, "What it says")])]), createVNode("tbody", null, [
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "runtime")]), createVNode("td", null, "The runtime the agent would run on, and what the chart asks of it.")]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "needs")]), createVNode("td", null, "What each need is bound to. Here the mind: the AI the agent thinks with.")]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "risk")]), createVNode("td", null, "The level and its reasons, computed from the chart, never declared by its author.")]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "network")]), createVNode("td", null, "The online services the chart talks to, and what leaves the machine.")]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "requires")]), createVNode("td", null, "The charts that must be installed first.")]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "sign-ins")]), createVNode("td", null, "The accounts the owner connects.")]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "parts")]), createVNode("td", null, "Each change in order, with its executor and its undo.")]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "proofs")]), createVNode("td", null, "The read-only checks that show it works.")]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "repairs")]), createVNode("td", null, "What is fixed without asking, and what is always asked.")])
						])]),
						createVNode("p", null, [
							createVNode("code", null, "parts"),
							createTextVNode(" has two lines for one part in "),
							createVNode("code", null, "chart.json"),
							createTextVNode(": the need "),
							createVNode("code", null, "mind"),
							createTextVNode(" adds its own part, "),
							createVNode("code", null, "bind-need-mind"),
							createTextVNode(".")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Package it",
					id: "package-it"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [createVNode("code", null, "alta package"), createTextVNode(" checks the chart again, then writes one archive.")]),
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, " package"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief")
							])])])
						])]),
						createVNode("div", {
							class: "alta-code is-output",
							"data-lines": "9"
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
								createVNode("span", { class: "line" }, [createVNode("span", null, "packaged 4 files into ./morning-brief.alta.tar (7168 bytes)")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "  archive sha256: 07204c8d7ca16689bdee428fb7cf62c247542a1a63d8984489ccc9ad67a6228a")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "  tree digest (the source.sha256 of a chart): 8fe9a59505cf1e87372f9a4403485c66760870d7be2e37dfc674d12743e5e3d9")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "  source block (the commit and the address come from `alta publish`):")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "    {")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "      \"git\": \"https://<your repository>\",")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "      \"commit\": \"<full commit of the push>\",")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "      \"sha256\": \"8fe9a59505cf1e87372f9a4403485c66760870d7be2e37dfc674d12743e5e3d9\"")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "    }")])
							])])
						])]),
						createVNode("p", null, "The first line gives the archive, with its full path on your machine. The archive is deterministic: the same files always give the same archive, and so the same two digests."),
						createVNode("p", null, [
							createVNode("code", null, "tree digest"),
							createTextVNode(" is the digest of the chart's files. It becomes "),
							createVNode("code", null, "source.sha256"),
							createTextVNode(" when the chart is published, and it is what "),
							createVNode("code", null, "alta pull"),
							createTextVNode(" checks against the index when a machine downloads the chart.")
						])
					]),
					_: 1
				})
			];
		}),
		_: 1
	}, _parent));
	_push(`<h2 id="what-you-have" tabindex="-1">What you have <a class="header-anchor" href="#what-you-have" aria-label="Permalink to “What you have”">​</a></h2><ul><li><code>morning-brief/</code>: a chart that passes <code>alta lint</code>.</li><li>Its plan: what an install would do, read before any machine is touched.</li><li><code>morning-brief.alta.tar</code>: its archive, with the digest that identifies it.</li></ul><p>Nothing is installed yet. <a href="/start/first-install">Install a chart on a Mac</a> installs this chart with Alta OS.</p><h2 id="if-something-fails" tabindex="-1">If something fails <a class="header-anchor" href="#if-something-fails" aria-label="Permalink to “If something fails”">​</a></h2><table tabindex="0"><thead><tr><th>What <code>alta</code> says</th><th>What to do</th></tr></thead><tbody><tr><td><code>not overwriting morning-brief/chart.json, …</code></td><td>The folder exists already. Choose another name, or add <code>--force</code> to write the skeleton again.</td></tr><tr><td><code>unknown chart kind …</code></td><td>Give <code>--kind</code> one of the kinds the message lists.</td></tr><tr><td><code>The path given to alta lint does not exist.</code></td><td>Run the command from the folder that holds <code>morning-brief/</code>. Rule `);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "file.found" }, null, _parent));
	_push(`.</td></tr><tr><td><code>morning-brief does not pass alta lint:</code></td><td><code>alta template</code> checks the chart first. Fix what <code>alta lint morning-brief</code> reports.</td></tr><tr><td><code>not packaged: fix the problems first</code></td><td>The same: <code>alta package</code> writes no archive for a chart with an error.</td></tr></tbody></table><p>More cases: <a href="/troubleshooting">Troubleshooting</a>.</p>`);
	_push(ssrRenderComponent(_component_NextSteps, { items: [
		{
			title: "Install a chart on a Mac",
			text: "Install this chart with Alta OS, check it, upgrade it, remove it.",
			link: "/start/first-install",
			kind: "tutorial"
		},
		{
			title: "Package an agent",
			text: "A real agent, with a sign-in, a schedule and a repair.",
			link: "/charts/guides/agent",
			kind: "guide"
		},
		{
			title: "Publish a chart",
			text: "Pin a commit, list it in a charts repository.",
			link: "/marketplace/publish",
			kind: "guide"
		}
	] }, null, _parent));
	_push(`</div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("start/quickstart.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var quickstart_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, quickstart_default as default };
