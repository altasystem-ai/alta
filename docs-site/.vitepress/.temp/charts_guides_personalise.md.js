import { createTextVNode, createVNode, resolveComponent, useSSRContext, withCtx } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/charts/guides/personalise.md
var __pageData = JSON.parse("{\"title\":\"Personalise a chart\",\"description\":\"Let an agent ask the owner what they want from your chart, in a conversation that opens once it is installed, and have your automations follow the answer.\",\"frontmatter\":{\"title\":\"Personalise a chart\",\"type\":\"guide\",\"description\":\"Let an agent ask the owner what they want from your chart, in a conversation that opens once it is installed, and have your automations follow the answer.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/charts/guides/personalise.md\"}]]},\"headers\":[],\"relativePath\":\"charts/guides/personalise.md\",\"filePath\":\"charts/guides/personalise.md\"}");
var _sfc_main = { name: "charts/guides/personalise.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_Prereqs = resolveComponent("Prereqs");
	const _component_Steps = resolveComponent("Steps");
	const _component_Step = resolveComponent("Step");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="personalise-a-chart" tabindex="-1">Personalise a chart <a class="header-anchor" href="#personalise-a-chart" aria-label="Permalink to “Personalise a chart”">​</a></h1><p>By the end of this page, your chart opens a conversation once it is installed: an agent asks the owner what they want from it, keeps the answer, and every automation of the chart follows it.</p><p>A chart is set up at two moments. <strong>Before the install</strong>, a form asks the few things that must be fixed: what to connect (<code>needs</code>), at what time (<code>values</code>). <strong>After it</strong>, an agent asks about the work itself: what a brief talks about, what it leaves out, its tone. Those questions are easier to answer in a conversation, once there is something to try.</p>`);
	_push(ssrRenderComponent(_component_Prereqs, { time: "10 minutes" }, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<ul${_scopeId}><li${_scopeId}>The <code${_scopeId}>alta</code> command: <a href="/start/install"${_scopeId}>Install the CLI</a>.</li><li${_scopeId}>A chart with an automation: <a href="/charts/guides/automations"${_scopeId}>Automations</a>. Here it is <code${_scopeId}>reading-digest</code>.</li></ul>`);
			else return [createVNode("ul", null, [createVNode("li", null, [
				createTextVNode("The "),
				createVNode("code", null, "alta"),
				createTextVNode(" command: "),
				createVNode("a", { href: "/start/install" }, "Install the CLI"),
				createTextVNode(".")
			]), createVNode("li", null, [
				createTextVNode("A chart with an automation: "),
				createVNode("a", { href: "/charts/guides/automations" }, "Automations"),
				createTextVNode(". Here it is "),
				createVNode("code", null, "reading-digest"),
				createTextVNode(".")
			])])];
		}),
		_: 1
	}, _parent));
	_push(ssrRenderComponent(_component_Steps, null, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) {
				_push(ssrRenderComponent(_component_Step, {
					title: "Write what the agent should learn",
					id: "about"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>Create a text file in the chart. It is written for the agent, in English, 4,000 characters at most, and says three things: what the chart does by default, what to learn from the owner, what to offer to try.</p><div class="alta-code is-file" data-lines="10"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>personalize/about.md</span></div><div class="language-md" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>md</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>By default, this chart sends a digest every evening at 18:00: up to six things worth reading on the web, one</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>sentence each, and the idea of the day, as a message in the owner&#39;s language.</span></span>
<span class="line"${_scopeId}></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>What to learn from the owner:</span></span>
<span class="line"${_scopeId}></span>
<span class="line"${_scopeId}><span style="color:#FFAB70;"${_scopeId}>-</span><span style="color:#E1E4E8;"${_scopeId}> What they want to read about, and what they never want to see.</span></span>
<span class="line"${_scopeId}><span style="color:#FFAB70;"${_scopeId}>-</span><span style="color:#E1E4E8;"${_scopeId}> How long it should be, and the tone.</span></span>
<span class="line"${_scopeId}><span style="color:#FFAB70;"${_scopeId}>-</span><span style="color:#E1E4E8;"${_scopeId}> Whether they want it as a page to print too, or something else in it: a quote, a word to learn, the price of something.</span></span>
<span class="line"${_scopeId}></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>What to offer: make a first digest here, now, and correct it from what they say.</span></span></code></pre></div></div><p class="example-source"${_scopeId}><a href="https://github.com/altasystem-ai/alta/blob/main/examples/chart-module/reading-digest/personalize/about.md"${_scopeId}>examples/chart-module/reading-digest/personalize/about.md</a></p><p${_scopeId}>It is no list of questions to read out: the agent asks two or three of them in its own words, and skips what it already knows.</p>`);
						else return [
							createVNode("p", null, "Create a text file in the chart. It is written for the agent, in English, 4,000 characters at most, and says three things: what the chart does by default, what to learn from the owner, what to offer to try."),
							createVNode("div", {
								class: "alta-code is-file",
								"data-lines": "10"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "personalize/about.md")]), createVNode("div", {
								class: "language-md",
								dir: "ltr"
							}, [
								createVNode("button", {
									title: "Copy code",
									"data-copied": "Copied",
									class: "copy"
								}),
								createVNode("span", { class: "lang" }, "md"),
								createVNode("pre", {
									class: "shiki github-dark",
									style: {
										"background-color": "#24292e",
										"color": "#e1e4e8"
									},
									tabindex: "0",
									dir: "ltr"
								}, [createVNode("code", null, [
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "By default, this chart sends a digest every evening at 18:00: up to six things worth reading on the web, one")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "sentence each, and the idea of the day, as a message in the owner's language.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "What to learn from the owner:")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#FFAB70" } }, "-"), createVNode("span", { style: { "color": "#E1E4E8" } }, " What they want to read about, and what they never want to see.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#FFAB70" } }, "-"), createVNode("span", { style: { "color": "#E1E4E8" } }, " How long it should be, and the tone.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#FFAB70" } }, "-"), createVNode("span", { style: { "color": "#E1E4E8" } }, " Whether they want it as a page to print too, or something else in it: a quote, a word to learn, the price of something.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "What to offer: make a first digest here, now, and correct it from what they say.")])
								])])
							])]),
							createVNode("p", { class: "example-source" }, [createVNode("a", { href: "https://github.com/altasystem-ai/alta/blob/main/examples/chart-module/reading-digest/personalize/about.md" }, "examples/chart-module/reading-digest/personalize/about.md")]),
							createVNode("p", null, "It is no list of questions to read out: the agent asks two or three of them in its own words, and skips what it already knows.")
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Name the file in the chart",
					id: "declare"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<div class="alta-code is-file" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>chart.json: personalize</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>{ </span><span style="color:#79B8FF;"${_scopeId}>&quot;about&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;personalize/about.md&quot;</span><span style="color:#E1E4E8;"${_scopeId}> }</span></span></code></pre></div></div><p class="example-source"${_scopeId}><a href="https://github.com/altasystem-ai/alta/blob/main/examples/chart-module/reading-digest/chart.json"${_scopeId}>examples/chart-module/reading-digest/chart.json#/personalize</a></p><p${_scopeId}>The machine&#39;s main agent holds the conversation. To give it to an agent of the chart, add <code${_scopeId}>&quot;agent&quot;: &quot;&lt;its id&gt;&quot;</code>; its tools must allow <code${_scopeId}>fs.read</code>, <code${_scopeId}>fs.write</code> and <code${_scopeId}>shell.run</code>.</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> lint</span><span style="color:#9ECBFF;"${_scopeId}> reading-digest</span></span></code></pre></div></div>`);
						else return [
							createVNode("div", {
								class: "alta-code is-file",
								"data-lines": "1"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json: personalize")]), createVNode("div", {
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
									createVNode("span", { style: { "color": "#E1E4E8" } }, "{ "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"about\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"personalize/about.md\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " }")
								])])])
							])]),
							createVNode("p", { class: "example-source" }, [createVNode("a", { href: "https://github.com/altasystem-ai/alta/blob/main/examples/chart-module/reading-digest/chart.json" }, "examples/chart-module/reading-digest/chart.json#/personalize")]),
							createVNode("p", null, [
								createTextVNode("The machine's main agent holds the conversation. To give it to an agent of the chart, add "),
								createVNode("code", null, "\"agent\": \"<its id>\""),
								createTextVNode("; its tools must allow "),
								createVNode("code", null, "fs.read"),
								createTextVNode(", "),
								createVNode("code", null, "fs.write"),
								createTextVNode(" and "),
								createVNode("code", null, "shell.run"),
								createTextVNode(".")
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, " reading-digest")
								])])])
							])])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Leave out the values the conversation replaces",
					id: "one-source"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>What the owner says is kept in one file, the chart&#39;s <strong${_scopeId}>preferences</strong>: <code${_scopeId}>~/.local/share/alta/preferences/reading-digest.md</code>. The agent writes a draft, and Alta checks it before it keeps it: the agent only knows it is kept when Alta answers <code${_scopeId}>SAVED</code>. Each automation of the chart is told to follow that file first, so its message needs no change. Remove any value that asks the same thing: two sources end up saying two things.</p><p${_scopeId}>A chart that makes a page, a message or a speech declares its sections too, so that the owner can add, remove and move them: <a href="/charts/guides/output"${_scopeId}>What a chart makes</a>.</p>`);
						else return [createVNode("p", null, [
							createTextVNode("What the owner says is kept in one file, the chart's "),
							createVNode("strong", null, "preferences"),
							createTextVNode(": "),
							createVNode("code", null, "~/.local/share/alta/preferences/reading-digest.md"),
							createTextVNode(". The agent writes a draft, and Alta checks it before it keeps it: the agent only knows it is kept when Alta answers "),
							createVNode("code", null, "SAVED"),
							createTextVNode(". Each automation of the chart is told to follow that file first, so its message needs no change. Remove any value that asks the same thing: two sources end up saying two things.")
						]), createVNode("p", null, [
							createTextVNode("A chart that makes a page, a message or a speech declares its sections too, so that the owner can add, remove and move them: "),
							createVNode("a", { href: "/charts/guides/output" }, "What a chart makes"),
							createTextVNode(".")
						])];
					}),
					_: 1
				}, _parent, _scopeId));
			} else return [
				createVNode(_component_Step, {
					title: "Write what the agent should learn",
					id: "about"
				}, {
					default: withCtx(() => [
						createVNode("p", null, "Create a text file in the chart. It is written for the agent, in English, 4,000 characters at most, and says three things: what the chart does by default, what to learn from the owner, what to offer to try."),
						createVNode("div", {
							class: "alta-code is-file",
							"data-lines": "10"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "personalize/about.md")]), createVNode("div", {
							class: "language-md",
							dir: "ltr"
						}, [
							createVNode("button", {
								title: "Copy code",
								"data-copied": "Copied",
								class: "copy"
							}),
							createVNode("span", { class: "lang" }, "md"),
							createVNode("pre", {
								class: "shiki github-dark",
								style: {
									"background-color": "#24292e",
									"color": "#e1e4e8"
								},
								tabindex: "0",
								dir: "ltr"
							}, [createVNode("code", null, [
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "By default, this chart sends a digest every evening at 18:00: up to six things worth reading on the web, one")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "sentence each, and the idea of the day, as a message in the owner's language.")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "What to learn from the owner:")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#FFAB70" } }, "-"), createVNode("span", { style: { "color": "#E1E4E8" } }, " What they want to read about, and what they never want to see.")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#FFAB70" } }, "-"), createVNode("span", { style: { "color": "#E1E4E8" } }, " How long it should be, and the tone.")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#FFAB70" } }, "-"), createVNode("span", { style: { "color": "#E1E4E8" } }, " Whether they want it as a page to print too, or something else in it: a quote, a word to learn, the price of something.")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "What to offer: make a first digest here, now, and correct it from what they say.")])
							])])
						])]),
						createVNode("p", { class: "example-source" }, [createVNode("a", { href: "https://github.com/altasystem-ai/alta/blob/main/examples/chart-module/reading-digest/personalize/about.md" }, "examples/chart-module/reading-digest/personalize/about.md")]),
						createVNode("p", null, "It is no list of questions to read out: the agent asks two or three of them in its own words, and skips what it already knows.")
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Name the file in the chart",
					id: "declare"
				}, {
					default: withCtx(() => [
						createVNode("div", {
							class: "alta-code is-file",
							"data-lines": "1"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json: personalize")]), createVNode("div", {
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
								createVNode("span", { style: { "color": "#E1E4E8" } }, "{ "),
								createVNode("span", { style: { "color": "#79B8FF" } }, "\"about\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"personalize/about.md\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, " }")
							])])])
						])]),
						createVNode("p", { class: "example-source" }, [createVNode("a", { href: "https://github.com/altasystem-ai/alta/blob/main/examples/chart-module/reading-digest/chart.json" }, "examples/chart-module/reading-digest/chart.json#/personalize")]),
						createVNode("p", null, [
							createTextVNode("The machine's main agent holds the conversation. To give it to an agent of the chart, add "),
							createVNode("code", null, "\"agent\": \"<its id>\""),
							createTextVNode("; its tools must allow "),
							createVNode("code", null, "fs.read"),
							createTextVNode(", "),
							createVNode("code", null, "fs.write"),
							createTextVNode(" and "),
							createVNode("code", null, "shell.run"),
							createTextVNode(".")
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, " reading-digest")
							])])])
						])])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Leave out the values the conversation replaces",
					id: "one-source"
				}, {
					default: withCtx(() => [createVNode("p", null, [
						createTextVNode("What the owner says is kept in one file, the chart's "),
						createVNode("strong", null, "preferences"),
						createTextVNode(": "),
						createVNode("code", null, "~/.local/share/alta/preferences/reading-digest.md"),
						createTextVNode(". The agent writes a draft, and Alta checks it before it keeps it: the agent only knows it is kept when Alta answers "),
						createVNode("code", null, "SAVED"),
						createTextVNode(". Each automation of the chart is told to follow that file first, so its message needs no change. Remove any value that asks the same thing: two sources end up saying two things.")
					]), createVNode("p", null, [
						createTextVNode("A chart that makes a page, a message or a speech declares its sections too, so that the owner can add, remove and move them: "),
						createVNode("a", { href: "/charts/guides/output" }, "What a chart makes"),
						createTextVNode(".")
					])]),
					_: 1
				})
			];
		}),
		_: 1
	}, _parent));
	_push(`<h2 id="what-the-owner-sees" tabindex="-1">What the owner sees <a class="header-anchor" href="#what-the-owner-sees" aria-label="Permalink to “What the owner sees”">​</a></h2><ul><li>The conversation opens as soon as the chart is installed, once. Without an answer, the chart works with its defaults.</li><li>The chart&#39;s page shows what it makes and what is asked of it, to change by hand or by talking about it again, and a way back to the defaults.</li><li>On a runtime without conversations, none opens. The defaults, the file and the page work the same.</li></ul><p>Every rule: <a href="/reference/advanced/specs/alta-chart-0.1#_9a-personalisation">Personalisation</a> in the standard.</p></div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("charts/guides/personalise.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var personalise_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, personalise_default as default };
