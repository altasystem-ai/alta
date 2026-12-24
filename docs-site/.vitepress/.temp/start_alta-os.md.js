import { createTextVNode, createVNode, resolveComponent, useSSRContext, withCtx } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/start/alta-os.md
var __pageData = JSON.parse("{\"title\":\"Install Alta OS\",\"description\":\"Install the Alta OS app on a Mac: download it, open it, run its Setup, and see what runs on the machine. The alta command finds it by itself.\",\"frontmatter\":{\"title\":\"Install Alta OS\",\"type\":\"tutorial\",\"description\":\"Install the Alta OS app on a Mac: download it, open it, run its Setup, and see what runs on the machine. The alta command finds it by itself.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/start/alta-os.md\"}]]},\"headers\":[],\"relativePath\":\"start/alta-os.md\",\"filePath\":\"start/alta-os.md\"}");
var _sfc_main = { name: "start/alta-os.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_Prereqs = resolveComponent("Prereqs");
	const _component_Steps = resolveComponent("Steps");
	const _component_Step = resolveComponent("Step");
	const _component_NextSteps = resolveComponent("NextSteps");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="install-alta-os" tabindex="-1">Install Alta OS <a class="header-anchor" href="#install-alta-os" aria-label="Permalink to “Install Alta OS”">​</a></h1><p>By the end of this page, the Alta OS app runs on your Mac, its Setup is done, and the <code>alta</code> command finds it.</p><p>Alta OS is the engine that installs, proves and repairs charts on a machine. On a Mac it is one desktop app, <strong>Alta OS</strong>: a window with its own server inside. The <code>alta</code> command talks to that server, so the app must be running before a chart is installed.</p>`);
	_push(ssrRenderComponent(_component_Prereqs, { time: "10 minutes, then the Setup: 20 minutes to 1 hour" }, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<ul${_scopeId}><li${_scopeId}>A Mac with Apple silicon (M1 or later).</li><li${_scopeId}>macOS 13 or later. The OpenClaw app is added on macOS 26.2 or later; before that, its command and its Gateway do the work without it.</li></ul>`);
			else return [createVNode("ul", null, [createVNode("li", null, "A Mac with Apple silicon (M1 or later)."), createVNode("li", null, "macOS 13 or later. The OpenClaw app is added on macOS 26.2 or later; before that, its command and its Gateway do the work without it.")])];
		}),
		_: 1
	}, _parent));
	_push(ssrRenderComponent(_component_Steps, null, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) {
				_push(ssrRenderComponent(_component_Step, {
					title: "Download it",
					id: "download"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>Check first that the Mac can run it:</p><div class="alta-code is-terminal" data-lines="2"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>uname</span><span style="color:#79B8FF;"${_scopeId}> -m</span></span>
<span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>sw_vers</span><span style="color:#79B8FF;"${_scopeId}> -productVersion</span></span></code></pre></div></div><p${_scopeId}>The first line must say <code${_scopeId}>arm64</code> (Apple silicon), the second 13 or later.</p><p${_scopeId}>Then download <code${_scopeId}>Alta-OS-0.2.24-arm64.dmg</code> from the <a href="https://github.com/altasystem-ai/alta/releases/tag/v0.2.24" target="_blank" rel="noreferrer"${_scopeId}>Alta OS 0.2.24 release</a> on GitHub. The app is signed with a Developer ID and notarized by Apple.</p>`);
						else return [
							createVNode("p", null, "Check first that the Mac can run it:"),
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
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#B392F0" } }, "uname"), createVNode("span", { style: { "color": "#79B8FF" } }, " -m")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#B392F0" } }, "sw_vers"), createVNode("span", { style: { "color": "#79B8FF" } }, " -productVersion")])
								])])
							])]),
							createVNode("p", null, [
								createTextVNode("The first line must say "),
								createVNode("code", null, "arm64"),
								createTextVNode(" (Apple silicon), the second 13 or later.")
							]),
							createVNode("p", null, [
								createTextVNode("Then download "),
								createVNode("code", null, "Alta-OS-0.2.24-arm64.dmg"),
								createTextVNode(" from the "),
								createVNode("a", {
									href: "https://github.com/altasystem-ai/alta/releases/tag/v0.2.24",
									target: "_blank",
									rel: "noreferrer"
								}, "Alta OS 0.2.24 release"),
								createTextVNode(" on GitHub. The app is signed with a Developer ID and notarized by Apple.")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Move it to Applications",
					id: "move-it"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>Open the DMG and drag <strong${_scopeId}>Alta OS</strong> onto the <strong${_scopeId}>Applications</strong> folder. Eject the DMG.</p>`);
						else return [createVNode("p", null, [
							createTextVNode("Open the DMG and drag "),
							createVNode("strong", null, "Alta OS"),
							createTextVNode(" onto the "),
							createVNode("strong", null, "Applications"),
							createTextVNode(" folder. Eject the DMG.")
						])];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Open it",
					id: "open-it"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>Open <strong${_scopeId}>Alta OS</strong> from Applications or Launchpad. On its first start, the app:</p><ol${_scopeId}><li${_scopeId}>copies the engine it carries to <code${_scopeId}>~/alta_system/alta-os</code>. Every engine command runs from that copy, never from inside the app. A folder already there that the app did not make (a checkout of your own, for example) is used as it is and never touched;</li><li${_scopeId}>starts its server on <code${_scopeId}>127.0.0.1</code>, on a free port, with a fresh token;</li><li${_scopeId}>opens its window on the <strong${_scopeId}>Setup</strong> page, the only page of the menu until the Setup is finished.</li></ol><p${_scopeId}>If macOS still refuses to open it, open <strong${_scopeId}>System Settings &gt; Privacy &amp; Security</strong> and click <strong${_scopeId}>Open Anyway</strong> next to Alta OS.</p>`);
						else return [
							createVNode("p", null, [
								createTextVNode("Open "),
								createVNode("strong", null, "Alta OS"),
								createTextVNode(" from Applications or Launchpad. On its first start, the app:")
							]),
							createVNode("ol", null, [
								createVNode("li", null, [
									createTextVNode("copies the engine it carries to "),
									createVNode("code", null, "~/alta_system/alta-os"),
									createTextVNode(". Every engine command runs from that copy, never from inside the app. A folder already there that the app did not make (a checkout of your own, for example) is used as it is and never touched;")
								]),
								createVNode("li", null, [
									createTextVNode("starts its server on "),
									createVNode("code", null, "127.0.0.1"),
									createTextVNode(", on a free port, with a fresh token;")
								]),
								createVNode("li", null, [
									createTextVNode("opens its window on the "),
									createVNode("strong", null, "Setup"),
									createTextVNode(" page, the only page of the menu until the Setup is finished.")
								])
							]),
							createVNode("p", null, [
								createTextVNode("If macOS still refuses to open it, open "),
								createVNode("strong", null, "System Settings > Privacy & Security"),
								createTextVNode(" and click "),
								createVNode("strong", null, "Open Anyway"),
								createTextVNode(" next to Alta OS.")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Run the Setup",
					id: "setup"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}><strong${_scopeId}>Start</strong> begins the Setup: a few questions, then one install.</p><table tabindex="0"${_scopeId}><thead${_scopeId}><tr${_scopeId}><th${_scopeId}>Screen</th><th${_scopeId}>What it asks</th></tr></thead><tbody${_scopeId}><tr${_scopeId}><td${_scopeId}>Which agent should run on this Mac?</td><td${_scopeId}>OpenClaw today. The others are announced as <strong${_scopeId}>Soon</strong>.</td></tr><tr${_scopeId}><td${_scopeId}>Which AI should it think with?</td><td${_scopeId}>A Claude subscription, a ChatGPT subscription, or a model that runs on the Mac with Ollama, with nothing to sign in to. The sign-in comes right after the answer, in the browser; Claude Code or Codex, which makes it, is downloaded first when it is missing.</td></tr><tr${_scopeId}><td${_scopeId}>Choose its memory</td><td${_scopeId}>gbrain, and where its search works: on the Mac (proposed from 16 GB of memory) or online with an OpenAI or Voyage AI key, asked right after. When a Postgres database already runs on the Mac, the screen asks whether to use it or to install a separate one.</td></tr><tr${_scopeId}><td${_scopeId}>Time for introductions</td><td${_scopeId}>The name of the agent, and the name it calls its owner.</td></tr><tr${_scopeId}><td${_scopeId}>Ready to install</td><td${_scopeId}>Every program by name, with its size and how long it takes. Voice messages, Google Chrome and Obsidian, and Tailscale have a switch.</td></tr></tbody></table><p${_scopeId}><strong${_scopeId}>Install</strong> agrees to the whole list. The install then goes on by itself and shows how far it is. It stops only when something is needed, and says what: most often the password of the Mac, which macOS asks in its own window (the app never sees it). When the window is in the background, a notification says so.</p><p${_scopeId}>A step that fails is tried again by itself three times, then waits with a <strong${_scopeId}>Try now</strong> button. <strong${_scopeId}>Show the details</strong> gives what each program wrote. The app can be quit during the install: it goes on from the same place the next time.</p><p${_scopeId}>At the end, the button <strong${_scopeId}>Say hello to</strong>, followed by the agent&#39;s name, opens a conversation with the agent in the browser. On the same page, <strong${_scopeId}>Connect Telegram</strong> leads to Telegram, to write to the agent from a phone.</p>`);
						else return [
							createVNode("p", null, [createVNode("strong", null, "Start"), createTextVNode(" begins the Setup: a few questions, then one install.")]),
							createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [createVNode("th", null, "Screen"), createVNode("th", null, "What it asks")])]), createVNode("tbody", null, [
								createVNode("tr", null, [createVNode("td", null, "Which agent should run on this Mac?"), createVNode("td", null, [
									createTextVNode("OpenClaw today. The others are announced as "),
									createVNode("strong", null, "Soon"),
									createTextVNode(".")
								])]),
								createVNode("tr", null, [createVNode("td", null, "Which AI should it think with?"), createVNode("td", null, "A Claude subscription, a ChatGPT subscription, or a model that runs on the Mac with Ollama, with nothing to sign in to. The sign-in comes right after the answer, in the browser; Claude Code or Codex, which makes it, is downloaded first when it is missing.")]),
								createVNode("tr", null, [createVNode("td", null, "Choose its memory"), createVNode("td", null, "gbrain, and where its search works: on the Mac (proposed from 16 GB of memory) or online with an OpenAI or Voyage AI key, asked right after. When a Postgres database already runs on the Mac, the screen asks whether to use it or to install a separate one.")]),
								createVNode("tr", null, [createVNode("td", null, "Time for introductions"), createVNode("td", null, "The name of the agent, and the name it calls its owner.")]),
								createVNode("tr", null, [createVNode("td", null, "Ready to install"), createVNode("td", null, "Every program by name, with its size and how long it takes. Voice messages, Google Chrome and Obsidian, and Tailscale have a switch.")])
							])]),
							createVNode("p", null, [createVNode("strong", null, "Install"), createTextVNode(" agrees to the whole list. The install then goes on by itself and shows how far it is. It stops only when something is needed, and says what: most often the password of the Mac, which macOS asks in its own window (the app never sees it). When the window is in the background, a notification says so.")]),
							createVNode("p", null, [
								createTextVNode("A step that fails is tried again by itself three times, then waits with a "),
								createVNode("strong", null, "Try now"),
								createTextVNode(" button. "),
								createVNode("strong", null, "Show the details"),
								createTextVNode(" gives what each program wrote. The app can be quit during the install: it goes on from the same place the next time.")
							]),
							createVNode("p", null, [
								createTextVNode("At the end, the button "),
								createVNode("strong", null, "Say hello to"),
								createTextVNode(", followed by the agent's name, opens a conversation with the agent in the browser. On the same page, "),
								createVNode("strong", null, "Connect Telegram"),
								createTextVNode(" leads to Telegram, to write to the agent from a phone.")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Look at System",
					id: "system"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>While the Setup is not finished, the menu holds only <strong${_scopeId}>Setup</strong>, with how many of its steps are done. Once it is, Setup leaves the menu and the window opens on <strong${_scopeId}>Home</strong>: the sessions that wait for an answer, the decisions that wait, the sessions that run, the latest activity, and a field to start a session. The menu then lists <strong${_scopeId}>New session</strong>, <strong${_scopeId}>Home</strong>, <strong${_scopeId}>Dashboards</strong>, <strong${_scopeId}>Automations</strong> (what the agents do on their own, the time each one runs, as a list or over the days of a week, and a form to make one, in the workspace or in a project), the projects and the sessions of the workspace shown, then <strong${_scopeId}>Configure</strong>, folded: <strong${_scopeId}>Team</strong>, <strong${_scopeId}>Knowledge</strong>, <strong${_scopeId}>Threads</strong>, <strong${_scopeId}>Charts</strong>, <strong${_scopeId}>Flows</strong>, <strong${_scopeId}>Apps</strong> and <strong${_scopeId}>System</strong>, the settings of the Mac. The badge of Configure, then of System once Configure is open, counts what is left to do. <strong${_scopeId}>System</strong> has five pages:</p><table tabindex="0"${_scopeId}><thead${_scopeId}><tr${_scopeId}><th${_scopeId}>Page</th><th${_scopeId}>What it shows</th></tr></thead><tbody${_scopeId}><tr${_scopeId}><td${_scopeId}>Overview</td><td${_scopeId}>What is left to do, each with a button that opens the Setup on that step; the four settings at a glance; how many agents, charts and objects run, with a link to every object.</td></tr><tr${_scopeId}><td${_scopeId}>Channels</td><td${_scopeId}>The messaging apps the agents are in (Telegram, WhatsApp, Slack, Discord), connected or available, with what each is used for: <strong${_scopeId}>Talk</strong> (the agents write there and answer) or <strong${_scopeId}>Read</strong> (they read the messages and never write).</td></tr><tr${_scopeId}><td${_scopeId}>Sources</td><td${_scopeId}>What the agents read and where they send what they make (mail and calendar, a tablet, a drive), with <strong${_scopeId}>Read</strong> and <strong${_scopeId}>Send</strong>.</td></tr><tr${_scopeId}><td${_scopeId}>Accounts</td><td${_scopeId}>The AIs the agents think, speak and listen with: on the left, those connected and those available; on the right, the one picked, with its accounts in their order of use.</td></tr><tr${_scopeId}><td${_scopeId}>Machine</td><td${_scopeId}>The version of Alta OS, the language, how the guard repairs and where it sends alerts, what the server may do, and the first install with a link to its steps.</td></tr></tbody></table><p${_scopeId}>On Channels, Sources and Accounts, each row says its state, whether it was set at setup, by hand or brought by a chart, and which charts use it. A row that a chart brings opens that chart (<strong${_scopeId}>Manage</strong>), or the drawer that adds it (<strong${_scopeId}>Connect</strong>). <strong${_scopeId}>Add a source</strong> and <strong${_scopeId}>Add an account</strong> list what the Mac can still take, each with what adds it.</p><p${_scopeId}>An AI can hold several accounts, such as two Claude subscriptions. <strong${_scopeId}>Add another … account</strong> adds one, and the arrows set the order. The agents use the first; when it reaches its limit, they switch to the next and the task goes on, then they come back to the first as soon as its limit resets. This needs a runtime that keeps several accounts: OpenClaw does, Hermes Agent does not.</p><p${_scopeId}><strong${_scopeId}>Use</strong> on a provider in <strong${_scopeId}>Add an account</strong>, or <strong${_scopeId}>Change</strong> on a line of <strong${_scopeId}>Which does what</strong> on Machine (the parts of the Mac: a local model, a browser, a database), opens a drawer: the providers the Mac can take (those it cannot are greyed with why, the current one marked), then what changes: the agents that follow the default, those that keep their own, and where what they are asked now goes. One button applies the change; each of those agents then gets a new revision with the new provider, and a provider not connected yet is connected right after. The same from a terminal: <code${_scopeId}>alta system bind mind gemini</code> shows the plan, <code${_scopeId}>--yes</code> applies it. <strong${_scopeId}>Change</strong> on an agent of <strong${_scopeId}>An agent on its own</strong> opens that chart&#39;s own change. A source another chart still uses cannot be removed: its page says which charts use it.</p><p${_scopeId}><strong${_scopeId}>Charts</strong> has three tabs: <strong${_scopeId}>Discover</strong> (what can be added), <strong${_scopeId}>Added</strong> (what is on the Mac, with its state) and <strong${_scopeId}>Updates</strong> (a newer version waiting). Each card says what the chart uses: a ticked name is already connected in System, a dashed one is connected while adding the chart, then stays in System. The drawer that adds a chart says the same under <strong${_scopeId}>What it uses</strong>, before its one button.</p><p${_scopeId}><strong${_scopeId}>See everything, object by object</strong> on the overview lists what runs on the Mac by kind: charts, agents, skills, automations, connections. Each row says its role, where it comes from, whether it is as installed (sync) and whether it works (health). A click opens the details on the right.</p><p${_scopeId}>A chart you install with <code${_scopeId}>alta install</code> appears here as a release. The <strong${_scopeId}>Flows</strong> page lists the flows of the Mac and their runs. The <strong${_scopeId}>Apps</strong> page lists the apps built on Alta OS, those to come, and how to <a href="#apps"${_scopeId}>add one</a>. <strong${_scopeId}>Alta Company</strong>, the workspace of a team and its agents, is listed there under <strong${_scopeId}>Coming soon</strong>, with a link to <a href="/company/"${_scopeId}>its documentation</a>.</p>`);
						else return [
							createVNode("p", null, [
								createTextVNode("While the Setup is not finished, the menu holds only "),
								createVNode("strong", null, "Setup"),
								createTextVNode(", with how many of its steps are done. Once it is, Setup leaves the menu and the window opens on "),
								createVNode("strong", null, "Home"),
								createTextVNode(": the sessions that wait for an answer, the decisions that wait, the sessions that run, the latest activity, and a field to start a session. The menu then lists "),
								createVNode("strong", null, "New session"),
								createTextVNode(", "),
								createVNode("strong", null, "Home"),
								createTextVNode(", "),
								createVNode("strong", null, "Dashboards"),
								createTextVNode(", "),
								createVNode("strong", null, "Automations"),
								createTextVNode(" (what the agents do on their own, the time each one runs, as a list or over the days of a week, and a form to make one, in the workspace or in a project), the projects and the sessions of the workspace shown, then "),
								createVNode("strong", null, "Configure"),
								createTextVNode(", folded: "),
								createVNode("strong", null, "Team"),
								createTextVNode(", "),
								createVNode("strong", null, "Knowledge"),
								createTextVNode(", "),
								createVNode("strong", null, "Threads"),
								createTextVNode(", "),
								createVNode("strong", null, "Charts"),
								createTextVNode(", "),
								createVNode("strong", null, "Flows"),
								createTextVNode(", "),
								createVNode("strong", null, "Apps"),
								createTextVNode(" and "),
								createVNode("strong", null, "System"),
								createTextVNode(", the settings of the Mac. The badge of Configure, then of System once Configure is open, counts what is left to do. "),
								createVNode("strong", null, "System"),
								createTextVNode(" has five pages:")
							]),
							createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [createVNode("th", null, "Page"), createVNode("th", null, "What it shows")])]), createVNode("tbody", null, [
								createVNode("tr", null, [createVNode("td", null, "Overview"), createVNode("td", null, "What is left to do, each with a button that opens the Setup on that step; the four settings at a glance; how many agents, charts and objects run, with a link to every object.")]),
								createVNode("tr", null, [createVNode("td", null, "Channels"), createVNode("td", null, [
									createTextVNode("The messaging apps the agents are in (Telegram, WhatsApp, Slack, Discord), connected or available, with what each is used for: "),
									createVNode("strong", null, "Talk"),
									createTextVNode(" (the agents write there and answer) or "),
									createVNode("strong", null, "Read"),
									createTextVNode(" (they read the messages and never write).")
								])]),
								createVNode("tr", null, [createVNode("td", null, "Sources"), createVNode("td", null, [
									createTextVNode("What the agents read and where they send what they make (mail and calendar, a tablet, a drive), with "),
									createVNode("strong", null, "Read"),
									createTextVNode(" and "),
									createVNode("strong", null, "Send"),
									createTextVNode(".")
								])]),
								createVNode("tr", null, [createVNode("td", null, "Accounts"), createVNode("td", null, "The AIs the agents think, speak and listen with: on the left, those connected and those available; on the right, the one picked, with its accounts in their order of use.")]),
								createVNode("tr", null, [createVNode("td", null, "Machine"), createVNode("td", null, "The version of Alta OS, the language, how the guard repairs and where it sends alerts, what the server may do, and the first install with a link to its steps.")])
							])]),
							createVNode("p", null, [
								createTextVNode("On Channels, Sources and Accounts, each row says its state, whether it was set at setup, by hand or brought by a chart, and which charts use it. A row that a chart brings opens that chart ("),
								createVNode("strong", null, "Manage"),
								createTextVNode("), or the drawer that adds it ("),
								createVNode("strong", null, "Connect"),
								createTextVNode("). "),
								createVNode("strong", null, "Add a source"),
								createTextVNode(" and "),
								createVNode("strong", null, "Add an account"),
								createTextVNode(" list what the Mac can still take, each with what adds it.")
							]),
							createVNode("p", null, [
								createTextVNode("An AI can hold several accounts, such as two Claude subscriptions. "),
								createVNode("strong", null, "Add another … account"),
								createTextVNode(" adds one, and the arrows set the order. The agents use the first; when it reaches its limit, they switch to the next and the task goes on, then they come back to the first as soon as its limit resets. This needs a runtime that keeps several accounts: OpenClaw does, Hermes Agent does not.")
							]),
							createVNode("p", null, [
								createVNode("strong", null, "Use"),
								createTextVNode(" on a provider in "),
								createVNode("strong", null, "Add an account"),
								createTextVNode(", or "),
								createVNode("strong", null, "Change"),
								createTextVNode(" on a line of "),
								createVNode("strong", null, "Which does what"),
								createTextVNode(" on Machine (the parts of the Mac: a local model, a browser, a database), opens a drawer: the providers the Mac can take (those it cannot are greyed with why, the current one marked), then what changes: the agents that follow the default, those that keep their own, and where what they are asked now goes. One button applies the change; each of those agents then gets a new revision with the new provider, and a provider not connected yet is connected right after. The same from a terminal: "),
								createVNode("code", null, "alta system bind mind gemini"),
								createTextVNode(" shows the plan, "),
								createVNode("code", null, "--yes"),
								createTextVNode(" applies it. "),
								createVNode("strong", null, "Change"),
								createTextVNode(" on an agent of "),
								createVNode("strong", null, "An agent on its own"),
								createTextVNode(" opens that chart's own change. A source another chart still uses cannot be removed: its page says which charts use it.")
							]),
							createVNode("p", null, [
								createVNode("strong", null, "Charts"),
								createTextVNode(" has three tabs: "),
								createVNode("strong", null, "Discover"),
								createTextVNode(" (what can be added), "),
								createVNode("strong", null, "Added"),
								createTextVNode(" (what is on the Mac, with its state) and "),
								createVNode("strong", null, "Updates"),
								createTextVNode(" (a newer version waiting). Each card says what the chart uses: a ticked name is already connected in System, a dashed one is connected while adding the chart, then stays in System. The drawer that adds a chart says the same under "),
								createVNode("strong", null, "What it uses"),
								createTextVNode(", before its one button.")
							]),
							createVNode("p", null, [createVNode("strong", null, "See everything, object by object"), createTextVNode(" on the overview lists what runs on the Mac by kind: charts, agents, skills, automations, connections. Each row says its role, where it comes from, whether it is as installed (sync) and whether it works (health). A click opens the details on the right.")]),
							createVNode("p", null, [
								createTextVNode("A chart you install with "),
								createVNode("code", null, "alta install"),
								createTextVNode(" appears here as a release. The "),
								createVNode("strong", null, "Flows"),
								createTextVNode(" page lists the flows of the Mac and their runs. The "),
								createVNode("strong", null, "Apps"),
								createTextVNode(" page lists the apps built on Alta OS, those to come, and how to "),
								createVNode("a", { href: "#apps" }, "add one"),
								createTextVNode(". "),
								createVNode("strong", null, "Alta Company"),
								createTextVNode(", the workspace of a team and its agents, is listed there under "),
								createVNode("strong", null, "Coming soon"),
								createTextVNode(", with a link to "),
								createVNode("a", { href: "/company/" }, "its documentation"),
								createTextVNode(".")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
			} else return [
				createVNode(_component_Step, {
					title: "Download it",
					id: "download"
				}, {
					default: withCtx(() => [
						createVNode("p", null, "Check first that the Mac can run it:"),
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
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#B392F0" } }, "uname"), createVNode("span", { style: { "color": "#79B8FF" } }, " -m")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#B392F0" } }, "sw_vers"), createVNode("span", { style: { "color": "#79B8FF" } }, " -productVersion")])
							])])
						])]),
						createVNode("p", null, [
							createTextVNode("The first line must say "),
							createVNode("code", null, "arm64"),
							createTextVNode(" (Apple silicon), the second 13 or later.")
						]),
						createVNode("p", null, [
							createTextVNode("Then download "),
							createVNode("code", null, "Alta-OS-0.2.24-arm64.dmg"),
							createTextVNode(" from the "),
							createVNode("a", {
								href: "https://github.com/altasystem-ai/alta/releases/tag/v0.2.24",
								target: "_blank",
								rel: "noreferrer"
							}, "Alta OS 0.2.24 release"),
							createTextVNode(" on GitHub. The app is signed with a Developer ID and notarized by Apple.")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Move it to Applications",
					id: "move-it"
				}, {
					default: withCtx(() => [createVNode("p", null, [
						createTextVNode("Open the DMG and drag "),
						createVNode("strong", null, "Alta OS"),
						createTextVNode(" onto the "),
						createVNode("strong", null, "Applications"),
						createTextVNode(" folder. Eject the DMG.")
					])]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Open it",
					id: "open-it"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("Open "),
							createVNode("strong", null, "Alta OS"),
							createTextVNode(" from Applications or Launchpad. On its first start, the app:")
						]),
						createVNode("ol", null, [
							createVNode("li", null, [
								createTextVNode("copies the engine it carries to "),
								createVNode("code", null, "~/alta_system/alta-os"),
								createTextVNode(". Every engine command runs from that copy, never from inside the app. A folder already there that the app did not make (a checkout of your own, for example) is used as it is and never touched;")
							]),
							createVNode("li", null, [
								createTextVNode("starts its server on "),
								createVNode("code", null, "127.0.0.1"),
								createTextVNode(", on a free port, with a fresh token;")
							]),
							createVNode("li", null, [
								createTextVNode("opens its window on the "),
								createVNode("strong", null, "Setup"),
								createTextVNode(" page, the only page of the menu until the Setup is finished.")
							])
						]),
						createVNode("p", null, [
							createTextVNode("If macOS still refuses to open it, open "),
							createVNode("strong", null, "System Settings > Privacy & Security"),
							createTextVNode(" and click "),
							createVNode("strong", null, "Open Anyway"),
							createTextVNode(" next to Alta OS.")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Run the Setup",
					id: "setup"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [createVNode("strong", null, "Start"), createTextVNode(" begins the Setup: a few questions, then one install.")]),
						createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [createVNode("th", null, "Screen"), createVNode("th", null, "What it asks")])]), createVNode("tbody", null, [
							createVNode("tr", null, [createVNode("td", null, "Which agent should run on this Mac?"), createVNode("td", null, [
								createTextVNode("OpenClaw today. The others are announced as "),
								createVNode("strong", null, "Soon"),
								createTextVNode(".")
							])]),
							createVNode("tr", null, [createVNode("td", null, "Which AI should it think with?"), createVNode("td", null, "A Claude subscription, a ChatGPT subscription, or a model that runs on the Mac with Ollama, with nothing to sign in to. The sign-in comes right after the answer, in the browser; Claude Code or Codex, which makes it, is downloaded first when it is missing.")]),
							createVNode("tr", null, [createVNode("td", null, "Choose its memory"), createVNode("td", null, "gbrain, and where its search works: on the Mac (proposed from 16 GB of memory) or online with an OpenAI or Voyage AI key, asked right after. When a Postgres database already runs on the Mac, the screen asks whether to use it or to install a separate one.")]),
							createVNode("tr", null, [createVNode("td", null, "Time for introductions"), createVNode("td", null, "The name of the agent, and the name it calls its owner.")]),
							createVNode("tr", null, [createVNode("td", null, "Ready to install"), createVNode("td", null, "Every program by name, with its size and how long it takes. Voice messages, Google Chrome and Obsidian, and Tailscale have a switch.")])
						])]),
						createVNode("p", null, [createVNode("strong", null, "Install"), createTextVNode(" agrees to the whole list. The install then goes on by itself and shows how far it is. It stops only when something is needed, and says what: most often the password of the Mac, which macOS asks in its own window (the app never sees it). When the window is in the background, a notification says so.")]),
						createVNode("p", null, [
							createTextVNode("A step that fails is tried again by itself three times, then waits with a "),
							createVNode("strong", null, "Try now"),
							createTextVNode(" button. "),
							createVNode("strong", null, "Show the details"),
							createTextVNode(" gives what each program wrote. The app can be quit during the install: it goes on from the same place the next time.")
						]),
						createVNode("p", null, [
							createTextVNode("At the end, the button "),
							createVNode("strong", null, "Say hello to"),
							createTextVNode(", followed by the agent's name, opens a conversation with the agent in the browser. On the same page, "),
							createVNode("strong", null, "Connect Telegram"),
							createTextVNode(" leads to Telegram, to write to the agent from a phone.")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Look at System",
					id: "system"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("While the Setup is not finished, the menu holds only "),
							createVNode("strong", null, "Setup"),
							createTextVNode(", with how many of its steps are done. Once it is, Setup leaves the menu and the window opens on "),
							createVNode("strong", null, "Home"),
							createTextVNode(": the sessions that wait for an answer, the decisions that wait, the sessions that run, the latest activity, and a field to start a session. The menu then lists "),
							createVNode("strong", null, "New session"),
							createTextVNode(", "),
							createVNode("strong", null, "Home"),
							createTextVNode(", "),
							createVNode("strong", null, "Dashboards"),
							createTextVNode(", "),
							createVNode("strong", null, "Automations"),
							createTextVNode(" (what the agents do on their own, the time each one runs, as a list or over the days of a week, and a form to make one, in the workspace or in a project), the projects and the sessions of the workspace shown, then "),
							createVNode("strong", null, "Configure"),
							createTextVNode(", folded: "),
							createVNode("strong", null, "Team"),
							createTextVNode(", "),
							createVNode("strong", null, "Knowledge"),
							createTextVNode(", "),
							createVNode("strong", null, "Threads"),
							createTextVNode(", "),
							createVNode("strong", null, "Charts"),
							createTextVNode(", "),
							createVNode("strong", null, "Flows"),
							createTextVNode(", "),
							createVNode("strong", null, "Apps"),
							createTextVNode(" and "),
							createVNode("strong", null, "System"),
							createTextVNode(", the settings of the Mac. The badge of Configure, then of System once Configure is open, counts what is left to do. "),
							createVNode("strong", null, "System"),
							createTextVNode(" has five pages:")
						]),
						createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [createVNode("th", null, "Page"), createVNode("th", null, "What it shows")])]), createVNode("tbody", null, [
							createVNode("tr", null, [createVNode("td", null, "Overview"), createVNode("td", null, "What is left to do, each with a button that opens the Setup on that step; the four settings at a glance; how many agents, charts and objects run, with a link to every object.")]),
							createVNode("tr", null, [createVNode("td", null, "Channels"), createVNode("td", null, [
								createTextVNode("The messaging apps the agents are in (Telegram, WhatsApp, Slack, Discord), connected or available, with what each is used for: "),
								createVNode("strong", null, "Talk"),
								createTextVNode(" (the agents write there and answer) or "),
								createVNode("strong", null, "Read"),
								createTextVNode(" (they read the messages and never write).")
							])]),
							createVNode("tr", null, [createVNode("td", null, "Sources"), createVNode("td", null, [
								createTextVNode("What the agents read and where they send what they make (mail and calendar, a tablet, a drive), with "),
								createVNode("strong", null, "Read"),
								createTextVNode(" and "),
								createVNode("strong", null, "Send"),
								createTextVNode(".")
							])]),
							createVNode("tr", null, [createVNode("td", null, "Accounts"), createVNode("td", null, "The AIs the agents think, speak and listen with: on the left, those connected and those available; on the right, the one picked, with its accounts in their order of use.")]),
							createVNode("tr", null, [createVNode("td", null, "Machine"), createVNode("td", null, "The version of Alta OS, the language, how the guard repairs and where it sends alerts, what the server may do, and the first install with a link to its steps.")])
						])]),
						createVNode("p", null, [
							createTextVNode("On Channels, Sources and Accounts, each row says its state, whether it was set at setup, by hand or brought by a chart, and which charts use it. A row that a chart brings opens that chart ("),
							createVNode("strong", null, "Manage"),
							createTextVNode("), or the drawer that adds it ("),
							createVNode("strong", null, "Connect"),
							createTextVNode("). "),
							createVNode("strong", null, "Add a source"),
							createTextVNode(" and "),
							createVNode("strong", null, "Add an account"),
							createTextVNode(" list what the Mac can still take, each with what adds it.")
						]),
						createVNode("p", null, [
							createTextVNode("An AI can hold several accounts, such as two Claude subscriptions. "),
							createVNode("strong", null, "Add another … account"),
							createTextVNode(" adds one, and the arrows set the order. The agents use the first; when it reaches its limit, they switch to the next and the task goes on, then they come back to the first as soon as its limit resets. This needs a runtime that keeps several accounts: OpenClaw does, Hermes Agent does not.")
						]),
						createVNode("p", null, [
							createVNode("strong", null, "Use"),
							createTextVNode(" on a provider in "),
							createVNode("strong", null, "Add an account"),
							createTextVNode(", or "),
							createVNode("strong", null, "Change"),
							createTextVNode(" on a line of "),
							createVNode("strong", null, "Which does what"),
							createTextVNode(" on Machine (the parts of the Mac: a local model, a browser, a database), opens a drawer: the providers the Mac can take (those it cannot are greyed with why, the current one marked), then what changes: the agents that follow the default, those that keep their own, and where what they are asked now goes. One button applies the change; each of those agents then gets a new revision with the new provider, and a provider not connected yet is connected right after. The same from a terminal: "),
							createVNode("code", null, "alta system bind mind gemini"),
							createTextVNode(" shows the plan, "),
							createVNode("code", null, "--yes"),
							createTextVNode(" applies it. "),
							createVNode("strong", null, "Change"),
							createTextVNode(" on an agent of "),
							createVNode("strong", null, "An agent on its own"),
							createTextVNode(" opens that chart's own change. A source another chart still uses cannot be removed: its page says which charts use it.")
						]),
						createVNode("p", null, [
							createVNode("strong", null, "Charts"),
							createTextVNode(" has three tabs: "),
							createVNode("strong", null, "Discover"),
							createTextVNode(" (what can be added), "),
							createVNode("strong", null, "Added"),
							createTextVNode(" (what is on the Mac, with its state) and "),
							createVNode("strong", null, "Updates"),
							createTextVNode(" (a newer version waiting). Each card says what the chart uses: a ticked name is already connected in System, a dashed one is connected while adding the chart, then stays in System. The drawer that adds a chart says the same under "),
							createVNode("strong", null, "What it uses"),
							createTextVNode(", before its one button.")
						]),
						createVNode("p", null, [createVNode("strong", null, "See everything, object by object"), createTextVNode(" on the overview lists what runs on the Mac by kind: charts, agents, skills, automations, connections. Each row says its role, where it comes from, whether it is as installed (sync) and whether it works (health). A click opens the details on the right.")]),
						createVNode("p", null, [
							createTextVNode("A chart you install with "),
							createVNode("code", null, "alta install"),
							createTextVNode(" appears here as a release. The "),
							createVNode("strong", null, "Flows"),
							createTextVNode(" page lists the flows of the Mac and their runs. The "),
							createVNode("strong", null, "Apps"),
							createTextVNode(" page lists the apps built on Alta OS, those to come, and how to "),
							createVNode("a", { href: "#apps" }, "add one"),
							createTextVNode(". "),
							createVNode("strong", null, "Alta Company"),
							createTextVNode(", the workspace of a team and its agents, is listed there under "),
							createVNode("strong", null, "Coming soon"),
							createTextVNode(", with a link to "),
							createVNode("a", { href: "/company/" }, "its documentation"),
							createTextVNode(".")
						])
					]),
					_: 1
				})
			];
		}),
		_: 1
	}, _parent));
	_push(`<h2 id="how-the-alta-command-finds-it" tabindex="-1">How the alta command finds it <a class="header-anchor" href="#how-the-alta-command-finds-it" aria-label="Permalink to “How the alta command finds it”">​</a></h2><p>While its server runs, Alta OS writes its address and token to <code>~/.local/share/alta/server.json</code>, readable by your user only, and removes the file when it stops. <code>alta install</code>, <code>alta status</code> and the other commands that need a machine read that file: no <code>--server</code>, no token to copy. To check that <code>alta</code> finds the app:</p><div class="alta-code is-terminal" data-lines="1"><div class="alta-code-head"><span class="alta-code-label">Terminal</span></div><div class="language-sh" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#B392F0;">alta</span><span style="color:#9ECBFF;"> status</span></span></code></pre></div></div><p>The first line says when the machine was last read. If the app is not running, the command says <code>no server of this machine is running</code>: open Alta OS and run it again.</p><h2 id="where-it-keeps-things" tabindex="-1">Where it keeps things <a class="header-anchor" href="#where-it-keeps-things" aria-label="Permalink to “Where it keeps things”">​</a></h2><table tabindex="0"><thead><tr><th>Where</th><th>What</th></tr></thead><tbody><tr><td><code>/Applications/Alta OS.app</code></td><td>The app.</td></tr><tr><td><code>~/alta_system/alta-os</code></td><td>The copy of the engine every command runs from.</td></tr><tr><td><code>~/.local/share/alta</code></td><td>The machine&#39;s state: its releases, the charts installed from a folder (<code>charts/local/</code>), the server&#39;s address while it runs.</td></tr><tr><td><code>~/Library/Logs/Alta OS</code></td><td>One log per start of the server. <strong>Help &gt; Logs…</strong> in the app&#39;s menu opens the folder.</td></tr></tbody></table><h2 id="quit-and-uninstall" tabindex="-1">Quit and uninstall <a class="header-anchor" href="#quit-and-uninstall" aria-label="Permalink to “Quit and uninstall”">​</a></h2><p>Quitting Alta OS (<strong>Alta OS &gt; Quit Alta OS</strong>, or Cmd+Q) stops its server and every program it started: nothing is left running, and <code>alta</code> can no longer reach the machine. What the Setup installed (OpenClaw, the agents, the services) keeps running on its own.</p><p>To remove the app, quit it and move <strong>Alta OS</strong> from Applications to the Trash. Its folders stay: <code>~/alta_system/alta-os</code>, <code>~/.local/share/alta</code> and the logs. Delete them by hand only if you want to forget the machine&#39;s releases too. To undo what a chart installed, run <code>alta uninstall</code> on it while the app is still there.</p><h2 id="from-a-checkout" tabindex="-1">From a checkout <a class="header-anchor" href="#from-a-checkout" aria-label="Permalink to “From a checkout”">​</a></h2><p>To work on Alta OS itself, run the app from a copy of the repository. Node 22.18 or later is needed.</p><div class="alta-code is-terminal" data-lines="4"><div class="alta-code-head"><span class="alta-code-label">Terminal</span></div><div class="language-sh" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#B392F0;">git</span><span style="color:#9ECBFF;"> clone</span><span style="color:#9ECBFF;"> https://github.com/altasystem-ai/alta.git</span></span>
<span class="line"><span style="color:#79B8FF;">cd</span><span style="color:#9ECBFF;"> alta</span></span>
<span class="line"><span style="color:#B392F0;">npm</span><span style="color:#9ECBFF;"> install</span></span>
<span class="line"><span style="color:#B392F0;">npm</span><span style="color:#9ECBFF;"> run</span><span style="color:#9ECBFF;"> app</span></span></code></pre></div></div><p><code>npm run app</code> builds the pages and opens the same window. From a checkout, the buttons that change the Mac stay off: each step can be planned and read, not run. To turn them on, on a Mac you are ready to change:</p><div class="alta-code is-terminal" data-lines="1"><div class="alta-code-head"><span class="alta-code-label">Terminal</span></div><div class="language-sh" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#B392F0;">npm</span><span style="color:#9ECBFF;"> run</span><span style="color:#9ECBFF;"> app</span><span style="color:#79B8FF;"> --</span><span style="color:#79B8FF;"> --actions</span></span></code></pre></div></div><p><code>npm run app -- --demo</code> shows a demo machine instead, and reads nothing of yours. A run from a checkout uses the checkout itself: it does not copy the engine to <code>~/alta_system/alta-os</code>.</p><h2 id="apps" tabindex="-1">Add an app <a class="header-anchor" href="#apps" aria-label="Permalink to “Add an app”">​</a></h2><p>An app for Alta OS adds pages of its own to the window, next to Charts, Flows and System. It reads the machine through Alta OS and acts on it with the same plan cards. An app is a folder:</p><div class="language-text" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span>my-app/</span></span>
<span class="line"><span>  alta-app.json      the manifest: its id, name, summary, version and entries</span></span>
<span class="line"><span>  icon.svg           its icon (optional)</span></span>
<span class="line"><span>  view/index.html    its page, built by the app&#39;s own build</span></span></code></pre></div><p>The manifest follows the format <a href="/reference/advanced/specs/alta-app-0.1">alta.app/0.1</a>. <code>alta lint</code> checks it with its folder, like a chart:</p><div class="alta-code is-terminal" data-lines="1"><div class="alta-code-head"><span class="alta-code-label">Terminal</span></div><div class="language-sh" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#B392F0;">alta</span><span style="color:#9ECBFF;"> lint</span><span style="color:#9ECBFF;"> my-app</span></span></code></pre></div></div><p>Then, from the checkout, open Alta OS with the app:</p><div class="alta-code is-terminal" data-lines="1"><div class="alta-code-head"><span class="alta-code-label">Terminal</span></div><div class="language-sh" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#B392F0;">npm</span><span style="color:#9ECBFF;"> run</span><span style="color:#9ECBFF;"> app</span><span style="color:#79B8FF;"> --</span><span style="color:#79B8FF;"> --app=my-app</span></span></code></pre></div></div><p>The app appears on the <strong>Apps</strong> page; a click opens its page in the window. <code>--app</code> can be given more than once. The built Mac app reads only the apps built into it.</p>`);
	_push(ssrRenderComponent(_component_NextSteps, { items: [
		{
			title: "Quickstart",
			text: "A first chart in 5 minutes, with the CLI alone.",
			link: "/start/quickstart",
			kind: "tutorial"
		},
		{
			title: "Install a chart on a Mac",
			text: "Install the chart of the Quickstart through the app.",
			link: "/start/first-install",
			kind: "tutorial"
		},
		{
			title: "How Alta works",
			text: "From a folder on your disk to an agent on a machine.",
			link: "/start/how-it-works",
			kind: "concept"
		}
	] }, null, _parent));
	_push(`</div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("start/alta-os.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var alta_os_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, alta_os_default as default };
