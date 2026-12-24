import { createTextVNode, createVNode, resolveComponent, useSSRContext, withCtx } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/charts/guides/repairs.md
var __pageData = JSON.parse("{\"title\":\"Declare repairs\",\"description\":\"Add an alive proof and a repair to a chart, check both with alta lint, and read what the owner's machine fixes without asking and what it always asks.\",\"frontmatter\":{\"title\":\"Declare repairs\",\"type\":\"guide\",\"description\":\"Add an alive proof and a repair to a chart, check both with alta lint, and read what the owner's machine fixes without asking and what it always asks.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/charts/guides/repairs.md\"}]]},\"headers\":[],\"relativePath\":\"charts/guides/repairs.md\",\"filePath\":\"charts/guides/repairs.md\"}");
var _sfc_main = { name: "charts/guides/repairs.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_Prereqs = resolveComponent("Prereqs");
	const _component_Steps = resolveComponent("Steps");
	const _component_Step = resolveComponent("Step");
	const _component_ErrorRef = resolveComponent("ErrorRef");
	const _component_NextSteps = resolveComponent("NextSteps");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="declare-repairs" tabindex="-1">Declare repairs <a class="header-anchor" href="#declare-repairs" aria-label="Permalink to “Declare repairs”">​</a></h1><p>By the end of this page, a chart has an <code>alive</code> proof and a repair for it, <code>alta lint</code> accepts both, and <code>alta template</code> shows which repairs the owner&#39;s machine runs without asking and which it always asks.</p><p>A repair is a fix from a closed list, tried when an <code>alive</code> proof fails. On the owner&#39;s machine the guard runs by itself what is safe, then reports it. Everything else is asked.</p>`);
	_push(ssrRenderComponent(_component_Prereqs, { time: "15 minutes" }, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<ul${_scopeId}><li${_scopeId}>A chart with an automation and its part, that passes <code${_scopeId}>alta lint</code>. This page uses the <code${_scopeId}>morning-brief</code> chart of <a href="/charts/guides/agent"${_scopeId}>Package an agent</a>: its automation is <code${_scopeId}>morning-brief</code>, its part is <code${_scopeId}>schedule</code>. That guide already writes the proof and the repair of steps 1 and 2; in another chart, write them with its own names.</li><li${_scopeId}><a href="/charts/concepts/proofs"${_scopeId}>Proofs</a>: what <code${_scopeId}>installed</code>, <code${_scopeId}>ready</code> and <code${_scopeId}>alive</code> answer.</li></ul>`);
			else return [createVNode("ul", null, [createVNode("li", null, [
				createTextVNode("A chart with an automation and its part, that passes "),
				createVNode("code", null, "alta lint"),
				createTextVNode(". This page uses the "),
				createVNode("code", null, "morning-brief"),
				createTextVNode(" chart of "),
				createVNode("a", { href: "/charts/guides/agent" }, "Package an agent"),
				createTextVNode(": its automation is "),
				createVNode("code", null, "morning-brief"),
				createTextVNode(", its part is "),
				createVNode("code", null, "schedule"),
				createTextVNode(". That guide already writes the proof and the repair of steps 1 and 2; in another chart, write them with its own names.")
			]), createVNode("li", null, [
				createVNode("a", { href: "/charts/concepts/proofs" }, "Proofs"),
				createTextVNode(": what "),
				createVNode("code", null, "installed"),
				createTextVNode(", "),
				createVNode("code", null, "ready"),
				createTextVNode(" and "),
				createVNode("code", null, "alive"),
				createTextVNode(" answer.")
			])])];
		}),
		_: 1
	}, _parent));
	_push(ssrRenderComponent(_component_Steps, null, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) {
				_push(ssrRenderComponent(_component_Step, {
					title: "Say how to tell it still works",
					id: "alive"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`<p${_scopeId}>Add an <code${_scopeId}>alive</code> proof to <code${_scopeId}>proofs</code>. This one reads, every hour, that the automation ran in the last 26 hours:</p><div class="alta-code is-file fold-m" data-lines="17"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>chart.json: proofs.alive</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>[</span></span>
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
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>]</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"${_scopeId}><span class="en"${_scopeId}>Show all 17 lines</span><span class="fr"${_scopeId}>Afficher les 17 lignes</span></button></div><p class="example-source"${_scopeId}><a href="https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/morning-brief/chart.json"${_scopeId}>examples/chart-agent/morning-brief/chart.json#/proofs/alive</a></p><table tabindex="0"${_scopeId}><thead${_scopeId}><tr${_scopeId}><th${_scopeId}>Field</th><th${_scopeId}>What it says</th></tr></thead><tbody${_scopeId}><tr${_scopeId}><td${_scopeId}><code${_scopeId}>check</code></td><td${_scopeId}>a read-only <a href="/reference/standards/checks"${_scopeId}>check</a> that costs nothing: no model call, no network beyond the machine</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>every</code></td><td${_scopeId}>how often the proof is read: <code${_scopeId}>5m</code> at least, <code${_scopeId}>15m</code> when absent</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>repair</code></td><td${_scopeId}>the ids of the repairs to try, in order</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>part</code></td><td${_scopeId}>the part the proof watches: a failure nothing repairs offers that part&#39;s step again</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>title</code></td><td${_scopeId}>what the proof proves, in English and French</td></tr></tbody></table><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> lint</span><span style="color:#9ECBFF;"${_scopeId}> morning-brief</span></span></code></pre></div></div><p${_scopeId}>While the chart has no <code${_scopeId}>repairs</code>, the first line starts with <code${_scopeId}>FAIL</code>: `);
							_push(ssrRenderComponent(_component_ErrorRef, { id: "repair.proof" }, null, _parent, _scopeId));
							_push(`, with the detail <code${_scopeId}>rerun is not a repair of this chart</code>. The next step declares it.</p>`);
						} else return [
							createVNode("p", null, [
								createTextVNode("Add an "),
								createVNode("code", null, "alive"),
								createTextVNode(" proof to "),
								createVNode("code", null, "proofs"),
								createTextVNode(". This one reads, every hour, that the automation ran in the last 26 hours:")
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
							createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [createVNode("th", null, "Field"), createVNode("th", null, "What it says")])]), createVNode("tbody", null, [
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "check")]), createVNode("td", null, [
									createTextVNode("a read-only "),
									createVNode("a", { href: "/reference/standards/checks" }, "check"),
									createTextVNode(" that costs nothing: no model call, no network beyond the machine")
								])]),
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "every")]), createVNode("td", null, [
									createTextVNode("how often the proof is read: "),
									createVNode("code", null, "5m"),
									createTextVNode(" at least, "),
									createVNode("code", null, "15m"),
									createTextVNode(" when absent")
								])]),
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "repair")]), createVNode("td", null, "the ids of the repairs to try, in order")]),
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "part")]), createVNode("td", null, "the part the proof watches: a failure nothing repairs offers that part's step again")]),
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "title")]), createVNode("td", null, "what the proof proves, in English and French")])
							])]),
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
								createTextVNode("While the chart has no "),
								createVNode("code", null, "repairs"),
								createTextVNode(", the first line starts with "),
								createVNode("code", null, "FAIL"),
								createTextVNode(": "),
								createVNode(_component_ErrorRef, { id: "repair.proof" }),
								createTextVNode(", with the detail "),
								createVNode("code", null, "rerun is not a repair of this chart"),
								createTextVNode(". The next step declares it.")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Declare the repair",
					id: "repair"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>Add <code${_scopeId}>repairs</code>, with the id the proof names:</p><div class="alta-code is-file" data-lines="7"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>chart.json: repairs</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>[</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;id&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;rerun&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;kind&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;automation.rerun&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;args&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;key&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;morning-brief&quot;</span><span style="color:#E1E4E8;"${_scopeId}> }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>]</span></span></code></pre></div></div><p class="example-source"${_scopeId}><a href="https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/morning-brief/chart.json"${_scopeId}>examples/chart-agent/morning-brief/chart.json#/repairs</a></p><p${_scopeId}><code${_scopeId}>kind</code> comes from a <a href="/charts/concepts/repairs#the-kinds"${_scopeId}>closed list</a>. <code${_scopeId}>args</code> name only what the chart declares, here its automation, as literals: never a value reference, never a secret. Add a <code${_scopeId}>title</code> in English and French when the kind&#39;s own words are not clear enough.</p><p${_scopeId}>This kind runs the executor <code${_scopeId}>automation.run</code>, whose capability is <code${_scopeId}>ask</code>. Write <code${_scopeId}>&quot;capabilities&quot;: [&quot;ask&quot;, &quot;install&quot;]</code>, then check again:</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> lint</span><span style="color:#9ECBFF;"${_scopeId}> morning-brief</span></span></code></pre></div></div><p${_scopeId}>The first line starts with <code${_scopeId}>ok</code> and the last one counts <code${_scopeId}>0 errors</code>.</p>`);
						else return [
							createVNode("p", null, [
								createTextVNode("Add "),
								createVNode("code", null, "repairs"),
								createTextVNode(", with the id the proof names:")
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
								createVNode("code", null, "kind"),
								createTextVNode(" comes from a "),
								createVNode("a", { href: "/charts/concepts/repairs#the-kinds" }, "closed list"),
								createTextVNode(". "),
								createVNode("code", null, "args"),
								createTextVNode(" name only what the chart declares, here its automation, as literals: never a value reference, never a secret. Add a "),
								createVNode("code", null, "title"),
								createTextVNode(" in English and French when the kind's own words are not clear enough.")
							]),
							createVNode("p", null, [
								createTextVNode("This kind runs the executor "),
								createVNode("code", null, "automation.run"),
								createTextVNode(", whose capability is "),
								createVNode("code", null, "ask"),
								createTextVNode(". Write "),
								createVNode("code", null, "\"capabilities\": [\"ask\", \"install\"]"),
								createTextVNode(", then check again:")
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief")
								])])])
							])]),
							createVNode("p", null, [
								createTextVNode("The first line starts with "),
								createVNode("code", null, "ok"),
								createTextVNode(" and the last one counts "),
								createVNode("code", null, "0 errors"),
								createTextVNode(".")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Read what the owner sees",
					id: "owner"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>The consent step says in one block what the chart repairs by itself and what is always asked. <code${_scopeId}>alta template</code> prints the same block at the end of the plan, and installs nothing:</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> template</span><span style="color:#9ECBFF;"${_scopeId}> morning-brief</span></span></code></pre></div></div><div class="alta-code is-file" data-lines="6"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>alta template</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>repairs (policy auto, the default):</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  Always asked:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - Run morning-brief again: it may cost money.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - Sign in to Claude again: a person must act.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - Reconnect Telegram: a person must act.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - Pair Telegram again: a person must act.</span></span></code></pre></div></div><p${_scopeId}>The first line under <code${_scopeId}>Always asked</code> is the repair of this chart. The others come from the providers bound to its needs, here Claude and Telegram, and change with them: a chart does not write them.</p><p${_scopeId}><code${_scopeId}>alta template --json</code> gives each repair with its <code${_scopeId}>class</code>, <code${_scopeId}>alone</code> (it runs by itself) and <code${_scopeId}>asked</code> (why not).</p>`);
						else return [
							createVNode("p", null, [
								createTextVNode("The consent step says in one block what the chart repairs by itself and what is always asked. "),
								createVNode("code", null, "alta template"),
								createTextVNode(" prints the same block at the end of the plan, and installs nothing:")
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, " template"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief")
								])])])
							])]),
							createVNode("div", {
								class: "alta-code is-file",
								"data-lines": "6"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "alta template")]), createVNode("div", {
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
									createVNode("span", { class: "line" }, [createVNode("span", null, "repairs (policy auto, the default):")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  Always asked:")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - Run morning-brief again: it may cost money.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - Sign in to Claude again: a person must act.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - Reconnect Telegram: a person must act.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - Pair Telegram again: a person must act.")])
								])])
							])]),
							createVNode("p", null, [
								createTextVNode("The first line under "),
								createVNode("code", null, "Always asked"),
								createTextVNode(" is the repair of this chart. The others come from the providers bound to its needs, here Claude and Telegram, and change with them: a chart does not write them.")
							]),
							createVNode("p", null, [
								createVNode("code", null, "alta template --json"),
								createTextVNode(" gives each repair with its "),
								createVNode("code", null, "class"),
								createTextVNode(", "),
								createVNode("code", null, "alone"),
								createTextVNode(" (it runs by itself) and "),
								createVNode("code", null, "asked"),
								createTextVNode(" (why not).")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
			} else return [
				createVNode(_component_Step, {
					title: "Say how to tell it still works",
					id: "alive"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("Add an "),
							createVNode("code", null, "alive"),
							createTextVNode(" proof to "),
							createVNode("code", null, "proofs"),
							createTextVNode(". This one reads, every hour, that the automation ran in the last 26 hours:")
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
						createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [createVNode("th", null, "Field"), createVNode("th", null, "What it says")])]), createVNode("tbody", null, [
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "check")]), createVNode("td", null, [
								createTextVNode("a read-only "),
								createVNode("a", { href: "/reference/standards/checks" }, "check"),
								createTextVNode(" that costs nothing: no model call, no network beyond the machine")
							])]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "every")]), createVNode("td", null, [
								createTextVNode("how often the proof is read: "),
								createVNode("code", null, "5m"),
								createTextVNode(" at least, "),
								createVNode("code", null, "15m"),
								createTextVNode(" when absent")
							])]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "repair")]), createVNode("td", null, "the ids of the repairs to try, in order")]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "part")]), createVNode("td", null, "the part the proof watches: a failure nothing repairs offers that part's step again")]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "title")]), createVNode("td", null, "what the proof proves, in English and French")])
						])]),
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
							createTextVNode("While the chart has no "),
							createVNode("code", null, "repairs"),
							createTextVNode(", the first line starts with "),
							createVNode("code", null, "FAIL"),
							createTextVNode(": "),
							createVNode(_component_ErrorRef, { id: "repair.proof" }),
							createTextVNode(", with the detail "),
							createVNode("code", null, "rerun is not a repair of this chart"),
							createTextVNode(". The next step declares it.")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Declare the repair",
					id: "repair"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("Add "),
							createVNode("code", null, "repairs"),
							createTextVNode(", with the id the proof names:")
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
							createVNode("code", null, "kind"),
							createTextVNode(" comes from a "),
							createVNode("a", { href: "/charts/concepts/repairs#the-kinds" }, "closed list"),
							createTextVNode(". "),
							createVNode("code", null, "args"),
							createTextVNode(" name only what the chart declares, here its automation, as literals: never a value reference, never a secret. Add a "),
							createVNode("code", null, "title"),
							createTextVNode(" in English and French when the kind's own words are not clear enough.")
						]),
						createVNode("p", null, [
							createTextVNode("This kind runs the executor "),
							createVNode("code", null, "automation.run"),
							createTextVNode(", whose capability is "),
							createVNode("code", null, "ask"),
							createTextVNode(". Write "),
							createVNode("code", null, "\"capabilities\": [\"ask\", \"install\"]"),
							createTextVNode(", then check again:")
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief")
							])])])
						])]),
						createVNode("p", null, [
							createTextVNode("The first line starts with "),
							createVNode("code", null, "ok"),
							createTextVNode(" and the last one counts "),
							createVNode("code", null, "0 errors"),
							createTextVNode(".")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Read what the owner sees",
					id: "owner"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("The consent step says in one block what the chart repairs by itself and what is always asked. "),
							createVNode("code", null, "alta template"),
							createTextVNode(" prints the same block at the end of the plan, and installs nothing:")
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, " template"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief")
							])])])
						])]),
						createVNode("div", {
							class: "alta-code is-file",
							"data-lines": "6"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "alta template")]), createVNode("div", {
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
								createVNode("span", { class: "line" }, [createVNode("span", null, "repairs (policy auto, the default):")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "  Always asked:")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "  - Run morning-brief again: it may cost money.")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "  - Sign in to Claude again: a person must act.")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "  - Reconnect Telegram: a person must act.")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "  - Pair Telegram again: a person must act.")])
							])])
						])]),
						createVNode("p", null, [
							createTextVNode("The first line under "),
							createVNode("code", null, "Always asked"),
							createTextVNode(" is the repair of this chart. The others come from the providers bound to its needs, here Claude and Telegram, and change with them: a chart does not write them.")
						]),
						createVNode("p", null, [
							createVNode("code", null, "alta template --json"),
							createTextVNode(" gives each repair with its "),
							createVNode("code", null, "class"),
							createTextVNode(", "),
							createVNode("code", null, "alone"),
							createTextVNode(" (it runs by itself) and "),
							createVNode("code", null, "asked"),
							createTextVNode(" (why not).")
						])
					]),
					_: 1
				})
			];
		}),
		_: 1
	}, _parent));
	_push(`<h2 id="classes" tabindex="-1">Which repairs run without asking <a class="header-anchor" href="#classes" aria-label="Permalink to “Which repairs run without asking”">​</a></h2><p>Each kind has a class, fixed in the engine. A chart cannot change it:</p><table tabindex="0"><thead><tr><th>Class</th><th>What</th><th>Runs by itself</th></tr></thead><tbody><tr><td><code>safe</code></td><td>puts back something the chart owns, nothing typed, nothing paid, nothing removed: restart a service it owns (<code>service.restart</code>), download its model again (<code>model.pull</code>), recover the runtime (<code>runtime.recover</code>), put the engine&#39;s rules back in the main agent&#39;s instructions (<code>instructions.restore</code>), link Alta to the runtime again (<code>runtime.link</code>), put the runtime back to the last version that worked (<code>runtime.rollback</code>)</td><td>yes, then reported</td></tr><tr><td><code>person</code></td><td>a person must type, choose or look: sign in again, pair a device, apply a part again</td><td>never: asked</td></tr><tr><td><code>money</code></td><td>may cost money or a model call: run an automation again (<code>automation.rerun</code>)</td><td>never: asked</td></tr><tr><td><code>data</code></td><td>removes or writes over the owner&#39;s data (no kind of the list has this class yet)</td><td>never: asked</td></tr></tbody></table><p>A <code>safe</code> repair looks like this one, from Alta&#39;s own chart. The proof checks every 5 minutes that the Ollama service runs, while the embeddings need is bound to Ollama (<code>when</code>). The repair restarts that service, which the chart owns:</p><div class="alta-code is-file" data-lines="8"><div class="alta-code-head"><span class="alta-code-label">alta-os chart.json: proofs.alive</span></div><div class="language-json" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#E1E4E8;">{</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;ollama-up&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;when&quot;</span><span style="color:#E1E4E8;">: { </span><span style="color:#79B8FF;">&quot;need&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;embeddings&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#79B8FF;">&quot;is&quot;</span><span style="color:#E1E4E8;">: [</span><span style="color:#9ECBFF;">&quot;ollama&quot;</span><span style="color:#E1E4E8;">] },</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;check&quot;</span><span style="color:#E1E4E8;">: { </span><span style="color:#79B8FF;">&quot;type&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;service&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#79B8FF;">&quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;ollama&quot;</span><span style="color:#E1E4E8;"> },</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;every&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;5m&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;repair&quot;</span><span style="color:#E1E4E8;">: [</span><span style="color:#9ECBFF;">&quot;restart-ollama&quot;</span><span style="color:#E1E4E8;">],</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;part&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;memory&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">}</span></span></code></pre></div></div><div class="alta-code is-file" data-lines="6"><div class="alta-code-head"><span class="alta-code-label">alta-os chart.json: repairs</span></div><div class="language-json" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#E1E4E8;">{</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;restart-ollama&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;kind&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;service.restart&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;args&quot;</span><span style="color:#E1E4E8;">: { </span><span style="color:#79B8FF;">&quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;ollama&quot;</span><span style="color:#E1E4E8;"> },</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;suggest&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#79B8FF;">true</span></span>
<span class="line"><span style="color:#E1E4E8;">}</span></span></code></pre></div></div><p>In the block of <code>alta template</code>, a <code>safe</code> repair is listed under <code>Fixed without asking, and reported:</code>. <code>suggest</code> changes nothing to that: under the policy <code>ask</code>, it adds the words &quot;suggested by the author&quot; beside the box the owner may tick.</p><h2 id="ask" tabindex="-1">Keep a part asked <a class="header-anchor" href="#ask" aria-label="Permalink to “Keep a part asked”">​</a></h2><p>A part can be more careful than the machine, never less. With <code>&quot;repair&quot;: &quot;ask&quot;</code> on the part, every repair of a proof that names it is asked, even a safe one:</p><div class="alta-code is-file" data-lines="1"><div class="alta-code-head"><span class="alta-code-label">chart.json: parts</span></div><div class="language-json" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#E1E4E8;">{ </span><span style="color:#79B8FF;">&quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;schedule&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#79B8FF;">&quot;do&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;automation.enable&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#79B8FF;">&quot;args&quot;</span><span style="color:#E1E4E8;">: { </span><span style="color:#79B8FF;">&quot;key&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;morning-brief&quot;</span><span style="color:#E1E4E8;"> }, </span><span style="color:#79B8FF;">&quot;requires&quot;</span><span style="color:#E1E4E8;">: [</span><span style="color:#9ECBFF;">&quot;agent&quot;</span><span style="color:#E1E4E8;">], </span><span style="color:#79B8FF;">&quot;repair&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;ask&quot;</span><span style="color:#E1E4E8;"> }</span></span></code></pre></div></div><p>A <code>safe</code> repair of that proof then moves under <code>Always asked:</code>, with the words <code>its part is always asked</code>. Any other value than <code>&quot;ask&quot;</code> is refused (`);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.part-repair" }, null, _parent));
	_push(`).</p><h2 id="what-happens-on-the-owner-s-machine" tabindex="-1">What happens on the owner&#39;s machine <a class="header-anchor" href="#what-happens-on-the-owner-s-machine" aria-label="Permalink to “What happens on the owner&#39;s machine”">​</a></h2><p>The installer of Alta OS turns automatic repair on: it writes <code>allow_repair = true</code> in <code>~/.config/alta/system.toml</code>, on a Mac and on a hosted machine alike, and never writes over a value already there.</p><p>A guard job runs every 5 minutes and reads each <code>alive</code> proof on its own period. After two failures in a row, an incident opens. The guard runs the first allowed repair of the proof&#39;s list and reads the proof again: three tries per repair, then the next one, then it gives up and asks the owner.</p><p>Only the proof passing again counts as fixed. Each repair, each question and each stop is one line of the journal.</p><p>The owner sets the rest with <code>alta repairs</code>, on a machine where <a href="/start/alta-os">Alta OS</a> runs:</p><table tabindex="0"><thead><tr><th>Command</th><th>What it does</th></tr></thead><tbody><tr><td><code>alta repairs policy</code></td><td>shows the policy and the machine switch</td></tr><tr><td><code>alta repairs policy ask</code></td><td>asks before every repair: writes <code>repair = &quot;ask&quot;</code> in <code>system.toml</code>, that line and nothing else</td></tr><tr><td><code>alta repairs list</code></td><td>lists the repairs of each installed chart, with the class of each</td></tr><tr><td><code>alta repairs grant &lt;chart&gt; &lt;repair&gt;</code></td><td>under <code>ask</code>, lets one <code>safe</code> repair run without a question; <code>alta repairs revoke</code> takes it back</td></tr><tr><td><code>alta repairs pause</code>, <code>alta repairs resume</code></td><td>stops every automatic repair at once, starts them again</td></tr><tr><td><code>alta repairs log</code></td><td>shows what was repaired, asked or given up</td></tr></tbody></table><p><code>allow_repair = false</code> in <code>system.toml</code> turns automatic repair off.</p><h2 id="if-alta-lint-refuses-the-chart" tabindex="-1">If alta lint refuses the chart <a class="header-anchor" href="#if-alta-lint-refuses-the-chart" aria-label="Permalink to “If alta lint refuses the chart”">​</a></h2><p><code>alta lint morning-brief --json</code> gives the validator&#39;s full message for each problem.</p><table tabindex="0"><thead><tr><th>Rule</th><th>What it found</th><th>Fix</th></tr></thead><tbody><tr><td>`);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "repair.proof" }, null, _parent));
	_push(`</td><td>an <code>alive</code> proof names a repair the chart does not declare</td><td>declare it in <code>repairs</code>, or fix the id</td></tr><tr><td>`);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.capabilities" }, null, _parent));
	_push(`</td><td><code>capabilities</code> differs from what the repair&#39;s executor needs</td><td>list exactly what the message gives, here <code>[&quot;ask&quot;, &quot;install&quot;]</code></td></tr><tr><td>`);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "repair.kind" }, null, _parent));
	_push(`</td><td>a kind that is not in the closed list</td><td>pick one of the kinds the detail line prints</td></tr><tr><td>`);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "repair.target" }, null, _parent));
	_push(`</td><td><code>args</code> names an automation, a service or a model this chart does not declare</td><td>name one the chart declares</td></tr><tr><td>`);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "repair.args" }, null, _parent));
	_push(`</td><td>a value reference such as <code>\$hour</code>, or a secret, in <code>args</code></td><td>write a literal</td></tr><tr><td>`);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.alive-every" }, null, _parent));
	_push(`</td><td><code>every</code> under <code>5m</code>, or not a duration</td><td>write <code>5m</code> or more</td></tr><tr><td>`);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.alive-part" }, null, _parent));
	_push(`</td><td><code>part</code> names no part of the chart; with repairs and no <code>part</code>, a warning</td><td>name the part the proof watches</td></tr><tr><td>`);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "external.undeclared" }, null, _parent));
	_push(`</td><td>in a chart with no need for a mind, <code>automation.rerun</code> counts as reaching the network</td><td>declare what the detail line asks for: <a href="/charts/guides/declare-services">Declare online services</a></td></tr></tbody></table>`);
	_push(ssrRenderComponent(_component_NextSteps, { items: [
		{
			title: "Repairs and grants",
			text: "Classes, backoff, caps, give up, who does what.",
			link: "/charts/concepts/repairs",
			kind: "concept"
		},
		{
			title: "Proofs",
			text: "installed, ready and alive, and the rules of each.",
			link: "/charts/concepts/proofs",
			kind: "concept"
		},
		{
			title: "alta repairs",
			text: "Every subcommand and option.",
			link: "/reference/cli/repairs",
			kind: "reference"
		}
	] }, null, _parent));
	_push(`</div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("charts/guides/repairs.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var repairs_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, repairs_default as default };
