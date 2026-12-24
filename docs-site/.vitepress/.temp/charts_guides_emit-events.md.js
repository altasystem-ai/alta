import { createTextVNode, createVNode, resolveComponent, useSSRContext, withCtx } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/charts/guides/emit-events.md
var __pageData = JSON.parse("{\"title\":\"Emit events\",\"description\":\"Declare the events your chart's agents and programs say, say them from the machine, and let a flow start on one.\",\"frontmatter\":{\"title\":\"Emit events\",\"type\":\"guide\",\"description\":\"Declare the events your chart's agents and programs say, say them from the machine, and let a flow start on one.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/charts/guides/emit-events.md\"}]]},\"headers\":[],\"relativePath\":\"charts/guides/emit-events.md\",\"filePath\":\"charts/guides/emit-events.md\"}");
var _sfc_main = { name: "charts/guides/emit-events.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_Prereqs = resolveComponent("Prereqs");
	const _component_Steps = resolveComponent("Steps");
	const _component_Step = resolveComponent("Step");
	const _component_ErrorRef = resolveComponent("ErrorRef");
	const _component_NextSteps = resolveComponent("NextSteps");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="emit-events" tabindex="-1">Emit events <a class="header-anchor" href="#emit-events" aria-label="Permalink to “Emit events”">​</a></h1><p>By the end of this page, your chart declares its events, one of its agents or programs says one on the owner&#39;s machine, and a flow starts on it.</p><p>An <strong>event</strong> says that something happened: an order was paid, a draft is ready, a report was sent. On the owner&#39;s machine each one is kept in a journal and given to Inngest, and a flow can start on it. An event holds facts (an id, a count, a path), never the words of a message, the content of a file or a secret.</p>`);
	_push(ssrRenderComponent(_component_Prereqs, { time: "20 minutes" }, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<ul${_scopeId}><li${_scopeId}>The <code${_scopeId}>alta</code> command: <a href="/start/install"${_scopeId}>Install the CLI</a>.</li><li${_scopeId}>A chart, such as the one of the <a href="/start/quickstart"${_scopeId}>Quickstart</a>. Here it is <code${_scopeId}>studio</code>.</li><li${_scopeId}>To say an event and start a flow: a Mac with Alta OS, its Setup done up to <strong${_scopeId}>The flows engine</strong> (<a href="/start/alta-os"${_scopeId}>Install Alta OS</a>), and the chart installed. Declaring and checking the events needs none.</li></ul>`);
			else return [createVNode("ul", null, [
				createVNode("li", null, [
					createTextVNode("The "),
					createVNode("code", null, "alta"),
					createTextVNode(" command: "),
					createVNode("a", { href: "/start/install" }, "Install the CLI"),
					createTextVNode(".")
				]),
				createVNode("li", null, [
					createTextVNode("A chart, such as the one of the "),
					createVNode("a", { href: "/start/quickstart" }, "Quickstart"),
					createTextVNode(". Here it is "),
					createVNode("code", null, "studio"),
					createTextVNode(".")
				]),
				createVNode("li", null, [
					createTextVNode("To say an event and start a flow: a Mac with Alta OS, its Setup done up to "),
					createVNode("strong", null, "The flows engine"),
					createTextVNode(" ("),
					createVNode("a", { href: "/start/alta-os" }, "Install Alta OS"),
					createTextVNode("), and the chart installed. Declaring and checking the events needs none.")
				])
			])];
		}),
		_: 1
	}, _parent));
	_push(ssrRenderComponent(_component_Steps, null, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) {
				_push(ssrRenderComponent(_component_Step, {
					title: "Declare the events",
					id: "declare"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`<p${_scopeId}>In <code${_scopeId}>chart.json</code>, list each event with a name, a title in English and French, and the facts it carries: <code${_scopeId}>needs</code> for the facts every event has, <code${_scopeId}>may</code> for the ones it may have.</p><div class="alta-code is-file" data-lines="5"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>chart.json: events</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>&quot;events&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  { </span><span style="color:#79B8FF;"${_scopeId}>&quot;name&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;draft.ready&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;title&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;A draft is ready to review&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Un brouillon est prêt à relire&quot;</span><span style="color:#E1E4E8;"${_scopeId}> },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;needs&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span><span style="color:#9ECBFF;"${_scopeId}>&quot;draft&quot;</span><span style="color:#E1E4E8;"${_scopeId}>], </span><span style="color:#79B8FF;"${_scopeId}>&quot;may&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span><span style="color:#9ECBFF;"${_scopeId}>&quot;file&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#9ECBFF;"${_scopeId}>&quot;words&quot;</span><span style="color:#E1E4E8;"${_scopeId}>] }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>]</span></span></code></pre></div></div><p${_scopeId}>A name is one to three lower-case words joined by dots. A fact is a short word (<code${_scopeId}>draft</code>, <code${_scopeId}>file</code>, <code${_scopeId}>wordCount</code>). On the machine, the event&#39;s full name carries your chart&#39;s id: for the chart <code${_scopeId}>studio</code>, it is <code${_scopeId}>chart.studio.draft.ready</code>. Two charts never share a name.</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> lint</span><span style="color:#9ECBFF;"${_scopeId}> studio</span></span></code></pre></div></div><p${_scopeId}>The chart&#39;s line reads <code${_scopeId}>ok studio (chart)</code>. A name of four words or with a capital letter, or a fact listed in both <code${_scopeId}>needs</code> and <code${_scopeId}>may</code>, is `);
							_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.events" }, null, _parent, _scopeId));
							_push(`; a title without its French is `);
							_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.texts" }, null, _parent, _scopeId));
							_push(`.</p>`);
						} else return [
							createVNode("p", null, [
								createTextVNode("In "),
								createVNode("code", null, "chart.json"),
								createTextVNode(", list each event with a name, a title in English and French, and the facts it carries: "),
								createVNode("code", null, "needs"),
								createTextVNode(" for the facts every event has, "),
								createVNode("code", null, "may"),
								createTextVNode(" for the ones it may have.")
							]),
							createVNode("div", {
								class: "alta-code is-file",
								"data-lines": "5"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json: events")]), createVNode("div", {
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
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "\"events\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#E1E4E8" } }, "  { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"name\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"draft.ready\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"title\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"en\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"A draft is ready to review\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"fr\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Un brouillon est prêt à relire\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"needs\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"draft\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "], "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"may\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"file\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"words\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "] }")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "]")])
								])])
							])]),
							createVNode("p", null, [
								createTextVNode("A name is one to three lower-case words joined by dots. A fact is a short word ("),
								createVNode("code", null, "draft"),
								createTextVNode(", "),
								createVNode("code", null, "file"),
								createTextVNode(", "),
								createVNode("code", null, "wordCount"),
								createTextVNode("). On the machine, the event's full name carries your chart's id: for the chart "),
								createVNode("code", null, "studio"),
								createTextVNode(", it is "),
								createVNode("code", null, "chart.studio.draft.ready"),
								createTextVNode(". Two charts never share a name.")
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, " studio")
								])])])
							])]),
							createVNode("p", null, [
								createTextVNode("The chart's line reads "),
								createVNode("code", null, "ok studio (chart)"),
								createTextVNode(". A name of four words or with a capital letter, or a fact listed in both "),
								createVNode("code", null, "needs"),
								createTextVNode(" and "),
								createVNode("code", null, "may"),
								createTextVNode(", is "),
								createVNode(_component_ErrorRef, { id: "chart.events" }),
								createTextVNode("; a title without its French is "),
								createVNode(_component_ErrorRef, { id: "chart.texts" }),
								createTextVNode(".")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Say an event",
					id: "say"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>Once the chart is installed, an agent, an automation or a program of the chart says the event. Your code needs no client and no key of the flows engine: it tells the owner&#39;s machine, which checks the event against what your chart declares, keeps it and passes it on. Each way below refuses an event your chart does not declare and a fact it does not list, so what you declared is what listeners get.</p><p${_scopeId}><strong${_scopeId}>From Node</strong>, with <code${_scopeId}>emit</code> of the SDK:</p><div class="alta-code is-file" data-lines="4"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>scripts/publish.mjs</span></div><div class="language-js" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>js</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#F97583;"${_scopeId}>import</span><span style="color:#E1E4E8;"${_scopeId}> { emit } </span><span style="color:#F97583;"${_scopeId}>from</span><span style="color:#9ECBFF;"${_scopeId}> &quot;@altasystem/sdk/node&quot;</span><span style="color:#E1E4E8;"${_scopeId}>;</span></span>
<span class="line"${_scopeId}></span>
<span class="line"${_scopeId}><span style="color:#F97583;"${_scopeId}>const</span><span style="color:#79B8FF;"${_scopeId}> said</span><span style="color:#F97583;"${_scopeId}> =</span><span style="color:#F97583;"${_scopeId}> await</span><span style="color:#B392F0;"${_scopeId}> emit</span><span style="color:#E1E4E8;"${_scopeId}>(</span><span style="color:#9ECBFF;"${_scopeId}>&quot;draft.ready&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, { draft: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;fire-safety&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, file: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;/Users/me/drafts/fire-safety.md&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, words: </span><span style="color:#79B8FF;"${_scopeId}>612</span><span style="color:#E1E4E8;"${_scopeId}> }, { chart: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;studio&quot;</span><span style="color:#E1E4E8;"${_scopeId}> });</span></span>
<span class="line"${_scopeId}><span style="color:#F97583;"${_scopeId}>if</span><span style="color:#E1E4E8;"${_scopeId}> (</span><span style="color:#F97583;"${_scopeId}>!</span><span style="color:#E1E4E8;"${_scopeId}>said.ok) console.</span><span style="color:#B392F0;"${_scopeId}>error</span><span style="color:#E1E4E8;"${_scopeId}>(said.error);</span></span></code></pre></div></div><p${_scopeId}><code${_scopeId}>emit</code> finds the server of the machine by itself and never throws: when nothing can be said (the app is closed, the chart does not declare the name), it returns <code${_scopeId}>{ ok: false, error }</code> and your program goes on. The option <code${_scopeId}>id</code>, as in <code${_scopeId}>{ chart: &quot;studio&quot;, id: &quot;draft-fire-safety.ready&quot; }</code>, makes the same fact said twice count once.</p><p${_scopeId}><strong${_scopeId}>From any other language</strong>, send the same request to the machine&#39;s server. While it runs, the server keeps its address and its token in <code${_scopeId}>~/.local/share/alta/server.json</code>, a file only the owner&#39;s account reads. The token goes in the header <code${_scopeId}>X-Alta-Token</code>, never in an address or on a command line:</p><div class="alta-code is-file" data-lines="7"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>scripts/publish.py</span></div><div class="language-py" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>py</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#F97583;"${_scopeId}>import</span><span style="color:#E1E4E8;"${_scopeId}> json, os, urllib.request</span></span>
<span class="line"${_scopeId}></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>server </span><span style="color:#F97583;"${_scopeId}>=</span><span style="color:#E1E4E8;"${_scopeId}> json.load(</span><span style="color:#79B8FF;"${_scopeId}>open</span><span style="color:#E1E4E8;"${_scopeId}>(os.path.expanduser(</span><span style="color:#9ECBFF;"${_scopeId}>&quot;~/.local/share/alta/server.json&quot;</span><span style="color:#E1E4E8;"${_scopeId}>)))</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>body </span><span style="color:#F97583;"${_scopeId}>=</span><span style="color:#E1E4E8;"${_scopeId}> {</span><span style="color:#9ECBFF;"${_scopeId}>&quot;name&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;chart.studio.draft.ready&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#9ECBFF;"${_scopeId}>&quot;data&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span><span style="color:#9ECBFF;"${_scopeId}>&quot;draft&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;fire-safety&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#9ECBFF;"${_scopeId}>&quot;words&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#79B8FF;"${_scopeId}>612</span><span style="color:#E1E4E8;"${_scopeId}>}}</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>request </span><span style="color:#F97583;"${_scopeId}>=</span><span style="color:#E1E4E8;"${_scopeId}> urllib.request.Request(server[</span><span style="color:#9ECBFF;"${_scopeId}>&quot;url&quot;</span><span style="color:#E1E4E8;"${_scopeId}>] </span><span style="color:#F97583;"${_scopeId}>+</span><span style="color:#9ECBFF;"${_scopeId}> &quot;/api/events&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, json.dumps(body).encode(), </span><span style="color:#FFAB70;"${_scopeId}>method</span><span style="color:#F97583;"${_scopeId}>=</span><span style="color:#9ECBFF;"${_scopeId}>&quot;POST&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#FFAB70;"${_scopeId}>    headers</span><span style="color:#F97583;"${_scopeId}>=</span><span style="color:#E1E4E8;"${_scopeId}>{</span><span style="color:#9ECBFF;"${_scopeId}>&quot;X-Alta-Token&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: server[</span><span style="color:#9ECBFF;"${_scopeId}>&quot;token&quot;</span><span style="color:#E1E4E8;"${_scopeId}>], </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Origin&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: server[</span><span style="color:#9ECBFF;"${_scopeId}>&quot;url&quot;</span><span style="color:#E1E4E8;"${_scopeId}>], </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Content-Type&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;application/json&quot;</span><span style="color:#E1E4E8;"${_scopeId}>})</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>print</span><span style="color:#E1E4E8;"${_scopeId}>(json.load(urllib.request.urlopen(request))[</span><span style="color:#9ECBFF;"${_scopeId}>&quot;event&quot;</span><span style="color:#E1E4E8;"${_scopeId}>][</span><span style="color:#9ECBFF;"${_scopeId}>&quot;id&quot;</span><span style="color:#E1E4E8;"${_scopeId}>])</span></span></code></pre></div></div><p${_scopeId}><strong${_scopeId}>From a terminal or a shell script</strong>, with the events command, on a machine where the flows engine is installed:</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>flows-inngest</span><span style="color:#9ECBFF;"${_scopeId}> event</span><span style="color:#9ECBFF;"${_scopeId}> emit</span><span style="color:#9ECBFF;"${_scopeId}> chart.studio.draft.ready</span><span style="color:#9ECBFF;"${_scopeId}> draft=fire-safety</span><span style="color:#9ECBFF;"${_scopeId}> file=/Users/me/drafts/fire-safety.md</span><span style="color:#9ECBFF;"${_scopeId}> words=</span><span style="color:#79B8FF;"${_scopeId}>612</span><span style="color:#79B8FF;"${_scopeId}> --source</span><span style="color:#9ECBFF;"${_scopeId}> studio</span></span></code></pre></div></div><p${_scopeId}>A value that reads as a number, <code${_scopeId}>true</code> or <code${_scopeId}>false</code> is one; anything else is a text of 500 characters at most. <code${_scopeId}>--id &lt;id&gt;</code> makes the same fact said twice count once.</p><p${_scopeId}><strong${_scopeId}>From an agent</strong>, with a tool, not a shell. Add the tool <code${_scopeId}>mcp.alta.event_emit</code> to the agent&#39;s <code${_scopeId}>allow</code> list in <code${_scopeId}>chart.json</code>, next to the tools it already has, and tell the agent when to use it in its own instructions (a file of <code${_scopeId}>agents/&lt;id&gt;/</code>):</p><div class="alta-code is-file" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>chart.json: an agent</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>&quot;permissions&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;tools&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;allow&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span><span style="color:#9ECBFF;"${_scopeId}>&quot;fs.read&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#9ECBFF;"${_scopeId}>&quot;fs.write&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#9ECBFF;"${_scopeId}>&quot;mcp.alta.event_emit&quot;</span><span style="color:#E1E4E8;"${_scopeId}>], </span><span style="color:#79B8FF;"${_scopeId}>&quot;deny&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span><span style="color:#9ECBFF;"${_scopeId}>&quot;shell.run&quot;</span><span style="color:#E1E4E8;"${_scopeId}>] } }</span></span></code></pre></div></div><p${_scopeId}>The tool takes the event&#39;s full name and its facts. It is served by Alta&#39;s own MCP server for the chart&#39;s instance: no chart declares that server. A chart whose agents allow one of its tools gets a part made for it, <code${_scopeId}>alta</code>, which connects the agents at install, with its plan card and its proof. <code${_scopeId}>alta template studio</code> lists that part.</p><p${_scopeId}><strong${_scopeId}>From a flow</strong>, without code: list the event in the <code${_scopeId}>emits</code> of a step, and the step says it when it is done.</p><div class="alta-code is-file" data-lines="2"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>flow.json: a step</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>{ </span><span style="color:#79B8FF;"${_scopeId}>&quot;id&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;publish&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;by&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;script&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;run&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;scripts/publish.mjs&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;after&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span><span style="color:#9ECBFF;"${_scopeId}>&quot;review&quot;</span><span style="color:#E1E4E8;"${_scopeId}>],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;emits&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [{ </span><span style="color:#79B8FF;"${_scopeId}>&quot;event&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;chart.studio.draft.ready&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;data&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;draft&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;from&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;topic&quot;</span><span style="color:#E1E4E8;"${_scopeId}> }, </span><span style="color:#79B8FF;"${_scopeId}>&quot;words&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#79B8FF;"${_scopeId}>612</span><span style="color:#E1E4E8;"${_scopeId}> } }] }</span></span></code></pre></div></div><p${_scopeId}>A fact is a value written in the flow, or <code${_scopeId}>{ &quot;from&quot;: &quot;&lt;input&gt;&quot; }</code> to take a text or choice input of the run. The engine adds the run, the flow and the step. A step that fails says nothing.</p><p${_scopeId}>To see what was said:</p><div class="alta-code is-terminal" data-lines="2"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>flows-inngest</span><span style="color:#9ECBFF;"${_scopeId}> event</span><span style="color:#9ECBFF;"${_scopeId}> list</span><span style="color:#9ECBFF;"${_scopeId}> chart.studio</span><span style="color:#818e99;"${_scopeId}>     # the latest events of the chart</span></span>
<span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>flows-inngest</span><span style="color:#9ECBFF;"${_scopeId}> event</span><span style="color:#9ECBFF;"${_scopeId}> names</span><span style="color:#818e99;"${_scopeId}>                 # every event of this machine, with its facts</span></span></code></pre></div></div>`);
						else return [
							createVNode("p", null, "Once the chart is installed, an agent, an automation or a program of the chart says the event. Your code needs no client and no key of the flows engine: it tells the owner's machine, which checks the event against what your chart declares, keeps it and passes it on. Each way below refuses an event your chart does not declare and a fact it does not list, so what you declared is what listeners get."),
							createVNode("p", null, [
								createVNode("strong", null, "From Node"),
								createTextVNode(", with "),
								createVNode("code", null, "emit"),
								createTextVNode(" of the SDK:")
							]),
							createVNode("div", {
								class: "alta-code is-file",
								"data-lines": "4"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "scripts/publish.mjs")]), createVNode("div", {
								class: "language-js",
								dir: "ltr"
							}, [
								createVNode("button", {
									title: "Copy code",
									"data-copied": "Copied",
									class: "copy"
								}),
								createVNode("span", { class: "lang" }, "js"),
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
										createVNode("span", { style: { "color": "#F97583" } }, "import"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " { emit } "),
										createVNode("span", { style: { "color": "#F97583" } }, "from"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " \"@altasystem/sdk/node\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ";")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#F97583" } }, "const"),
										createVNode("span", { style: { "color": "#79B8FF" } }, " said"),
										createVNode("span", { style: { "color": "#F97583" } }, " ="),
										createVNode("span", { style: { "color": "#F97583" } }, " await"),
										createVNode("span", { style: { "color": "#B392F0" } }, " emit"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "("),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"draft.ready\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", { draft: "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"fire-safety\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", file: "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"/Users/me/drafts/fire-safety.md\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", words: "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "612"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " }, { chart: "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"studio\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " });")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#F97583" } }, "if"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " ("),
										createVNode("span", { style: { "color": "#F97583" } }, "!"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "said.ok) console."),
										createVNode("span", { style: { "color": "#B392F0" } }, "error"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "(said.error);")
									])
								])])
							])]),
							createVNode("p", null, [
								createVNode("code", null, "emit"),
								createTextVNode(" finds the server of the machine by itself and never throws: when nothing can be said (the app is closed, the chart does not declare the name), it returns "),
								createVNode("code", null, "{ ok: false, error }"),
								createTextVNode(" and your program goes on. The option "),
								createVNode("code", null, "id"),
								createTextVNode(", as in "),
								createVNode("code", null, "{ chart: \"studio\", id: \"draft-fire-safety.ready\" }"),
								createTextVNode(", makes the same fact said twice count once.")
							]),
							createVNode("p", null, [
								createVNode("strong", null, "From any other language"),
								createTextVNode(", send the same request to the machine's server. While it runs, the server keeps its address and its token in "),
								createVNode("code", null, "~/.local/share/alta/server.json"),
								createTextVNode(", a file only the owner's account reads. The token goes in the header "),
								createVNode("code", null, "X-Alta-Token"),
								createTextVNode(", never in an address or on a command line:")
							]),
							createVNode("div", {
								class: "alta-code is-file",
								"data-lines": "7"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "scripts/publish.py")]), createVNode("div", {
								class: "language-py",
								dir: "ltr"
							}, [
								createVNode("button", {
									title: "Copy code",
									"data-copied": "Copied",
									class: "copy"
								}),
								createVNode("span", { class: "lang" }, "py"),
								createVNode("pre", {
									class: "shiki github-dark",
									style: {
										"background-color": "#24292e",
										"color": "#e1e4e8"
									},
									tabindex: "0",
									dir: "ltr"
								}, [createVNode("code", null, [
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#F97583" } }, "import"), createVNode("span", { style: { "color": "#E1E4E8" } }, " json, os, urllib.request")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#E1E4E8" } }, "server "),
										createVNode("span", { style: { "color": "#F97583" } }, "="),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " json.load("),
										createVNode("span", { style: { "color": "#79B8FF" } }, "open"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "(os.path.expanduser("),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"~/.local/share/alta/server.json\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ")))")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#E1E4E8" } }, "body "),
										createVNode("span", { style: { "color": "#F97583" } }, "="),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " {"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"name\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"chart.studio.draft.ready\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"data\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": {"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"draft\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"fire-safety\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"words\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "612"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "}}")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#E1E4E8" } }, "request "),
										createVNode("span", { style: { "color": "#F97583" } }, "="),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " urllib.request.Request(server["),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"url\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "] "),
										createVNode("span", { style: { "color": "#F97583" } }, "+"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " \"/api/events\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", json.dumps(body).encode(), "),
										createVNode("span", { style: { "color": "#FFAB70" } }, "method"),
										createVNode("span", { style: { "color": "#F97583" } }, "="),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"POST\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#FFAB70" } }, "    headers"),
										createVNode("span", { style: { "color": "#F97583" } }, "="),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "{"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"X-Alta-Token\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": server["),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"token\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "], "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Origin\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": server["),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"url\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "], "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Content-Type\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"application/json\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "})")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "print"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "(json.load(urllib.request.urlopen(request))["),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"event\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "]["),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"id\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "])")
									])
								])])
							])]),
							createVNode("p", null, [createVNode("strong", null, "From a terminal or a shell script"), createTextVNode(", with the events command, on a machine where the flows engine is installed:")]),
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
									createVNode("span", { style: { "color": "#B392F0" } }, "flows-inngest"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " event"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " emit"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " chart.studio.draft.ready"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " draft=fire-safety"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " file=/Users/me/drafts/fire-safety.md"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " words="),
									createVNode("span", { style: { "color": "#79B8FF" } }, "612"),
									createVNode("span", { style: { "color": "#79B8FF" } }, " --source"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " studio")
								])])])
							])]),
							createVNode("p", null, [
								createTextVNode("A value that reads as a number, "),
								createVNode("code", null, "true"),
								createTextVNode(" or "),
								createVNode("code", null, "false"),
								createTextVNode(" is one; anything else is a text of 500 characters at most. "),
								createVNode("code", null, "--id <id>"),
								createTextVNode(" makes the same fact said twice count once.")
							]),
							createVNode("p", null, [
								createVNode("strong", null, "From an agent"),
								createTextVNode(", with a tool, not a shell. Add the tool "),
								createVNode("code", null, "mcp.alta.event_emit"),
								createTextVNode(" to the agent's "),
								createVNode("code", null, "allow"),
								createTextVNode(" list in "),
								createVNode("code", null, "chart.json"),
								createTextVNode(", next to the tools it already has, and tell the agent when to use it in its own instructions (a file of "),
								createVNode("code", null, "agents/<id>/"),
								createTextVNode("):")
							]),
							createVNode("div", {
								class: "alta-code is-file",
								"data-lines": "1"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json: an agent")]), createVNode("div", {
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"mcp.alta.event_emit\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, "], "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"deny\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"shell.run\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, "] } }")
								])])])
							])]),
							createVNode("p", null, [
								createTextVNode("The tool takes the event's full name and its facts. It is served by Alta's own MCP server for the chart's instance: no chart declares that server. A chart whose agents allow one of its tools gets a part made for it, "),
								createVNode("code", null, "alta"),
								createTextVNode(", which connects the agents at install, with its plan card and its proof. "),
								createVNode("code", null, "alta template studio"),
								createTextVNode(" lists that part.")
							]),
							createVNode("p", null, [
								createVNode("strong", null, "From a flow"),
								createTextVNode(", without code: list the event in the "),
								createVNode("code", null, "emits"),
								createTextVNode(" of a step, and the step says it when it is done.")
							]),
							createVNode("div", {
								class: "alta-code is-file",
								"data-lines": "2"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "flow.json: a step")]), createVNode("div", {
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
										createVNode("span", { style: { "color": "#E1E4E8" } }, "{ "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"id\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"publish\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"by\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"script\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"run\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"scripts/publish.mjs\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"after\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"review\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "],")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"emits\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": [{ "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"event\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"chart.studio.draft.ready\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"data\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"draft\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"from\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"topic\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " }, "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"words\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "612"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " } }] }")
									])
								])])
							])]),
							createVNode("p", null, [
								createTextVNode("A fact is a value written in the flow, or "),
								createVNode("code", null, "{ \"from\": \"<input>\" }"),
								createTextVNode(" to take a text or choice input of the run. The engine adds the run, the flow and the step. A step that fails says nothing.")
							]),
							createVNode("p", null, "To see what was said:"),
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
										createVNode("span", { style: { "color": "#B392F0" } }, "flows-inngest"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " event"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " list"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " chart.studio"),
										createVNode("span", { style: { "color": "#818e99" } }, "     # the latest events of the chart")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#B392F0" } }, "flows-inngest"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " event"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " names"),
										createVNode("span", { style: { "color": "#818e99" } }, "                 # every event of this machine, with its facts")
									])
								])])
							])])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Start a flow on it",
					id: "start"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`<p${_scopeId}>A flow names the event in <code${_scopeId}>on</code> and takes its inputs from the event&#39;s facts:</p><div class="alta-code is-file" data-lines="4"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>flow.json: on</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>&quot;on&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  { </span><span style="color:#79B8FF;"${_scopeId}>&quot;event&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;chart.studio.draft.ready&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;inputs&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;draft&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;from&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;file&quot;</span><span style="color:#E1E4E8;"${_scopeId}> } } }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>]</span></span></code></pre></div></div><p${_scopeId}>A flow that starts by itself runs only once the owner approved it: the install of the chart that ships it does so, and <code${_scopeId}>alta flow approve &lt;id&gt;</code> does it for a flow added by hand. Each <code${_scopeId}>draft.ready</code> then starts one run, with the file as its input <code${_scopeId}>draft</code>.</p><p${_scopeId}>To pace the starts, the trigger says so:</p><table tabindex="0"${_scopeId}><thead${_scopeId}><tr${_scopeId}><th${_scopeId}>In the trigger</th><th${_scopeId}>What it does</th></tr></thead><tbody${_scopeId}><tr${_scopeId}><td${_scopeId}><code${_scopeId}>&quot;batch&quot;: { &quot;max&quot;: 10, &quot;wait&quot;: &quot;60s&quot; }</code></td><td${_scopeId}>One run for the events that come together, with all of them.</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>&quot;quiet&quot;: &quot;30m&quot;</code></td><td${_scopeId}>One run once no such event came for 30 minutes, with the last one. Never with <code${_scopeId}>batch</code>.</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>&quot;limit&quot;: { &quot;runs&quot;: 10, &quot;per&quot;: &quot;1h&quot; }</code></td><td${_scopeId}>At most 10 starts per hour; the events beyond wait their turn. With <code${_scopeId}>&quot;over&quot;: &quot;drop&quot;</code>, they start nothing.</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>&quot;key&quot;: &quot;draft&quot;</code></td><td${_scopeId}>One count per value of that fact: each draft has its own <code${_scopeId}>quiet</code>, <code${_scopeId}>limit</code> and <code${_scopeId}>batch</code>.</td></tr></tbody></table><p${_scopeId}>A flow also starts at a time, with a schedule instead of an event:</p><div class="alta-code is-file" data-lines="3"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>flow.json: on</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>&quot;on&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  { </span><span style="color:#79B8FF;"${_scopeId}>&quot;schedule&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;0 8 * * 1-5&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;tz&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Europe/Paris&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;inputs&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;topic&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;the morning brief&quot;</span><span style="color:#E1E4E8;"${_scopeId}> } }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>]</span></span></code></pre></div></div><p${_scopeId}>A trigger <code${_scopeId}>alta lint</code> refuses is `);
							_push(ssrRenderComponent(_component_ErrorRef, { id: "flow.on" }, null, _parent, _scopeId));
							_push(`.</p>`);
						} else return [
							createVNode("p", null, [
								createTextVNode("A flow names the event in "),
								createVNode("code", null, "on"),
								createTextVNode(" and takes its inputs from the event's facts:")
							]),
							createVNode("div", {
								class: "alta-code is-file",
								"data-lines": "4"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "flow.json: on")]), createVNode("div", {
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
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "\"on\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#E1E4E8" } }, "  { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"event\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"chart.studio.draft.ready\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"inputs\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"draft\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"from\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"file\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " } } }")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "]")])
								])])
							])]),
							createVNode("p", null, [
								createTextVNode("A flow that starts by itself runs only once the owner approved it: the install of the chart that ships it does so, and "),
								createVNode("code", null, "alta flow approve <id>"),
								createTextVNode(" does it for a flow added by hand. Each "),
								createVNode("code", null, "draft.ready"),
								createTextVNode(" then starts one run, with the file as its input "),
								createVNode("code", null, "draft"),
								createTextVNode(".")
							]),
							createVNode("p", null, "To pace the starts, the trigger says so:"),
							createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [createVNode("th", null, "In the trigger"), createVNode("th", null, "What it does")])]), createVNode("tbody", null, [
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "\"batch\": { \"max\": 10, \"wait\": \"60s\" }")]), createVNode("td", null, "One run for the events that come together, with all of them.")]),
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "\"quiet\": \"30m\"")]), createVNode("td", null, [
									createTextVNode("One run once no such event came for 30 minutes, with the last one. Never with "),
									createVNode("code", null, "batch"),
									createTextVNode(".")
								])]),
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "\"limit\": { \"runs\": 10, \"per\": \"1h\" }")]), createVNode("td", null, [
									createTextVNode("At most 10 starts per hour; the events beyond wait their turn. With "),
									createVNode("code", null, "\"over\": \"drop\""),
									createTextVNode(", they start nothing.")
								])]),
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "\"key\": \"draft\"")]), createVNode("td", null, [
									createTextVNode("One count per value of that fact: each draft has its own "),
									createVNode("code", null, "quiet"),
									createTextVNode(", "),
									createVNode("code", null, "limit"),
									createTextVNode(" and "),
									createVNode("code", null, "batch"),
									createTextVNode(".")
								])])
							])]),
							createVNode("p", null, "A flow also starts at a time, with a schedule instead of an event:"),
							createVNode("div", {
								class: "alta-code is-file",
								"data-lines": "3"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "flow.json: on")]), createVNode("div", {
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
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "\"on\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#E1E4E8" } }, "  { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"schedule\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"0 8 * * 1-5\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"tz\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Europe/Paris\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"inputs\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"topic\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"the morning brief\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " } }")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "]")])
								])])
							])]),
							createVNode("p", null, [
								createTextVNode("A trigger "),
								createVNode("code", null, "alta lint"),
								createTextVNode(" refuses is "),
								createVNode(_component_ErrorRef, { id: "flow.on" }),
								createTextVNode(".")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
			} else return [
				createVNode(_component_Step, {
					title: "Declare the events",
					id: "declare"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("In "),
							createVNode("code", null, "chart.json"),
							createTextVNode(", list each event with a name, a title in English and French, and the facts it carries: "),
							createVNode("code", null, "needs"),
							createTextVNode(" for the facts every event has, "),
							createVNode("code", null, "may"),
							createTextVNode(" for the ones it may have.")
						]),
						createVNode("div", {
							class: "alta-code is-file",
							"data-lines": "5"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json: events")]), createVNode("div", {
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
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "\"events\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#E1E4E8" } }, "  { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"name\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"draft.ready\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "    \"title\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"en\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"A draft is ready to review\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"fr\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Un brouillon est prêt à relire\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "    \"needs\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"draft\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, "], "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"may\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"file\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"words\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, "] }")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "]")])
							])])
						])]),
						createVNode("p", null, [
							createTextVNode("A name is one to three lower-case words joined by dots. A fact is a short word ("),
							createVNode("code", null, "draft"),
							createTextVNode(", "),
							createVNode("code", null, "file"),
							createTextVNode(", "),
							createVNode("code", null, "wordCount"),
							createTextVNode("). On the machine, the event's full name carries your chart's id: for the chart "),
							createVNode("code", null, "studio"),
							createTextVNode(", it is "),
							createVNode("code", null, "chart.studio.draft.ready"),
							createTextVNode(". Two charts never share a name.")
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, " studio")
							])])])
						])]),
						createVNode("p", null, [
							createTextVNode("The chart's line reads "),
							createVNode("code", null, "ok studio (chart)"),
							createTextVNode(". A name of four words or with a capital letter, or a fact listed in both "),
							createVNode("code", null, "needs"),
							createTextVNode(" and "),
							createVNode("code", null, "may"),
							createTextVNode(", is "),
							createVNode(_component_ErrorRef, { id: "chart.events" }),
							createTextVNode("; a title without its French is "),
							createVNode(_component_ErrorRef, { id: "chart.texts" }),
							createTextVNode(".")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Say an event",
					id: "say"
				}, {
					default: withCtx(() => [
						createVNode("p", null, "Once the chart is installed, an agent, an automation or a program of the chart says the event. Your code needs no client and no key of the flows engine: it tells the owner's machine, which checks the event against what your chart declares, keeps it and passes it on. Each way below refuses an event your chart does not declare and a fact it does not list, so what you declared is what listeners get."),
						createVNode("p", null, [
							createVNode("strong", null, "From Node"),
							createTextVNode(", with "),
							createVNode("code", null, "emit"),
							createTextVNode(" of the SDK:")
						]),
						createVNode("div", {
							class: "alta-code is-file",
							"data-lines": "4"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "scripts/publish.mjs")]), createVNode("div", {
							class: "language-js",
							dir: "ltr"
						}, [
							createVNode("button", {
								title: "Copy code",
								"data-copied": "Copied",
								class: "copy"
							}),
							createVNode("span", { class: "lang" }, "js"),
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
									createVNode("span", { style: { "color": "#F97583" } }, "import"),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " { emit } "),
									createVNode("span", { style: { "color": "#F97583" } }, "from"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " \"@altasystem/sdk/node\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ";")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#F97583" } }, "const"),
									createVNode("span", { style: { "color": "#79B8FF" } }, " said"),
									createVNode("span", { style: { "color": "#F97583" } }, " ="),
									createVNode("span", { style: { "color": "#F97583" } }, " await"),
									createVNode("span", { style: { "color": "#B392F0" } }, " emit"),
									createVNode("span", { style: { "color": "#E1E4E8" } }, "("),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"draft.ready\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", { draft: "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"fire-safety\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", file: "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"/Users/me/drafts/fire-safety.md\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", words: "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "612"),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " }, { chart: "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"studio\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " });")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#F97583" } }, "if"),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " ("),
									createVNode("span", { style: { "color": "#F97583" } }, "!"),
									createVNode("span", { style: { "color": "#E1E4E8" } }, "said.ok) console."),
									createVNode("span", { style: { "color": "#B392F0" } }, "error"),
									createVNode("span", { style: { "color": "#E1E4E8" } }, "(said.error);")
								])
							])])
						])]),
						createVNode("p", null, [
							createVNode("code", null, "emit"),
							createTextVNode(" finds the server of the machine by itself and never throws: when nothing can be said (the app is closed, the chart does not declare the name), it returns "),
							createVNode("code", null, "{ ok: false, error }"),
							createTextVNode(" and your program goes on. The option "),
							createVNode("code", null, "id"),
							createTextVNode(", as in "),
							createVNode("code", null, "{ chart: \"studio\", id: \"draft-fire-safety.ready\" }"),
							createTextVNode(", makes the same fact said twice count once.")
						]),
						createVNode("p", null, [
							createVNode("strong", null, "From any other language"),
							createTextVNode(", send the same request to the machine's server. While it runs, the server keeps its address and its token in "),
							createVNode("code", null, "~/.local/share/alta/server.json"),
							createTextVNode(", a file only the owner's account reads. The token goes in the header "),
							createVNode("code", null, "X-Alta-Token"),
							createTextVNode(", never in an address or on a command line:")
						]),
						createVNode("div", {
							class: "alta-code is-file",
							"data-lines": "7"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "scripts/publish.py")]), createVNode("div", {
							class: "language-py",
							dir: "ltr"
						}, [
							createVNode("button", {
								title: "Copy code",
								"data-copied": "Copied",
								class: "copy"
							}),
							createVNode("span", { class: "lang" }, "py"),
							createVNode("pre", {
								class: "shiki github-dark",
								style: {
									"background-color": "#24292e",
									"color": "#e1e4e8"
								},
								tabindex: "0",
								dir: "ltr"
							}, [createVNode("code", null, [
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#F97583" } }, "import"), createVNode("span", { style: { "color": "#E1E4E8" } }, " json, os, urllib.request")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#E1E4E8" } }, "server "),
									createVNode("span", { style: { "color": "#F97583" } }, "="),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " json.load("),
									createVNode("span", { style: { "color": "#79B8FF" } }, "open"),
									createVNode("span", { style: { "color": "#E1E4E8" } }, "(os.path.expanduser("),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"~/.local/share/alta/server.json\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ")))")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#E1E4E8" } }, "body "),
									createVNode("span", { style: { "color": "#F97583" } }, "="),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " {"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"name\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"chart.studio.draft.ready\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"data\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": {"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"draft\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"fire-safety\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"words\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "612"),
									createVNode("span", { style: { "color": "#E1E4E8" } }, "}}")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#E1E4E8" } }, "request "),
									createVNode("span", { style: { "color": "#F97583" } }, "="),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " urllib.request.Request(server["),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"url\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, "] "),
									createVNode("span", { style: { "color": "#F97583" } }, "+"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " \"/api/events\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", json.dumps(body).encode(), "),
									createVNode("span", { style: { "color": "#FFAB70" } }, "method"),
									createVNode("span", { style: { "color": "#F97583" } }, "="),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"POST\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#FFAB70" } }, "    headers"),
									createVNode("span", { style: { "color": "#F97583" } }, "="),
									createVNode("span", { style: { "color": "#E1E4E8" } }, "{"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"X-Alta-Token\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": server["),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"token\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, "], "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Origin\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": server["),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"url\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, "], "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Content-Type\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"application/json\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, "})")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "print"),
									createVNode("span", { style: { "color": "#E1E4E8" } }, "(json.load(urllib.request.urlopen(request))["),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"event\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, "]["),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"id\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, "])")
								])
							])])
						])]),
						createVNode("p", null, [createVNode("strong", null, "From a terminal or a shell script"), createTextVNode(", with the events command, on a machine where the flows engine is installed:")]),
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
								createVNode("span", { style: { "color": "#B392F0" } }, "flows-inngest"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " event"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " emit"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " chart.studio.draft.ready"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " draft=fire-safety"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " file=/Users/me/drafts/fire-safety.md"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " words="),
								createVNode("span", { style: { "color": "#79B8FF" } }, "612"),
								createVNode("span", { style: { "color": "#79B8FF" } }, " --source"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " studio")
							])])])
						])]),
						createVNode("p", null, [
							createTextVNode("A value that reads as a number, "),
							createVNode("code", null, "true"),
							createTextVNode(" or "),
							createVNode("code", null, "false"),
							createTextVNode(" is one; anything else is a text of 500 characters at most. "),
							createVNode("code", null, "--id <id>"),
							createTextVNode(" makes the same fact said twice count once.")
						]),
						createVNode("p", null, [
							createVNode("strong", null, "From an agent"),
							createTextVNode(", with a tool, not a shell. Add the tool "),
							createVNode("code", null, "mcp.alta.event_emit"),
							createTextVNode(" to the agent's "),
							createVNode("code", null, "allow"),
							createTextVNode(" list in "),
							createVNode("code", null, "chart.json"),
							createTextVNode(", next to the tools it already has, and tell the agent when to use it in its own instructions (a file of "),
							createVNode("code", null, "agents/<id>/"),
							createTextVNode("):")
						]),
						createVNode("div", {
							class: "alta-code is-file",
							"data-lines": "1"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json: an agent")]), createVNode("div", {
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"mcp.alta.event_emit\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, "], "),
								createVNode("span", { style: { "color": "#79B8FF" } }, "\"deny\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"shell.run\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, "] } }")
							])])])
						])]),
						createVNode("p", null, [
							createTextVNode("The tool takes the event's full name and its facts. It is served by Alta's own MCP server for the chart's instance: no chart declares that server. A chart whose agents allow one of its tools gets a part made for it, "),
							createVNode("code", null, "alta"),
							createTextVNode(", which connects the agents at install, with its plan card and its proof. "),
							createVNode("code", null, "alta template studio"),
							createTextVNode(" lists that part.")
						]),
						createVNode("p", null, [
							createVNode("strong", null, "From a flow"),
							createTextVNode(", without code: list the event in the "),
							createVNode("code", null, "emits"),
							createTextVNode(" of a step, and the step says it when it is done.")
						]),
						createVNode("div", {
							class: "alta-code is-file",
							"data-lines": "2"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "flow.json: a step")]), createVNode("div", {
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
									createVNode("span", { style: { "color": "#E1E4E8" } }, "{ "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"id\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"publish\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"by\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"script\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"run\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"scripts/publish.mjs\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"after\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"review\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, "],")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "  \"emits\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": [{ "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"event\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"chart.studio.draft.ready\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"data\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"draft\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"from\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"topic\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " }, "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"words\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "612"),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " } }] }")
								])
							])])
						])]),
						createVNode("p", null, [
							createTextVNode("A fact is a value written in the flow, or "),
							createVNode("code", null, "{ \"from\": \"<input>\" }"),
							createTextVNode(" to take a text or choice input of the run. The engine adds the run, the flow and the step. A step that fails says nothing.")
						]),
						createVNode("p", null, "To see what was said:"),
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
									createVNode("span", { style: { "color": "#B392F0" } }, "flows-inngest"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " event"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " list"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " chart.studio"),
									createVNode("span", { style: { "color": "#818e99" } }, "     # the latest events of the chart")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#B392F0" } }, "flows-inngest"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " event"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " names"),
									createVNode("span", { style: { "color": "#818e99" } }, "                 # every event of this machine, with its facts")
								])
							])])
						])])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Start a flow on it",
					id: "start"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("A flow names the event in "),
							createVNode("code", null, "on"),
							createTextVNode(" and takes its inputs from the event's facts:")
						]),
						createVNode("div", {
							class: "alta-code is-file",
							"data-lines": "4"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "flow.json: on")]), createVNode("div", {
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
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "\"on\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#E1E4E8" } }, "  { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"event\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"chart.studio.draft.ready\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "    \"inputs\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"draft\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"from\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"file\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " } } }")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "]")])
							])])
						])]),
						createVNode("p", null, [
							createTextVNode("A flow that starts by itself runs only once the owner approved it: the install of the chart that ships it does so, and "),
							createVNode("code", null, "alta flow approve <id>"),
							createTextVNode(" does it for a flow added by hand. Each "),
							createVNode("code", null, "draft.ready"),
							createTextVNode(" then starts one run, with the file as its input "),
							createVNode("code", null, "draft"),
							createTextVNode(".")
						]),
						createVNode("p", null, "To pace the starts, the trigger says so:"),
						createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [createVNode("th", null, "In the trigger"), createVNode("th", null, "What it does")])]), createVNode("tbody", null, [
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "\"batch\": { \"max\": 10, \"wait\": \"60s\" }")]), createVNode("td", null, "One run for the events that come together, with all of them.")]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "\"quiet\": \"30m\"")]), createVNode("td", null, [
								createTextVNode("One run once no such event came for 30 minutes, with the last one. Never with "),
								createVNode("code", null, "batch"),
								createTextVNode(".")
							])]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "\"limit\": { \"runs\": 10, \"per\": \"1h\" }")]), createVNode("td", null, [
								createTextVNode("At most 10 starts per hour; the events beyond wait their turn. With "),
								createVNode("code", null, "\"over\": \"drop\""),
								createTextVNode(", they start nothing.")
							])]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "\"key\": \"draft\"")]), createVNode("td", null, [
								createTextVNode("One count per value of that fact: each draft has its own "),
								createVNode("code", null, "quiet"),
								createTextVNode(", "),
								createVNode("code", null, "limit"),
								createTextVNode(" and "),
								createVNode("code", null, "batch"),
								createTextVNode(".")
							])])
						])]),
						createVNode("p", null, "A flow also starts at a time, with a schedule instead of an event:"),
						createVNode("div", {
							class: "alta-code is-file",
							"data-lines": "3"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "flow.json: on")]), createVNode("div", {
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
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "\"on\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#E1E4E8" } }, "  { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"schedule\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"0 8 * * 1-5\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"tz\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Europe/Paris\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"inputs\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"topic\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"the morning brief\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " } }")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "]")])
							])])
						])]),
						createVNode("p", null, [
							createTextVNode("A trigger "),
							createVNode("code", null, "alta lint"),
							createTextVNode(" refuses is "),
							createVNode(_component_ErrorRef, { id: "flow.on" }),
							createTextVNode(".")
						])
					]),
					_: 1
				})
			];
		}),
		_: 1
	}, _parent));
	_push(`<h2 id="engine-events" tabindex="-1">Start a flow on what the engine says <a class="header-anchor" href="#engine-events" aria-label="Permalink to “Start a flow on what the engine says”">​</a></h2><p>The engine says its own events, with no code of yours: a run started, ended or failed (<code>flow.run.…</code>), a step too (<code>flow.step.…</code>), an agent was asked, answered, failed or refused (<code>agent.…</code>), a person was asked or answered (<code>person.…</code>). It also says what the agents&#39; runtime does on its own: a turn that failed (<code>agent.turn.failed</code>), an agent that gave another one work (<code>agent.messaged</code>), a command that waits for an approval (<code>approval.asked</code>, <code>approval.closed</code>), an automation that ran or failed (<code>automation.done</code>, <code>automation.failed</code>), a skill an agent learned (<code>skill.learned</code>). <code>flows-inngest event names</code> lists them with their facts. No program or agent may say them: the machine refuses.</p><p>A flow starts on one as on a chart&#39;s event. This one hands each refusal of an agent to another agent, which writes what to change:</p><div class="alta-code is-file" data-lines="10"><div class="alta-code-head"><span class="alta-code-label">flow.json: on</span></div><div class="language-json" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#9ECBFF;">&quot;inputs&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;agent&quot;</span><span style="color:#E1E4E8;">: { </span><span style="color:#79B8FF;">&quot;kind&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;text&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#79B8FF;">&quot;label&quot;</span><span style="color:#E1E4E8;">: { </span><span style="color:#79B8FF;">&quot;en&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Agent that refused&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#79B8FF;">&quot;fr&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Agent qui a refusé&quot;</span><span style="color:#E1E4E8;"> } },</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;reason&quot;</span><span style="color:#E1E4E8;">: { </span><span style="color:#79B8FF;">&quot;kind&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;text&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#79B8FF;">&quot;label&quot;</span><span style="color:#E1E4E8;">: { </span><span style="color:#79B8FF;">&quot;en&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Its reason&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#79B8FF;">&quot;fr&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Sa raison&quot;</span><span style="color:#E1E4E8;"> } }</span></span>
<span class="line"><span style="color:#E1E4E8;">},</span></span>
<span class="line"><span style="color:#9ECBFF;">&quot;on&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#E1E4E8;">  { </span><span style="color:#79B8FF;">&quot;event&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;agent.refused&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#79B8FF;">&quot;inputs&quot;</span><span style="color:#E1E4E8;">: { </span><span style="color:#79B8FF;">&quot;agent&quot;</span><span style="color:#E1E4E8;">: { </span><span style="color:#79B8FF;">&quot;from&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;agent&quot;</span><span style="color:#E1E4E8;"> }, </span><span style="color:#79B8FF;">&quot;reason&quot;</span><span style="color:#E1E4E8;">: { </span><span style="color:#79B8FF;">&quot;from&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;reason&quot;</span><span style="color:#E1E4E8;"> } } }</span></span>
<span class="line"><span style="color:#E1E4E8;">],</span></span>
<span class="line"><span style="color:#9ECBFF;">&quot;steps&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#E1E4E8;">  { </span><span style="color:#79B8FF;">&quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;analyse&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#79B8FF;">&quot;by&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;agent&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#79B8FF;">&quot;agent&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;editor&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#79B8FF;">&quot;brief&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;briefs/analyse.md&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#79B8FF;">&quot;writes&quot;</span><span style="color:#E1E4E8;">: [</span><span style="color:#9ECBFF;">&quot;analysis&quot;</span><span style="color:#E1E4E8;">] }</span></span>
<span class="line"><span style="color:#E1E4E8;">]</span></span></code></pre></div></div><p><code>when</code> keeps only some of them: <code>&quot;when&quot;: { &quot;flow&quot;: &quot;course-localization&quot; }</code> for the refusals of one flow, <code>&quot;when&quot;: { &quot;agent&quot;: &quot;translator-a&quot; }</code> for one agent. The same shape works on <code>flow.run.failed</code> (fact <code>error</code>) or <code>flow.step.failed</code>.</p><p>A run a flow started never starts that flow again, so a refusal inside the analysis does not loop. The example <a href="https://github.com/altasystem-ai/alta/tree/main/examples/chart-flow/course-localization-crew" target="_blank" rel="noreferrer"><code>course-localization-crew</code></a> ships this flow as <code>refusal-review</code>.</p><h2 id="stays-out" tabindex="-1">What stays out of an event <a class="header-anchor" href="#stays-out" aria-label="Permalink to “What stays out of an event”">​</a></h2><ul><li>The words of a message, an agent&#39;s answer, the content of a file: give a path (<code>file</code>) instead, and the listener reads it.</li><li>A secret, a token, a password.</li><li>A person&#39;s private data. An id is enough.</li></ul>`);
	_push(ssrRenderComponent(_component_NextSteps, { items: [
		{
			title: "Ship flows and triggers",
			text: "Put the flow that starts on the event in the chart.",
			link: "/charts/guides/ship-flows",
			kind: "guide"
		},
		{
			title: "alta.event/0.1",
			text: "The format, the engine's own events, the journal and the send to Inngest.",
			link: "/reference/advanced/specs/alta-event-0.1",
			kind: "reference"
		},
		{
			title: "alta.flow/0.1",
			text: "Flows, and how one starts on an event.",
			link: "/reference/advanced/specs/alta-flow-0.1",
			kind: "reference"
		}
	] }, null, _parent));
	_push(`</div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("charts/guides/emit-events.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var emit_events_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, emit_events_default as default };
