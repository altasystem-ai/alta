import { createTextVNode, createVNode, resolveComponent, useSSRContext, withCtx } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/charts/guides/automations.md
var __pageData = JSON.parse("{\"title\":\"Schedule an agent\",\"description\":\"Make an agent do something on its own at a set time: the schedule, its message, the part that turns it on, and the proof that says it ran.\",\"frontmatter\":{\"title\":\"Schedule an agent\",\"type\":\"guide\",\"description\":\"Make an agent do something on its own at a set time: the schedule, its message, the part that turns it on, and the proof that says it ran.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/charts/guides/automations.md\"}]]},\"headers\":[],\"relativePath\":\"charts/guides/automations.md\",\"filePath\":\"charts/guides/automations.md\"}");
var _sfc_main = { name: "charts/guides/automations.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_Prereqs = resolveComponent("Prereqs");
	const _component_Steps = resolveComponent("Steps");
	const _component_Step = resolveComponent("Step");
	const _component_ErrorRef = resolveComponent("ErrorRef");
	const _component_NextSteps = resolveComponent("NextSteps");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="schedule-an-agent" tabindex="-1">Schedule an agent <a class="header-anchor" href="#schedule-an-agent" aria-label="Permalink to “Schedule an agent”">​</a></h1><p>By the end of this page, an agent of your chart does something on its own at a set time, the owner can choose the hour, and the machine notices when it stops.</p><p>An <strong>automation</strong> is a schedule, an agent and a message: at that time, the agent receives the text and works. For work in several steps, or work that starts on an event, use a <a href="/charts/guides/ship-flows">flow</a>.</p>`);
	_push(ssrRenderComponent(_component_Prereqs, { time: "10 minutes" }, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<ul${_scopeId}><li${_scopeId}>A chart with an agent that passes <code${_scopeId}>alta lint</code>. This page uses the <code${_scopeId}>morning-brief</code> chart of <a href="/charts/guides/agent"${_scopeId}>Package an agent</a>.</li></ul>`);
			else return [createVNode("ul", null, [createVNode("li", null, [
				createTextVNode("A chart with an agent that passes "),
				createVNode("code", null, "alta lint"),
				createTextVNode(". This page uses the "),
				createVNode("code", null, "morning-brief"),
				createTextVNode(" chart of "),
				createVNode("a", { href: "/charts/guides/agent" }, "Package an agent"),
				createTextVNode(".")
			])])];
		}),
		_: 1
	}, _parent));
	_push(ssrRenderComponent(_component_Steps, null, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) {
				_push(ssrRenderComponent(_component_Step, {
					title: "Declare the automation",
					id: "declare"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<div class="alta-code is-file" data-lines="10"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>chart.json: automations</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>[</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;key&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;morning-brief&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;title&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Morning brief&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Point du matin&quot;</span><span style="color:#E1E4E8;"${_scopeId}> },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;agent&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;brief&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;schedule&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;daily&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;\$hour&quot;</span><span style="color:#E1E4E8;"${_scopeId}> },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;message&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;automations/morning-brief.message.md&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;spends&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;model&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>]</span></span></code></pre></div></div><p class="example-source"${_scopeId}><a href="https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/morning-brief/chart.json"${_scopeId}>examples/chart-agent/morning-brief/chart.json#/automations</a></p><table tabindex="0"${_scopeId}><thead${_scopeId}><tr${_scopeId}><th${_scopeId}>Field</th><th${_scopeId}>What it says</th></tr></thead><tbody${_scopeId}><tr${_scopeId}><td${_scopeId}><code${_scopeId}>key</code></td><td${_scopeId}>its name on the whole machine: start it with the chart&#39;s id</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>title</code></td><td${_scopeId}>the name a person reads, in English and French</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>agent</code></td><td${_scopeId}>the agent of the chart that does the work</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>schedule</code></td><td${_scopeId}>when, in one of the forms below</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>message</code></td><td${_scopeId}>the file that holds what the agent is asked</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>spends</code></td><td${_scopeId}><code${_scopeId}>&quot;model&quot;</code> when a run may cost a model call, else <code${_scopeId}>&quot;none&quot;</code></td></tr></tbody></table>`);
						else return [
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
							createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [createVNode("th", null, "Field"), createVNode("th", null, "What it says")])]), createVNode("tbody", null, [
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "key")]), createVNode("td", null, "its name on the whole machine: start it with the chart's id")]),
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "title")]), createVNode("td", null, "the name a person reads, in English and French")]),
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "agent")]), createVNode("td", null, "the agent of the chart that does the work")]),
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "schedule")]), createVNode("td", null, "when, in one of the forms below")]),
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "message")]), createVNode("td", null, "the file that holds what the agent is asked")]),
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "spends")]), createVNode("td", null, [
									createVNode("code", null, "\"model\""),
									createTextVNode(" when a run may cost a model call, else "),
									createVNode("code", null, "\"none\"")
								])])
							])])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Choose when",
					id: "when"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`<table tabindex="0"${_scopeId}><thead${_scopeId}><tr${_scopeId}><th${_scopeId}><code${_scopeId}>schedule</code></th><th${_scopeId}>Runs</th></tr></thead><tbody${_scopeId}><tr${_scopeId}><td${_scopeId}><code${_scopeId}>{ &quot;daily&quot;: &quot;07:30&quot; }</code></td><td${_scopeId}>every day at that time, two digits for the hour</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>{ &quot;daily&quot;: &quot;\$hour&quot; }</code></td><td${_scopeId}>every day at the time the owner chose, the <a href="/charts/concepts/values"${_scopeId}>value</a> <code${_scopeId}>hour</code></td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>{ &quot;every&quot;: &quot;2h&quot; }</code></td><td${_scopeId}>again and again, <code${_scopeId}>5m</code> apart at least</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>{ &quot;cron&quot;: &quot;30 8 * * 1-5&quot;, &quot;tz&quot;: &quot;owner&quot; }</code></td><td${_scopeId}>at 8:30 from Monday to Friday, in the owner&#39;s time zone</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>{ &quot;cron&quot;: &quot;0 17 * * 5&quot;, &quot;tz&quot;: &quot;Europe/Paris&quot; }</code></td><td${_scopeId}>on Fridays at 17:00, Paris time, wherever the owner is</td></tr></tbody></table><p${_scopeId}><code${_scopeId}>tz</code> goes with <code${_scopeId}>cron</code>, and <code${_scopeId}>alta lint</code> refuses a <code${_scopeId}>cron</code> without it (`);
							_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.automation" }, null, _parent, _scopeId));
							_push(`).</p>`);
						} else return [createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [createVNode("th", null, [createVNode("code", null, "schedule")]), createVNode("th", null, "Runs")])]), createVNode("tbody", null, [
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "{ \"daily\": \"07:30\" }")]), createVNode("td", null, "every day at that time, two digits for the hour")]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "{ \"daily\": \"$hour\" }")]), createVNode("td", null, [
								createTextVNode("every day at the time the owner chose, the "),
								createVNode("a", { href: "/charts/concepts/values" }, "value"),
								createTextVNode(),
								createVNode("code", null, "hour")
							])]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "{ \"every\": \"2h\" }")]), createVNode("td", null, [
								createTextVNode("again and again, "),
								createVNode("code", null, "5m"),
								createTextVNode(" apart at least")
							])]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "{ \"cron\": \"30 8 * * 1-5\", \"tz\": \"owner\" }")]), createVNode("td", null, "at 8:30 from Monday to Friday, in the owner's time zone")]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "{ \"cron\": \"0 17 * * 5\", \"tz\": \"Europe/Paris\" }")]), createVNode("td", null, "on Fridays at 17:00, Paris time, wherever the owner is")])
						])]), createVNode("p", null, [
							createVNode("code", null, "tz"),
							createTextVNode(" goes with "),
							createVNode("code", null, "cron"),
							createTextVNode(", and "),
							createVNode("code", null, "alta lint"),
							createTextVNode(" refuses a "),
							createVNode("code", null, "cron"),
							createTextVNode(" without it ("),
							createVNode(_component_ErrorRef, { id: "chart.automation" }),
							createTextVNode(").")
						])];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Write the message",
					id: "message"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>Put the request in the file <code${_scopeId}>message</code> names, <code${_scopeId}>automations/morning-brief.message.md</code> here. The run starts with no conversation around it: say what to do, where to look and where the result goes.</p>`);
						else return [createVNode("p", null, [
							createTextVNode("Put the request in the file "),
							createVNode("code", null, "message"),
							createTextVNode(" names, "),
							createVNode("code", null, "automations/morning-brief.message.md"),
							createTextVNode(" here. The run starts with no conversation around it: say what to do, where to look and where the result goes.")
						])];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Turn it on",
					id: "turn-on"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>An automation is created <strong${_scopeId}>off</strong>. A part turns it on, once its agent is there:</p><div class="alta-code is-file" data-lines="8"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>chart.json: parts</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>{</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;id&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;schedule&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;do&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;automation.enable&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;args&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;key&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;morning-brief&quot;</span><span style="color:#E1E4E8;"${_scopeId}> },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;requires&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span><span style="color:#9ECBFF;"${_scopeId}>&quot;agent&quot;</span><span style="color:#E1E4E8;"${_scopeId}>],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;undo&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;auto&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;proof&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [{ </span><span style="color:#79B8FF;"${_scopeId}>&quot;type&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;automation&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;key&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;morning-brief&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;enabled&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#79B8FF;"${_scopeId}>true</span><span style="color:#E1E4E8;"${_scopeId}> }]</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>}</span></span></code></pre></div></div><p class="example-source"${_scopeId}><a href="https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/morning-brief/chart.json"${_scopeId}>examples/chart-agent/morning-brief/chart.json#/parts/1</a></p><p${_scopeId}>Without this part, <code${_scopeId}>alta lint</code> still passes and the automation stays off. <code${_scopeId}>&quot;undo&quot;: &quot;auto&quot;</code> turns it off when the chart is uninstalled.</p>`);
						else return [
							createVNode("p", null, [
								createTextVNode("An automation is created "),
								createVNode("strong", null, "off"),
								createTextVNode(". A part turns it on, once its agent is there:")
							]),
							createVNode("div", {
								class: "alta-code is-file",
								"data-lines": "8"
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
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "{")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"id\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"schedule\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"do\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"automation.enable\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"args\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"key\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"morning-brief\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"requires\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"agent\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "],")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"undo\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"auto\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"proof\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": [{ "),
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
										createVNode("span", { style: { "color": "#E1E4E8" } }, " }]")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "}")])
								])])
							])]),
							createVNode("p", { class: "example-source" }, [createVNode("a", { href: "https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/morning-brief/chart.json" }, "examples/chart-agent/morning-brief/chart.json#/parts/1")]),
							createVNode("p", null, [
								createTextVNode("Without this part, "),
								createVNode("code", null, "alta lint"),
								createTextVNode(" still passes and the automation stays off. "),
								createVNode("code", null, "\"undo\": \"auto\""),
								createTextVNode(" turns it off when the chart is uninstalled.")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Notice when it stops",
					id: "alive"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>An <code${_scopeId}>alive</code> proof reads that it ran lately, and names the repair to try:</p><div class="alta-code is-file fold-m" data-lines="17"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>chart.json: proofs.alive</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>[</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;id&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;ran&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;title&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;The morning brief went out&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Le point du matin est parti&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;check&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;type&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;automation&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;key&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;morning-brief&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;ranWithinHours&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#79B8FF;"${_scopeId}>26</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;every&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;1h&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;repair&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span><span style="color:#9ECBFF;"${_scopeId}>&quot;rerun&quot;</span><span style="color:#E1E4E8;"${_scopeId}>],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;part&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;schedule&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>]</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"${_scopeId}><span class="en"${_scopeId}>Show all 17 lines</span><span class="fr"${_scopeId}>Afficher les 17 lignes</span></button></div><p class="example-source"${_scopeId}><a href="https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/morning-brief/chart.json"${_scopeId}>examples/chart-agent/morning-brief/chart.json#/proofs/alive</a></p><p${_scopeId}>Take a little more than the time between two runs: 26 hours for a daily one. See <a href="/charts/guides/repairs"${_scopeId}>Declare repairs</a>.</p>`);
						else return [
							createVNode("p", null, [
								createTextVNode("An "),
								createVNode("code", null, "alive"),
								createTextVNode(" proof reads that it ran lately, and names the repair to try:")
							]),
							createVNode("div", {
								class: "alta-code is-file fold-m",
								"data-lines": "17"
							}, [
								createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json: proofs.alive")]),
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
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"ran\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"title\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "      \"en\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"The morning brief went out\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "      \"fr\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Le point du matin est parti\"")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    },")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"check\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "      \"type\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"automation\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "      \"key\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"morning-brief\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "      \"ranWithinHours\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "26")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    },")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"every\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"1h\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"repair\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"rerun\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, "],")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "    \"part\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"schedule\"")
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
								}, [createVNode("span", { class: "en" }, "Show all 17 lines"), createVNode("span", { class: "fr" }, "Afficher les 17 lignes")])
							]),
							createVNode("p", { class: "example-source" }, [createVNode("a", { href: "https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/morning-brief/chart.json" }, "examples/chart-agent/morning-brief/chart.json#/proofs/alive")]),
							createVNode("p", null, [
								createTextVNode("Take a little more than the time between two runs: 26 hours for a daily one. See "),
								createVNode("a", { href: "/charts/guides/repairs" }, "Declare repairs"),
								createTextVNode(".")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Check and install",
					id: "install"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<div class="alta-code is-terminal" data-lines="3"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> lint</span><span style="color:#9ECBFF;"${_scopeId}> morning-brief</span></span>
<span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> install</span><span style="color:#9ECBFF;"${_scopeId}> ./morning-brief</span><span style="color:#79B8FF;"${_scopeId}> --yes</span></span>
<span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> status</span><span style="color:#9ECBFF;"${_scopeId}> morning-brief</span></span></code></pre></div></div><p${_scopeId}><code${_scopeId}>alta status</code> has a line of kind <code${_scopeId}>automation</code> that ends with <code${_scopeId}>wanted on, seen on</code>. In the app, <strong${_scopeId}>Automations</strong> lists it with its next time and its last run, and <strong${_scopeId}>Run now</strong> starts it without waiting.</p>`);
						else return [createVNode("div", {
							class: "alta-code is-terminal",
							"data-lines": "3"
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, " install"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " ./morning-brief"),
									createVNode("span", { style: { "color": "#79B8FF" } }, " --yes")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#B392F0" } }, "alta"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " status"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief")
								])
							])])
						])]), createVNode("p", null, [
							createVNode("code", null, "alta status"),
							createTextVNode(" has a line of kind "),
							createVNode("code", null, "automation"),
							createTextVNode(" that ends with "),
							createVNode("code", null, "wanted on, seen on"),
							createTextVNode(". In the app, "),
							createVNode("strong", null, "Automations"),
							createTextVNode(" lists it with its next time and its last run, and "),
							createVNode("strong", null, "Run now"),
							createTextVNode(" starts it without waiting.")
						])];
					}),
					_: 1
				}, _parent, _scopeId));
			} else return [
				createVNode(_component_Step, {
					title: "Declare the automation",
					id: "declare"
				}, {
					default: withCtx(() => [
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
						createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [createVNode("th", null, "Field"), createVNode("th", null, "What it says")])]), createVNode("tbody", null, [
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "key")]), createVNode("td", null, "its name on the whole machine: start it with the chart's id")]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "title")]), createVNode("td", null, "the name a person reads, in English and French")]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "agent")]), createVNode("td", null, "the agent of the chart that does the work")]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "schedule")]), createVNode("td", null, "when, in one of the forms below")]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "message")]), createVNode("td", null, "the file that holds what the agent is asked")]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "spends")]), createVNode("td", null, [
								createVNode("code", null, "\"model\""),
								createTextVNode(" when a run may cost a model call, else "),
								createVNode("code", null, "\"none\"")
							])])
						])])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Choose when",
					id: "when"
				}, {
					default: withCtx(() => [createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [createVNode("th", null, [createVNode("code", null, "schedule")]), createVNode("th", null, "Runs")])]), createVNode("tbody", null, [
						createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "{ \"daily\": \"07:30\" }")]), createVNode("td", null, "every day at that time, two digits for the hour")]),
						createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "{ \"daily\": \"$hour\" }")]), createVNode("td", null, [
							createTextVNode("every day at the time the owner chose, the "),
							createVNode("a", { href: "/charts/concepts/values" }, "value"),
							createTextVNode(),
							createVNode("code", null, "hour")
						])]),
						createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "{ \"every\": \"2h\" }")]), createVNode("td", null, [
							createTextVNode("again and again, "),
							createVNode("code", null, "5m"),
							createTextVNode(" apart at least")
						])]),
						createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "{ \"cron\": \"30 8 * * 1-5\", \"tz\": \"owner\" }")]), createVNode("td", null, "at 8:30 from Monday to Friday, in the owner's time zone")]),
						createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "{ \"cron\": \"0 17 * * 5\", \"tz\": \"Europe/Paris\" }")]), createVNode("td", null, "on Fridays at 17:00, Paris time, wherever the owner is")])
					])]), createVNode("p", null, [
						createVNode("code", null, "tz"),
						createTextVNode(" goes with "),
						createVNode("code", null, "cron"),
						createTextVNode(", and "),
						createVNode("code", null, "alta lint"),
						createTextVNode(" refuses a "),
						createVNode("code", null, "cron"),
						createTextVNode(" without it ("),
						createVNode(_component_ErrorRef, { id: "chart.automation" }),
						createTextVNode(").")
					])]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Write the message",
					id: "message"
				}, {
					default: withCtx(() => [createVNode("p", null, [
						createTextVNode("Put the request in the file "),
						createVNode("code", null, "message"),
						createTextVNode(" names, "),
						createVNode("code", null, "automations/morning-brief.message.md"),
						createTextVNode(" here. The run starts with no conversation around it: say what to do, where to look and where the result goes.")
					])]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Turn it on",
					id: "turn-on"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("An automation is created "),
							createVNode("strong", null, "off"),
							createTextVNode(". A part turns it on, once its agent is there:")
						]),
						createVNode("div", {
							class: "alta-code is-file",
							"data-lines": "8"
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
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "{")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "  \"id\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"schedule\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "  \"do\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"automation.enable\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "  \"args\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"key\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"morning-brief\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "  \"requires\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"agent\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, "],")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "  \"undo\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"auto\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "  \"proof\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": [{ "),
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
									createVNode("span", { style: { "color": "#E1E4E8" } }, " }]")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "}")])
							])])
						])]),
						createVNode("p", { class: "example-source" }, [createVNode("a", { href: "https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/morning-brief/chart.json" }, "examples/chart-agent/morning-brief/chart.json#/parts/1")]),
						createVNode("p", null, [
							createTextVNode("Without this part, "),
							createVNode("code", null, "alta lint"),
							createTextVNode(" still passes and the automation stays off. "),
							createVNode("code", null, "\"undo\": \"auto\""),
							createTextVNode(" turns it off when the chart is uninstalled.")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Notice when it stops",
					id: "alive"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("An "),
							createVNode("code", null, "alive"),
							createTextVNode(" proof reads that it ran lately, and names the repair to try:")
						]),
						createVNode("div", {
							class: "alta-code is-file fold-m",
							"data-lines": "17"
						}, [
							createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json: proofs.alive")]),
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
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"ran\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"title\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "      \"en\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"The morning brief went out\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "      \"fr\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Le point du matin est parti\"")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    },")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"check\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "      \"type\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"automation\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "      \"key\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"morning-brief\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "      \"ranWithinHours\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "26")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    },")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"every\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"1h\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"repair\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"rerun\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "],")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"part\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"schedule\"")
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
							}, [createVNode("span", { class: "en" }, "Show all 17 lines"), createVNode("span", { class: "fr" }, "Afficher les 17 lignes")])
						]),
						createVNode("p", { class: "example-source" }, [createVNode("a", { href: "https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/morning-brief/chart.json" }, "examples/chart-agent/morning-brief/chart.json#/proofs/alive")]),
						createVNode("p", null, [
							createTextVNode("Take a little more than the time between two runs: 26 hours for a daily one. See "),
							createVNode("a", { href: "/charts/guides/repairs" }, "Declare repairs"),
							createTextVNode(".")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Check and install",
					id: "install"
				}, {
					default: withCtx(() => [createVNode("div", {
						class: "alta-code is-terminal",
						"data-lines": "3"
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, " install"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " ./morning-brief"),
								createVNode("span", { style: { "color": "#79B8FF" } }, " --yes")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#B392F0" } }, "alta"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " status"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief")
							])
						])])
					])]), createVNode("p", null, [
						createVNode("code", null, "alta status"),
						createTextVNode(" has a line of kind "),
						createVNode("code", null, "automation"),
						createTextVNode(" that ends with "),
						createVNode("code", null, "wanted on, seen on"),
						createTextVNode(". In the app, "),
						createVNode("strong", null, "Automations"),
						createTextVNode(" lists it with its next time and its last run, and "),
						createVNode("strong", null, "Run now"),
						createTextVNode(" starts it without waiting.")
					])]),
					_: 1
				})
			];
		}),
		_: 1
	}, _parent));
	_push(`<h2 id="several-times-a-day-or-several-automations" tabindex="-1">Several times a day, or several automations <a class="header-anchor" href="#several-times-a-day-or-several-automations" aria-label="Permalink to “Several times a day, or several automations”">​</a></h2><p>A chart may hold several automations, each with its own <code>key</code>, its message and its part. Give the same agent two automations rather than one long message with an &quot;if it is Monday&quot; in it.</p><h2 id="project" tabindex="-1">In a project <a class="header-anchor" href="#project" aria-label="Permalink to “In a project”">​</a></h2><p>A chart installed once per <a href="/charts/guides/spaces">project</a> has no agent of its own. Its automation names a role of the space, and the agent that holds it does the work in the project&#39;s folder:</p><div class="alta-code is-file" data-lines="10"><div class="alta-code-head"><span class="alta-code-label">chart.json: automations</span></div><div class="language-json" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#E1E4E8;">[</span></span>
<span class="line"><span style="color:#E1E4E8;">  {</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;key&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;weekly-review&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;title&quot;</span><span style="color:#E1E4E8;">: { </span><span style="color:#79B8FF;">&quot;en&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Weekly review&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#79B8FF;">&quot;fr&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Point de la semaine&quot;</span><span style="color:#E1E4E8;"> },</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;agent&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;role:lead&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;schedule&quot;</span><span style="color:#E1E4E8;">: { </span><span style="color:#79B8FF;">&quot;cron&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;30 8 * * 1&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#79B8FF;">&quot;tz&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;owner&quot;</span><span style="color:#E1E4E8;"> },</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;message&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;automations/weekly-review.message.md&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;spends&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;model&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">  }</span></span>
<span class="line"><span style="color:#E1E4E8;">]</span></span></code></pre></div></div><p class="example-source"><a href="https://github.com/altasystem-ai/alta/blob/main/examples/chart-module/project-review/chart.json">examples/chart-module/project-review/chart.json#/automations</a></p><p>The chart lists the role in <code>space.requires</code>, here <code>lead</code>. In its message, <code>{{project}}</code> and <code>{{project_title}}</code> are filled. The whole chart: <a href="https://github.com/altasystem-ai/alta/tree/main/examples/chart-module/project-review" target="_blank" rel="noreferrer"><code>examples/chart-module/project-review</code></a>.</p>`);
	_push(ssrRenderComponent(_component_NextSteps, { items: [
		{
			title: "Declare repairs",
			text: "Run it again by itself, or ask first.",
			link: "/charts/guides/repairs",
			kind: "guide"
		},
		{
			title: "Ship flows and triggers",
			text: "Work in steps, started by hand, at a time or on an event.",
			link: "/charts/guides/ship-flows",
			kind: "guide"
		},
		{
			title: "Automation fields",
			text: "Every field, and its rules.",
			link: "/reference/standards/chart#automation",
			kind: "reference"
		}
	] }, null, _parent));
	_push(`</div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("charts/guides/automations.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var automations_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, automations_default as default };
