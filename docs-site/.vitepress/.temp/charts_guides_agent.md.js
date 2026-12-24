import { createTextVNode, createVNode, resolveComponent, useSSRContext, withCtx } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/charts/guides/agent.md
var __pageData = JSON.parse("{\"title\":\"Package an agent\",\"description\":\"Turn the skeleton of alta chart new into a complete agent chart: its needs, a value, the agent, a daily schedule, two parts, the proofs and a repair.\",\"frontmatter\":{\"title\":\"Package an agent\",\"type\":\"guide\",\"description\":\"Turn the skeleton of alta chart new into a complete agent chart: its needs, a value, the agent, a daily schedule, two parts, the proofs and a repair.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/charts/guides/agent.md\"}]]},\"headers\":[],\"relativePath\":\"charts/guides/agent.md\",\"filePath\":\"charts/guides/agent.md\"}");
var _sfc_main = { name: "charts/guides/agent.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_Prereqs = resolveComponent("Prereqs");
	const _component_Steps = resolveComponent("Steps");
	const _component_Step = resolveComponent("Step");
	const _component_ErrorRef = resolveComponent("ErrorRef");
	const _component_NextSteps = resolveComponent("NextSteps");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="package-an-agent" tabindex="-1">Package an agent <a class="header-anchor" href="#package-an-agent" aria-label="Permalink to “Package an agent”">​</a></h1><p>By the end of this page, the skeleton that <code>alta chart new</code> writes is a complete agent chart: a morning brief that writes to its owner every day, at the hour they choose, on the channel they chose. <code>alta lint</code> passes it and <code>alta template</code> prints its install plan.</p>`);
	_push(ssrRenderComponent(_component_Prereqs, { time: "20 minutes" }, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<ul${_scopeId}><li${_scopeId}>The <a href="/start/quickstart"${_scopeId}>Quickstart</a>: <code${_scopeId}>alta chart new</code>, <code${_scopeId}>alta lint</code> and <code${_scopeId}>alta template</code>.</li><li${_scopeId}>For the last step only, Alta OS running on the machine: <a href="/start/first-install"${_scopeId}>Install a chart on a Mac</a>.</li></ul>`);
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
				createTextVNode("For the last step only, Alta OS running on the machine: "),
				createVNode("a", { href: "/start/first-install" }, "Install a chart on a Mac"),
				createTextVNode(".")
			])])];
		}),
		_: 1
	}, _parent));
	_push(ssrRenderComponent(_component_Steps, null, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) {
				_push(ssrRenderComponent(_component_Step, {
					title: "Start from the skeleton",
					id: "skeleton"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> chart</span><span style="color:#9ECBFF;"${_scopeId}> new</span><span style="color:#9ECBFF;"${_scopeId}> morning-brief</span><span style="color:#79B8FF;"${_scopeId}> --kind</span><span style="color:#9ECBFF;"${_scopeId}> agent</span></span></code></pre></div></div><p${_scopeId}>The command writes <code${_scopeId}>morning-brief/</code> with one agent, one need (a mind) and one part. Skip it if the folder of the Quickstart is still there.</p><p${_scopeId}>The finished chart is in the repository, at <code${_scopeId}>examples/chart-agent/morning-brief</code>: every <code${_scopeId}>chart.json</code> block below is drawn from it. Its folder holds:</p><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>morning-brief/</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  chart.json                            what it is, needs, does</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  README.md                             what the owner reads first</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  agents/brief/SOUL.md                  who the agent is</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  agents/brief/IDENTITY.md              its name and voice</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  agents/brief/AGENTS.md                what it does</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  automations/morning-brief.message.md  what it is asked daily</span></span></code></pre></div>`);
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, " chart"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " new"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief"),
									createVNode("span", { style: { "color": "#79B8FF" } }, " --kind"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " agent")
								])])])
							])]),
							createVNode("p", null, [
								createTextVNode("The command writes "),
								createVNode("code", null, "morning-brief/"),
								createTextVNode(" with one agent, one need (a mind) and one part. Skip it if the folder of the Quickstart is still there.")
							]),
							createVNode("p", null, [
								createTextVNode("The finished chart is in the repository, at "),
								createVNode("code", null, "examples/chart-agent/morning-brief"),
								createTextVNode(": every "),
								createVNode("code", null, "chart.json"),
								createTextVNode(" block below is drawn from it. Its folder holds:")
							]),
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
									createVNode("span", { class: "line" }, [createVNode("span", null, "morning-brief/")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  chart.json                            what it is, needs, does")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  README.md                             what the owner reads first")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  agents/brief/SOUL.md                  who the agent is")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  agents/brief/IDENTITY.md              its name and voice")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  agents/brief/AGENTS.md                what it does")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  automations/morning-brief.message.md  what it is asked daily")])
								])])
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Say what it needs",
					id: "needs"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`<p${_scopeId}>Replace <code${_scopeId}>needs</code> in <code${_scopeId}>chart.json</code>: a mind to think with, a channel that can write first (<code${_scopeId}>push</code>), and an optional browser signed in to the inbox.</p><div class="alta-code is-file" data-lines="12"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>chart.json: needs</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>{</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;mind&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {},</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;channel&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;features&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span><span style="color:#9ECBFF;"${_scopeId}>&quot;push&quot;</span><span style="color:#E1E4E8;"${_scopeId}>] },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;browser&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;why&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;To read the inbox before it writes the brief.&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Pour lire la boîte mail avant d&#39;écrire le point.&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;sites&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span><span style="color:#9ECBFF;"${_scopeId}>&quot;mail.google.com&quot;</span><span style="color:#E1E4E8;"${_scopeId}>],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;optional&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#79B8FF;"${_scopeId}>true</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>}</span></span></code></pre></div></div><p class="example-source"${_scopeId}><a href="https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/morning-brief/chart.json"${_scopeId}>examples/chart-agent/morning-brief/chart.json#/needs</a></p><p${_scopeId}>The chart names neither Claude nor Telegram: the owner&#39;s own choices are reused, and the engine adds the sign-ins of the provider bound to each need. See <a href="/charts/concepts/needs"${_scopeId}>Needs</a>.</p><p${_scopeId}>A channel that must write first can only be bound to an online provider. Change <code${_scopeId}>&quot;locality&quot;: &quot;local-first&quot;</code> to <code${_scopeId}>&quot;locality&quot;: &quot;cloud&quot;</code>, or <code${_scopeId}>alta lint</code> refuses the chart (`);
							_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.locality-floor" }, null, _parent, _scopeId));
							_push(`).</p>`);
						} else return [
							createVNode("p", null, [
								createTextVNode("Replace "),
								createVNode("code", null, "needs"),
								createTextVNode(" in "),
								createVNode("code", null, "chart.json"),
								createTextVNode(": a mind to think with, a channel that can write first ("),
								createVNode("code", null, "push"),
								createTextVNode("), and an optional browser signed in to the inbox.")
							]),
							createVNode("div", {
								class: "alta-code is-file",
								"data-lines": "12"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json: needs")]), createVNode("div", {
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
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"mind\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {},")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"channel\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"features\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"push\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "] },")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"browser\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"why\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "      \"en\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"To read the inbox before it writes the brief.\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "      \"fr\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Pour lire la boîte mail avant d'écrire le point.\"")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    },")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"sites\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"mail.google.com\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "],")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"optional\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "true")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  }")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "}")])
								])])
							])]),
							createVNode("p", { class: "example-source" }, [createVNode("a", { href: "https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/morning-brief/chart.json" }, "examples/chart-agent/morning-brief/chart.json#/needs")]),
							createVNode("p", null, [
								createTextVNode("The chart names neither Claude nor Telegram: the owner's own choices are reused, and the engine adds the sign-ins of the provider bound to each need. See "),
								createVNode("a", { href: "/charts/concepts/needs" }, "Needs"),
								createTextVNode(".")
							]),
							createVNode("p", null, [
								createTextVNode("A channel that must write first can only be bound to an online provider. Change "),
								createVNode("code", null, "\"locality\": \"local-first\""),
								createTextVNode(" to "),
								createVNode("code", null, "\"locality\": \"cloud\""),
								createTextVNode(", or "),
								createVNode("code", null, "alta lint"),
								createTextVNode(" refuses the chart ("),
								createVNode(_component_ErrorRef, { id: "chart.locality-floor" }),
								createTextVNode(").")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Add the owner's choice",
					id: "values"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>Add <code${_scopeId}>values</code>: the owner picks an hour, asked once at install.</p><div class="alta-code is-file" data-lines="8"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>chart.json: values</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>{</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;hour&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;kind&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;text&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;label&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;At what time?&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;À quelle heure ?&quot;</span><span style="color:#E1E4E8;"${_scopeId}> },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;default&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;07:30&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;pattern&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;^([01][0-9]|2[0-3]):[0-5][0-9]\$&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>}</span></span></code></pre></div></div><p class="example-source"${_scopeId}><a href="https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/morning-brief/chart.json"${_scopeId}>examples/chart-agent/morning-brief/chart.json#/values</a></p><p${_scopeId}><code${_scopeId}>pattern</code> refuses an answer that is not <code${_scopeId}>HH:MM</code>. A value holds what is the chart&#39;s own; it never picks a provider, which is a need. See <a href="/charts/concepts/values"${_scopeId}>Values</a>.</p>`);
						else return [
							createVNode("p", null, [
								createTextVNode("Add "),
								createVNode("code", null, "values"),
								createTextVNode(": the owner picks an hour, asked once at install.")
							]),
							createVNode("div", {
								class: "alta-code is-file",
								"data-lines": "8"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json: values")]), createVNode("div", {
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
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"hour\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"kind\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"text\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"label\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"en\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"At what time?\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"fr\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"À quelle heure ?\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"default\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"07:30\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"pattern\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"^([01][0-9]|2[0-3]):[0-5][0-9]$\"")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  }")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "}")])
								])])
							])]),
							createVNode("p", { class: "example-source" }, [createVNode("a", { href: "https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/morning-brief/chart.json" }, "examples/chart-agent/morning-brief/chart.json#/values")]),
							createVNode("p", null, [
								createVNode("code", null, "pattern"),
								createTextVNode(" refuses an answer that is not "),
								createVNode("code", null, "HH:MM"),
								createTextVNode(". A value holds what is the chart's own; it never picks a provider, which is a need. See "),
								createVNode("a", { href: "/charts/concepts/values" }, "Values"),
								createTextVNode(".")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Describe the agent",
					id: "agent"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`<p${_scopeId}>Replace <code${_scopeId}>agents</code>. <code${_scopeId}>&quot;need:mind&quot;</code> gives the agent the mind bound to that need, <code${_scopeId}>&quot;need:channel&quot;</code> its channel. <code${_scopeId}>allow</code> is the whole list of its tools, and <code${_scopeId}>deny</code> always wins.</p><div class="alta-code is-file fold-m" data-lines="25"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>chart.json: agents</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>[</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;id&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;brief&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;name&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Brief&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Brief&quot;</span><span style="color:#E1E4E8;"${_scopeId}> },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;summary&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;A short brief every morning, on the chosen channel.&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Un court point chaque matin, sur le canal choisi.&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;files&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span><span style="color:#9ECBFF;"${_scopeId}>&quot;SOUL.md&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#9ECBFF;"${_scopeId}>&quot;IDENTITY.md&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#9ECBFF;"${_scopeId}>&quot;AGENTS.md&quot;</span><span style="color:#E1E4E8;"${_scopeId}>],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;model&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;need:mind&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;channel&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;need:channel&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;permissions&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;tools&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;allow&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>          &quot;channel.send&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>          &quot;mcp.gbrain.recall&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>          &quot;web.browse&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>        ],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;deny&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span><span style="color:#9ECBFF;"${_scopeId}>&quot;fs.write&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#9ECBFF;"${_scopeId}>&quot;fs.edit&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#9ECBFF;"${_scopeId}>&quot;shell.run&quot;</span><span style="color:#E1E4E8;"${_scopeId}>]</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;channels&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span><span style="color:#9ECBFF;"${_scopeId}>&quot;need:channel&quot;</span><span style="color:#E1E4E8;"${_scopeId}>]</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;wake&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span><span style="color:#9ECBFF;"${_scopeId}>&quot;morning-brief&quot;</span><span style="color:#E1E4E8;"${_scopeId}>]</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>]</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"${_scopeId}><span class="en"${_scopeId}>Show all 25 lines</span><span class="fr"${_scopeId}>Afficher les 25 lignes</span></button></div><p class="example-source"${_scopeId}><a href="https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/morning-brief/chart.json"${_scopeId}>examples/chart-agent/morning-brief/chart.json#/agents</a></p><p${_scopeId}>The agent&#39;s id is now <code${_scopeId}>brief</code>, so its files live in <code${_scopeId}>agents/brief/</code>. Move the folder and write the third file the chart lists:</p><div class="alta-code is-terminal" data-lines="2"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>mv</span><span style="color:#9ECBFF;"${_scopeId}> morning-brief/agents/morning-brief</span><span style="color:#9ECBFF;"${_scopeId}> morning-brief/agents/brief</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>echo</span><span style="color:#9ECBFF;"${_scopeId}> &quot;Name: Brief. Role: the morning note.&quot;</span><span style="color:#F97583;"${_scopeId}> &gt;</span><span style="color:#9ECBFF;"${_scopeId}> morning-brief/agents/brief/IDENTITY.md</span></span></code></pre></div></div><p${_scopeId}><code${_scopeId}>wake</code> names the automation of the next step: until it exists, <code${_scopeId}>alta lint</code> reports `);
							_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.agent" }, null, _parent, _scopeId));
							_push(`.</p>`);
						} else return [
							createVNode("p", null, [
								createTextVNode("Replace "),
								createVNode("code", null, "agents"),
								createTextVNode(". "),
								createVNode("code", null, "\"need:mind\""),
								createTextVNode(" gives the agent the mind bound to that need, "),
								createVNode("code", null, "\"need:channel\""),
								createTextVNode(" its channel. "),
								createVNode("code", null, "allow"),
								createTextVNode(" is the whole list of its tools, and "),
								createVNode("code", null, "deny"),
								createTextVNode(" always wins.")
							]),
							createVNode("div", {
								class: "alta-code is-file fold-m",
								"data-lines": "25"
							}, [
								createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json: agents")]),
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
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"brief\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"name\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "\"en\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Brief\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "\"fr\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Brief\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"summary\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "      \"en\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"A short brief every morning, on the chosen channel.\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "      \"fr\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Un court point chaque matin, sur le canal choisi.\"")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    },")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"files\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"SOUL.md\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"IDENTITY.md\""),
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
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"channel\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"need:channel\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"permissions\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "      \"tools\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "        \"allow\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "          \"channel.send\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ",")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "          \"mcp.gbrain.recall\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ",")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "          \"web.browse\"")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "        ],")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "        \"deny\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"fs.write\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"fs.edit\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"shell.run\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, "]")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      },")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "      \"channels\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"need:channel\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, "]")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    },")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"wake\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"morning-brief\""),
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
								}, [createVNode("span", { class: "en" }, "Show all 25 lines"), createVNode("span", { class: "fr" }, "Afficher les 25 lignes")])
							]),
							createVNode("p", { class: "example-source" }, [createVNode("a", { href: "https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/morning-brief/chart.json" }, "examples/chart-agent/morning-brief/chart.json#/agents")]),
							createVNode("p", null, [
								createTextVNode("The agent's id is now "),
								createVNode("code", null, "brief"),
								createTextVNode(", so its files live in "),
								createVNode("code", null, "agents/brief/"),
								createTextVNode(". Move the folder and write the third file the chart lists:")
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
										createVNode("span", { style: { "color": "#B392F0" } }, "mv"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief/agents/morning-brief"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief/agents/brief")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "echo"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " \"Name: Brief. Role: the morning note.\""),
										createVNode("span", { style: { "color": "#F97583" } }, " >"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief/agents/brief/IDENTITY.md")
									])
								])])
							])]),
							createVNode("p", null, [
								createVNode("code", null, "wake"),
								createTextVNode(" names the automation of the next step: until it exists, "),
								createVNode("code", null, "alta lint"),
								createTextVNode(" reports "),
								createVNode(_component_ErrorRef, { id: "chart.agent" }),
								createTextVNode(".")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Schedule it",
					id: "schedule"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>Add <code${_scopeId}>automations</code>. Every day at the owner&#39;s hour, the agent receives the message of a file of the chart. <code${_scopeId}>&quot;\$hour&quot;</code> is the value, written as the whole string.</p><div class="alta-code is-file" data-lines="10"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>chart.json: automations</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>[</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;key&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;morning-brief&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;title&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Morning brief&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Point du matin&quot;</span><span style="color:#E1E4E8;"${_scopeId}> },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;agent&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;brief&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;schedule&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;daily&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;\$hour&quot;</span><span style="color:#E1E4E8;"${_scopeId}> },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;message&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;automations/morning-brief.message.md&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;spends&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;model&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>]</span></span></code></pre></div></div><p class="example-source"${_scopeId}><a href="https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/morning-brief/chart.json"${_scopeId}>examples/chart-agent/morning-brief/chart.json#/automations</a></p><p${_scopeId}>Write the message file the automation names:</p><div class="alta-code is-terminal" data-lines="2"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>mkdir</span><span style="color:#9ECBFF;"${_scopeId}> morning-brief/automations</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>echo</span><span style="color:#9ECBFF;"${_scopeId}> &quot;Write today&#39;s morning brief and send it.&quot;</span><span style="color:#F97583;"${_scopeId}> &gt;</span><span style="color:#9ECBFF;"${_scopeId}> morning-brief/automations/morning-brief.message.md</span></span></code></pre></div></div><p${_scopeId}><code${_scopeId}>&quot;spends&quot;: &quot;model&quot;</code> says that a run may cost a model call. An automation is created off: a part turns it on.</p>`);
						else return [
							createVNode("p", null, [
								createTextVNode("Add "),
								createVNode("code", null, "automations"),
								createTextVNode(". Every day at the owner's hour, the agent receives the message of a file of the chart. "),
								createVNode("code", null, "\"$hour\""),
								createTextVNode(" is the value, written as the whole string.")
							]),
							createVNode("div", {
								class: "alta-code is-file",
								"data-lines": "10"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json: automations")]), createVNode("div", {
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
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"morning-brief\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"title\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"en\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Morning brief\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"fr\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Point du matin\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"agent\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"brief\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"schedule\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"daily\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"$hour\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"message\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"automations/morning-brief.message.md\""),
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
							createVNode("p", { class: "example-source" }, [createVNode("a", { href: "https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/morning-brief/chart.json" }, "examples/chart-agent/morning-brief/chart.json#/automations")]),
							createVNode("p", null, "Write the message file the automation names:"),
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
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#B392F0" } }, "mkdir"), createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief/automations")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "echo"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " \"Write today's morning brief and send it.\""),
										createVNode("span", { style: { "color": "#F97583" } }, " >"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief/automations/morning-brief.message.md")
									])
								])])
							])]),
							createVNode("p", null, [createVNode("code", null, "\"spends\": \"model\""), createTextVNode(" says that a run may cost a model call. An automation is created off: a part turns it on.")])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "List the parts, in order",
					id: "parts"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>Replace <code${_scopeId}>parts</code>. Each part names an executor of the <a href="/reference/standards/executors"${_scopeId}>closed list</a>, what it waits for, how it is undone, and the read-only check that proves it.</p><div class="alta-code is-file fold-m" data-lines="24"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>chart.json: parts</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>[</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;id&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;agent&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;do&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;agent.create&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;args&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;agent&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;brief&quot;</span><span style="color:#E1E4E8;"${_scopeId}> },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;requires&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span><span style="color:#9ECBFF;"${_scopeId}>&quot;need:mind&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#9ECBFF;"${_scopeId}>&quot;need:channel&quot;</span><span style="color:#E1E4E8;"${_scopeId}>],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;undo&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;archive&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;proof&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [{ </span><span style="color:#79B8FF;"${_scopeId}>&quot;type&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;agent&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;id&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;brief&quot;</span><span style="color:#E1E4E8;"${_scopeId}> }]</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  },</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;id&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;schedule&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;do&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;automation.enable&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;args&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;key&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;morning-brief&quot;</span><span style="color:#E1E4E8;"${_scopeId}> },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;requires&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span><span style="color:#9ECBFF;"${_scopeId}>&quot;agent&quot;</span><span style="color:#E1E4E8;"${_scopeId}>],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;undo&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;auto&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;proof&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;type&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;automation&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;key&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;morning-brief&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;enabled&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#79B8FF;"${_scopeId}>true</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    ]</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>]</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"${_scopeId}><span class="en"${_scopeId}>Show all 24 lines</span><span class="fr"${_scopeId}>Afficher les 24 lignes</span></button></div><p class="example-source"${_scopeId}><a href="https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/morning-brief/chart.json"${_scopeId}>examples/chart-agent/morning-brief/chart.json#/parts</a></p><p${_scopeId}><code${_scopeId}>agent</code> waits for the mind and the channel to be connected; <code${_scopeId}>schedule</code> waits for <code${_scopeId}>agent</code>. <code${_scopeId}>&quot;undo&quot;: &quot;archive&quot;</code> moves the agent to the archive, and <code${_scopeId}>&quot;undo&quot;: &quot;auto&quot;</code> turns the automation off. See <a href="/charts/concepts/parts"${_scopeId}>Parts</a>.</p>`);
						else return [
							createVNode("p", null, [
								createTextVNode("Replace "),
								createVNode("code", null, "parts"),
								createTextVNode(". Each part names an executor of the "),
								createVNode("a", { href: "/reference/standards/executors" }, "closed list"),
								createTextVNode(", what it waits for, how it is undone, and the read-only check that proves it.")
							]),
							createVNode("div", {
								class: "alta-code is-file fold-m",
								"data-lines": "24"
							}, [
								createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json: parts")]),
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
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"brief\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"requires\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"need:mind\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"need:channel\""),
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
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"brief\""),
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
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"schedule\""),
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
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"morning-brief\""),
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
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"morning-brief\""),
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
								}, [createVNode("span", { class: "en" }, "Show all 24 lines"), createVNode("span", { class: "fr" }, "Afficher les 24 lignes")])
							]),
							createVNode("p", { class: "example-source" }, [createVNode("a", { href: "https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/morning-brief/chart.json" }, "examples/chart-agent/morning-brief/chart.json#/parts")]),
							createVNode("p", null, [
								createVNode("code", null, "agent"),
								createTextVNode(" waits for the mind and the channel to be connected; "),
								createVNode("code", null, "schedule"),
								createTextVNode(" waits for "),
								createVNode("code", null, "agent"),
								createTextVNode(". "),
								createVNode("code", null, "\"undo\": \"archive\""),
								createTextVNode(" moves the agent to the archive, and "),
								createVNode("code", null, "\"undo\": \"auto\""),
								createTextVNode(" turns the automation off. See "),
								createVNode("a", { href: "/charts/concepts/parts" }, "Parts"),
								createTextVNode(".")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Prove it, and offer a repair",
					id: "proofs"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>Replace <code${_scopeId}>proofs</code>. <code${_scopeId}>ready</code> holds when the channel works and the schedule is on: <code${_scopeId}>{ &quot;type&quot;: &quot;need&quot;, &quot;id&quot;: &quot;channel&quot; }</code> is the proof of whichever provider is bound. <code${_scopeId}>alive</code> checks every hour that the brief ran in the last 26 hours.</p><div class="alta-code is-file fold-m" data-lines="24"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>chart.json: proofs</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>{</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;installed&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [{ </span><span style="color:#79B8FF;"${_scopeId}>&quot;type&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;agent&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;id&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;brief&quot;</span><span style="color:#E1E4E8;"${_scopeId}> }],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;ready&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    { </span><span style="color:#79B8FF;"${_scopeId}>&quot;type&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;need&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;id&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;channel&quot;</span><span style="color:#E1E4E8;"${_scopeId}> },</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    { </span><span style="color:#79B8FF;"${_scopeId}>&quot;type&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;automation&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;key&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;morning-brief&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;enabled&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#79B8FF;"${_scopeId}>true</span><span style="color:#E1E4E8;"${_scopeId}> }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  ],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;alive&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;id&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;ran&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;title&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;The morning brief went out&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Le point du matin est parti&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;check&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;type&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;automation&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;key&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;morning-brief&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;ranWithinHours&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#79B8FF;"${_scopeId}>26</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;every&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;1h&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;repair&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span><span style="color:#9ECBFF;"${_scopeId}>&quot;rerun&quot;</span><span style="color:#E1E4E8;"${_scopeId}>],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;part&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;schedule&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  ]</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>}</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"${_scopeId}><span class="en"${_scopeId}>Show all 24 lines</span><span class="fr"${_scopeId}>Afficher les 24 lignes</span></button></div><p class="example-source"${_scopeId}><a href="https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/morning-brief/chart.json"${_scopeId}>examples/chart-agent/morning-brief/chart.json#/proofs</a></p><p${_scopeId}>The <code${_scopeId}>alive</code> proof names a repair, <code${_scopeId}>rerun</code>. Declare it in <code${_scopeId}>repairs</code>:</p><div class="alta-code is-file" data-lines="7"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>chart.json: repairs</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>[</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;id&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;rerun&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;kind&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;automation.rerun&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;args&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;key&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;morning-brief&quot;</span><span style="color:#E1E4E8;"${_scopeId}> }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>]</span></span></code></pre></div></div><p class="example-source"${_scopeId}><a href="https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/morning-brief/chart.json"${_scopeId}>examples/chart-agent/morning-brief/chart.json#/repairs</a></p><p${_scopeId}>Running an automation again needs the capability <code${_scopeId}>ask</code>: write <code${_scopeId}>&quot;capabilities&quot;: [&quot;ask&quot;, &quot;install&quot;]</code>. How a repair is run or asked: <a href="/charts/guides/repairs"${_scopeId}>Declare repairs</a>.</p>`);
						else return [
							createVNode("p", null, [
								createTextVNode("Replace "),
								createVNode("code", null, "proofs"),
								createTextVNode(". "),
								createVNode("code", null, "ready"),
								createTextVNode(" holds when the channel works and the schedule is on: "),
								createVNode("code", null, "{ \"type\": \"need\", \"id\": \"channel\" }"),
								createTextVNode(" is the proof of whichever provider is bound. "),
								createVNode("code", null, "alive"),
								createTextVNode(" checks every hour that the brief ran in the last 26 hours.")
							]),
							createVNode("div", {
								class: "alta-code is-file fold-m",
								"data-lines": "24"
							}, [
								createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json: proofs")]),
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
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"brief\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, " }],")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"ready\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#E1E4E8" } }, "    { "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "\"type\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"need\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "\"id\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"channel\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#E1E4E8" } }, "    { "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "\"type\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"automation\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "\"key\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"morning-brief\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "\"enabled\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "true"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, " }")
										]),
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
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"ran\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "      \"title\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "        \"en\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"The morning brief went out\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "        \"fr\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Le point du matin est parti\"")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      },")]),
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
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"morning-brief\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "        \"ranWithinHours\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "26")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      },")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "      \"every\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"1h\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "      \"repair\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"rerun\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, "],")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "      \"part\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"schedule\"")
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
								}, [createVNode("span", { class: "en" }, "Show all 24 lines"), createVNode("span", { class: "fr" }, "Afficher les 24 lignes")])
							]),
							createVNode("p", { class: "example-source" }, [createVNode("a", { href: "https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/morning-brief/chart.json" }, "examples/chart-agent/morning-brief/chart.json#/proofs")]),
							createVNode("p", null, [
								createTextVNode("The "),
								createVNode("code", null, "alive"),
								createTextVNode(" proof names a repair, "),
								createVNode("code", null, "rerun"),
								createTextVNode(". Declare it in "),
								createVNode("code", null, "repairs"),
								createTextVNode(":")
							]),
							createVNode("div", {
								class: "alta-code is-file",
								"data-lines": "7"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json: repairs")]), createVNode("div", {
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
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"rerun\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"kind\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"automation.rerun\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"args\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"key\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"morning-brief\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " }")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  }")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "]")])
								])])
							])]),
							createVNode("p", { class: "example-source" }, [createVNode("a", { href: "https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/morning-brief/chart.json" }, "examples/chart-agent/morning-brief/chart.json#/repairs")]),
							createVNode("p", null, [
								createTextVNode("Running an automation again needs the capability "),
								createVNode("code", null, "ask"),
								createTextVNode(": write "),
								createVNode("code", null, "\"capabilities\": [\"ask\", \"install\"]"),
								createTextVNode(". How a repair is run or asked: "),
								createVNode("a", { href: "/charts/guides/repairs" }, "Declare repairs"),
								createTextVNode(".")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Check it and read the plan",
					id: "lint"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> lint</span><span style="color:#9ECBFF;"${_scopeId}> morning-brief</span></span></code></pre></div></div><p${_scopeId}>The first line starts with <code${_scopeId}>ok</code> and the last one reads <code${_scopeId}>1 checked, 0 errors, 1 warning</code>. The warning is the placeholder <code${_scopeId}>source</code>, filled when you <a href="/marketplace/publish"${_scopeId}>publish</a>.</p><p${_scopeId}>Then print the install plan with an owner&#39;s answers:</p><div class="alta-code is-terminal" data-lines="2"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>echo</span><span style="color:#9ECBFF;"${_scopeId}> &#39;{ &quot;hour&quot;: &quot;06:45&quot; }&#39;</span><span style="color:#F97583;"${_scopeId}> &gt;</span><span style="color:#9ECBFF;"${_scopeId}> values.json</span></span>
<span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> template</span><span style="color:#9ECBFF;"${_scopeId}> morning-brief</span><span style="color:#79B8FF;"${_scopeId}> --values</span><span style="color:#9ECBFF;"${_scopeId}> values.json</span><span style="color:#79B8FF;"${_scopeId}> --bind</span><span style="color:#9ECBFF;"${_scopeId}> mind=local</span></span></code></pre></div></div><p${_scopeId}><code${_scopeId}>--bind</code> picks a provider for a need, as the owner&#39;s &quot;change&quot; does. The plan shows <code${_scopeId}>hour = &quot;06:45&quot;</code> under <code${_scopeId}>values</code>, the parts <code${_scopeId}>agent</code> and <code${_scopeId}>schedule</code> with their undo, and <code${_scopeId}>Run morning-brief again</code> under <code${_scopeId}>Always asked</code>. Nothing is installed.</p>`);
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, " lint"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief")
								])])])
							])]),
							createVNode("p", null, [
								createTextVNode("The first line starts with "),
								createVNode("code", null, "ok"),
								createTextVNode(" and the last one reads "),
								createVNode("code", null, "1 checked, 0 errors, 1 warning"),
								createTextVNode(". The warning is the placeholder "),
								createVNode("code", null, "source"),
								createTextVNode(", filled when you "),
								createVNode("a", { href: "/marketplace/publish" }, "publish"),
								createTextVNode(".")
							]),
							createVNode("p", null, "Then print the install plan with an owner's answers:"),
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
										createVNode("span", { style: { "color": "#79B8FF" } }, "echo"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " '{ \"hour\": \"06:45\" }'"),
										createVNode("span", { style: { "color": "#F97583" } }, " >"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " values.json")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#B392F0" } }, "alta"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " template"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief"),
										createVNode("span", { style: { "color": "#79B8FF" } }, " --values"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " values.json"),
										createVNode("span", { style: { "color": "#79B8FF" } }, " --bind"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " mind=local")
									])
								])])
							])]),
							createVNode("p", null, [
								createVNode("code", null, "--bind"),
								createTextVNode(" picks a provider for a need, as the owner's \"change\" does. The plan shows "),
								createVNode("code", null, "hour = \"06:45\""),
								createTextVNode(" under "),
								createVNode("code", null, "values"),
								createTextVNode(", the parts "),
								createVNode("code", null, "agent"),
								createTextVNode(" and "),
								createVNode("code", null, "schedule"),
								createTextVNode(" with their undo, and "),
								createVNode("code", null, "Run morning-brief again"),
								createTextVNode(" under "),
								createVNode("code", null, "Always asked"),
								createTextVNode(". Nothing is installed.")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Install it",
					id: "install"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>With Alta OS running on the machine:</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> install</span><span style="color:#9ECBFF;"${_scopeId}> ./morning-brief</span><span style="color:#79B8FF;"${_scopeId}> --values</span><span style="color:#9ECBFF;"${_scopeId}> values.json</span></span></code></pre></div></div><p${_scopeId}>The <code${_scopeId}>./</code> matters: a bare <code${_scopeId}>morning-brief</code> is read as the id of a chart of the catalog, not as this folder. <code${_scopeId}>alta install</code> prints the plan; with <code${_scopeId}>--yes</code>, each part runs in order and its proofs are shown. <code${_scopeId}>alta status morning-brief</code> then reads the state of the release.</p>`);
						else return [
							createVNode("p", null, "With Alta OS running on the machine:"),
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
									createVNode("span", { style: { "color": "#79B8FF" } }, " --values"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " values.json")
								])])])
							])]),
							createVNode("p", null, [
								createTextVNode("The "),
								createVNode("code", null, "./"),
								createTextVNode(" matters: a bare "),
								createVNode("code", null, "morning-brief"),
								createTextVNode(" is read as the id of a chart of the catalog, not as this folder. "),
								createVNode("code", null, "alta install"),
								createTextVNode(" prints the plan; with "),
								createVNode("code", null, "--yes"),
								createTextVNode(", each part runs in order and its proofs are shown. "),
								createVNode("code", null, "alta status morning-brief"),
								createTextVNode(" then reads the state of the release.")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
			} else return [
				createVNode(_component_Step, {
					title: "Start from the skeleton",
					id: "skeleton"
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, " chart"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " new"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief"),
								createVNode("span", { style: { "color": "#79B8FF" } }, " --kind"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " agent")
							])])])
						])]),
						createVNode("p", null, [
							createTextVNode("The command writes "),
							createVNode("code", null, "morning-brief/"),
							createTextVNode(" with one agent, one need (a mind) and one part. Skip it if the folder of the Quickstart is still there.")
						]),
						createVNode("p", null, [
							createTextVNode("The finished chart is in the repository, at "),
							createVNode("code", null, "examples/chart-agent/morning-brief"),
							createTextVNode(": every "),
							createVNode("code", null, "chart.json"),
							createTextVNode(" block below is drawn from it. Its folder holds:")
						]),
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
								createVNode("span", { class: "line" }, [createVNode("span", null, "morning-brief/")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "  chart.json                            what it is, needs, does")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "  README.md                             what the owner reads first")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "  agents/brief/SOUL.md                  who the agent is")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "  agents/brief/IDENTITY.md              its name and voice")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "  agents/brief/AGENTS.md                what it does")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "  automations/morning-brief.message.md  what it is asked daily")])
							])])
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Say what it needs",
					id: "needs"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("Replace "),
							createVNode("code", null, "needs"),
							createTextVNode(" in "),
							createVNode("code", null, "chart.json"),
							createTextVNode(": a mind to think with, a channel that can write first ("),
							createVNode("code", null, "push"),
							createTextVNode("), and an optional browser signed in to the inbox.")
						]),
						createVNode("div", {
							class: "alta-code is-file",
							"data-lines": "12"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json: needs")]), createVNode("div", {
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
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"mind\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {},")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "  \"channel\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"features\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"push\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, "] },")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"browser\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"why\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "      \"en\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"To read the inbox before it writes the brief.\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "      \"fr\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Pour lire la boîte mail avant d'écrire le point.\"")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    },")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "    \"sites\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"mail.google.com\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, "],")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "    \"optional\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "true")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  }")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "}")])
							])])
						])]),
						createVNode("p", { class: "example-source" }, [createVNode("a", { href: "https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/morning-brief/chart.json" }, "examples/chart-agent/morning-brief/chart.json#/needs")]),
						createVNode("p", null, [
							createTextVNode("The chart names neither Claude nor Telegram: the owner's own choices are reused, and the engine adds the sign-ins of the provider bound to each need. See "),
							createVNode("a", { href: "/charts/concepts/needs" }, "Needs"),
							createTextVNode(".")
						]),
						createVNode("p", null, [
							createTextVNode("A channel that must write first can only be bound to an online provider. Change "),
							createVNode("code", null, "\"locality\": \"local-first\""),
							createTextVNode(" to "),
							createVNode("code", null, "\"locality\": \"cloud\""),
							createTextVNode(", or "),
							createVNode("code", null, "alta lint"),
							createTextVNode(" refuses the chart ("),
							createVNode(_component_ErrorRef, { id: "chart.locality-floor" }),
							createTextVNode(").")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Add the owner's choice",
					id: "values"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("Add "),
							createVNode("code", null, "values"),
							createTextVNode(": the owner picks an hour, asked once at install.")
						]),
						createVNode("div", {
							class: "alta-code is-file",
							"data-lines": "8"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json: values")]), createVNode("div", {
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
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"hour\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "    \"kind\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"text\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "    \"label\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"en\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"At what time?\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"fr\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"À quelle heure ?\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "    \"default\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"07:30\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "    \"pattern\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"^([01][0-9]|2[0-3]):[0-5][0-9]$\"")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  }")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "}")])
							])])
						])]),
						createVNode("p", { class: "example-source" }, [createVNode("a", { href: "https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/morning-brief/chart.json" }, "examples/chart-agent/morning-brief/chart.json#/values")]),
						createVNode("p", null, [
							createVNode("code", null, "pattern"),
							createTextVNode(" refuses an answer that is not "),
							createVNode("code", null, "HH:MM"),
							createTextVNode(". A value holds what is the chart's own; it never picks a provider, which is a need. See "),
							createVNode("a", { href: "/charts/concepts/values" }, "Values"),
							createTextVNode(".")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Describe the agent",
					id: "agent"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("Replace "),
							createVNode("code", null, "agents"),
							createTextVNode(". "),
							createVNode("code", null, "\"need:mind\""),
							createTextVNode(" gives the agent the mind bound to that need, "),
							createVNode("code", null, "\"need:channel\""),
							createTextVNode(" its channel. "),
							createVNode("code", null, "allow"),
							createTextVNode(" is the whole list of its tools, and "),
							createVNode("code", null, "deny"),
							createTextVNode(" always wins.")
						]),
						createVNode("div", {
							class: "alta-code is-file fold-m",
							"data-lines": "25"
						}, [
							createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json: agents")]),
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
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"brief\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"name\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"en\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Brief\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"fr\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Brief\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"summary\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "      \"en\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"A short brief every morning, on the chosen channel.\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "      \"fr\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Un court point chaque matin, sur le canal choisi.\"")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    },")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"files\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"SOUL.md\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"IDENTITY.md\""),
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
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"channel\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"need:channel\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"permissions\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "      \"tools\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "        \"allow\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "          \"channel.send\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ",")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "          \"mcp.gbrain.recall\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ",")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "          \"web.browse\"")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "        ],")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "        \"deny\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"fs.write\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"fs.edit\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"shell.run\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "]")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      },")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "      \"channels\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"need:channel\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "]")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    },")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"wake\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"morning-brief\""),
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
							}, [createVNode("span", { class: "en" }, "Show all 25 lines"), createVNode("span", { class: "fr" }, "Afficher les 25 lignes")])
						]),
						createVNode("p", { class: "example-source" }, [createVNode("a", { href: "https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/morning-brief/chart.json" }, "examples/chart-agent/morning-brief/chart.json#/agents")]),
						createVNode("p", null, [
							createTextVNode("The agent's id is now "),
							createVNode("code", null, "brief"),
							createTextVNode(", so its files live in "),
							createVNode("code", null, "agents/brief/"),
							createTextVNode(". Move the folder and write the third file the chart lists:")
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
									createVNode("span", { style: { "color": "#B392F0" } }, "mv"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief/agents/morning-brief"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief/agents/brief")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "echo"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " \"Name: Brief. Role: the morning note.\""),
									createVNode("span", { style: { "color": "#F97583" } }, " >"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief/agents/brief/IDENTITY.md")
								])
							])])
						])]),
						createVNode("p", null, [
							createVNode("code", null, "wake"),
							createTextVNode(" names the automation of the next step: until it exists, "),
							createVNode("code", null, "alta lint"),
							createTextVNode(" reports "),
							createVNode(_component_ErrorRef, { id: "chart.agent" }),
							createTextVNode(".")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Schedule it",
					id: "schedule"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("Add "),
							createVNode("code", null, "automations"),
							createTextVNode(". Every day at the owner's hour, the agent receives the message of a file of the chart. "),
							createVNode("code", null, "\"$hour\""),
							createTextVNode(" is the value, written as the whole string.")
						]),
						createVNode("div", {
							class: "alta-code is-file",
							"data-lines": "10"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json: automations")]), createVNode("div", {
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"morning-brief\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "    \"title\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"en\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Morning brief\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"fr\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Point du matin\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "    \"agent\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"brief\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "    \"schedule\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"daily\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"$hour\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "    \"message\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"automations/morning-brief.message.md\""),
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
						createVNode("p", { class: "example-source" }, [createVNode("a", { href: "https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/morning-brief/chart.json" }, "examples/chart-agent/morning-brief/chart.json#/automations")]),
						createVNode("p", null, "Write the message file the automation names:"),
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
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#B392F0" } }, "mkdir"), createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief/automations")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "echo"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " \"Write today's morning brief and send it.\""),
									createVNode("span", { style: { "color": "#F97583" } }, " >"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief/automations/morning-brief.message.md")
								])
							])])
						])]),
						createVNode("p", null, [createVNode("code", null, "\"spends\": \"model\""), createTextVNode(" says that a run may cost a model call. An automation is created off: a part turns it on.")])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "List the parts, in order",
					id: "parts"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("Replace "),
							createVNode("code", null, "parts"),
							createTextVNode(". Each part names an executor of the "),
							createVNode("a", { href: "/reference/standards/executors" }, "closed list"),
							createTextVNode(", what it waits for, how it is undone, and the read-only check that proves it.")
						]),
						createVNode("div", {
							class: "alta-code is-file fold-m",
							"data-lines": "24"
						}, [
							createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json: parts")]),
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
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"brief\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"requires\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"need:mind\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"need:channel\""),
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
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"brief\""),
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
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"schedule\""),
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
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"morning-brief\""),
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
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"morning-brief\""),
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
							}, [createVNode("span", { class: "en" }, "Show all 24 lines"), createVNode("span", { class: "fr" }, "Afficher les 24 lignes")])
						]),
						createVNode("p", { class: "example-source" }, [createVNode("a", { href: "https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/morning-brief/chart.json" }, "examples/chart-agent/morning-brief/chart.json#/parts")]),
						createVNode("p", null, [
							createVNode("code", null, "agent"),
							createTextVNode(" waits for the mind and the channel to be connected; "),
							createVNode("code", null, "schedule"),
							createTextVNode(" waits for "),
							createVNode("code", null, "agent"),
							createTextVNode(". "),
							createVNode("code", null, "\"undo\": \"archive\""),
							createTextVNode(" moves the agent to the archive, and "),
							createVNode("code", null, "\"undo\": \"auto\""),
							createTextVNode(" turns the automation off. See "),
							createVNode("a", { href: "/charts/concepts/parts" }, "Parts"),
							createTextVNode(".")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Prove it, and offer a repair",
					id: "proofs"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("Replace "),
							createVNode("code", null, "proofs"),
							createTextVNode(". "),
							createVNode("code", null, "ready"),
							createTextVNode(" holds when the channel works and the schedule is on: "),
							createVNode("code", null, "{ \"type\": \"need\", \"id\": \"channel\" }"),
							createTextVNode(" is the proof of whichever provider is bound. "),
							createVNode("code", null, "alive"),
							createTextVNode(" checks every hour that the brief ran in the last 26 hours.")
						]),
						createVNode("div", {
							class: "alta-code is-file fold-m",
							"data-lines": "24"
						}, [
							createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json: proofs")]),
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
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"brief\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " }],")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"ready\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#E1E4E8" } }, "    { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"type\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"need\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"id\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"channel\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#E1E4E8" } }, "    { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"type\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"automation\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"key\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"morning-brief\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"enabled\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "true"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " }")
									]),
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
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"ran\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "      \"title\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "        \"en\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"The morning brief went out\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "        \"fr\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Le point du matin est parti\"")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      },")]),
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
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"morning-brief\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "        \"ranWithinHours\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "26")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      },")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "      \"every\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"1h\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "      \"repair\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"rerun\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "],")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "      \"part\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"schedule\"")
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
							}, [createVNode("span", { class: "en" }, "Show all 24 lines"), createVNode("span", { class: "fr" }, "Afficher les 24 lignes")])
						]),
						createVNode("p", { class: "example-source" }, [createVNode("a", { href: "https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/morning-brief/chart.json" }, "examples/chart-agent/morning-brief/chart.json#/proofs")]),
						createVNode("p", null, [
							createTextVNode("The "),
							createVNode("code", null, "alive"),
							createTextVNode(" proof names a repair, "),
							createVNode("code", null, "rerun"),
							createTextVNode(". Declare it in "),
							createVNode("code", null, "repairs"),
							createTextVNode(":")
						]),
						createVNode("div", {
							class: "alta-code is-file",
							"data-lines": "7"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json: repairs")]), createVNode("div", {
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"rerun\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "    \"kind\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"automation.rerun\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "    \"args\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"key\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"morning-brief\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " }")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  }")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "]")])
							])])
						])]),
						createVNode("p", { class: "example-source" }, [createVNode("a", { href: "https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/morning-brief/chart.json" }, "examples/chart-agent/morning-brief/chart.json#/repairs")]),
						createVNode("p", null, [
							createTextVNode("Running an automation again needs the capability "),
							createVNode("code", null, "ask"),
							createTextVNode(": write "),
							createVNode("code", null, "\"capabilities\": [\"ask\", \"install\"]"),
							createTextVNode(". How a repair is run or asked: "),
							createVNode("a", { href: "/charts/guides/repairs" }, "Declare repairs"),
							createTextVNode(".")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Check it and read the plan",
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief")
							])])])
						])]),
						createVNode("p", null, [
							createTextVNode("The first line starts with "),
							createVNode("code", null, "ok"),
							createTextVNode(" and the last one reads "),
							createVNode("code", null, "1 checked, 0 errors, 1 warning"),
							createTextVNode(". The warning is the placeholder "),
							createVNode("code", null, "source"),
							createTextVNode(", filled when you "),
							createVNode("a", { href: "/marketplace/publish" }, "publish"),
							createTextVNode(".")
						]),
						createVNode("p", null, "Then print the install plan with an owner's answers:"),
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
									createVNode("span", { style: { "color": "#79B8FF" } }, "echo"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " '{ \"hour\": \"06:45\" }'"),
									createVNode("span", { style: { "color": "#F97583" } }, " >"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " values.json")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#B392F0" } }, "alta"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " template"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief"),
									createVNode("span", { style: { "color": "#79B8FF" } }, " --values"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " values.json"),
									createVNode("span", { style: { "color": "#79B8FF" } }, " --bind"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " mind=local")
								])
							])])
						])]),
						createVNode("p", null, [
							createVNode("code", null, "--bind"),
							createTextVNode(" picks a provider for a need, as the owner's \"change\" does. The plan shows "),
							createVNode("code", null, "hour = \"06:45\""),
							createTextVNode(" under "),
							createVNode("code", null, "values"),
							createTextVNode(", the parts "),
							createVNode("code", null, "agent"),
							createTextVNode(" and "),
							createVNode("code", null, "schedule"),
							createTextVNode(" with their undo, and "),
							createVNode("code", null, "Run morning-brief again"),
							createTextVNode(" under "),
							createVNode("code", null, "Always asked"),
							createTextVNode(". Nothing is installed.")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Install it",
					id: "install"
				}, {
					default: withCtx(() => [
						createVNode("p", null, "With Alta OS running on the machine:"),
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
								createVNode("span", { style: { "color": "#79B8FF" } }, " --values"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " values.json")
							])])])
						])]),
						createVNode("p", null, [
							createTextVNode("The "),
							createVNode("code", null, "./"),
							createTextVNode(" matters: a bare "),
							createVNode("code", null, "morning-brief"),
							createTextVNode(" is read as the id of a chart of the catalog, not as this folder. "),
							createVNode("code", null, "alta install"),
							createTextVNode(" prints the plan; with "),
							createVNode("code", null, "--yes"),
							createTextVNode(", each part runs in order and its proofs are shown. "),
							createVNode("code", null, "alta status morning-brief"),
							createTextVNode(" then reads the state of the release.")
						])
					]),
					_: 1
				})
			];
		}),
		_: 1
	}, _parent));
	_push(`<h2 id="if-alta-lint-refuses-the-chart" tabindex="-1">If alta lint refuses the chart <a class="header-anchor" href="#if-alta-lint-refuses-the-chart" aria-label="Permalink to “If alta lint refuses the chart”">​</a></h2><p><code>alta lint morning-brief --json</code> gives the validator&#39;s full message for each problem, with the field it is about.</p><table tabindex="0"><thead><tr><th>Rule</th><th>Cause on this page</th><th>Fix</th></tr></thead><tbody><tr><td>`);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.locality-floor" }, null, _parent));
	_push(`</td><td><code>locality</code> still says <code>local-first</code></td><td><code>&quot;locality&quot;: &quot;cloud&quot;</code></td></tr><tr><td>`);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.agent" }, null, _parent));
	_push(`</td><td>a file of <code>files</code> is not in <code>agents/brief/</code>, or <code>wake</code> names an automation not declared yet</td><td>move the folder, write <code>IDENTITY.md</code>, add <code>automations</code></td></tr><tr><td>`);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.automation" }, null, _parent));
	_push(`</td><td><code>automations/morning-brief.message.md</code> is missing</td><td>write the file</td></tr><tr><td>`);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "repair.proof" }, null, _parent));
	_push(`</td><td>the <code>alive</code> proof names <code>rerun</code> and <code>repairs</code> is missing</td><td>add <code>repairs</code></td></tr><tr><td>`);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.capabilities" }, null, _parent));
	_push(`</td><td><code>capabilities</code> lacks <code>ask</code></td><td><code>&quot;capabilities&quot;: [&quot;ask&quot;, &quot;install&quot;]</code></td></tr></tbody></table>`);
	_push(ssrRenderComponent(_component_NextSteps, { items: [
		{
			title: "Declare repairs",
			text: "What is fixed without asking, and what is always asked.",
			link: "/charts/guides/repairs",
			kind: "guide"
		},
		{
			title: "Publish a chart",
			text: "Pin a commit and list it in a repository.",
			link: "/marketplace/publish",
			kind: "guide"
		},
		{
			title: "Anatomy of a chart",
			text: "Every section, on one page.",
			link: "/charts/concepts/anatomy",
			kind: "concept"
		}
	] }, null, _parent));
	_push(`</div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("charts/guides/agent.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var agent_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, agent_default as default };
