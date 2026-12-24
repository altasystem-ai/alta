import { createTextVNode, createVNode, resolveComponent, useSSRContext, withCtx } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/charts/guides/spaces.md
var __pageData = JSON.parse("{\"title\":\"Install an agent in a space\",\"description\":\"Choose whether a chart is installed in each space or once per machine, give its agents a role, and share a connection with the other charts of the space.\",\"frontmatter\":{\"title\":\"Install an agent in a space\",\"type\":\"guide\",\"description\":\"Choose whether a chart is installed in each space or once per machine, give its agents a role, and share a connection with the other charts of the space.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/charts/guides/spaces.md\"}]]},\"headers\":[],\"relativePath\":\"charts/guides/spaces.md\",\"filePath\":\"charts/guides/spaces.md\"}");
var _sfc_main = { name: "charts/guides/spaces.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_Prereqs = resolveComponent("Prereqs");
	const _component_Steps = resolveComponent("Steps");
	const _component_Step = resolveComponent("Step");
	const _component_ErrorRef = resolveComponent("ErrorRef");
	const _component_NextSteps = resolveComponent("NextSteps");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="install-an-agent-in-a-space" tabindex="-1">Install an agent in a space <a class="header-anchor" href="#install-an-agent-in-a-space" aria-label="Permalink to “Install an agent in a space”">​</a></h1><p>By the end of this page, your chart says where it is installed on a machine that has several spaces: once in each space or once per machine, with the role its agents hold and the connections of the space it uses. <code>alta lint</code> checks every field of this page, with no Alta OS on the machine.</p><p>A machine holds one or more <strong>spaces</strong>: named partitions, each with its own chart instances, its connections and its place to talk. The owner names them; your chart never knows what a space is for.</p>`);
	_push(ssrRenderComponent(_component_Prereqs, { time: "15 minutes" }, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<ul${_scopeId}><li${_scopeId}>The <code${_scopeId}>alta</code> command: <a href="/start/install"${_scopeId}>Install the CLI</a>.</li><li${_scopeId}>An agent chart: the one of the <a href="/start/quickstart"${_scopeId}>Quickstart</a>, or a new one made with the first command below.</li></ul>`);
			else return [createVNode("ul", null, [createVNode("li", null, [
				createTextVNode("The "),
				createVNode("code", null, "alta"),
				createTextVNode(" command: "),
				createVNode("a", { href: "/start/install" }, "Install the CLI"),
				createTextVNode(".")
			]), createVNode("li", null, [
				createTextVNode("An agent chart: the one of the "),
				createVNode("a", { href: "/start/quickstart" }, "Quickstart"),
				createTextVNode(", or a new one made with the first command below.")
			])])];
		}),
		_: 1
	}, _parent));
	_push(`<div class="alta-code is-terminal" data-lines="2"><div class="alta-code-head"><span class="alta-code-label">Terminal</span></div><div class="language-sh" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#B392F0;">alta</span><span style="color:#9ECBFF;"> chart</span><span style="color:#9ECBFF;"> new</span><span style="color:#9ECBFF;"> social-posts</span><span style="color:#79B8FF;"> --kind</span><span style="color:#9ECBFF;"> agent</span></span>
<span class="line"><span style="color:#B392F0;">alta</span><span style="color:#9ECBFF;"> lint</span><span style="color:#9ECBFF;"> social-posts</span></span></code></pre></div></div>`);
	_push(ssrRenderComponent(_component_Steps, null, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) {
				_push(ssrRenderComponent(_component_Step, {
					title: "Choose the scope",
					id: "scope"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`<p${_scopeId}>An agent or team chart is installed in a space by default: each space gets its own instance, with its own values, its own sign-ins and its own agents. Every other kind is installed once per machine. Write the field when the default does not fit:</p><div class="alta-code is-file" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>chart.json: space</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>&quot;space&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;scope&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;machine&quot;</span><span style="color:#E1E4E8;"${_scopeId}> }</span></span></code></pre></div></div><ul${_scopeId}><li${_scopeId}>A <code${_scopeId}>system</code>, <code${_scopeId}>runtime</code>, <code${_scopeId}>package</code> or <code${_scopeId}>skill</code> chart is always installed once per machine, and so is a chart that lists <code${_scopeId}>services</code> or <code${_scopeId}>hooks</code>: with <code${_scopeId}>&quot;scope&quot;: &quot;space&quot;</code>, <code${_scopeId}>alta lint</code> reports `);
							_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.space" }, null, _parent, _scopeId));
							_push(`.</li><li${_scopeId}>A chart whose agents allow the machine&#39;s memory (<code${_scopeId}>mcp.gbrain.*</code>) is of the machine scope by default. With <code${_scopeId}>&quot;scope&quot;: &quot;space&quot;</code> it is refused, because what the machine&#39;s memory holds was written by the agents of every space: `);
							_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.space-cross" }, null, _parent, _scopeId));
							_push(`.</li><li${_scopeId}>A <code${_scopeId}>module</code> or <code${_scopeId}>content</code> chart may also say <code${_scopeId}>&quot;scope&quot;: &quot;project&quot;</code>: it is installed once per project of a space, and declares no agent. It may declare automations: each names a role of the space as its agent (<code${_scopeId}>&quot;agent&quot;: &quot;role:lead&quot;</code>, with <code${_scopeId}>lead</code> in <code${_scopeId}>requires</code>), and a part <code${_scopeId}>automation.enable</code> creates it in the project. The example <code${_scopeId}>examples/chart-module/project-review</code> is one; otherwise <code${_scopeId}>alta lint</code> reports `);
							_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.project-scope" }, null, _parent, _scopeId));
							_push(`.</li><li${_scopeId}>A new version may not change the scope: the owner removes the chart, then installs the new one.</li></ul>`);
						} else return [
							createVNode("p", null, "An agent or team chart is installed in a space by default: each space gets its own instance, with its own values, its own sign-ins and its own agents. Every other kind is installed once per machine. Write the field when the default does not fit:"),
							createVNode("div", {
								class: "alta-code is-file",
								"data-lines": "1"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json: space")]), createVNode("div", {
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"space\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"scope\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"machine\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " }")
								])])])
							])]),
							createVNode("ul", null, [
								createVNode("li", null, [
									createTextVNode("A "),
									createVNode("code", null, "system"),
									createTextVNode(", "),
									createVNode("code", null, "runtime"),
									createTextVNode(", "),
									createVNode("code", null, "package"),
									createTextVNode(" or "),
									createVNode("code", null, "skill"),
									createTextVNode(" chart is always installed once per machine, and so is a chart that lists "),
									createVNode("code", null, "services"),
									createTextVNode(" or "),
									createVNode("code", null, "hooks"),
									createTextVNode(": with "),
									createVNode("code", null, "\"scope\": \"space\""),
									createTextVNode(", "),
									createVNode("code", null, "alta lint"),
									createTextVNode(" reports "),
									createVNode(_component_ErrorRef, { id: "chart.space" }),
									createTextVNode(".")
								]),
								createVNode("li", null, [
									createTextVNode("A chart whose agents allow the machine's memory ("),
									createVNode("code", null, "mcp.gbrain.*"),
									createTextVNode(") is of the machine scope by default. With "),
									createVNode("code", null, "\"scope\": \"space\""),
									createTextVNode(" it is refused, because what the machine's memory holds was written by the agents of every space: "),
									createVNode(_component_ErrorRef, { id: "chart.space-cross" }),
									createTextVNode(".")
								]),
								createVNode("li", null, [
									createTextVNode("A "),
									createVNode("code", null, "module"),
									createTextVNode(" or "),
									createVNode("code", null, "content"),
									createTextVNode(" chart may also say "),
									createVNode("code", null, "\"scope\": \"project\""),
									createTextVNode(": it is installed once per project of a space, and declares no agent. It may declare automations: each names a role of the space as its agent ("),
									createVNode("code", null, "\"agent\": \"role:lead\""),
									createTextVNode(", with "),
									createVNode("code", null, "lead"),
									createTextVNode(" in "),
									createVNode("code", null, "requires"),
									createTextVNode("), and a part "),
									createVNode("code", null, "automation.enable"),
									createTextVNode(" creates it in the project. The example "),
									createVNode("code", null, "examples/chart-module/project-review"),
									createTextVNode(" is one; otherwise "),
									createVNode("code", null, "alta lint"),
									createTextVNode(" reports "),
									createVNode(_component_ErrorRef, { id: "chart.project-scope" }),
									createTextVNode(".")
								]),
								createVNode("li", null, "A new version may not change the scope: the owner removes the chart, then installs the new one.")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Give an agent a role",
					id: "role"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`<p${_scopeId}>A role is a word your chart gives one of its agents in its space. <code${_scopeId}>lead</code> is the only word with a meaning: the agent that speaks for the space to the owner. Any other word is yours, so that another chart can count on it. The value is the id of an agent of the chart, here <code${_scopeId}>director</code>:</p><div class="alta-code is-file" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>chart.json: space</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>&quot;space&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;roles&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;lead&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;director&quot;</span><span style="color:#E1E4E8;"${_scopeId}> } }</span></span></code></pre></div></div><p${_scopeId}>A chart that needs another chart&#39;s role in the same space says so in <code${_scopeId}>requires</code>. It waits, greyed in the catalog, until a chart of the space holds that role:</p><div class="alta-code is-file" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>chart.json: space</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>&quot;space&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;roles&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;marketing&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;writer&quot;</span><span style="color:#E1E4E8;"${_scopeId}> }, </span><span style="color:#79B8FF;"${_scopeId}>&quot;requires&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span><span style="color:#9ECBFF;"${_scopeId}>&quot;lead&quot;</span><span style="color:#E1E4E8;"${_scopeId}>] }</span></span></code></pre></div></div><p${_scopeId}>A role is held by one agent of a space at most, and an agent holds one role at most. <code${_scopeId}>alta lint</code> reports `);
							_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.space" }, null, _parent, _scopeId));
							_push(` for more than four roles, the role <code${_scopeId}>member</code> (every agent of a space that is not its lead is a member), a role given to an agent the chart does not have, or a role listed in <code${_scopeId}>requires</code> that the chart itself gives.</p><p${_scopeId}>Two things to know before choosing <code${_scopeId}>lead</code>:</p><ul${_scopeId}><li${_scopeId}>In the space <code${_scopeId}>default</code>, the machine&#39;s main agent can already hold <code${_scopeId}>lead</code>. A chart that gives <code${_scopeId}>lead</code> to an agent of its own is then refused there (<code${_scopeId}>RoleTaken</code>), unless it adds <code${_scopeId}>&quot;main&quot;: &quot;lead&quot;</code>: in that space, its agent is the main agent.</li><li${_scopeId}>An agent with another role that may write to the owner (<code${_scopeId}>channel.send</code>) gets the warning `);
							_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.owner-channel" }, null, _parent, _scopeId));
							_push(`. The lead speaks to the owner; a member asks through a step of a flow done by a person.</li></ul>`);
						} else return [
							createVNode("p", null, [
								createTextVNode("A role is a word your chart gives one of its agents in its space. "),
								createVNode("code", null, "lead"),
								createTextVNode(" is the only word with a meaning: the agent that speaks for the space to the owner. Any other word is yours, so that another chart can count on it. The value is the id of an agent of the chart, here "),
								createVNode("code", null, "director"),
								createTextVNode(":")
							]),
							createVNode("div", {
								class: "alta-code is-file",
								"data-lines": "1"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json: space")]), createVNode("div", {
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"space\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"roles\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"lead\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"director\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " } }")
								])])])
							])]),
							createVNode("p", null, [
								createTextVNode("A chart that needs another chart's role in the same space says so in "),
								createVNode("code", null, "requires"),
								createTextVNode(". It waits, greyed in the catalog, until a chart of the space holds that role:")
							]),
							createVNode("div", {
								class: "alta-code is-file",
								"data-lines": "1"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json: space")]), createVNode("div", {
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"space\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"roles\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"marketing\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"writer\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " }, "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"requires\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"lead\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, "] }")
								])])])
							])]),
							createVNode("p", null, [
								createTextVNode("A role is held by one agent of a space at most, and an agent holds one role at most. "),
								createVNode("code", null, "alta lint"),
								createTextVNode(" reports "),
								createVNode(_component_ErrorRef, { id: "chart.space" }),
								createTextVNode(" for more than four roles, the role "),
								createVNode("code", null, "member"),
								createTextVNode(" (every agent of a space that is not its lead is a member), a role given to an agent the chart does not have, or a role listed in "),
								createVNode("code", null, "requires"),
								createTextVNode(" that the chart itself gives.")
							]),
							createVNode("p", null, [
								createTextVNode("Two things to know before choosing "),
								createVNode("code", null, "lead"),
								createTextVNode(":")
							]),
							createVNode("ul", null, [createVNode("li", null, [
								createTextVNode("In the space "),
								createVNode("code", null, "default"),
								createTextVNode(", the machine's main agent can already hold "),
								createVNode("code", null, "lead"),
								createTextVNode(". A chart that gives "),
								createVNode("code", null, "lead"),
								createTextVNode(" to an agent of its own is then refused there ("),
								createVNode("code", null, "RoleTaken"),
								createTextVNode("), unless it adds "),
								createVNode("code", null, "\"main\": \"lead\""),
								createTextVNode(": in that space, its agent is the main agent.")
							]), createVNode("li", null, [
								createTextVNode("An agent with another role that may write to the owner ("),
								createVNode("code", null, "channel.send"),
								createTextVNode(") gets the warning "),
								createVNode(_component_ErrorRef, { id: "chart.owner-channel" }),
								createTextVNode(". The lead speaks to the owner; a member asks through a step of a flow done by a person.")
							])])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Share a connection with the space",
					id: "share"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`<p${_scopeId}>An MCP server your chart declares with <code${_scopeId}>&quot;share&quot;: &quot;space&quot;</code> is registered once for the whole space, with its secrets asked once:</p><div class="alta-code is-file" data-lines="8"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>chart.json: mcp</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>&quot;posts&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;title&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;The posts calendar of the space&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Le calendrier des publications de l&#39;espace&quot;</span><span style="color:#E1E4E8;"${_scopeId}> },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;from&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;url&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;https://mcp.example.com/posts&quot;</span><span style="color:#E1E4E8;"${_scopeId}> },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;headers&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;Authorization&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Bearer secret:key&quot;</span><span style="color:#E1E4E8;"${_scopeId}> },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;secrets&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;key&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;label&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Key of the posts calendar&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Clé du calendrier des publications&quot;</span><span style="color:#E1E4E8;"${_scopeId}> } } },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;tools&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span><span style="color:#9ECBFF;"${_scopeId}>&quot;list_posts&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#9ECBFF;"${_scopeId}>&quot;plan_post&quot;</span><span style="color:#E1E4E8;"${_scopeId}>],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;share&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;space&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>}</span></span></code></pre></div></div><p${_scopeId}>A server reached at an address is an online service. Declare it in <code${_scopeId}>external.services</code> and set <code${_scopeId}>&quot;locality&quot;: &quot;cloud&quot;</code>, as <a href="/charts/guides/declare-services"${_scopeId}>Declare online services</a> shows: without them, <code${_scopeId}>alta lint</code> reports `);
							_push(ssrRenderComponent(_component_ErrorRef, { id: "external.undeclared" }, null, _parent, _scopeId));
							_push(` and `);
							_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.locality-floor" }, null, _parent, _scopeId));
							_push(`.</p><p${_scopeId}>Another chart of the space uses the server with <code${_scopeId}>uses</code>, and its agents name its tools (<code${_scopeId}>mcp.posts.list_posts</code>) as if it declared the server:</p><div class="alta-code is-file" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>chart.json: space</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>&quot;space&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;uses&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span><span style="color:#9ECBFF;"${_scopeId}>&quot;mcp:posts&quot;</span><span style="color:#E1E4E8;"${_scopeId}>] }</span></span></code></pre></div></div><p${_scopeId}>With no chart of the space that declares it, the chart that uses it waits (<code${_scopeId}>ConnectionMissing</code>). Only a chart installed in a space shares a server: <code${_scopeId}>share</code> in a chart of the machine scope is refused with `);
							_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.space-cross" }, null, _parent, _scopeId));
							_push(`.</p>`);
						} else return [
							createVNode("p", null, [
								createTextVNode("An MCP server your chart declares with "),
								createVNode("code", null, "\"share\": \"space\""),
								createTextVNode(" is registered once for the whole space, with its secrets asked once:")
							]),
							createVNode("div", {
								class: "alta-code is-file",
								"data-lines": "8"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json: mcp")]), createVNode("div", {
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
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "\"posts\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"title\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"en\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"The posts calendar of the space\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"fr\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Le calendrier des publications de l'espace\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"from\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"url\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"https://mcp.example.com/posts\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"headers\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"Authorization\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Bearer secret:key\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"secrets\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"key\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"label\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"en\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Key of the posts calendar\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"fr\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Clé du calendrier des publications\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " } } },")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"tools\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"list_posts\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"plan_post\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "],")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"share\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"space\"")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "}")])
								])])
							])]),
							createVNode("p", null, [
								createTextVNode("A server reached at an address is an online service. Declare it in "),
								createVNode("code", null, "external.services"),
								createTextVNode(" and set "),
								createVNode("code", null, "\"locality\": \"cloud\""),
								createTextVNode(", as "),
								createVNode("a", { href: "/charts/guides/declare-services" }, "Declare online services"),
								createTextVNode(" shows: without them, "),
								createVNode("code", null, "alta lint"),
								createTextVNode(" reports "),
								createVNode(_component_ErrorRef, { id: "external.undeclared" }),
								createTextVNode(" and "),
								createVNode(_component_ErrorRef, { id: "chart.locality-floor" }),
								createTextVNode(".")
							]),
							createVNode("p", null, [
								createTextVNode("Another chart of the space uses the server with "),
								createVNode("code", null, "uses"),
								createTextVNode(", and its agents name its tools ("),
								createVNode("code", null, "mcp.posts.list_posts"),
								createTextVNode(") as if it declared the server:")
							]),
							createVNode("div", {
								class: "alta-code is-file",
								"data-lines": "1"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json: space")]), createVNode("div", {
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"space\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"uses\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"mcp:posts\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, "] }")
								])])])
							])]),
							createVNode("p", null, [
								createTextVNode("With no chart of the space that declares it, the chart that uses it waits ("),
								createVNode("code", null, "ConnectionMissing"),
								createTextVNode("). Only a chart installed in a space shares a server: "),
								createVNode("code", null, "share"),
								createTextVNode(" in a chart of the machine scope is refused with "),
								createVNode(_component_ErrorRef, { id: "chart.space-cross" }),
								createTextVNode(".")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Write names the runtime can tell apart",
					id: "names"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`<p${_scopeId}>In a space other than <code${_scopeId}>default</code>, the runtime knows your agent as <code${_scopeId}>&lt;space&gt;--&lt;id&gt;</code>: <code${_scopeId}>atelier-nord--writer</code>. Your chart always writes its own ids; the machine gives the runtime its names. Two rules follow:</p><ul${_scopeId}><li${_scopeId}>An agent id, an automation key, an MCP server id, a role or a flow id never holds <code${_scopeId}>--</code>: `);
							_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.name-dash" }, null, _parent, _scopeId));
							_push(`.</li><li${_scopeId}>No MCP server id starts with <code${_scopeId}>alta-</code>, the names of the machine&#39;s own server for each instance: `);
							_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.mcp-alta" }, null, _parent, _scopeId));
							_push(`.</li></ul><p${_scopeId}>An agent&#39;s files may say which space they serve, with two render marks: <code${_scopeId}>{{space}}</code> (its id) and <code${_scopeId}>{{space_title}}</code> (the owner&#39;s name for it).</p><div class="alta-code is-file" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>agents/director/SOUL.md</span></div><div class="language-md" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>md</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>The agent that speaks for {{space_title}} to {{owner_display}}.</span></span></code></pre></div></div>`);
						} else return [
							createVNode("p", null, [
								createTextVNode("In a space other than "),
								createVNode("code", null, "default"),
								createTextVNode(", the runtime knows your agent as "),
								createVNode("code", null, "<space>--<id>"),
								createTextVNode(": "),
								createVNode("code", null, "atelier-nord--writer"),
								createTextVNode(". Your chart always writes its own ids; the machine gives the runtime its names. Two rules follow:")
							]),
							createVNode("ul", null, [createVNode("li", null, [
								createTextVNode("An agent id, an automation key, an MCP server id, a role or a flow id never holds "),
								createVNode("code", null, "--"),
								createTextVNode(": "),
								createVNode(_component_ErrorRef, { id: "chart.name-dash" }),
								createTextVNode(".")
							]), createVNode("li", null, [
								createTextVNode("No MCP server id starts with "),
								createVNode("code", null, "alta-"),
								createTextVNode(", the names of the machine's own server for each instance: "),
								createVNode(_component_ErrorRef, { id: "chart.mcp-alta" }),
								createTextVNode(".")
							])]),
							createVNode("p", null, [
								createTextVNode("An agent's files may say which space they serve, with two render marks: "),
								createVNode("code", null, "{{space}}"),
								createTextVNode(" (its id) and "),
								createVNode("code", null, "{{space_title}}"),
								createTextVNode(" (the owner's name for it).")
							]),
							createVNode("div", {
								class: "alta-code is-file",
								"data-lines": "1"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "agents/director/SOUL.md")]), createVNode("div", {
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
								}, [createVNode("code", null, [createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "The agent that speaks for {{space_title}} to {{owner_display}}.")])])])
							])])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Check the chart",
					id: "check"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> lint</span><span style="color:#9ECBFF;"${_scopeId}> social-posts</span></span></code></pre></div></div><p${_scopeId}>The first line reads <code${_scopeId}>ok social-posts (chart)</code> and the last one counts <code${_scopeId}>0 errors</code>. A chart made with <code${_scopeId}>alta chart new</code> keeps one warning, <code${_scopeId}>chart.source-placeholder</code>, until its <code${_scopeId}>source</code> is filled. On an error, the line names the field and the rule, and the <a href="/reference/errors"${_scopeId}>errors page</a> gives the fix.</p>`);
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, " social-posts")
							])])])
						])]), createVNode("p", null, [
							createTextVNode("The first line reads "),
							createVNode("code", null, "ok social-posts (chart)"),
							createTextVNode(" and the last one counts "),
							createVNode("code", null, "0 errors"),
							createTextVNode(". A chart made with "),
							createVNode("code", null, "alta chart new"),
							createTextVNode(" keeps one warning, "),
							createVNode("code", null, "chart.source-placeholder"),
							createTextVNode(", until its "),
							createVNode("code", null, "source"),
							createTextVNode(" is filled. On an error, the line names the field and the rule, and the "),
							createVNode("a", { href: "/reference/errors" }, "errors page"),
							createTextVNode(" gives the fix.")
						])];
					}),
					_: 1
				}, _parent, _scopeId));
			} else return [
				createVNode(_component_Step, {
					title: "Choose the scope",
					id: "scope"
				}, {
					default: withCtx(() => [
						createVNode("p", null, "An agent or team chart is installed in a space by default: each space gets its own instance, with its own values, its own sign-ins and its own agents. Every other kind is installed once per machine. Write the field when the default does not fit:"),
						createVNode("div", {
							class: "alta-code is-file",
							"data-lines": "1"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json: space")]), createVNode("div", {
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"space\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
								createVNode("span", { style: { "color": "#79B8FF" } }, "\"scope\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"machine\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, " }")
							])])])
						])]),
						createVNode("ul", null, [
							createVNode("li", null, [
								createTextVNode("A "),
								createVNode("code", null, "system"),
								createTextVNode(", "),
								createVNode("code", null, "runtime"),
								createTextVNode(", "),
								createVNode("code", null, "package"),
								createTextVNode(" or "),
								createVNode("code", null, "skill"),
								createTextVNode(" chart is always installed once per machine, and so is a chart that lists "),
								createVNode("code", null, "services"),
								createTextVNode(" or "),
								createVNode("code", null, "hooks"),
								createTextVNode(": with "),
								createVNode("code", null, "\"scope\": \"space\""),
								createTextVNode(", "),
								createVNode("code", null, "alta lint"),
								createTextVNode(" reports "),
								createVNode(_component_ErrorRef, { id: "chart.space" }),
								createTextVNode(".")
							]),
							createVNode("li", null, [
								createTextVNode("A chart whose agents allow the machine's memory ("),
								createVNode("code", null, "mcp.gbrain.*"),
								createTextVNode(") is of the machine scope by default. With "),
								createVNode("code", null, "\"scope\": \"space\""),
								createTextVNode(" it is refused, because what the machine's memory holds was written by the agents of every space: "),
								createVNode(_component_ErrorRef, { id: "chart.space-cross" }),
								createTextVNode(".")
							]),
							createVNode("li", null, [
								createTextVNode("A "),
								createVNode("code", null, "module"),
								createTextVNode(" or "),
								createVNode("code", null, "content"),
								createTextVNode(" chart may also say "),
								createVNode("code", null, "\"scope\": \"project\""),
								createTextVNode(": it is installed once per project of a space, and declares no agent. It may declare automations: each names a role of the space as its agent ("),
								createVNode("code", null, "\"agent\": \"role:lead\""),
								createTextVNode(", with "),
								createVNode("code", null, "lead"),
								createTextVNode(" in "),
								createVNode("code", null, "requires"),
								createTextVNode("), and a part "),
								createVNode("code", null, "automation.enable"),
								createTextVNode(" creates it in the project. The example "),
								createVNode("code", null, "examples/chart-module/project-review"),
								createTextVNode(" is one; otherwise "),
								createVNode("code", null, "alta lint"),
								createTextVNode(" reports "),
								createVNode(_component_ErrorRef, { id: "chart.project-scope" }),
								createTextVNode(".")
							]),
							createVNode("li", null, "A new version may not change the scope: the owner removes the chart, then installs the new one.")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Give an agent a role",
					id: "role"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("A role is a word your chart gives one of its agents in its space. "),
							createVNode("code", null, "lead"),
							createTextVNode(" is the only word with a meaning: the agent that speaks for the space to the owner. Any other word is yours, so that another chart can count on it. The value is the id of an agent of the chart, here "),
							createVNode("code", null, "director"),
							createTextVNode(":")
						]),
						createVNode("div", {
							class: "alta-code is-file",
							"data-lines": "1"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json: space")]), createVNode("div", {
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"space\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
								createVNode("span", { style: { "color": "#79B8FF" } }, "\"roles\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
								createVNode("span", { style: { "color": "#79B8FF" } }, "\"lead\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"director\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, " } }")
							])])])
						])]),
						createVNode("p", null, [
							createTextVNode("A chart that needs another chart's role in the same space says so in "),
							createVNode("code", null, "requires"),
							createTextVNode(". It waits, greyed in the catalog, until a chart of the space holds that role:")
						]),
						createVNode("div", {
							class: "alta-code is-file",
							"data-lines": "1"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json: space")]), createVNode("div", {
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"space\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
								createVNode("span", { style: { "color": "#79B8FF" } }, "\"roles\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
								createVNode("span", { style: { "color": "#79B8FF" } }, "\"marketing\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"writer\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, " }, "),
								createVNode("span", { style: { "color": "#79B8FF" } }, "\"requires\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"lead\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, "] }")
							])])])
						])]),
						createVNode("p", null, [
							createTextVNode("A role is held by one agent of a space at most, and an agent holds one role at most. "),
							createVNode("code", null, "alta lint"),
							createTextVNode(" reports "),
							createVNode(_component_ErrorRef, { id: "chart.space" }),
							createTextVNode(" for more than four roles, the role "),
							createVNode("code", null, "member"),
							createTextVNode(" (every agent of a space that is not its lead is a member), a role given to an agent the chart does not have, or a role listed in "),
							createVNode("code", null, "requires"),
							createTextVNode(" that the chart itself gives.")
						]),
						createVNode("p", null, [
							createTextVNode("Two things to know before choosing "),
							createVNode("code", null, "lead"),
							createTextVNode(":")
						]),
						createVNode("ul", null, [createVNode("li", null, [
							createTextVNode("In the space "),
							createVNode("code", null, "default"),
							createTextVNode(", the machine's main agent can already hold "),
							createVNode("code", null, "lead"),
							createTextVNode(". A chart that gives "),
							createVNode("code", null, "lead"),
							createTextVNode(" to an agent of its own is then refused there ("),
							createVNode("code", null, "RoleTaken"),
							createTextVNode("), unless it adds "),
							createVNode("code", null, "\"main\": \"lead\""),
							createTextVNode(": in that space, its agent is the main agent.")
						]), createVNode("li", null, [
							createTextVNode("An agent with another role that may write to the owner ("),
							createVNode("code", null, "channel.send"),
							createTextVNode(") gets the warning "),
							createVNode(_component_ErrorRef, { id: "chart.owner-channel" }),
							createTextVNode(". The lead speaks to the owner; a member asks through a step of a flow done by a person.")
						])])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Share a connection with the space",
					id: "share"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("An MCP server your chart declares with "),
							createVNode("code", null, "\"share\": \"space\""),
							createTextVNode(" is registered once for the whole space, with its secrets asked once:")
						]),
						createVNode("div", {
							class: "alta-code is-file",
							"data-lines": "8"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json: mcp")]), createVNode("div", {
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
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "\"posts\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "  \"title\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"en\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"The posts calendar of the space\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"fr\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Le calendrier des publications de l'espace\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "  \"from\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"url\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"https://mcp.example.com/posts\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "  \"headers\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"Authorization\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Bearer secret:key\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "  \"secrets\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"key\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"label\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"en\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Key of the posts calendar\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"fr\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Clé du calendrier des publications\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " } } },")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "  \"tools\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"list_posts\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"plan_post\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, "],")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "  \"share\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"space\"")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "}")])
							])])
						])]),
						createVNode("p", null, [
							createTextVNode("A server reached at an address is an online service. Declare it in "),
							createVNode("code", null, "external.services"),
							createTextVNode(" and set "),
							createVNode("code", null, "\"locality\": \"cloud\""),
							createTextVNode(", as "),
							createVNode("a", { href: "/charts/guides/declare-services" }, "Declare online services"),
							createTextVNode(" shows: without them, "),
							createVNode("code", null, "alta lint"),
							createTextVNode(" reports "),
							createVNode(_component_ErrorRef, { id: "external.undeclared" }),
							createTextVNode(" and "),
							createVNode(_component_ErrorRef, { id: "chart.locality-floor" }),
							createTextVNode(".")
						]),
						createVNode("p", null, [
							createTextVNode("Another chart of the space uses the server with "),
							createVNode("code", null, "uses"),
							createTextVNode(", and its agents name its tools ("),
							createVNode("code", null, "mcp.posts.list_posts"),
							createTextVNode(") as if it declared the server:")
						]),
						createVNode("div", {
							class: "alta-code is-file",
							"data-lines": "1"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json: space")]), createVNode("div", {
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"space\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
								createVNode("span", { style: { "color": "#79B8FF" } }, "\"uses\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"mcp:posts\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, "] }")
							])])])
						])]),
						createVNode("p", null, [
							createTextVNode("With no chart of the space that declares it, the chart that uses it waits ("),
							createVNode("code", null, "ConnectionMissing"),
							createTextVNode("). Only a chart installed in a space shares a server: "),
							createVNode("code", null, "share"),
							createTextVNode(" in a chart of the machine scope is refused with "),
							createVNode(_component_ErrorRef, { id: "chart.space-cross" }),
							createTextVNode(".")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Write names the runtime can tell apart",
					id: "names"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("In a space other than "),
							createVNode("code", null, "default"),
							createTextVNode(", the runtime knows your agent as "),
							createVNode("code", null, "<space>--<id>"),
							createTextVNode(": "),
							createVNode("code", null, "atelier-nord--writer"),
							createTextVNode(". Your chart always writes its own ids; the machine gives the runtime its names. Two rules follow:")
						]),
						createVNode("ul", null, [createVNode("li", null, [
							createTextVNode("An agent id, an automation key, an MCP server id, a role or a flow id never holds "),
							createVNode("code", null, "--"),
							createTextVNode(": "),
							createVNode(_component_ErrorRef, { id: "chart.name-dash" }),
							createTextVNode(".")
						]), createVNode("li", null, [
							createTextVNode("No MCP server id starts with "),
							createVNode("code", null, "alta-"),
							createTextVNode(", the names of the machine's own server for each instance: "),
							createVNode(_component_ErrorRef, { id: "chart.mcp-alta" }),
							createTextVNode(".")
						])]),
						createVNode("p", null, [
							createTextVNode("An agent's files may say which space they serve, with two render marks: "),
							createVNode("code", null, "{{space}}"),
							createTextVNode(" (its id) and "),
							createVNode("code", null, "{{space_title}}"),
							createTextVNode(" (the owner's name for it).")
						]),
						createVNode("div", {
							class: "alta-code is-file",
							"data-lines": "1"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "agents/director/SOUL.md")]), createVNode("div", {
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
							}, [createVNode("code", null, [createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "The agent that speaks for {{space_title}} to {{owner_display}}.")])])])
						])])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Check the chart",
					id: "check"
				}, {
					default: withCtx(() => [createVNode("div", {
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
							createVNode("span", { style: { "color": "#9ECBFF" } }, " social-posts")
						])])])
					])]), createVNode("p", null, [
						createTextVNode("The first line reads "),
						createVNode("code", null, "ok social-posts (chart)"),
						createTextVNode(" and the last one counts "),
						createVNode("code", null, "0 errors"),
						createTextVNode(". A chart made with "),
						createVNode("code", null, "alta chart new"),
						createTextVNode(" keeps one warning, "),
						createVNode("code", null, "chart.source-placeholder"),
						createTextVNode(", until its "),
						createVNode("code", null, "source"),
						createTextVNode(" is filled. On an error, the line names the field and the rule, and the "),
						createVNode("a", { href: "/reference/errors" }, "errors page"),
						createTextVNode(" gives the fix.")
					])]),
					_: 1
				})
			];
		}),
		_: 1
	}, _parent));
	_push(`<p>A role, a requirement, a use or a shared server added in a new version is asked again when the owner upgrades.</p><p>The repository holds two charts of one space: <a href="https://github.com/altasystem-ai/alta/tree/main/examples/chart-agent/space-lead" target="_blank" rel="noreferrer"><code>space-lead</code></a>, a lead that shares a server, and <a href="https://github.com/altasystem-ai/alta/tree/main/examples/chart-agent/social-posts" target="_blank" rel="noreferrer"><code>social-posts</code></a>, a member that needs the lead and uses the server.</p>`);
	_push(ssrRenderComponent(_component_NextSteps, { items: [
		{
			title: "Share what a space knows",
			text: "Blocks of knowledge the charts of a space read and write.",
			link: "/charts/guides/space-knowledge",
			kind: "guide"
		},
		{
			title: "Agents that talk to each other",
			text: "Threads between the agents of a space, by role.",
			link: "/charts/guides/agent-threads",
			kind: "guide"
		},
		{
			title: "alta.spaces/0.1",
			text: "The standard: spaces, instances, roles and refusals.",
			link: "/reference/advanced/specs/alta-spaces-0.1",
			kind: "reference"
		}
	] }, null, _parent));
	_push(`</div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("charts/guides/spaces.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var spaces_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, spaces_default as default };
