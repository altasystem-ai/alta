import { createTextVNode, createVNode, resolveComponent, useSSRContext, withCtx } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/start/agents.md
var __pageData = JSON.parse("{\"title\":\"Use with an AI agent\",\"description\":\"Give your coding agent the docs and Alta's tools: llms.txt, Markdown pages, the author MCP and the JSON outputs of the CLI.\",\"frontmatter\":{\"title\":\"Use with an AI agent\",\"type\":\"guide\",\"split\":true,\"aside\":false,\"description\":\"Give your coding agent the docs and Alta's tools: llms.txt, Markdown pages, the author MCP and the JSON outputs of the CLI.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/start/agents.md\"}]]},\"headers\":[],\"relativePath\":\"start/agents.md\",\"filePath\":\"start/agents.md\"}");
var _sfc_main = { name: "start/agents.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_Prereqs = resolveComponent("Prereqs");
	const _component_Steps = resolveComponent("Steps");
	const _component_Step = resolveComponent("Step");
	const _component_NextSteps = resolveComponent("NextSteps");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="use-with-an-ai-agent" tabindex="-1">Use with an AI agent <a class="header-anchor" href="#use-with-an-ai-agent" aria-label="Permalink to “Use with an AI agent”">​</a></h1><p>By the end of this page, your coding agent (Claude Code, Codex or any other) reads these docs and checks every chart it writes with the rules of the engine.</p>`);
	_push(ssrRenderComponent(_component_Prereqs, { time: "5 minutes" }, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<ul${_scopeId}><li${_scopeId}>The <code${_scopeId}>alta</code> command on your path: see <a href="/start/install"${_scopeId}>Install the CLI</a>.</li><li${_scopeId}>An agent that can run commands or connect to an MCP server.</li></ul>`);
			else return [createVNode("ul", null, [createVNode("li", null, [
				createTextVNode("The "),
				createVNode("code", null, "alta"),
				createTextVNode(" command on your path: see "),
				createVNode("a", { href: "/start/install" }, "Install the CLI"),
				createTextVNode(".")
			]), createVNode("li", null, "An agent that can run commands or connect to an MCP server.")])];
		}),
		_: 1
	}, _parent));
	_push(ssrRenderComponent(_component_Steps, null, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) {
				_push(ssrRenderComponent(_component_Step, {
					title: "Point it at the docs",
					id: "docs"
				}, {
					code: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<div class="alta-code is-file" data-lines="5"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Prompt</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>Read https://docs.altasystem.ai/llms.txt,</span></span>
<span class="line"${_scopeId}><span${_scopeId}>then the pages you need. Write an Agent Chart</span></span>
<span class="line"${_scopeId}><span${_scopeId}>in ./morning-brief. Run \`alta lint morning-brief\`</span></span>
<span class="line"${_scopeId}><span${_scopeId}>after every change, and fix every problem it</span></span>
<span class="line"${_scopeId}><span${_scopeId}>reports before you stop.</span></span></code></pre></div></div>`);
						else return [createVNode("div", {
							class: "alta-code is-file",
							"data-lines": "5"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "Prompt")]), createVNode("div", {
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
								createVNode("span", { class: "line" }, [createVNode("span", null, "Read https://docs.altasystem.ai/llms.txt,")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "then the pages you need. Write an Agent Chart")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "in ./morning-brief. Run `alta lint morning-brief`")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "after every change, and fix every problem it")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "reports before you stop.")])
							])])
						])])];
					}),
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>The docs are published for agents too. <code${_scopeId}>https://docs.altasystem.ai/llms.txt</code> opens with the rules an agent follows to write or install a chart, then lists every public page with one line each. Every page is also served as plain Markdown: add <code${_scopeId}>.md</code> to its address. For a tool that reads whole files, <code${_scopeId}>llms-full.txt</code> holds the site in one file, and one smaller file holds each section (<code${_scopeId}>llms-start.txt</code>, <code${_scopeId}>llms-charts.txt</code>, <code${_scopeId}>llms-store.txt</code>, <code${_scopeId}>llms-extend.txt</code>, <code${_scopeId}>llms-reference.txt</code>).</p><p${_scopeId}>Give your agent the address of <code${_scopeId}>llms.txt</code> and let it pick the pages it needs.</p>`);
						else return [createVNode("p", null, [
							createTextVNode("The docs are published for agents too. "),
							createVNode("code", null, "https://docs.altasystem.ai/llms.txt"),
							createTextVNode(" opens with the rules an agent follows to write or install a chart, then lists every public page with one line each. Every page is also served as plain Markdown: add "),
							createVNode("code", null, ".md"),
							createTextVNode(" to its address. For a tool that reads whole files, "),
							createVNode("code", null, "llms-full.txt"),
							createTextVNode(" holds the site in one file, and one smaller file holds each section ("),
							createVNode("code", null, "llms-start.txt"),
							createTextVNode(", "),
							createVNode("code", null, "llms-charts.txt"),
							createTextVNode(", "),
							createVNode("code", null, "llms-store.txt"),
							createTextVNode(", "),
							createVNode("code", null, "llms-extend.txt"),
							createTextVNode(", "),
							createVNode("code", null, "llms-reference.txt"),
							createTextVNode(").")
						]), createVNode("p", null, [
							createTextVNode("Give your agent the address of "),
							createVNode("code", null, "llms.txt"),
							createTextVNode(" and let it pick the pages it needs.")
						])];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Connect the author MCP",
					id: "mcp"
				}, {
					code: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>claude</span><span style="color:#9ECBFF;"${_scopeId}> mcp</span><span style="color:#9ECBFF;"${_scopeId}> add</span><span style="color:#9ECBFF;"${_scopeId}> alta-author</span><span style="color:#79B8FF;"${_scopeId}> --</span><span style="color:#9ECBFF;"${_scopeId}> node</span><span style="color:#9ECBFF;"${_scopeId}> ~/alta/tools/cli/bin/alta.mjs</span><span style="color:#9ECBFF;"${_scopeId}> mcp</span><span style="color:#79B8FF;"${_scopeId}> --author</span><span style="color:#79B8FF;"${_scopeId}> --root</span><span style="color:#9ECBFF;"${_scopeId}> .</span></span></code></pre></div></div>`);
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
								createVNode("span", { style: { "color": "#B392F0" } }, "claude"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " mcp"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " add"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " alta-author"),
								createVNode("span", { style: { "color": "#79B8FF" } }, " --"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " node"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " ~/alta/tools/cli/bin/alta.mjs"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " mcp"),
								createVNode("span", { style: { "color": "#79B8FF" } }, " --author"),
								createVNode("span", { style: { "color": "#79B8FF" } }, " --root"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " .")
							])])])
						])])];
					}),
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}><code${_scopeId}>alta mcp --author --root &lt;dir&gt;</code> starts an MCP server on standard input and output. It gives your agent tools to create, read, write and check content inside one folder, and nothing else: no command, no network, no file outside the root.</p><p${_scopeId}>Its eleven tools: <code${_scopeId}>docs</code> (the guides, standards and examples), <code${_scopeId}>schema</code>, <code${_scopeId}>executors</code> and <code${_scopeId}>checks</code> (the closed lists of actions and proofs), <code${_scopeId}>step</code> (check steps on their own while writing them), <code${_scopeId}>scaffold</code>, <code${_scopeId}>list</code>, <code${_scopeId}>read</code>, <code${_scopeId}>write</code>, <code${_scopeId}>check</code> and <code${_scopeId}>pack</code> (a dry run that writes nothing). Each one is described in <a href="/reference/mcp/tools"${_scopeId}>Tools of the author MCP</a>.</p><p${_scopeId}>The author server is not in the npm package yet: it runs from a checkout of the repository (<code${_scopeId}>git clone https://github.com/altasystem-ai/alta.git</code>, then <code${_scopeId}>npm install</code> in it). Without a checkout, go to the next step: the CLI checks the same rules.</p>`);
						else return [
							createVNode("p", null, [createVNode("code", null, "alta mcp --author --root <dir>"), createTextVNode(" starts an MCP server on standard input and output. It gives your agent tools to create, read, write and check content inside one folder, and nothing else: no command, no network, no file outside the root.")]),
							createVNode("p", null, [
								createTextVNode("Its eleven tools: "),
								createVNode("code", null, "docs"),
								createTextVNode(" (the guides, standards and examples), "),
								createVNode("code", null, "schema"),
								createTextVNode(", "),
								createVNode("code", null, "executors"),
								createTextVNode(" and "),
								createVNode("code", null, "checks"),
								createTextVNode(" (the closed lists of actions and proofs), "),
								createVNode("code", null, "step"),
								createTextVNode(" (check steps on their own while writing them), "),
								createVNode("code", null, "scaffold"),
								createTextVNode(", "),
								createVNode("code", null, "list"),
								createTextVNode(", "),
								createVNode("code", null, "read"),
								createTextVNode(", "),
								createVNode("code", null, "write"),
								createTextVNode(", "),
								createVNode("code", null, "check"),
								createTextVNode(" and "),
								createVNode("code", null, "pack"),
								createTextVNode(" (a dry run that writes nothing). Each one is described in "),
								createVNode("a", { href: "/reference/mcp/tools" }, "Tools of the author MCP"),
								createTextVNode(".")
							]),
							createVNode("p", null, [
								createTextVNode("The author server is not in the npm package yet: it runs from a checkout of the repository ("),
								createVNode("code", null, "git clone https://github.com/altasystem-ai/alta.git"),
								createTextVNode(", then "),
								createVNode("code", null, "npm install"),
								createTextVNode(" in it). Without a checkout, go to the next step: the CLI checks the same rules.")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Or let it use the CLI",
					id: "cli"
				}, {
					code: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<div class="alta-code is-terminal" data-lines="2"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> help</span><span style="color:#79B8FF;"${_scopeId}> --json</span></span>
<span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> lint</span><span style="color:#9ECBFF;"${_scopeId}> morning-brief</span><span style="color:#79B8FF;"${_scopeId}> --json</span></span></code></pre></div></div>`);
						else return [createVNode("div", {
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
									createVNode("span", { style: { "color": "#B392F0" } }, "alta"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " help"),
									createVNode("span", { style: { "color": "#79B8FF" } }, " --json")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#B392F0" } }, "alta"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " lint"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief"),
									createVNode("span", { style: { "color": "#79B8FF" } }, " --json")
								])
							])])
						])])];
					}),
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>Without MCP, the agent runs <code${_scopeId}>alta</code> like you do. Two outputs are made for it: <code${_scopeId}>alta help --json</code> describes every command, its options, examples and exit codes, and the versions of every standard; <code${_scopeId}>alta lint --json</code> gives each problem with its rule, its field, its message and the link to its section of the errors page, where the fix is.</p>`);
						else return [createVNode("p", null, [
							createTextVNode("Without MCP, the agent runs "),
							createVNode("code", null, "alta"),
							createTextVNode(" like you do. Two outputs are made for it: "),
							createVNode("code", null, "alta help --json"),
							createTextVNode(" describes every command, its options, examples and exit codes, and the versions of every standard; "),
							createVNode("code", null, "alta lint --json"),
							createTextVNode(" gives each problem with its rule, its field, its message and the link to its section of the errors page, where the fix is.")
						])];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Check its work",
					id: "verify"
				}, {
					code: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<div class="alta-code is-terminal" data-lines="2"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> lint</span><span style="color:#9ECBFF;"${_scopeId}> morning-brief</span></span>
<span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> template</span><span style="color:#9ECBFF;"${_scopeId}> morning-brief</span></span></code></pre></div></div>`);
						else return [createVNode("div", {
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
									createVNode("span", { style: { "color": "#B392F0" } }, "alta"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " lint"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#B392F0" } }, "alta"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " template"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief")
								])
							])])
						])])];
					}),
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>Whatever the agent wrote, <code${_scopeId}>alta lint</code> is the judge: what it accepts, the engine installs. Then read the install plan yourself: <code${_scopeId}>alta template</code> prints every part, sign-in and proof, and writes nothing.</p>`);
						else return [createVNode("p", null, [
							createTextVNode("Whatever the agent wrote, "),
							createVNode("code", null, "alta lint"),
							createTextVNode(" is the judge: what it accepts, the engine installs. Then read the install plan yourself: "),
							createVNode("code", null, "alta template"),
							createTextVNode(" prints every part, sign-in and proof, and writes nothing.")
						])];
					}),
					_: 1
				}, _parent, _scopeId));
			} else return [
				createVNode(_component_Step, {
					title: "Point it at the docs",
					id: "docs"
				}, {
					code: withCtx(() => [createVNode("div", {
						class: "alta-code is-file",
						"data-lines": "5"
					}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "Prompt")]), createVNode("div", {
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
							createVNode("span", { class: "line" }, [createVNode("span", null, "Read https://docs.altasystem.ai/llms.txt,")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "then the pages you need. Write an Agent Chart")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "in ./morning-brief. Run `alta lint morning-brief`")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "after every change, and fix every problem it")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "reports before you stop.")])
						])])
					])])]),
					default: withCtx(() => [createVNode("p", null, [
						createTextVNode("The docs are published for agents too. "),
						createVNode("code", null, "https://docs.altasystem.ai/llms.txt"),
						createTextVNode(" opens with the rules an agent follows to write or install a chart, then lists every public page with one line each. Every page is also served as plain Markdown: add "),
						createVNode("code", null, ".md"),
						createTextVNode(" to its address. For a tool that reads whole files, "),
						createVNode("code", null, "llms-full.txt"),
						createTextVNode(" holds the site in one file, and one smaller file holds each section ("),
						createVNode("code", null, "llms-start.txt"),
						createTextVNode(", "),
						createVNode("code", null, "llms-charts.txt"),
						createTextVNode(", "),
						createVNode("code", null, "llms-store.txt"),
						createTextVNode(", "),
						createVNode("code", null, "llms-extend.txt"),
						createTextVNode(", "),
						createVNode("code", null, "llms-reference.txt"),
						createTextVNode(").")
					]), createVNode("p", null, [
						createTextVNode("Give your agent the address of "),
						createVNode("code", null, "llms.txt"),
						createTextVNode(" and let it pick the pages it needs.")
					])]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Connect the author MCP",
					id: "mcp"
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
							createVNode("span", { style: { "color": "#B392F0" } }, "claude"),
							createVNode("span", { style: { "color": "#9ECBFF" } }, " mcp"),
							createVNode("span", { style: { "color": "#9ECBFF" } }, " add"),
							createVNode("span", { style: { "color": "#9ECBFF" } }, " alta-author"),
							createVNode("span", { style: { "color": "#79B8FF" } }, " --"),
							createVNode("span", { style: { "color": "#9ECBFF" } }, " node"),
							createVNode("span", { style: { "color": "#9ECBFF" } }, " ~/alta/tools/cli/bin/alta.mjs"),
							createVNode("span", { style: { "color": "#9ECBFF" } }, " mcp"),
							createVNode("span", { style: { "color": "#79B8FF" } }, " --author"),
							createVNode("span", { style: { "color": "#79B8FF" } }, " --root"),
							createVNode("span", { style: { "color": "#9ECBFF" } }, " .")
						])])])
					])])]),
					default: withCtx(() => [
						createVNode("p", null, [createVNode("code", null, "alta mcp --author --root <dir>"), createTextVNode(" starts an MCP server on standard input and output. It gives your agent tools to create, read, write and check content inside one folder, and nothing else: no command, no network, no file outside the root.")]),
						createVNode("p", null, [
							createTextVNode("Its eleven tools: "),
							createVNode("code", null, "docs"),
							createTextVNode(" (the guides, standards and examples), "),
							createVNode("code", null, "schema"),
							createTextVNode(", "),
							createVNode("code", null, "executors"),
							createTextVNode(" and "),
							createVNode("code", null, "checks"),
							createTextVNode(" (the closed lists of actions and proofs), "),
							createVNode("code", null, "step"),
							createTextVNode(" (check steps on their own while writing them), "),
							createVNode("code", null, "scaffold"),
							createTextVNode(", "),
							createVNode("code", null, "list"),
							createTextVNode(", "),
							createVNode("code", null, "read"),
							createTextVNode(", "),
							createVNode("code", null, "write"),
							createTextVNode(", "),
							createVNode("code", null, "check"),
							createTextVNode(" and "),
							createVNode("code", null, "pack"),
							createTextVNode(" (a dry run that writes nothing). Each one is described in "),
							createVNode("a", { href: "/reference/mcp/tools" }, "Tools of the author MCP"),
							createTextVNode(".")
						]),
						createVNode("p", null, [
							createTextVNode("The author server is not in the npm package yet: it runs from a checkout of the repository ("),
							createVNode("code", null, "git clone https://github.com/altasystem-ai/alta.git"),
							createTextVNode(", then "),
							createVNode("code", null, "npm install"),
							createTextVNode(" in it). Without a checkout, go to the next step: the CLI checks the same rules.")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Or let it use the CLI",
					id: "cli"
				}, {
					code: withCtx(() => [createVNode("div", {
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
								createVNode("span", { style: { "color": "#B392F0" } }, "alta"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " help"),
								createVNode("span", { style: { "color": "#79B8FF" } }, " --json")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#B392F0" } }, "alta"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " lint"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief"),
								createVNode("span", { style: { "color": "#79B8FF" } }, " --json")
							])
						])])
					])])]),
					default: withCtx(() => [createVNode("p", null, [
						createTextVNode("Without MCP, the agent runs "),
						createVNode("code", null, "alta"),
						createTextVNode(" like you do. Two outputs are made for it: "),
						createVNode("code", null, "alta help --json"),
						createTextVNode(" describes every command, its options, examples and exit codes, and the versions of every standard; "),
						createVNode("code", null, "alta lint --json"),
						createTextVNode(" gives each problem with its rule, its field, its message and the link to its section of the errors page, where the fix is.")
					])]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Check its work",
					id: "verify"
				}, {
					code: withCtx(() => [createVNode("div", {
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
								createVNode("span", { style: { "color": "#B392F0" } }, "alta"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " lint"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#B392F0" } }, "alta"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " template"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief")
							])
						])])
					])])]),
					default: withCtx(() => [createVNode("p", null, [
						createTextVNode("Whatever the agent wrote, "),
						createVNode("code", null, "alta lint"),
						createTextVNode(" is the judge: what it accepts, the engine installs. Then read the install plan yourself: "),
						createVNode("code", null, "alta template"),
						createTextVNode(" prints every part, sign-in and proof, and writes nothing.")
					])]),
					_: 1
				})
			];
		}),
		_: 1
	}, _parent));
	_push(`<h2 id="pitfalls" tabindex="-1">Pitfalls <a class="header-anchor" href="#pitfalls" aria-label="Permalink to “Pitfalls”">​</a></h2><table tabindex="0"><thead><tr><th>Do</th><th>Avoid</th></tr></thead><tbody><tr><td>Give the agent one folder as its root</td><td>A root that holds other projects or secrets</td></tr><tr><td>Ask it to run <code>alta lint</code> until it passes</td><td>Trusting a chart that was never checked</td></tr><tr><td>Let it read the examples through <code>docs</code></td><td>Fields invented from memory</td></tr></tbody></table><p>The author tools never touch the machine outside their root folder: they install nothing. To put the chart on a machine, run <code>alta install ./&lt;folder&gt;</code> (<a href="/start/first-install">Install a chart on a Mac</a>).</p>`);
	_push(ssrRenderComponent(_component_NextSteps, { items: [
		{
			title: "Quickstart",
			text: "A first chart in 5 minutes, on any machine.",
			link: "/start/quickstart",
			kind: "tutorial"
		},
		{
			title: "MCP",
			text: "The author tools, and what comes next.",
			link: "/reference/mcp/",
			kind: "reference"
		},
		{
			title: "Package an agent",
			text: "A real agent, with a sign-in, a schedule and a repair.",
			link: "/charts/guides/agent",
			kind: "guide"
		}
	] }, null, _parent));
	_push(`</div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("start/agents.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var agents_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, agents_default as default };
