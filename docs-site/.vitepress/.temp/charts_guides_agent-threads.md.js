import { createTextVNode, createVNode, resolveComponent, useSSRContext, withCtx } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/charts/guides/agent-threads.md
var __pageData = JSON.parse("{\"title\":\"Agents that talk to each other\",\"description\":\"Let an agent of your chart hand work to an agent of another chart of the same space, or ask it a question, and get the result back.\",\"frontmatter\":{\"title\":\"Agents that talk to each other\",\"type\":\"guide\",\"description\":\"Let an agent of your chart hand work to an agent of another chart of the same space, or ask it a question, and get the result back.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/charts/guides/agent-threads.md\"}]]},\"headers\":[],\"relativePath\":\"charts/guides/agent-threads.md\",\"filePath\":\"charts/guides/agent-threads.md\"}");
var _sfc_main = { name: "charts/guides/agent-threads.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_Prereqs = resolveComponent("Prereqs");
	const _component_Steps = resolveComponent("Steps");
	const _component_Step = resolveComponent("Step");
	const _component_ErrorRef = resolveComponent("ErrorRef");
	const _component_NextSteps = resolveComponent("NextSteps");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="agents-that-talk-to-each-other" tabindex="-1">Agents that talk to each other <a class="header-anchor" href="#agents-that-talk-to-each-other" aria-label="Permalink to “Agents that talk to each other”">​</a></h1><p>By the end of this page, an agent of your chart hands work to an agent of another chart of the same space, or asks it a question, and gets the result back. Both charts pass <code>alta lint</code>, and <code>alta template</code> shows what the owner agrees to.</p><p>A <strong>thread</strong> is a short conversation between two agents of two charts of one space: one opens it with a subject and a message, the other answers, and it ends with a result. The machine relays every turn; neither agent reaches the other by itself. Both charts must name each other, or no thread opens.</p>`);
	_push(ssrRenderComponent(_component_Prereqs, { time: "20 minutes" }, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<ul${_scopeId}><li${_scopeId}>The <code${_scopeId}>alta</code> command: <a href="/start/install"${_scopeId}>Install the CLI</a>.</li><li${_scopeId}>Two agent charts meant for one space, a lead and a member: <a href="/charts/guides/spaces"${_scopeId}>Install an agent in a space</a>. Here they are the folders <code${_scopeId}>lead</code> and <code${_scopeId}>writer</code>.</li><li${_scopeId}>To see a thread move: a machine with Alta OS and both charts installed in the same space (<a href="/start/first-install"${_scopeId}>Install a chart on a Mac</a>). The steps below need none.</li></ul>`);
			else return [createVNode("ul", null, [
				createVNode("li", null, [
					createTextVNode("The "),
					createVNode("code", null, "alta"),
					createTextVNode(" command: "),
					createVNode("a", { href: "/start/install" }, "Install the CLI"),
					createTextVNode(".")
				]),
				createVNode("li", null, [
					createTextVNode("Two agent charts meant for one space, a lead and a member: "),
					createVNode("a", { href: "/charts/guides/spaces" }, "Install an agent in a space"),
					createTextVNode(". Here they are the folders "),
					createVNode("code", null, "lead"),
					createTextVNode(" and "),
					createVNode("code", null, "writer"),
					createTextVNode(".")
				]),
				createVNode("li", null, [
					createTextVNode("To see a thread move: a machine with Alta OS and both charts installed in the same space ("),
					createVNode("a", { href: "/start/first-install" }, "Install a chart on a Mac"),
					createTextVNode("). The steps below need none.")
				])
			])];
		}),
		_: 1
	}, _parent));
	_push(`<div class="alta-code is-terminal" data-lines="1"><div class="alta-code-head"><span class="alta-code-label">Terminal</span></div><div class="language-sh" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#B392F0;">alta</span><span style="color:#9ECBFF;"> template</span><span style="color:#9ECBFF;"> lead</span></span></code></pre></div></div><p>For each agent that holds a role in its space and declares no <code>threads</code>, <code>alta template</code> prints a block to copy into the agent&#39;s entry. The steps below fill it.</p>`);
	_push(ssrRenderComponent(_component_Steps, null, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) {
				_push(ssrRenderComponent(_component_Step, {
					title: "The lead: whom it asks, whom it answers",
					id: "lead"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`<p${_scopeId}>In the lead&#39;s <code${_scopeId}>chart.json</code>, give its agent a <code${_scopeId}>threads</code> block and the two tools of threads:</p><div class="alta-code is-file" data-lines="2"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>lead/chart.json: the agent</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>&quot;permissions&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;tools&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;allow&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span><span style="color:#9ECBFF;"${_scopeId}>&quot;fs.read&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#9ECBFF;"${_scopeId}>&quot;fs.write&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#9ECBFF;"${_scopeId}>&quot;thread.open&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#9ECBFF;"${_scopeId}>&quot;thread.read&quot;</span><span style="color:#E1E4E8;"${_scopeId}>], </span><span style="color:#79B8FF;"${_scopeId}>&quot;deny&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span><span style="color:#9ECBFF;"${_scopeId}>&quot;shell.run&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#9ECBFF;"${_scopeId}>&quot;web.browse&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#9ECBFF;"${_scopeId}>&quot;channel.send&quot;</span><span style="color:#E1E4E8;"${_scopeId}>] } },</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>&quot;threads&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;open&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [{ </span><span style="color:#79B8FF;"${_scopeId}>&quot;role&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;member&quot;</span><span style="color:#E1E4E8;"${_scopeId}> }], </span><span style="color:#79B8FF;"${_scopeId}>&quot;answer&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [{ </span><span style="color:#79B8FF;"${_scopeId}>&quot;role&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;member&quot;</span><span style="color:#E1E4E8;"${_scopeId}> }], </span><span style="color:#79B8FF;"${_scopeId}>&quot;limits&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;turns&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#79B8FF;"${_scopeId}>6</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;perDay&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#79B8FF;"${_scopeId}>20</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;timeout&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;2h&quot;</span><span style="color:#E1E4E8;"${_scopeId}> } }</span></span></code></pre></div></div><ul${_scopeId}><li${_scopeId}><code${_scopeId}>open</code> lists the agents it may open a thread with; <code${_scopeId}>answer</code> the agents that may open one with it. A peer is <code${_scopeId}>{ &quot;role&quot;: &quot;member&quot; }</code> (any agent of the space that is not the lead), <code${_scopeId}>{ &quot;role&quot;: &quot;lead&quot; }</code> or another role of the space, <code${_scopeId}>{ &quot;chart&quot;: &quot;&lt;id&gt;&quot; }</code> (the agents of that chart), or <code${_scopeId}>{ &quot;chart&quot;: &quot;&lt;id&gt;&quot;, &quot;agent&quot;: &quot;&lt;id&gt;&quot; }</code>.</li><li${_scopeId}><code${_scopeId}>limits</code> bounds the threads it opens: turns per thread (2 to 12, 6 by default), threads per day (1 to 50, 20 by default), how long the other agent may take on a turn (90s to 48h, 30m by default).</li><li${_scopeId}><code${_scopeId}>thread.open</code> goes to the agent that declares <code${_scopeId}>open</code>, and only to it. <code${_scopeId}>thread.read</code> goes with <code${_scopeId}>open</code> or <code${_scopeId}>answer</code>. A block without its tool is `);
							_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.threads-tool" }, null, _parent, _scopeId));
							_push(`.</li></ul><p${_scopeId}>The role itself is given in the chart&#39;s <code${_scopeId}>space</code>: the lead writes <code${_scopeId}>&quot;space&quot;: { &quot;roles&quot;: { &quot;lead&quot;: &quot;director&quot; } }</code>, and a member that needs a lead in its space writes <code${_scopeId}>&quot;space&quot;: { &quot;requires&quot;: [&quot;lead&quot;] }</code>. An agent that holds no role is a member.</p>`);
						} else return [
							createVNode("p", null, [
								createTextVNode("In the lead's "),
								createVNode("code", null, "chart.json"),
								createTextVNode(", give its agent a "),
								createVNode("code", null, "threads"),
								createTextVNode(" block and the two tools of threads:")
							]),
							createVNode("div", {
								class: "alta-code is-file",
								"data-lines": "2"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "lead/chart.json: the agent")]), createVNode("div", {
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
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"permissions\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"tools\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"allow\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"fs.read\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"fs.write\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"thread.open\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"thread.read\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "], "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"deny\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"shell.run\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"web.browse\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"channel.send\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "] } },")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"threads\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"open\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": [{ "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"role\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"member\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " }], "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"answer\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": [{ "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"role\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"member\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " }], "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"limits\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"turns\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "6"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"perDay\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "20"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"timeout\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"2h\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " } }")
									])
								])])
							])]),
							createVNode("ul", null, [
								createVNode("li", null, [
									createVNode("code", null, "open"),
									createTextVNode(" lists the agents it may open a thread with; "),
									createVNode("code", null, "answer"),
									createTextVNode(" the agents that may open one with it. A peer is "),
									createVNode("code", null, "{ \"role\": \"member\" }"),
									createTextVNode(" (any agent of the space that is not the lead), "),
									createVNode("code", null, "{ \"role\": \"lead\" }"),
									createTextVNode(" or another role of the space, "),
									createVNode("code", null, "{ \"chart\": \"<id>\" }"),
									createTextVNode(" (the agents of that chart), or "),
									createVNode("code", null, "{ \"chart\": \"<id>\", \"agent\": \"<id>\" }"),
									createTextVNode(".")
								]),
								createVNode("li", null, [createVNode("code", null, "limits"), createTextVNode(" bounds the threads it opens: turns per thread (2 to 12, 6 by default), threads per day (1 to 50, 20 by default), how long the other agent may take on a turn (90s to 48h, 30m by default).")]),
								createVNode("li", null, [
									createVNode("code", null, "thread.open"),
									createTextVNode(" goes to the agent that declares "),
									createVNode("code", null, "open"),
									createTextVNode(", and only to it. "),
									createVNode("code", null, "thread.read"),
									createTextVNode(" goes with "),
									createVNode("code", null, "open"),
									createTextVNode(" or "),
									createVNode("code", null, "answer"),
									createTextVNode(". A block without its tool is "),
									createVNode(_component_ErrorRef, { id: "chart.threads-tool" }),
									createTextVNode(".")
								])
							]),
							createVNode("p", null, [
								createTextVNode("The role itself is given in the chart's "),
								createVNode("code", null, "space"),
								createTextVNode(": the lead writes "),
								createVNode("code", null, "\"space\": { \"roles\": { \"lead\": \"director\" } }"),
								createTextVNode(", and a member that needs a lead in its space writes "),
								createVNode("code", null, "\"space\": { \"requires\": [\"lead\"] }"),
								createTextVNode(". An agent that holds no role is a member.")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "The member: the work it takes",
					id: "member"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`<p${_scopeId}>In the member&#39;s <code${_scopeId}>chart.json</code>, <code${_scopeId}>answer</code> names the lead and <code${_scopeId}>tasks</code> the work it takes from it:</p><div class="alta-code is-file" data-lines="8"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>writer/chart.json: the agent&#39;s threads</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>&quot;threads&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;answer&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [{ </span><span style="color:#79B8FF;"${_scopeId}>&quot;role&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;lead&quot;</span><span style="color:#E1E4E8;"${_scopeId}> }],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;open&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [{ </span><span style="color:#79B8FF;"${_scopeId}>&quot;role&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;lead&quot;</span><span style="color:#E1E4E8;"${_scopeId}> }],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;tasks&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [{ </span><span style="color:#79B8FF;"${_scopeId}>&quot;name&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;post.draft&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;title&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Draft a post&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Rédiger un post&quot;</span><span style="color:#E1E4E8;"${_scopeId}> },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;summary&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;The subject of the post and the pictures to show.&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Le sujet du post et les images à montrer.&quot;</span><span style="color:#E1E4E8;"${_scopeId}> },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;result&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;files&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;timeout&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;2h&quot;</span><span style="color:#E1E4E8;"${_scopeId}> }]</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>}</span></span></code></pre></div></div><p${_scopeId}>A task has a name unique in the chart (<code${_scopeId}>post.draft</code>), a title in English and French, and its result: <code${_scopeId}>note</code> (a note of 500 characters) or <code${_scopeId}>files</code> (files written in the thread&#39;s result folder). <code${_scopeId}>tasks</code> needs <code${_scopeId}>answer</code>: without it, <code${_scopeId}>alta lint</code> reports `);
							_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.threads" }, null, _parent, _scopeId));
							_push(`.</p>`);
						} else return [
							createVNode("p", null, [
								createTextVNode("In the member's "),
								createVNode("code", null, "chart.json"),
								createTextVNode(", "),
								createVNode("code", null, "answer"),
								createTextVNode(" names the lead and "),
								createVNode("code", null, "tasks"),
								createTextVNode(" the work it takes from it:")
							]),
							createVNode("div", {
								class: "alta-code is-file",
								"data-lines": "8"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "writer/chart.json: the agent's threads")]), createVNode("div", {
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
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "\"threads\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"answer\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": [{ "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"role\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"lead\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " }],")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"open\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": [{ "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"role\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"lead\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " }],")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"tasks\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": [{ "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"name\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"post.draft\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"title\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"en\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Draft a post\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"fr\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Rédiger un post\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"summary\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"en\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"The subject of the post and the pictures to show.\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"fr\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Le sujet du post et les images à montrer.\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"result\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"files\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"timeout\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"2h\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " }]")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "}")])
								])])
							])]),
							createVNode("p", null, [
								createTextVNode("A task has a name unique in the chart ("),
								createVNode("code", null, "post.draft"),
								createTextVNode("), a title in English and French, and its result: "),
								createVNode("code", null, "note"),
								createTextVNode(" (a note of 500 characters) or "),
								createVNode("code", null, "files"),
								createTextVNode(" (files written in the thread's result folder). "),
								createVNode("code", null, "tasks"),
								createTextVNode(" needs "),
								createVNode("code", null, "answer"),
								createTextVNode(": without it, "),
								createVNode("code", null, "alta lint"),
								createTextVNode(" reports "),
								createVNode(_component_ErrorRef, { id: "chart.threads" }),
								createTextVNode(".")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Say how a turn ends",
					id: "turn"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>An agent never calls a tool to answer. Its answer to the machine&#39;s message is the turn, ended with one line of JSON:</p><table tabindex="0"${_scopeId}><thead${_scopeId}><tr${_scopeId}><th${_scopeId}>Last line</th><th${_scopeId}>Means</th></tr></thead><tbody${_scopeId}><tr${_scopeId}><td${_scopeId}>none, or <code${_scopeId}>{&quot;thread&quot;:&quot;reply&quot;}</code></td><td${_scopeId}>the answer goes to the other agent</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>{&quot;thread&quot;:&quot;done&quot;,&quot;note&quot;:&quot;…&quot;}</code></td><td${_scopeId}>the thread ends with its result; on a task, only the agent that takes it says so</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>{&quot;thread&quot;:&quot;declined&quot;,&quot;note&quot;:&quot;…&quot;}</code></td><td${_scopeId}>the work is not this agent&#39;s</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>{&quot;refused&quot;:&quot;why&quot;}</code></td><td${_scopeId}>it must not be done</td></tr></tbody></table><p${_scopeId}>Write it in the agent&#39;s own instructions (<code${_scopeId}>agents/&lt;id&gt;/AGENTS.md</code>). Every message of a thread says that the words come from another agent of the space, not from the owner: a thread approves nothing, spends nothing, publishes nothing, and never carries a secret.</p>`);
						else return [
							createVNode("p", null, "An agent never calls a tool to answer. Its answer to the machine's message is the turn, ended with one line of JSON:"),
							createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [createVNode("th", null, "Last line"), createVNode("th", null, "Means")])]), createVNode("tbody", null, [
								createVNode("tr", null, [createVNode("td", null, [createTextVNode("none, or "), createVNode("code", null, "{\"thread\":\"reply\"}")]), createVNode("td", null, "the answer goes to the other agent")]),
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "{\"thread\":\"done\",\"note\":\"…\"}")]), createVNode("td", null, "the thread ends with its result; on a task, only the agent that takes it says so")]),
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "{\"thread\":\"declined\",\"note\":\"…\"}")]), createVNode("td", null, "the work is not this agent's")]),
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "{\"refused\":\"why\"}")]), createVNode("td", null, "it must not be done")])
							])]),
							createVNode("p", null, [
								createTextVNode("Write it in the agent's own instructions ("),
								createVNode("code", null, "agents/<id>/AGENTS.md"),
								createTextVNode("). Every message of a thread says that the words come from another agent of the space, not from the owner: a thread approves nothing, spends nothing, publishes nothing, and never carries a secret.")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Check both charts",
					id: "check"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`<div class="alta-code is-terminal" data-lines="2"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> lint</span><span style="color:#9ECBFF;"${_scopeId}> lead</span><span style="color:#9ECBFF;"${_scopeId}> writer</span></span>
<span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> template</span><span style="color:#9ECBFF;"${_scopeId}> writer</span><span style="color:#79B8FF;"${_scopeId}> --consent</span></span></code></pre></div></div><p${_scopeId}><code${_scopeId}>alta lint</code> prints <code${_scopeId}>ok lead (chart)</code>, <code${_scopeId}>ok writer (chart)</code> and <code${_scopeId}>2 checked, 0 errors</code>. <code${_scopeId}>alta template --consent</code> prints the lines the owner agrees to, among them whom the agent may ask, who may ask it (<code${_scopeId}>the lead agent of the space</code>), the work it takes (<code${_scopeId}>Draft a post</code>) and its limits.</p><p${_scopeId}>A warning `);
							_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.threads-outward" }, null, _parent, _scopeId));
							_push(` means an agent that answers threads can also act outside: another chart&#39;s words would then reach a tool that publishes or browses. Give those tools to an agent that answers no thread.</p>`);
						} else return [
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
										createVNode("span", { style: { "color": "#9ECBFF" } }, " lint"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " lead"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " writer")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#B392F0" } }, "alta"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " template"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " writer"),
										createVNode("span", { style: { "color": "#79B8FF" } }, " --consent")
									])
								])])
							])]),
							createVNode("p", null, [
								createVNode("code", null, "alta lint"),
								createTextVNode(" prints "),
								createVNode("code", null, "ok lead (chart)"),
								createTextVNode(", "),
								createVNode("code", null, "ok writer (chart)"),
								createTextVNode(" and "),
								createVNode("code", null, "2 checked, 0 errors"),
								createTextVNode(". "),
								createVNode("code", null, "alta template --consent"),
								createTextVNode(" prints the lines the owner agrees to, among them whom the agent may ask, who may ask it ("),
								createVNode("code", null, "the lead agent of the space"),
								createTextVNode("), the work it takes ("),
								createVNode("code", null, "Draft a post"),
								createTextVNode(") and its limits.")
							]),
							createVNode("p", null, [
								createTextVNode("A warning "),
								createVNode(_component_ErrorRef, { id: "chart.threads-outward" }),
								createTextVNode(" means an agent that answers threads can also act outside: another chart's words would then reach a tool that publishes or browses. Give those tools to an agent that answers no thread.")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
			} else return [
				createVNode(_component_Step, {
					title: "The lead: whom it asks, whom it answers",
					id: "lead"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("In the lead's "),
							createVNode("code", null, "chart.json"),
							createTextVNode(", give its agent a "),
							createVNode("code", null, "threads"),
							createTextVNode(" block and the two tools of threads:")
						]),
						createVNode("div", {
							class: "alta-code is-file",
							"data-lines": "2"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "lead/chart.json: the agent")]), createVNode("div", {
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
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"permissions\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"tools\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"allow\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"fs.read\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"fs.write\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"thread.open\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"thread.read\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, "], "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"deny\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"shell.run\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"web.browse\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"channel.send\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, "] } },")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"threads\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"open\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": [{ "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"role\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"member\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " }], "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"answer\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": [{ "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"role\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"member\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " }], "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"limits\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"turns\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "6"),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"perDay\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "20"),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"timeout\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"2h\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " } }")
								])
							])])
						])]),
						createVNode("ul", null, [
							createVNode("li", null, [
								createVNode("code", null, "open"),
								createTextVNode(" lists the agents it may open a thread with; "),
								createVNode("code", null, "answer"),
								createTextVNode(" the agents that may open one with it. A peer is "),
								createVNode("code", null, "{ \"role\": \"member\" }"),
								createTextVNode(" (any agent of the space that is not the lead), "),
								createVNode("code", null, "{ \"role\": \"lead\" }"),
								createTextVNode(" or another role of the space, "),
								createVNode("code", null, "{ \"chart\": \"<id>\" }"),
								createTextVNode(" (the agents of that chart), or "),
								createVNode("code", null, "{ \"chart\": \"<id>\", \"agent\": \"<id>\" }"),
								createTextVNode(".")
							]),
							createVNode("li", null, [createVNode("code", null, "limits"), createTextVNode(" bounds the threads it opens: turns per thread (2 to 12, 6 by default), threads per day (1 to 50, 20 by default), how long the other agent may take on a turn (90s to 48h, 30m by default).")]),
							createVNode("li", null, [
								createVNode("code", null, "thread.open"),
								createTextVNode(" goes to the agent that declares "),
								createVNode("code", null, "open"),
								createTextVNode(", and only to it. "),
								createVNode("code", null, "thread.read"),
								createTextVNode(" goes with "),
								createVNode("code", null, "open"),
								createTextVNode(" or "),
								createVNode("code", null, "answer"),
								createTextVNode(". A block without its tool is "),
								createVNode(_component_ErrorRef, { id: "chart.threads-tool" }),
								createTextVNode(".")
							])
						]),
						createVNode("p", null, [
							createTextVNode("The role itself is given in the chart's "),
							createVNode("code", null, "space"),
							createTextVNode(": the lead writes "),
							createVNode("code", null, "\"space\": { \"roles\": { \"lead\": \"director\" } }"),
							createTextVNode(", and a member that needs a lead in its space writes "),
							createVNode("code", null, "\"space\": { \"requires\": [\"lead\"] }"),
							createTextVNode(". An agent that holds no role is a member.")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "The member: the work it takes",
					id: "member"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("In the member's "),
							createVNode("code", null, "chart.json"),
							createTextVNode(", "),
							createVNode("code", null, "answer"),
							createTextVNode(" names the lead and "),
							createVNode("code", null, "tasks"),
							createTextVNode(" the work it takes from it:")
						]),
						createVNode("div", {
							class: "alta-code is-file",
							"data-lines": "8"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "writer/chart.json: the agent's threads")]), createVNode("div", {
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
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "\"threads\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "  \"answer\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": [{ "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"role\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"lead\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " }],")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "  \"open\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": [{ "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"role\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"lead\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " }],")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "  \"tasks\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": [{ "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"name\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"post.draft\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "    \"title\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"en\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Draft a post\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"fr\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Rédiger un post\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "    \"summary\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"en\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"The subject of the post and the pictures to show.\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"fr\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Le sujet du post et les images à montrer.\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "    \"result\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"files\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"timeout\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"2h\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " }]")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "}")])
							])])
						])]),
						createVNode("p", null, [
							createTextVNode("A task has a name unique in the chart ("),
							createVNode("code", null, "post.draft"),
							createTextVNode("), a title in English and French, and its result: "),
							createVNode("code", null, "note"),
							createTextVNode(" (a note of 500 characters) or "),
							createVNode("code", null, "files"),
							createTextVNode(" (files written in the thread's result folder). "),
							createVNode("code", null, "tasks"),
							createTextVNode(" needs "),
							createVNode("code", null, "answer"),
							createTextVNode(": without it, "),
							createVNode("code", null, "alta lint"),
							createTextVNode(" reports "),
							createVNode(_component_ErrorRef, { id: "chart.threads" }),
							createTextVNode(".")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Say how a turn ends",
					id: "turn"
				}, {
					default: withCtx(() => [
						createVNode("p", null, "An agent never calls a tool to answer. Its answer to the machine's message is the turn, ended with one line of JSON:"),
						createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [createVNode("th", null, "Last line"), createVNode("th", null, "Means")])]), createVNode("tbody", null, [
							createVNode("tr", null, [createVNode("td", null, [createTextVNode("none, or "), createVNode("code", null, "{\"thread\":\"reply\"}")]), createVNode("td", null, "the answer goes to the other agent")]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "{\"thread\":\"done\",\"note\":\"…\"}")]), createVNode("td", null, "the thread ends with its result; on a task, only the agent that takes it says so")]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "{\"thread\":\"declined\",\"note\":\"…\"}")]), createVNode("td", null, "the work is not this agent's")]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "{\"refused\":\"why\"}")]), createVNode("td", null, "it must not be done")])
						])]),
						createVNode("p", null, [
							createTextVNode("Write it in the agent's own instructions ("),
							createVNode("code", null, "agents/<id>/AGENTS.md"),
							createTextVNode("). Every message of a thread says that the words come from another agent of the space, not from the owner: a thread approves nothing, spends nothing, publishes nothing, and never carries a secret.")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Check both charts",
					id: "check"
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, " lint"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " lead"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " writer")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#B392F0" } }, "alta"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " template"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " writer"),
									createVNode("span", { style: { "color": "#79B8FF" } }, " --consent")
								])
							])])
						])]),
						createVNode("p", null, [
							createVNode("code", null, "alta lint"),
							createTextVNode(" prints "),
							createVNode("code", null, "ok lead (chart)"),
							createTextVNode(", "),
							createVNode("code", null, "ok writer (chart)"),
							createTextVNode(" and "),
							createVNode("code", null, "2 checked, 0 errors"),
							createTextVNode(". "),
							createVNode("code", null, "alta template --consent"),
							createTextVNode(" prints the lines the owner agrees to, among them whom the agent may ask, who may ask it ("),
							createVNode("code", null, "the lead agent of the space"),
							createTextVNode("), the work it takes ("),
							createVNode("code", null, "Draft a post"),
							createTextVNode(") and its limits.")
						]),
						createVNode("p", null, [
							createTextVNode("A warning "),
							createVNode(_component_ErrorRef, { id: "chart.threads-outward" }),
							createTextVNode(" means an agent that answers threads can also act outside: another chart's words would then reach a tool that publishes or browses. Give those tools to an agent that answers no thread.")
						])
					]),
					_: 1
				})
			];
		}),
		_: 1
	}, _parent));
	_push(`<h2 id="what-the-owner-sees" tabindex="-1">What the owner sees <a class="header-anchor" href="#what-the-owner-sees" aria-label="Permalink to “What the owner sees”">​</a></h2><p>The install of each chart lists, per agent, whom it may ask, who may ask it and the work it takes. A new peer, a new task or a higher limit in a new version is asked again when the owner upgrades.</p><p>The owner reads every thread and its turns, stops one, or pauses the threads of a space (<code>GET /api/threads</code>, <code>POST /api/threads/&lt;id&gt;/stop</code>, <code>POST /api/threads/pause</code>). The events <code>thread.opened</code>, <code>thread.answered</code> and <code>thread.closed</code> say what happened, never the words, and a flow of the lead&#39;s chart can start on <code>thread.closed</code>.</p><h2 id="on-the-machine" tabindex="-1">On the machine <a class="header-anchor" href="#on-the-machine" aria-label="Permalink to “On the machine”">​</a></h2><ul><li>The owner&#39;s server relays threads only when it was started with <code>--allow-ask</code>, as the Mac app starts it. Without it, <code>thread_open</code> answers why and no thread moves.</li><li>A thread&#39;s files and its result are copied into each agent&#39;s own working folder, under <code>threads/&lt;thread id&gt;/</code>: an agent never reads a path outside its folders.</li><li>The engine adds its own limits: an agent has four threads open at once at most, and a space two hundred a day.</li></ul><p>The two charts of this page are in the repository: <a href="https://github.com/altasystem-ai/alta/tree/main/examples/threads" target="_blank" rel="noreferrer"><code>examples/threads</code></a>.</p>`);
	_push(ssrRenderComponent(_component_NextSteps, { items: [
		{
			title: "Share what a space knows",
			text: "What the agents of a space read and write together.",
			link: "/charts/guides/space-knowledge",
			kind: "guide"
		},
		{
			title: "Emit events",
			text: "Start a flow when a thread closes.",
			link: "/charts/guides/emit-events",
			kind: "guide"
		},
		{
			title: "alta.thread/0.1",
			text: "The format: peers, tasks, limits, turns.",
			link: "/reference/advanced/specs/alta-thread-0.1",
			kind: "reference"
		}
	] }, null, _parent));
	_push(`</div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("charts/guides/agent-threads.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var agent_threads_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, agent_threads_default as default };
