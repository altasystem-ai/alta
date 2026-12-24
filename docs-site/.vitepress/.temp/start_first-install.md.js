import { createTextVNode, createVNode, resolveComponent, useSSRContext, withCtx } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/start/first-install.md
var __pageData = JSON.parse("{\"title\":\"Install a chart on a Mac\",\"description\":\"Install Alta OS, read the plan of the chart from the Quickstart, install it, check that it works, then upgrade, roll back and uninstall it.\",\"frontmatter\":{\"title\":\"Install a chart on a Mac\",\"type\":\"tutorial\",\"description\":\"Install Alta OS, read the plan of the chart from the Quickstart, install it, check that it works, then upgrade, roll back and uninstall it.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/start/first-install.md\"}]]},\"headers\":[],\"relativePath\":\"start/first-install.md\",\"filePath\":\"start/first-install.md\"}");
var _sfc_main = { name: "start/first-install.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_Prereqs = resolveComponent("Prereqs");
	const _component_Steps = resolveComponent("Steps");
	const _component_Step = resolveComponent("Step");
	const _component_NextSteps = resolveComponent("NextSteps");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="install-a-chart-on-a-mac" tabindex="-1">Install a chart on a Mac <a class="header-anchor" href="#install-a-chart-on-a-mac" aria-label="Permalink to “Install a chart on a Mac”">​</a></h1><p>By the end of this page, the chart of the <a href="/start/quickstart">Quickstart</a> runs as an agent on your Mac, and <code>alta status</code> shows that it works.</p>`);
	_push(ssrRenderComponent(_component_Prereqs, { time: "10 minutes, plus the Setup of Alta OS" }, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<ul${_scopeId}><li${_scopeId}>A Mac with Apple silicon, macOS 13 or later.</li><li${_scopeId}>The folder <code${_scopeId}>morning-brief/</code> and the <code${_scopeId}>alta</code> command, both from the <a href="/start/quickstart"${_scopeId}>Quickstart</a>.</li></ul>`);
			else return [createVNode("ul", null, [createVNode("li", null, "A Mac with Apple silicon, macOS 13 or later."), createVNode("li", null, [
				createTextVNode("The folder "),
				createVNode("code", null, "morning-brief/"),
				createTextVNode(" and the "),
				createVNode("code", null, "alta"),
				createTextVNode(" command, both from the "),
				createVNode("a", { href: "/start/quickstart" }, "Quickstart"),
				createTextVNode(".")
			])])];
		}),
		_: 1
	}, _parent));
	_push(ssrRenderComponent(_component_Steps, null, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) {
				_push(ssrRenderComponent(_component_Step, {
					title: "Install Alta OS",
					id: "install-alta-os"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>Download the app from the <a href="https://github.com/altasystem-ai/alta/releases/tag/v0.2.24" target="_blank" rel="noreferrer"${_scopeId}>Alta OS 0.2.24 release</a>, drag it to Applications and open it.</p><p${_scopeId}>The app opens on its <strong${_scopeId}>Setup</strong> page. <strong${_scopeId}>Start</strong> begins it: answer its questions and let the install finish. The app gives its own estimate for the whole install: 20 minutes to 1 hour. The agent opens before the end, as soon as it answers, and the rest goes on behind.</p><p${_scopeId}>Keep the app open: <code${_scopeId}>alta</code> installs charts through it. To check that <code${_scopeId}>alta</code> finds it:</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> status</span></span></code></pre></div></div><p${_scopeId}>The first line says when the machine was last read; below it, the charts the Setup installed. If <code${_scopeId}>alta</code> says <code${_scopeId}>no server of this machine is running</code>, open the app. Details: <a href="/start/alta-os"${_scopeId}>Install Alta OS</a>.</p>`);
						else return [
							createVNode("p", null, [
								createTextVNode("Download the app from the "),
								createVNode("a", {
									href: "https://github.com/altasystem-ai/alta/releases/tag/v0.2.24",
									target: "_blank",
									rel: "noreferrer"
								}, "Alta OS 0.2.24 release"),
								createTextVNode(", drag it to Applications and open it.")
							]),
							createVNode("p", null, [
								createTextVNode("The app opens on its "),
								createVNode("strong", null, "Setup"),
								createTextVNode(" page. "),
								createVNode("strong", null, "Start"),
								createTextVNode(" begins it: answer its questions and let the install finish. The app gives its own estimate for the whole install: 20 minutes to 1 hour. The agent opens before the end, as soon as it answers, and the rest goes on behind.")
							]),
							createVNode("p", null, [
								createTextVNode("Keep the app open: "),
								createVNode("code", null, "alta"),
								createTextVNode(" installs charts through it. To check that "),
								createVNode("code", null, "alta"),
								createTextVNode(" finds it:")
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
								}, [createVNode("code", null, [createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#B392F0" } }, "alta"), createVNode("span", { style: { "color": "#9ECBFF" } }, " status")])])])
							])]),
							createVNode("p", null, [
								createTextVNode("The first line says when the machine was last read; below it, the charts the Setup installed. If "),
								createVNode("code", null, "alta"),
								createTextVNode(" says "),
								createVNode("code", null, "no server of this machine is running"),
								createTextVNode(", open the app. Details: "),
								createVNode("a", { href: "/start/alta-os" }, "Install Alta OS"),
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
						if (_push) _push(`<p${_scopeId}>In the folder that holds <code${_scopeId}>morning-brief/</code>, give <code${_scopeId}>alta install</code> the folder, with <code${_scopeId}>./</code> in front. Without <code${_scopeId}>--yes</code>, it prints the plan and installs nothing.</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> install</span><span style="color:#9ECBFF;"${_scopeId}> ./morning-brief</span></span></code></pre></div></div><p${_scopeId}>The first line starts with <code${_scopeId}>copied morning-brief 0.1.0</code>: <code${_scopeId}>alta</code> checked the folder, then copied it where the server reads it. The plan follows. Here it is as a test server prints it for a machine that thinks with the Claude subscription:</p><div class="alta-code is-output fold-m" data-lines="25"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>morning-brief 0.1.0 (agent) on http://127.0.0.1:8790: installable</span></span>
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
<span class="line"${_scopeId}><span${_scopeId}>  - Sign in to Claude again: a person must act.</span></span>
<span class="line"${_scopeId}><span${_scopeId}></span></span>
<span class="line"${_scopeId}><span${_scopeId}>Nothing changed. Run it again with --yes to install: each part runs as planned above, nothing else.</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"${_scopeId}><span class="en"${_scopeId}>Show all 25 lines</span><span class="fr"${_scopeId}>Afficher les 25 lignes</span></button></div><p${_scopeId}>It is the plan <code${_scopeId}>alta template</code> printed in the Quickstart, now computed by the server of your Mac. On your Mac:</p><ul${_scopeId}><li${_scopeId}>the address after <code${_scopeId}>on</code> is the one of your app;</li><li${_scopeId}><code${_scopeId}>needs</code>, <code${_scopeId}>risk</code>, <code${_scopeId}>network</code>, <code${_scopeId}>sign-ins</code> and <code${_scopeId}>repairs</code> follow the AI chosen in the Setup. With a model on the Mac, <code${_scopeId}>needs</code> says <code${_scopeId}>Thinking with a model on this machine</code> and there is no <code${_scopeId}>sign-ins</code> section;</li><li${_scopeId}>the last line starts with <code${_scopeId}>Nothing installed (only the copy above was made)</code>.</li></ul>`);
						else return [
							createVNode("p", null, [
								createTextVNode("In the folder that holds "),
								createVNode("code", null, "morning-brief/"),
								createTextVNode(", give "),
								createVNode("code", null, "alta install"),
								createTextVNode(" the folder, with "),
								createVNode("code", null, "./"),
								createTextVNode(" in front. Without "),
								createVNode("code", null, "--yes"),
								createTextVNode(", it prints the plan and installs nothing.")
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, " install"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " ./morning-brief")
								])])])
							])]),
							createVNode("p", null, [
								createTextVNode("The first line starts with "),
								createVNode("code", null, "copied morning-brief 0.1.0"),
								createTextVNode(": "),
								createVNode("code", null, "alta"),
								createTextVNode(" checked the folder, then copied it where the server reads it. The plan follows. Here it is as a test server prints it for a machine that thinks with the Claude subscription:")
							]),
							createVNode("div", {
								class: "alta-code is-output fold-m",
								"data-lines": "25"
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
										createVNode("span", { class: "line" }, [createVNode("span", null, "morning-brief 0.1.0 (agent) on http://127.0.0.1:8790: installable")]),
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
										createVNode("span", { class: "line" }, [createVNode("span", null, "  - Sign in to Claude again: a person must act.")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "Nothing changed. Run it again with --yes to install: each part runs as planned above, nothing else.")])
									])])
								]),
								createVNode("button", {
									class: "alta-code-unfold",
									type: "button",
									"aria-expanded": "false",
									onclick: "this.parentElement.classList.remove('fold-d','fold-m');this.setAttribute('aria-expanded','true')"
								}, [createVNode("span", { class: "en" }, "Show all 25 lines"), createVNode("span", { class: "fr" }, "Afficher les 25 lignes")])
							]),
							createVNode("p", null, [
								createTextVNode("It is the plan "),
								createVNode("code", null, "alta template"),
								createTextVNode(" printed in the Quickstart, now computed by the server of your Mac. On your Mac:")
							]),
							createVNode("ul", null, [
								createVNode("li", null, [
									createTextVNode("the address after "),
									createVNode("code", null, "on"),
									createTextVNode(" is the one of your app;")
								]),
								createVNode("li", null, [
									createVNode("code", null, "needs"),
									createTextVNode(", "),
									createVNode("code", null, "risk"),
									createTextVNode(", "),
									createVNode("code", null, "network"),
									createTextVNode(", "),
									createVNode("code", null, "sign-ins"),
									createTextVNode(" and "),
									createVNode("code", null, "repairs"),
									createTextVNode(" follow the AI chosen in the Setup. With a model on the Mac, "),
									createVNode("code", null, "needs"),
									createTextVNode(" says "),
									createVNode("code", null, "Thinking with a model on this machine"),
									createTextVNode(" and there is no "),
									createVNode("code", null, "sign-ins"),
									createTextVNode(" section;")
								]),
								createVNode("li", null, [
									createTextVNode("the last line starts with "),
									createVNode("code", null, "Nothing installed (only the copy above was made)"),
									createTextVNode(".")
								])
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Install it",
					id: "install-it"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> install</span><span style="color:#9ECBFF;"${_scopeId}> ./morning-brief</span><span style="color:#79B8FF;"${_scopeId}> --yes</span></span></code></pre></div></div><p${_scopeId}><code${_scopeId}>alta</code> prints the plan again, then runs each part in order and checks each proof. On a Mac that thinks with a model on the machine, the output ends like this:</p><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>release morning-brief 0.1.0, revision 1: recorded</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  part-bind-need-mind: already there</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  part-agent: Create the agent morning-brief</span></span>
<span class="line"${_scopeId}><span${_scopeId}>      openclaw agents add morning-brief --workspace ~/.openclaw/workspace-morning-brief --non-interactive --json</span></span>
<span class="line"${_scopeId}><span${_scopeId}>      done</span></span>
<span class="line"${_scopeId}><span${_scopeId}>proofs:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  ok      chart morning-brief</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  ok      chart morning-brief: need mind</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  ok      model</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  ok      agent morning-brief</span></span></code></pre></div><p${_scopeId}>A part shows its command, then <code${_scopeId}>done</code>; it says <code${_scopeId}>already there</code> when its proof already holds. The install worked when every line under <code${_scopeId}>proofs:</code> starts with <code${_scopeId}>ok</code>. A line that starts with <code${_scopeId}>not yet</code> is a proof <code${_scopeId}>alta status</code> keeps following.</p>`);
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, " install"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " ./morning-brief"),
									createVNode("span", { style: { "color": "#79B8FF" } }, " --yes")
								])])])
							])]),
							createVNode("p", null, [createVNode("code", null, "alta"), createTextVNode(" prints the plan again, then runs each part in order and checks each proof. On a Mac that thinks with a model on the machine, the output ends like this:")]),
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
									createVNode("span", { class: "line" }, [createVNode("span", null, "release morning-brief 0.1.0, revision 1: recorded")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  part-bind-need-mind: already there")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  part-agent: Create the agent morning-brief")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "      openclaw agents add morning-brief --workspace ~/.openclaw/workspace-morning-brief --non-interactive --json")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "      done")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "proofs:")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  ok      chart morning-brief")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  ok      chart morning-brief: need mind")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  ok      model")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  ok      agent morning-brief")])
								])])
							]),
							createVNode("p", null, [
								createTextVNode("A part shows its command, then "),
								createVNode("code", null, "done"),
								createTextVNode("; it says "),
								createVNode("code", null, "already there"),
								createTextVNode(" when its proof already holds. The install worked when every line under "),
								createVNode("code", null, "proofs:"),
								createTextVNode(" starts with "),
								createVNode("code", null, "ok"),
								createTextVNode(". A line that starts with "),
								createVNode("code", null, "not yet"),
								createTextVNode(" is a proof "),
								createVNode("code", null, "alta status"),
								createTextVNode(" keeps following.")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Check that it works",
					id: "check-it"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<div class="alta-code is-terminal" data-lines="2"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> status</span><span style="color:#9ECBFF;"${_scopeId}> morning-brief</span></span>
<span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>openclaw</span><span style="color:#9ECBFF;"${_scopeId}> agent</span><span style="color:#79B8FF;"${_scopeId}> --agent</span><span style="color:#9ECBFF;"${_scopeId}> morning-brief</span><span style="color:#79B8FF;"${_scopeId}> --message</span><span style="color:#9ECBFF;"${_scopeId}> &quot;Who are you?&quot;</span></span></code></pre></div></div><p${_scopeId}>In the output of <code${_scopeId}>alta status</code>, the line to read is the release&#39;s. When all is well, it says <code${_scopeId}>morning-brief 0.1.0, revision 1: As wanted, Works</code>: the first words answer &quot;is it as installed?&quot;, the last one &quot;does it work?&quot;.</p><p${_scopeId}>The second command asks the agent a question through OpenClaw, the runtime the Setup installed. The app counts the new chart too: <strong${_scopeId}>System</strong>, page <strong${_scopeId}>Overview</strong>, under <strong${_scopeId}>What runs</strong>.</p>`);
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
										createVNode("span", { style: { "color": "#B392F0" } }, "alta"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " status"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#B392F0" } }, "openclaw"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " agent"),
										createVNode("span", { style: { "color": "#79B8FF" } }, " --agent"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief"),
										createVNode("span", { style: { "color": "#79B8FF" } }, " --message"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " \"Who are you?\"")
									])
								])])
							])]),
							createVNode("p", null, [
								createTextVNode("In the output of "),
								createVNode("code", null, "alta status"),
								createTextVNode(", the line to read is the release's. When all is well, it says "),
								createVNode("code", null, "morning-brief 0.1.0, revision 1: As wanted, Works"),
								createTextVNode(": the first words answer \"is it as installed?\", the last one \"does it work?\".")
							]),
							createVNode("p", null, [
								createTextVNode("The second command asks the agent a question through OpenClaw, the runtime the Setup installed. The app counts the new chart too: "),
								createVNode("strong", null, "System"),
								createTextVNode(", page "),
								createVNode("strong", null, "Overview"),
								createTextVNode(", under "),
								createVNode("strong", null, "What runs"),
								createTextVNode(".")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Upgrade it",
					id: "upgrade-it"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>Edit <code${_scopeId}>morning-brief/agents/morning-brief/SOUL.md</code>, then raise <code${_scopeId}>&quot;version&quot;</code> in <code${_scopeId}>chart.json</code> to <code${_scopeId}>0.1.1</code>. <a href="/reference/cli/upgrade"${_scopeId}><code${_scopeId}>alta upgrade</code></a> makes a new revision of the release:</p><div class="alta-code is-terminal" data-lines="2"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> upgrade</span><span style="color:#9ECBFF;"${_scopeId}> ./morning-brief</span><span style="color:#79B8FF;"${_scopeId}> --yes</span></span>
<span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> status</span><span style="color:#79B8FF;"${_scopeId}> --history</span><span style="color:#9ECBFF;"${_scopeId}> morning-brief</span></span></code></pre></div></div><p${_scopeId}>The upgrade says <code${_scopeId}>upgrade morning-brief: revision 1 (0.1.0) → revision 2 (0.1.1)</code>, then runs like an install: parts already there are kept, and an agent whose files changed is written again. The history lists both revisions, the current one marked with <code${_scopeId}>*</code>.</p>`);
						else return [
							createVNode("p", null, [
								createTextVNode("Edit "),
								createVNode("code", null, "morning-brief/agents/morning-brief/SOUL.md"),
								createTextVNode(", then raise "),
								createVNode("code", null, "\"version\""),
								createTextVNode(" in "),
								createVNode("code", null, "chart.json"),
								createTextVNode(" to "),
								createVNode("code", null, "0.1.1"),
								createTextVNode(". "),
								createVNode("a", { href: "/reference/cli/upgrade" }, [createVNode("code", null, "alta upgrade")]),
								createTextVNode(" makes a new revision of the release:")
							]),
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
										createVNode("span", { style: { "color": "#B392F0" } }, "alta"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " upgrade"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " ./morning-brief"),
										createVNode("span", { style: { "color": "#79B8FF" } }, " --yes")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#B392F0" } }, "alta"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " status"),
										createVNode("span", { style: { "color": "#79B8FF" } }, " --history"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief")
									])
								])])
							])]),
							createVNode("p", null, [
								createTextVNode("The upgrade says "),
								createVNode("code", null, "upgrade morning-brief: revision 1 (0.1.0) → revision 2 (0.1.1)"),
								createTextVNode(", then runs like an install: parts already there are kept, and an agent whose files changed is written again. The history lists both revisions, the current one marked with "),
								createVNode("code", null, "*"),
								createTextVNode(".")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Roll it back",
					id: "roll-it-back"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}><a href="/reference/cli/rollback"${_scopeId}><code${_scopeId}>alta rollback</code></a> goes back to the revision before. It takes the chart&#39;s id, not the folder:</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> rollback</span><span style="color:#9ECBFF;"${_scopeId}> morning-brief</span><span style="color:#79B8FF;"${_scopeId}> --yes</span></span></code></pre></div></div><p${_scopeId}>Going back is a new revision, never a deletion: the output says <code${_scopeId}>release morning-brief 0.1.0, revision 3 (back to revision 1): recorded</code>. Without <code${_scopeId}>--yes</code>, the command prints its plan and changes nothing.</p>`);
						else return [
							createVNode("p", null, [createVNode("a", { href: "/reference/cli/rollback" }, [createVNode("code", null, "alta rollback")]), createTextVNode(" goes back to the revision before. It takes the chart's id, not the folder:")]),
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, " rollback"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief"),
									createVNode("span", { style: { "color": "#79B8FF" } }, " --yes")
								])])])
							])]),
							createVNode("p", null, [
								createTextVNode("Going back is a new revision, never a deletion: the output says "),
								createVNode("code", null, "release morning-brief 0.1.0, revision 3 (back to revision 1): recorded"),
								createTextVNode(". Without "),
								createVNode("code", null, "--yes"),
								createTextVNode(", the command prints its plan and changes nothing.")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Uninstall it",
					id: "uninstall-it"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}><a href="/reference/cli/uninstall"${_scopeId}><code${_scopeId}>alta uninstall</code></a> runs each part&#39;s undo in reverse order, then archives the release record:</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> uninstall</span><span style="color:#9ECBFF;"${_scopeId}> ./morning-brief</span><span style="color:#79B8FF;"${_scopeId}> --yes</span></span></code></pre></div></div><p${_scopeId}>The last line is <code${_scopeId}>release morning-brief: uninstalled, its record archived</code>. <code${_scopeId}>alta status morning-brief</code> now answers <code${_scopeId}>no release of morning-brief on this machine</code>. The folder <code${_scopeId}>morning-brief/</code> is untouched.</p>`);
						else return [
							createVNode("p", null, [createVNode("a", { href: "/reference/cli/uninstall" }, [createVNode("code", null, "alta uninstall")]), createTextVNode(" runs each part's undo in reverse order, then archives the release record:")]),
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, " uninstall"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " ./morning-brief"),
									createVNode("span", { style: { "color": "#79B8FF" } }, " --yes")
								])])])
							])]),
							createVNode("p", null, [
								createTextVNode("The last line is "),
								createVNode("code", null, "release morning-brief: uninstalled, its record archived"),
								createTextVNode(". "),
								createVNode("code", null, "alta status morning-brief"),
								createTextVNode(" now answers "),
								createVNode("code", null, "no release of morning-brief on this machine"),
								createTextVNode(". The folder "),
								createVNode("code", null, "morning-brief/"),
								createTextVNode(" is untouched.")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
			} else return [
				createVNode(_component_Step, {
					title: "Install Alta OS",
					id: "install-alta-os"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("Download the app from the "),
							createVNode("a", {
								href: "https://github.com/altasystem-ai/alta/releases/tag/v0.2.24",
								target: "_blank",
								rel: "noreferrer"
							}, "Alta OS 0.2.24 release"),
							createTextVNode(", drag it to Applications and open it.")
						]),
						createVNode("p", null, [
							createTextVNode("The app opens on its "),
							createVNode("strong", null, "Setup"),
							createTextVNode(" page. "),
							createVNode("strong", null, "Start"),
							createTextVNode(" begins it: answer its questions and let the install finish. The app gives its own estimate for the whole install: 20 minutes to 1 hour. The agent opens before the end, as soon as it answers, and the rest goes on behind.")
						]),
						createVNode("p", null, [
							createTextVNode("Keep the app open: "),
							createVNode("code", null, "alta"),
							createTextVNode(" installs charts through it. To check that "),
							createVNode("code", null, "alta"),
							createTextVNode(" finds it:")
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
							}, [createVNode("code", null, [createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#B392F0" } }, "alta"), createVNode("span", { style: { "color": "#9ECBFF" } }, " status")])])])
						])]),
						createVNode("p", null, [
							createTextVNode("The first line says when the machine was last read; below it, the charts the Setup installed. If "),
							createVNode("code", null, "alta"),
							createTextVNode(" says "),
							createVNode("code", null, "no server of this machine is running"),
							createTextVNode(", open the app. Details: "),
							createVNode("a", { href: "/start/alta-os" }, "Install Alta OS"),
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
						createVNode("p", null, [
							createTextVNode("In the folder that holds "),
							createVNode("code", null, "morning-brief/"),
							createTextVNode(", give "),
							createVNode("code", null, "alta install"),
							createTextVNode(" the folder, with "),
							createVNode("code", null, "./"),
							createTextVNode(" in front. Without "),
							createVNode("code", null, "--yes"),
							createTextVNode(", it prints the plan and installs nothing.")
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, " install"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " ./morning-brief")
							])])])
						])]),
						createVNode("p", null, [
							createTextVNode("The first line starts with "),
							createVNode("code", null, "copied morning-brief 0.1.0"),
							createTextVNode(": "),
							createVNode("code", null, "alta"),
							createTextVNode(" checked the folder, then copied it where the server reads it. The plan follows. Here it is as a test server prints it for a machine that thinks with the Claude subscription:")
						]),
						createVNode("div", {
							class: "alta-code is-output fold-m",
							"data-lines": "25"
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
									createVNode("span", { class: "line" }, [createVNode("span", null, "morning-brief 0.1.0 (agent) on http://127.0.0.1:8790: installable")]),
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
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - Sign in to Claude again: a person must act.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "Nothing changed. Run it again with --yes to install: each part runs as planned above, nothing else.")])
								])])
							]),
							createVNode("button", {
								class: "alta-code-unfold",
								type: "button",
								"aria-expanded": "false",
								onclick: "this.parentElement.classList.remove('fold-d','fold-m');this.setAttribute('aria-expanded','true')"
							}, [createVNode("span", { class: "en" }, "Show all 25 lines"), createVNode("span", { class: "fr" }, "Afficher les 25 lignes")])
						]),
						createVNode("p", null, [
							createTextVNode("It is the plan "),
							createVNode("code", null, "alta template"),
							createTextVNode(" printed in the Quickstart, now computed by the server of your Mac. On your Mac:")
						]),
						createVNode("ul", null, [
							createVNode("li", null, [
								createTextVNode("the address after "),
								createVNode("code", null, "on"),
								createTextVNode(" is the one of your app;")
							]),
							createVNode("li", null, [
								createVNode("code", null, "needs"),
								createTextVNode(", "),
								createVNode("code", null, "risk"),
								createTextVNode(", "),
								createVNode("code", null, "network"),
								createTextVNode(", "),
								createVNode("code", null, "sign-ins"),
								createTextVNode(" and "),
								createVNode("code", null, "repairs"),
								createTextVNode(" follow the AI chosen in the Setup. With a model on the Mac, "),
								createVNode("code", null, "needs"),
								createTextVNode(" says "),
								createVNode("code", null, "Thinking with a model on this machine"),
								createTextVNode(" and there is no "),
								createVNode("code", null, "sign-ins"),
								createTextVNode(" section;")
							]),
							createVNode("li", null, [
								createTextVNode("the last line starts with "),
								createVNode("code", null, "Nothing installed (only the copy above was made)"),
								createTextVNode(".")
							])
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Install it",
					id: "install-it"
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, " install"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " ./morning-brief"),
								createVNode("span", { style: { "color": "#79B8FF" } }, " --yes")
							])])])
						])]),
						createVNode("p", null, [createVNode("code", null, "alta"), createTextVNode(" prints the plan again, then runs each part in order and checks each proof. On a Mac that thinks with a model on the machine, the output ends like this:")]),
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
								createVNode("span", { class: "line" }, [createVNode("span", null, "release morning-brief 0.1.0, revision 1: recorded")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "  part-bind-need-mind: already there")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "  part-agent: Create the agent morning-brief")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "      openclaw agents add morning-brief --workspace ~/.openclaw/workspace-morning-brief --non-interactive --json")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "      done")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "proofs:")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "  ok      chart morning-brief")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "  ok      chart morning-brief: need mind")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "  ok      model")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "  ok      agent morning-brief")])
							])])
						]),
						createVNode("p", null, [
							createTextVNode("A part shows its command, then "),
							createVNode("code", null, "done"),
							createTextVNode("; it says "),
							createVNode("code", null, "already there"),
							createTextVNode(" when its proof already holds. The install worked when every line under "),
							createVNode("code", null, "proofs:"),
							createTextVNode(" starts with "),
							createVNode("code", null, "ok"),
							createTextVNode(". A line that starts with "),
							createVNode("code", null, "not yet"),
							createTextVNode(" is a proof "),
							createVNode("code", null, "alta status"),
							createTextVNode(" keeps following.")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Check that it works",
					id: "check-it"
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
									createVNode("span", { style: { "color": "#B392F0" } }, "alta"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " status"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#B392F0" } }, "openclaw"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " agent"),
									createVNode("span", { style: { "color": "#79B8FF" } }, " --agent"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief"),
									createVNode("span", { style: { "color": "#79B8FF" } }, " --message"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " \"Who are you?\"")
								])
							])])
						])]),
						createVNode("p", null, [
							createTextVNode("In the output of "),
							createVNode("code", null, "alta status"),
							createTextVNode(", the line to read is the release's. When all is well, it says "),
							createVNode("code", null, "morning-brief 0.1.0, revision 1: As wanted, Works"),
							createTextVNode(": the first words answer \"is it as installed?\", the last one \"does it work?\".")
						]),
						createVNode("p", null, [
							createTextVNode("The second command asks the agent a question through OpenClaw, the runtime the Setup installed. The app counts the new chart too: "),
							createVNode("strong", null, "System"),
							createTextVNode(", page "),
							createVNode("strong", null, "Overview"),
							createTextVNode(", under "),
							createVNode("strong", null, "What runs"),
							createTextVNode(".")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Upgrade it",
					id: "upgrade-it"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("Edit "),
							createVNode("code", null, "morning-brief/agents/morning-brief/SOUL.md"),
							createTextVNode(", then raise "),
							createVNode("code", null, "\"version\""),
							createTextVNode(" in "),
							createVNode("code", null, "chart.json"),
							createTextVNode(" to "),
							createVNode("code", null, "0.1.1"),
							createTextVNode(". "),
							createVNode("a", { href: "/reference/cli/upgrade" }, [createVNode("code", null, "alta upgrade")]),
							createTextVNode(" makes a new revision of the release:")
						]),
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
									createVNode("span", { style: { "color": "#B392F0" } }, "alta"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " upgrade"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " ./morning-brief"),
									createVNode("span", { style: { "color": "#79B8FF" } }, " --yes")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#B392F0" } }, "alta"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " status"),
									createVNode("span", { style: { "color": "#79B8FF" } }, " --history"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief")
								])
							])])
						])]),
						createVNode("p", null, [
							createTextVNode("The upgrade says "),
							createVNode("code", null, "upgrade morning-brief: revision 1 (0.1.0) → revision 2 (0.1.1)"),
							createTextVNode(", then runs like an install: parts already there are kept, and an agent whose files changed is written again. The history lists both revisions, the current one marked with "),
							createVNode("code", null, "*"),
							createTextVNode(".")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Roll it back",
					id: "roll-it-back"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [createVNode("a", { href: "/reference/cli/rollback" }, [createVNode("code", null, "alta rollback")]), createTextVNode(" goes back to the revision before. It takes the chart's id, not the folder:")]),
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, " rollback"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief"),
								createVNode("span", { style: { "color": "#79B8FF" } }, " --yes")
							])])])
						])]),
						createVNode("p", null, [
							createTextVNode("Going back is a new revision, never a deletion: the output says "),
							createVNode("code", null, "release morning-brief 0.1.0, revision 3 (back to revision 1): recorded"),
							createTextVNode(". Without "),
							createVNode("code", null, "--yes"),
							createTextVNode(", the command prints its plan and changes nothing.")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Uninstall it",
					id: "uninstall-it"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [createVNode("a", { href: "/reference/cli/uninstall" }, [createVNode("code", null, "alta uninstall")]), createTextVNode(" runs each part's undo in reverse order, then archives the release record:")]),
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, " uninstall"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " ./morning-brief"),
								createVNode("span", { style: { "color": "#79B8FF" } }, " --yes")
							])])])
						])]),
						createVNode("p", null, [
							createTextVNode("The last line is "),
							createVNode("code", null, "release morning-brief: uninstalled, its record archived"),
							createTextVNode(". "),
							createVNode("code", null, "alta status morning-brief"),
							createTextVNode(" now answers "),
							createVNode("code", null, "no release of morning-brief on this machine"),
							createTextVNode(". The folder "),
							createVNode("code", null, "morning-brief/"),
							createTextVNode(" is untouched.")
						])
					]),
					_: 1
				})
			];
		}),
		_: 1
	}, _parent));
	_push(`<h2 id="if-something-fails" tabindex="-1">If something fails <a class="header-anchor" href="#if-something-fails" aria-label="Permalink to “If something fails”">​</a></h2><table tabindex="0"><thead><tr><th>What <code>alta</code> says</th><th>What to do</th></tr></thead><tbody><tr><td><code>no server of this machine is running</code></td><td>Open the Alta OS app, then run the command again.</td></tr><tr><td><code>a folder morning-brief/ with a chart.json is here</code></td><td>Add <code>./</code> in front of the folder: <code>alta install ./morning-brief</code>.</td></tr><tr><td><code>morning-brief requires alta-os, not installed here</code></td><td>Finish the Setup in the Alta OS app.</td></tr><tr><td><code>alta-os is Alta OS itself: … a folder does not replace it</code></td><td>Alta OS changes with its own updates only. Any other chart it carries can be replaced by a folder. Nothing was copied.</td></tr><tr><td><code>not installed: fix the problems first</code></td><td>The folder does not pass <code>alta lint</code>: fix what it reports. Nothing was copied.</td></tr><tr><td><code>morning-brief 0.1.0 is installed here (revision 1)</code></td><td>The chart is installed already. <code>alta upgrade ./morning-brief</code> makes a new revision.</td></tr><tr><td><code>is recorded here (revision 1) but does not work yet</code></td><td>A part did not end well. <code>alta status --todo</code> says what is left; then <code>alta upgrade morning-brief --yes</code> runs the parts again.</td></tr></tbody></table><p>More cases: <a href="/troubleshooting">Troubleshooting</a>.</p>`);
	_push(ssrRenderComponent(_component_NextSteps, { items: [
		{
			title: "Package an agent",
			text: "A real agent, with a sign-in, a schedule and a repair.",
			link: "/charts/guides/agent",
			kind: "guide"
		},
		{
			title: "Find and install a chart",
			text: "Search the store and install a chart someone else published.",
			link: "/marketplace/find-and-install",
			kind: "tutorial"
		},
		{
			title: "How Alta works",
			text: "From a folder on a disk to an agent on a machine.",
			link: "/start/how-it-works",
			kind: "concept"
		}
	] }, null, _parent));
	_push(`</div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("start/first-install.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var first_install_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, first_install_default as default };
