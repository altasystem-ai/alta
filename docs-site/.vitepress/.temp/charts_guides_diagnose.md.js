import { createTextVNode, createVNode, resolveComponent, useSSRContext, withCtx } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/charts/guides/diagnose.md
var __pageData = JSON.parse("{\"title\":\"Find out why a chart does not work\",\"description\":\"Go from \\\"it does not work\\\" to the cause: read the release, the object that differs and its reason, then run the step again or go back a version.\",\"frontmatter\":{\"title\":\"Find out why a chart does not work\",\"type\":\"guide\",\"description\":\"Go from \\\"it does not work\\\" to the cause: read the release, the object that differs and its reason, then run the step again or go back a version.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/charts/guides/diagnose.md\"}]]},\"headers\":[],\"relativePath\":\"charts/guides/diagnose.md\",\"filePath\":\"charts/guides/diagnose.md\"}");
var _sfc_main = { name: "charts/guides/diagnose.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_Prereqs = resolveComponent("Prereqs");
	const _component_Steps = resolveComponent("Steps");
	const _component_Step = resolveComponent("Step");
	const _component_NextSteps = resolveComponent("NextSteps");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="find-out-why-a-chart-does-not-work" tabindex="-1">Find out why a chart does not work <a class="header-anchor" href="#find-out-why-a-chart-does-not-work" aria-label="Permalink to “Find out why a chart does not work”">​</a></h1><p>By the end of this page, you know which part of an installed chart is wrong, why, and which command puts it right. Everything here reads the machine; only the commands of the last step change it.</p>`);
	_push(ssrRenderComponent(_component_Prereqs, { time: "5 minutes" }, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<ul${_scopeId}><li${_scopeId}>A chart installed on a machine where Alta OS runs (<a href="/start/first-install"${_scopeId}>Install a chart on a Mac</a>). The examples use <code${_scopeId}>morning-brief</code>.</li><li${_scopeId}>A chart that does not install at all: start with <a href="/start/first-install#if-something-fails"${_scopeId}>If something fails</a>.</li></ul>`);
			else return [createVNode("ul", null, [createVNode("li", null, [
				createTextVNode("A chart installed on a machine where Alta OS runs ("),
				createVNode("a", { href: "/start/first-install" }, "Install a chart on a Mac"),
				createTextVNode("). The examples use "),
				createVNode("code", null, "morning-brief"),
				createTextVNode(".")
			]), createVNode("li", null, [
				createTextVNode("A chart that does not install at all: start with "),
				createVNode("a", { href: "/start/first-install#if-something-fails" }, "If something fails"),
				createTextVNode(".")
			])])];
		}),
		_: 1
	}, _parent));
	_push(ssrRenderComponent(_component_Steps, null, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) {
				_push(ssrRenderComponent(_component_Step, {
					title: "Look at the whole machine",
					id: "machine"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> status</span></span></code></pre></div></div><p${_scopeId}>The first line says when the machine was last read. Then each chart has two words, and they answer two questions:</p><table tabindex="0"${_scopeId}><thead${_scopeId}><tr${_scopeId}><th${_scopeId}><code${_scopeId}>SYNC</code>: is it as installed?</th><th${_scopeId}><code${_scopeId}>HEALTH</code>: does it work?</th><th${_scopeId}>Where to look</th></tr></thead><tbody${_scopeId}><tr${_scopeId}><td${_scopeId}><code${_scopeId}>As wanted</code></td><td${_scopeId}><code${_scopeId}>Works</code></td><td${_scopeId}>nothing to do</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>As wanted</code></td><td${_scopeId}><code${_scopeId}>Broken</code></td><td${_scopeId}>something it depends on: a sign-in, a service, a model</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>Not as wanted</code></td><td${_scopeId}><code${_scopeId}>Missing</code></td><td${_scopeId}>a part did not install, or was removed by hand</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>Not checked yet</code></td><td${_scopeId}><code${_scopeId}>Unknown</code></td><td${_scopeId}>wait: the guard reads the machine every 5 minutes</td></tr></tbody></table>`);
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
								}, [createVNode("code", null, [createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#B392F0" } }, "alta"), createVNode("span", { style: { "color": "#9ECBFF" } }, " status")])])])
							])]),
							createVNode("p", null, "The first line says when the machine was last read. Then each chart has two words, and they answer two questions:"),
							createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [
								createVNode("th", null, [createVNode("code", null, "SYNC"), createTextVNode(": is it as installed?")]),
								createVNode("th", null, [createVNode("code", null, "HEALTH"), createTextVNode(": does it work?")]),
								createVNode("th", null, "Where to look")
							])]), createVNode("tbody", null, [
								createVNode("tr", null, [
									createVNode("td", null, [createVNode("code", null, "As wanted")]),
									createVNode("td", null, [createVNode("code", null, "Works")]),
									createVNode("td", null, "nothing to do")
								]),
								createVNode("tr", null, [
									createVNode("td", null, [createVNode("code", null, "As wanted")]),
									createVNode("td", null, [createVNode("code", null, "Broken")]),
									createVNode("td", null, "something it depends on: a sign-in, a service, a model")
								]),
								createVNode("tr", null, [
									createVNode("td", null, [createVNode("code", null, "Not as wanted")]),
									createVNode("td", null, [createVNode("code", null, "Missing")]),
									createVNode("td", null, "a part did not install, or was removed by hand")
								]),
								createVNode("tr", null, [
									createVNode("td", null, [createVNode("code", null, "Not checked yet")]),
									createVNode("td", null, [createVNode("code", null, "Unknown")]),
									createVNode("td", null, "wait: the guard reads the machine every 5 minutes")
								])
							])])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Find the object that differs",
					id: "object"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> status</span><span style="color:#9ECBFF;"${_scopeId}> morning-brief</span></span></code></pre></div></div><p${_scopeId}>One line per object: the agent, its skills, its automations, its connections, its proofs. Read the lines whose health is not <code${_scopeId}>Works</code>. The last column, <code${_scopeId}>WHAT DIFFERS</code>, says what was wanted and what was seen, such as <code${_scopeId}>wanted on, seen off</code>.</p><p${_scopeId}>A connection that is <code${_scopeId}>Broken</code> explains the rest: an agent whose AI is signed out has nothing wrong of its own.</p>`);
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, " status"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief")
								])])])
							])]),
							createVNode("p", null, [
								createTextVNode("One line per object: the agent, its skills, its automations, its connections, its proofs. Read the lines whose health is not "),
								createVNode("code", null, "Works"),
								createTextVNode(". The last column, "),
								createVNode("code", null, "WHAT DIFFERS"),
								createTextVNode(", says what was wanted and what was seen, such as "),
								createVNode("code", null, "wanted on, seen off"),
								createTextVNode(".")
							]),
							createVNode("p", null, [
								createTextVNode("A connection that is "),
								createVNode("code", null, "Broken"),
								createTextVNode(" explains the rest: an agent whose AI is signed out has nothing wrong of its own.")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Read what is left to do",
					id: "todo"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> status</span><span style="color:#9ECBFF;"${_scopeId}> morning-brief</span><span style="color:#79B8FF;"${_scopeId}> --todo</span></span></code></pre></div></div><p${_scopeId}>Each line is one step to do again, with its reason. The words in parentheses say why the machine did not do it by itself: a person must act, or it costs money. In the app, the same list is on <strong${_scopeId}>System</strong>, page <strong${_scopeId}>Overview</strong>, and <strong${_scopeId}>Resume</strong> opens the step.</p><p${_scopeId}>The reasons are a closed list, in <a href="/charts/concepts/conditions"${_scopeId}>Conditions</a>.</p>`);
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, " status"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief"),
									createVNode("span", { style: { "color": "#79B8FF" } }, " --todo")
								])])])
							])]),
							createVNode("p", null, [
								createTextVNode("Each line is one step to do again, with its reason. The words in parentheses say why the machine did not do it by itself: a person must act, or it costs money. In the app, the same list is on "),
								createVNode("strong", null, "System"),
								createTextVNode(", page "),
								createVNode("strong", null, "Overview"),
								createTextVNode(", and "),
								createVNode("strong", null, "Resume"),
								createTextVNode(" opens the step.")
							]),
							createVNode("p", null, [
								createTextVNode("The reasons are a closed list, in "),
								createVNode("a", { href: "/charts/concepts/conditions" }, "Conditions"),
								createTextVNode(".")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "See what the machine tried",
					id: "repairs"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<div class="alta-code is-terminal" data-lines="2"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> repairs</span><span style="color:#9ECBFF;"${_scopeId}> log</span></span>
<span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> repairs</span><span style="color:#9ECBFF;"${_scopeId}> policy</span></span></code></pre></div></div><p${_scopeId}>The first command lists the repairs that ran and how each ended. The second says whether a safe repair runs by itself on this machine. A repair that failed several times stops, and becomes a line of <code${_scopeId}>--todo</code>.</p>`);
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, " repairs"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " log")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#B392F0" } }, "alta"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " repairs"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " policy")
								])
							])])
						])]), createVNode("p", null, [
							createTextVNode("The first command lists the repairs that ran and how each ended. The second says whether a safe repair runs by itself on this machine. A repair that failed several times stops, and becomes a line of "),
							createVNode("code", null, "--todo"),
							createTextVNode(".")
						])];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Put it right",
					id: "fix"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<table tabindex="0"${_scopeId}><thead${_scopeId}><tr${_scopeId}><th${_scopeId}>What you found</th><th${_scopeId}>What to run</th></tr></thead><tbody${_scopeId}><tr${_scopeId}><td${_scopeId}>A sign-in or a connection to renew</td><td${_scopeId}><strong${_scopeId}>Resume</strong> in the app: a secret is typed there, never in a command</td></tr><tr${_scopeId}><td${_scopeId}>A part that did not install, or was removed by hand</td><td${_scopeId}><code${_scopeId}>alta upgrade morning-brief --yes</code>: it runs the steps again and keeps those already there</td></tr><tr${_scopeId}><td${_scopeId}>It worked before the last version</td><td${_scopeId}><code${_scopeId}>alta status --history morning-brief</code>, then <code${_scopeId}>alta rollback morning-brief --yes</code></td></tr><tr${_scopeId}><td${_scopeId}>The chart itself is wrong</td><td${_scopeId}>fix the folder, raise <code${_scopeId}>version</code>, <code${_scopeId}>alta lint morning-brief</code>, then <code${_scopeId}>alta upgrade ./morning-brief --yes</code></td></tr><tr${_scopeId}><td${_scopeId}>Repairs are paused</td><td${_scopeId}><code${_scopeId}>alta repairs resume</code></td></tr></tbody></table><p${_scopeId}>Then run <code${_scopeId}>alta status morning-brief</code> again.</p>`);
						else return [createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [createVNode("th", null, "What you found"), createVNode("th", null, "What to run")])]), createVNode("tbody", null, [
							createVNode("tr", null, [createVNode("td", null, "A sign-in or a connection to renew"), createVNode("td", null, [createVNode("strong", null, "Resume"), createTextVNode(" in the app: a secret is typed there, never in a command")])]),
							createVNode("tr", null, [createVNode("td", null, "A part that did not install, or was removed by hand"), createVNode("td", null, [createVNode("code", null, "alta upgrade morning-brief --yes"), createTextVNode(": it runs the steps again and keeps those already there")])]),
							createVNode("tr", null, [createVNode("td", null, "It worked before the last version"), createVNode("td", null, [
								createVNode("code", null, "alta status --history morning-brief"),
								createTextVNode(", then "),
								createVNode("code", null, "alta rollback morning-brief --yes")
							])]),
							createVNode("tr", null, [createVNode("td", null, "The chart itself is wrong"), createVNode("td", null, [
								createTextVNode("fix the folder, raise "),
								createVNode("code", null, "version"),
								createTextVNode(", "),
								createVNode("code", null, "alta lint morning-brief"),
								createTextVNode(", then "),
								createVNode("code", null, "alta upgrade ./morning-brief --yes")
							])]),
							createVNode("tr", null, [createVNode("td", null, "Repairs are paused"), createVNode("td", null, [createVNode("code", null, "alta repairs resume")])])
						])]), createVNode("p", null, [
							createTextVNode("Then run "),
							createVNode("code", null, "alta status morning-brief"),
							createTextVNode(" again.")
						])];
					}),
					_: 1
				}, _parent, _scopeId));
			} else return [
				createVNode(_component_Step, {
					title: "Look at the whole machine",
					id: "machine"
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
							}, [createVNode("code", null, [createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#B392F0" } }, "alta"), createVNode("span", { style: { "color": "#9ECBFF" } }, " status")])])])
						])]),
						createVNode("p", null, "The first line says when the machine was last read. Then each chart has two words, and they answer two questions:"),
						createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [
							createVNode("th", null, [createVNode("code", null, "SYNC"), createTextVNode(": is it as installed?")]),
							createVNode("th", null, [createVNode("code", null, "HEALTH"), createTextVNode(": does it work?")]),
							createVNode("th", null, "Where to look")
						])]), createVNode("tbody", null, [
							createVNode("tr", null, [
								createVNode("td", null, [createVNode("code", null, "As wanted")]),
								createVNode("td", null, [createVNode("code", null, "Works")]),
								createVNode("td", null, "nothing to do")
							]),
							createVNode("tr", null, [
								createVNode("td", null, [createVNode("code", null, "As wanted")]),
								createVNode("td", null, [createVNode("code", null, "Broken")]),
								createVNode("td", null, "something it depends on: a sign-in, a service, a model")
							]),
							createVNode("tr", null, [
								createVNode("td", null, [createVNode("code", null, "Not as wanted")]),
								createVNode("td", null, [createVNode("code", null, "Missing")]),
								createVNode("td", null, "a part did not install, or was removed by hand")
							]),
							createVNode("tr", null, [
								createVNode("td", null, [createVNode("code", null, "Not checked yet")]),
								createVNode("td", null, [createVNode("code", null, "Unknown")]),
								createVNode("td", null, "wait: the guard reads the machine every 5 minutes")
							])
						])])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Find the object that differs",
					id: "object"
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, " status"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief")
							])])])
						])]),
						createVNode("p", null, [
							createTextVNode("One line per object: the agent, its skills, its automations, its connections, its proofs. Read the lines whose health is not "),
							createVNode("code", null, "Works"),
							createTextVNode(". The last column, "),
							createVNode("code", null, "WHAT DIFFERS"),
							createTextVNode(", says what was wanted and what was seen, such as "),
							createVNode("code", null, "wanted on, seen off"),
							createTextVNode(".")
						]),
						createVNode("p", null, [
							createTextVNode("A connection that is "),
							createVNode("code", null, "Broken"),
							createTextVNode(" explains the rest: an agent whose AI is signed out has nothing wrong of its own.")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Read what is left to do",
					id: "todo"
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, " status"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief"),
								createVNode("span", { style: { "color": "#79B8FF" } }, " --todo")
							])])])
						])]),
						createVNode("p", null, [
							createTextVNode("Each line is one step to do again, with its reason. The words in parentheses say why the machine did not do it by itself: a person must act, or it costs money. In the app, the same list is on "),
							createVNode("strong", null, "System"),
							createTextVNode(", page "),
							createVNode("strong", null, "Overview"),
							createTextVNode(", and "),
							createVNode("strong", null, "Resume"),
							createTextVNode(" opens the step.")
						]),
						createVNode("p", null, [
							createTextVNode("The reasons are a closed list, in "),
							createVNode("a", { href: "/charts/concepts/conditions" }, "Conditions"),
							createTextVNode(".")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "See what the machine tried",
					id: "repairs"
				}, {
					default: withCtx(() => [createVNode("div", {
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, " repairs"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " log")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#B392F0" } }, "alta"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " repairs"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " policy")
							])
						])])
					])]), createVNode("p", null, [
						createTextVNode("The first command lists the repairs that ran and how each ended. The second says whether a safe repair runs by itself on this machine. A repair that failed several times stops, and becomes a line of "),
						createVNode("code", null, "--todo"),
						createTextVNode(".")
					])]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Put it right",
					id: "fix"
				}, {
					default: withCtx(() => [createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [createVNode("th", null, "What you found"), createVNode("th", null, "What to run")])]), createVNode("tbody", null, [
						createVNode("tr", null, [createVNode("td", null, "A sign-in or a connection to renew"), createVNode("td", null, [createVNode("strong", null, "Resume"), createTextVNode(" in the app: a secret is typed there, never in a command")])]),
						createVNode("tr", null, [createVNode("td", null, "A part that did not install, or was removed by hand"), createVNode("td", null, [createVNode("code", null, "alta upgrade morning-brief --yes"), createTextVNode(": it runs the steps again and keeps those already there")])]),
						createVNode("tr", null, [createVNode("td", null, "It worked before the last version"), createVNode("td", null, [
							createVNode("code", null, "alta status --history morning-brief"),
							createTextVNode(", then "),
							createVNode("code", null, "alta rollback morning-brief --yes")
						])]),
						createVNode("tr", null, [createVNode("td", null, "The chart itself is wrong"), createVNode("td", null, [
							createTextVNode("fix the folder, raise "),
							createVNode("code", null, "version"),
							createTextVNode(", "),
							createVNode("code", null, "alta lint morning-brief"),
							createTextVNode(", then "),
							createVNode("code", null, "alta upgrade ./morning-brief --yes")
						])]),
						createVNode("tr", null, [createVNode("td", null, "Repairs are paused"), createVNode("td", null, [createVNode("code", null, "alta repairs resume")])])
					])]), createVNode("p", null, [
						createTextVNode("Then run "),
						createVNode("code", null, "alta status morning-brief"),
						createTextVNode(" again.")
					])]),
					_: 1
				})
			];
		}),
		_: 1
	}, _parent));
	_push(`<h2 id="report" tabindex="-1">Ask for help with the right facts <a class="header-anchor" href="#report" aria-label="Permalink to “Ask for help with the right facts”">​</a></h2><p><code>alta status --json</code> prints the machine&#39;s whole state document, without any secret. It names your agents, your charts and your accounts: read it before you send it to anyone. A problem of the engine goes to an <a href="https://github.com/altasystem-ai/alta/issues/new?template=bug.yml" target="_blank" rel="noreferrer">issue</a>, a problem of a chart from the store to <a href="/marketplace/report">its author</a>.</p>`);
	_push(ssrRenderComponent(_component_NextSteps, { items: [
		{
			title: "Declare repairs",
			text: "So that the machine puts it right by itself next time.",
			link: "/charts/guides/repairs",
			kind: "guide"
		},
		{
			title: "Conditions",
			text: "The ten states and every reason behind them.",
			link: "/charts/concepts/conditions",
			kind: "concept"
		},
		{
			title: "Troubleshooting",
			text: "By symptom, and by the message of alta lint.",
			link: "/troubleshooting",
			kind: "reference"
		}
	] }, null, _parent));
	_push(`</div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("charts/guides/diagnose.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var diagnose_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, diagnose_default as default };
