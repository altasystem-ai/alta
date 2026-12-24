import { createTextVNode, createVNode, resolveComponent, useSSRContext, withCtx } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/charts/guides/share.md
var __pageData = JSON.parse("{\"title\":\"Share an agent\",\"description\":\"Make a personal chart shareable: say it in chart.json, let alta lint check that nothing personal is left in it, then package it for a public repository.\",\"frontmatter\":{\"title\":\"Share an agent\",\"type\":\"guide\",\"description\":\"Make a personal chart shareable: say it in chart.json, let alta lint check that nothing personal is left in it, then package it for a public repository.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/charts/guides/share.md\"}]]},\"headers\":[],\"relativePath\":\"charts/guides/share.md\",\"filePath\":\"charts/guides/share.md\"}");
var _sfc_main = { name: "charts/guides/share.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_Prereqs = resolveComponent("Prereqs");
	const _component_Steps = resolveComponent("Steps");
	const _component_Step = resolveComponent("Step");
	const _component_ErrorRef = resolveComponent("ErrorRef");
	const _component_NextSteps = resolveComponent("NextSteps");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="share-an-agent" tabindex="-1">Share an agent <a class="header-anchor" href="#share-an-agent" aria-label="Permalink to “Share an agent”">​</a></h1><p>By the end of this page, a chart you made says <code>&quot;privacy&quot;: &quot;shareable&quot;</code>, <code>alta lint</code> has checked that nothing of yours is left in it, and <code>alta package --public</code> has written its archive.</p><p>Every agent starts as yours alone. <code>alta chart new</code> writes <code>&quot;privacy&quot;: &quot;personal&quot;</code> in an agent&#39;s <code>chart.json</code>, and a chart without the field is personal too. A personal chart stays in a private repository, its schedules are hidden when they are exported, and it is never packaged for a public repository.</p>`);
	_push(ssrRenderComponent(_component_Prereqs, { time: "10 minutes" }, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<ul${_scopeId}><li${_scopeId}>An agent chart that passes <code${_scopeId}>alta lint</code>: the one of the <a href="/start/quickstart"${_scopeId}>Quickstart</a>, or a new one made with <code${_scopeId}>alta chart new my-agent --kind agent</code>.</li></ul>`);
			else return [createVNode("ul", null, [createVNode("li", null, [
				createTextVNode("An agent chart that passes "),
				createVNode("code", null, "alta lint"),
				createTextVNode(": the one of the "),
				createVNode("a", { href: "/start/quickstart" }, "Quickstart"),
				createTextVNode(", or a new one made with "),
				createVNode("code", null, "alta chart new my-agent --kind agent"),
				createTextVNode(".")
			])])];
		}),
		_: 1
	}, _parent));
	_push(ssrRenderComponent(_component_Steps, null, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) {
				_push(ssrRenderComponent(_component_Step, {
					title: "Say it is shareable",
					id: "shareable"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`<p${_scopeId}>In <code${_scopeId}>chart.json</code>, next to <code${_scopeId}>origin</code>, replace <code${_scopeId}>personal</code>:</p><div class="alta-code is-file" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>chart.json</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>&quot;privacy&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;shareable&quot;</span></span></code></pre></div></div><p${_scopeId}>Agent, team, module, package and skill charts may say it. On any other kind, <code${_scopeId}>alta lint</code> reports `);
							_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.privacy" }, null, _parent, _scopeId));
							_push(`.</p>`);
						} else return [
							createVNode("p", null, [
								createTextVNode("In "),
								createVNode("code", null, "chart.json"),
								createTextVNode(", next to "),
								createVNode("code", null, "origin"),
								createTextVNode(", replace "),
								createVNode("code", null, "personal"),
								createTextVNode(":")
							]),
							createVNode("div", {
								class: "alta-code is-file",
								"data-lines": "1"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json")]), createVNode("div", {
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
								}, [createVNode("code", null, [createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"privacy\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"shareable\"")
								])])])
							])]),
							createVNode("p", null, [
								createTextVNode("Agent, team, module, package and skill charts may say it. On any other kind, "),
								createVNode("code", null, "alta lint"),
								createTextVNode(" reports "),
								createVNode(_component_ErrorRef, { id: "chart.privacy" }),
								createTextVNode(".")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "List your private words",
					id: "keywords"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>This step is optional. Names of clients, projects or people that must never leave your machine go in a local file, one per line. A line is a regular expression, case ignored; <code${_scopeId}>#</code> starts a comment.</p><div class="alta-code is-file" data-lines="3"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>~/.config/alta/privacy-keywords.txt</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}># never in a shared chart</span></span>
<span class="line"${_scopeId}><span${_scopeId}>acme</span></span>
<span class="line"${_scopeId}><span${_scopeId}>project-falcon</span></span></code></pre></div></div><p${_scopeId}><code${_scopeId}>alta lint</code> reads the file for a shareable chart. Another file can be named with <code${_scopeId}>ALTA_PRIVACY_KEYWORDS</code>. The file stays on your machine: it is never in a chart.</p>`);
						else return [
							createVNode("p", null, [
								createTextVNode("This step is optional. Names of clients, projects or people that must never leave your machine go in a local file, one per line. A line is a regular expression, case ignored; "),
								createVNode("code", null, "#"),
								createTextVNode(" starts a comment.")
							]),
							createVNode("div", {
								class: "alta-code is-file",
								"data-lines": "3"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "~/.config/alta/privacy-keywords.txt")]), createVNode("div", {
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
									createVNode("span", { class: "line" }, [createVNode("span", null, "# never in a shared chart")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "acme")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "project-falcon")])
								])])
							])]),
							createVNode("p", null, [
								createVNode("code", null, "alta lint"),
								createTextVNode(" reads the file for a shareable chart. Another file can be named with "),
								createVNode("code", null, "ALTA_PRIVACY_KEYWORDS"),
								createTextVNode(". The file stays on your machine: it is never in a chart.")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Lint it",
					id: "lint"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`<div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> lint</span><span style="color:#9ECBFF;"${_scopeId}> my-agent</span></span></code></pre></div></div><p${_scopeId}>A shareable chart is read whole: every text of <code${_scopeId}>chart.json</code> and every text file of its folder (the agent&#39;s files, its schedules). <code${_scopeId}>alta lint</code> refuses:</p><table tabindex="0"${_scopeId}><thead${_scopeId}><tr${_scopeId}><th${_scopeId}>Rule</th><th${_scopeId}>What it found</th><th${_scopeId}>Fix</th></tr></thead><tbody${_scopeId}><tr${_scopeId}><td${_scopeId}>`);
							_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.privacy-secret" }, null, _parent, _scopeId));
							_push(`</td><td${_scopeId}>something that looks like a password or a key</td><td${_scopeId}>remove it: a secret goes in a sign-in</td></tr><tr${_scopeId}><td${_scopeId}>`);
							_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.privacy-token" }, null, _parent, _scopeId));
							_push(`</td><td${_scopeId}>a long token-shaped string</td><td${_scopeId}>remove it</td></tr><tr${_scopeId}><td${_scopeId}>`);
							_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.privacy-home-path" }, null, _parent, _scopeId));
							_push(`</td><td${_scopeId}>a path in your home folder, such as <code${_scopeId}>/Users/&lt;name&gt;/notes</code></td><td${_scopeId}>write <code${_scopeId}>~/notes</code></td></tr><tr${_scopeId}><td${_scopeId}>`);
							_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.privacy-email" }, null, _parent, _scopeId));
							_push(`</td><td${_scopeId}>an e-mail address</td><td${_scopeId}>remove it, or use <code${_scopeId}>you@example.com</code></td></tr><tr${_scopeId}><td${_scopeId}>`);
							_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.privacy-keyword" }, null, _parent, _scopeId));
							_push(`</td><td${_scopeId}>a word of your private keyword list</td><td${_scopeId}>remove what is personal</td></tr></tbody></table><p${_scopeId}>Each problem names the file and the field, never the text it found. When nothing is left, the first line of the output starts with <code${_scopeId}>ok</code>.</p>`);
						} else return [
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, " my-agent")
								])])])
							])]),
							createVNode("p", null, [
								createTextVNode("A shareable chart is read whole: every text of "),
								createVNode("code", null, "chart.json"),
								createTextVNode(" and every text file of its folder (the agent's files, its schedules). "),
								createVNode("code", null, "alta lint"),
								createTextVNode(" refuses:")
							]),
							createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [
								createVNode("th", null, "Rule"),
								createVNode("th", null, "What it found"),
								createVNode("th", null, "Fix")
							])]), createVNode("tbody", null, [
								createVNode("tr", null, [
									createVNode("td", null, [createVNode(_component_ErrorRef, { id: "chart.privacy-secret" })]),
									createVNode("td", null, "something that looks like a password or a key"),
									createVNode("td", null, "remove it: a secret goes in a sign-in")
								]),
								createVNode("tr", null, [
									createVNode("td", null, [createVNode(_component_ErrorRef, { id: "chart.privacy-token" })]),
									createVNode("td", null, "a long token-shaped string"),
									createVNode("td", null, "remove it")
								]),
								createVNode("tr", null, [
									createVNode("td", null, [createVNode(_component_ErrorRef, { id: "chart.privacy-home-path" })]),
									createVNode("td", null, [createTextVNode("a path in your home folder, such as "), createVNode("code", null, "/Users/<name>/notes")]),
									createVNode("td", null, [createTextVNode("write "), createVNode("code", null, "~/notes")])
								]),
								createVNode("tr", null, [
									createVNode("td", null, [createVNode(_component_ErrorRef, { id: "chart.privacy-email" })]),
									createVNode("td", null, "an e-mail address"),
									createVNode("td", null, [createTextVNode("remove it, or use "), createVNode("code", null, "you@example.com")])
								]),
								createVNode("tr", null, [
									createVNode("td", null, [createVNode(_component_ErrorRef, { id: "chart.privacy-keyword" })]),
									createVNode("td", null, "a word of your private keyword list"),
									createVNode("td", null, "remove what is personal")
								])
							])]),
							createVNode("p", null, [
								createTextVNode("Each problem names the file and the field, never the text it found. When nothing is left, the first line of the output starts with "),
								createVNode("code", null, "ok"),
								createTextVNode(".")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Package it for a public repository",
					id: "package"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> package</span><span style="color:#9ECBFF;"${_scopeId}> my-agent</span><span style="color:#79B8FF;"${_scopeId}> --public</span></span></code></pre></div></div><p${_scopeId}>The command lints the chart, writes <code${_scopeId}>my-agent.alta.tar</code> and prints the archive&#39;s sha256 and the tree digest, the <code${_scopeId}>source.sha256</code> a published chart pins.</p><p${_scopeId}>On a personal chart, <code${_scopeId}>--public</code> writes nothing, prints <code${_scopeId}>not packaged: this chart is personal</code> with what to change, and exits with code 1. Without <code${_scopeId}>--public</code>, <code${_scopeId}>alta package</code> packages any chart, for your own use.</p>`);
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, " package"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " my-agent"),
									createVNode("span", { style: { "color": "#79B8FF" } }, " --public")
								])])])
							])]),
							createVNode("p", null, [
								createTextVNode("The command lints the chart, writes "),
								createVNode("code", null, "my-agent.alta.tar"),
								createTextVNode(" and prints the archive's sha256 and the tree digest, the "),
								createVNode("code", null, "source.sha256"),
								createTextVNode(" a published chart pins.")
							]),
							createVNode("p", null, [
								createTextVNode("On a personal chart, "),
								createVNode("code", null, "--public"),
								createTextVNode(" writes nothing, prints "),
								createVNode("code", null, "not packaged: this chart is personal"),
								createTextVNode(" with what to change, and exits with code 1. Without "),
								createVNode("code", null, "--public"),
								createTextVNode(", "),
								createVNode("code", null, "alta package"),
								createTextVNode(" packages any chart, for your own use.")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
			} else return [
				createVNode(_component_Step, {
					title: "Say it is shareable",
					id: "shareable"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("In "),
							createVNode("code", null, "chart.json"),
							createTextVNode(", next to "),
							createVNode("code", null, "origin"),
							createTextVNode(", replace "),
							createVNode("code", null, "personal"),
							createTextVNode(":")
						]),
						createVNode("div", {
							class: "alta-code is-file",
							"data-lines": "1"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json")]), createVNode("div", {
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
							}, [createVNode("code", null, [createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"privacy\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"shareable\"")
							])])])
						])]),
						createVNode("p", null, [
							createTextVNode("Agent, team, module, package and skill charts may say it. On any other kind, "),
							createVNode("code", null, "alta lint"),
							createTextVNode(" reports "),
							createVNode(_component_ErrorRef, { id: "chart.privacy" }),
							createTextVNode(".")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "List your private words",
					id: "keywords"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("This step is optional. Names of clients, projects or people that must never leave your machine go in a local file, one per line. A line is a regular expression, case ignored; "),
							createVNode("code", null, "#"),
							createTextVNode(" starts a comment.")
						]),
						createVNode("div", {
							class: "alta-code is-file",
							"data-lines": "3"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "~/.config/alta/privacy-keywords.txt")]), createVNode("div", {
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
								createVNode("span", { class: "line" }, [createVNode("span", null, "# never in a shared chart")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "acme")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "project-falcon")])
							])])
						])]),
						createVNode("p", null, [
							createVNode("code", null, "alta lint"),
							createTextVNode(" reads the file for a shareable chart. Another file can be named with "),
							createVNode("code", null, "ALTA_PRIVACY_KEYWORDS"),
							createTextVNode(". The file stays on your machine: it is never in a chart.")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Lint it",
					id: "lint"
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, " lint"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " my-agent")
							])])])
						])]),
						createVNode("p", null, [
							createTextVNode("A shareable chart is read whole: every text of "),
							createVNode("code", null, "chart.json"),
							createTextVNode(" and every text file of its folder (the agent's files, its schedules). "),
							createVNode("code", null, "alta lint"),
							createTextVNode(" refuses:")
						]),
						createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [
							createVNode("th", null, "Rule"),
							createVNode("th", null, "What it found"),
							createVNode("th", null, "Fix")
						])]), createVNode("tbody", null, [
							createVNode("tr", null, [
								createVNode("td", null, [createVNode(_component_ErrorRef, { id: "chart.privacy-secret" })]),
								createVNode("td", null, "something that looks like a password or a key"),
								createVNode("td", null, "remove it: a secret goes in a sign-in")
							]),
							createVNode("tr", null, [
								createVNode("td", null, [createVNode(_component_ErrorRef, { id: "chart.privacy-token" })]),
								createVNode("td", null, "a long token-shaped string"),
								createVNode("td", null, "remove it")
							]),
							createVNode("tr", null, [
								createVNode("td", null, [createVNode(_component_ErrorRef, { id: "chart.privacy-home-path" })]),
								createVNode("td", null, [createTextVNode("a path in your home folder, such as "), createVNode("code", null, "/Users/<name>/notes")]),
								createVNode("td", null, [createTextVNode("write "), createVNode("code", null, "~/notes")])
							]),
							createVNode("tr", null, [
								createVNode("td", null, [createVNode(_component_ErrorRef, { id: "chart.privacy-email" })]),
								createVNode("td", null, "an e-mail address"),
								createVNode("td", null, [createTextVNode("remove it, or use "), createVNode("code", null, "you@example.com")])
							]),
							createVNode("tr", null, [
								createVNode("td", null, [createVNode(_component_ErrorRef, { id: "chart.privacy-keyword" })]),
								createVNode("td", null, "a word of your private keyword list"),
								createVNode("td", null, "remove what is personal")
							])
						])]),
						createVNode("p", null, [
							createTextVNode("Each problem names the file and the field, never the text it found. When nothing is left, the first line of the output starts with "),
							createVNode("code", null, "ok"),
							createTextVNode(".")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Package it for a public repository",
					id: "package"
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, " package"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " my-agent"),
								createVNode("span", { style: { "color": "#79B8FF" } }, " --public")
							])])])
						])]),
						createVNode("p", null, [
							createTextVNode("The command lints the chart, writes "),
							createVNode("code", null, "my-agent.alta.tar"),
							createTextVNode(" and prints the archive's sha256 and the tree digest, the "),
							createVNode("code", null, "source.sha256"),
							createTextVNode(" a published chart pins.")
						]),
						createVNode("p", null, [
							createTextVNode("On a personal chart, "),
							createVNode("code", null, "--public"),
							createTextVNode(" writes nothing, prints "),
							createVNode("code", null, "not packaged: this chart is personal"),
							createTextVNode(" with what to change, and exits with code 1. Without "),
							createVNode("code", null, "--public"),
							createTextVNode(", "),
							createVNode("code", null, "alta package"),
							createTextVNode(" packages any chart, for your own use.")
						])
					]),
					_: 1
				})
			];
		}),
		_: 1
	}, _parent));
	_push(`<p>Then publish it as any chart: <a href="/marketplace/publish">Publish a chart</a>.</p>`);
	_push(ssrRenderComponent(_component_NextSteps, { items: [
		{
			title: "Publish a chart",
			text: "Pin a commit and list it in a repository.",
			link: "/marketplace/publish",
			kind: "guide"
		},
		{
			title: "Trust",
			text: "What a chart may hold, and what it never does.",
			link: "/charts/concepts/trust",
			kind: "concept"
		},
		{
			title: "alta package",
			text: "Its options and its output.",
			link: "/reference/cli/package",
			kind: "reference"
		}
	] }, null, _parent));
	_push(`</div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("charts/guides/share.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var share_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, share_default as default };
