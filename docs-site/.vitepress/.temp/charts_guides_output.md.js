import { createTextVNode, createVNode, resolveComponent, useSSRContext, withCtx } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/charts/guides/output.md
var __pageData = JSON.parse("{\"title\":\"What a chart makes\",\"description\":\"Declare the sections of a brief, a digest or a report in a few lines. A model fills them, Alta lays them out as a page, a message or a speech, and the owner adds what is missing.\",\"frontmatter\":{\"title\":\"What a chart makes\",\"type\":\"guide\",\"description\":\"Declare the sections of a brief, a digest or a report in a few lines. A model fills them, Alta lays them out as a page, a message or a speech, and the owner adds what is missing.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/charts/guides/output.md\"}]]},\"headers\":[],\"relativePath\":\"charts/guides/output.md\",\"filePath\":\"charts/guides/output.md\"}");
var _sfc_main = { name: "charts/guides/output.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_Prereqs = resolveComponent("Prereqs");
	const _component_Steps = resolveComponent("Steps");
	const _component_Step = resolveComponent("Step");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="what-a-chart-makes" tabindex="-1">What a chart makes <a class="header-anchor" href="#what-a-chart-makes" aria-label="Permalink to “What a chart makes”">​</a></h1><p>By the end of this page, your chart makes a digest that always looks right: you name its sections, a model fills them, and Alta lays them out, counts the pages and cuts what does not fit.</p><p>A chart that sends a plain message does not need this page.</p>`);
	_push(ssrRenderComponent(_component_Prereqs, { time: "15 minutes" }, {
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
					title: "Name the sections",
					id: "declare"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<div class="alta-code is-file fold-m" data-lines="33"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>chart.json: output</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>{</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;renderings&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span><span style="color:#9ECBFF;"${_scopeId}>&quot;message&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#9ECBFF;"${_scopeId}>&quot;page&quot;</span><span style="color:#E1E4E8;"${_scopeId}>],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;page&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;size&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;A5&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;maxPages&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#79B8FF;"${_scopeId}>2</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;theme&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;digest.css&quot;</span><span style="color:#E1E4E8;"${_scopeId}> },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;sections&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;reads&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;type&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;list&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;title&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Worth reading&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;À lire&quot;</span><span style="color:#E1E4E8;"${_scopeId}> },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;ask&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Things worth reading today. text: the title of the piece; note: in one sentence, why, and where it is.&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;max&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#79B8FF;"${_scopeId}>6</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;idea&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;type&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;callout&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;title&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;The idea of the day&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;L&#39;idée du jour&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;ask&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;The one idea to keep from what was read.&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;maxChars&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#79B8FF;"${_scopeId}>300</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;editions&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;daily&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;title&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Reading digest&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Sélection de lecture&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;sections&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span><span style="color:#9ECBFF;"${_scopeId}>&quot;reads&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#9ECBFF;"${_scopeId}>&quot;idea&quot;</span><span style="color:#E1E4E8;"${_scopeId}>],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;required&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span><span style="color:#9ECBFF;"${_scopeId}>&quot;reads&quot;</span><span style="color:#E1E4E8;"${_scopeId}>],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;renderings&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span><span style="color:#9ECBFF;"${_scopeId}>&quot;message&quot;</span><span style="color:#E1E4E8;"${_scopeId}>]</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;cut&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span><span style="color:#9ECBFF;"${_scopeId}>&quot;reads&quot;</span><span style="color:#E1E4E8;"${_scopeId}>]</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>}</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"${_scopeId}><span class="en"${_scopeId}>Show all 33 lines</span><span class="fr"${_scopeId}>Afficher les 33 lignes</span></button></div><p class="example-source"${_scopeId}><a href="https://github.com/altasystem-ai/alta/blob/main/examples/chart-module/reading-digest/chart.json"${_scopeId}>examples/chart-module/reading-digest/chart.json#/output</a></p><ul${_scopeId}><li${_scopeId}><code${_scopeId}>sections</code>: what it can hold. The <code${_scopeId}>type</code> says what the data is, and Alta draws it: <code${_scopeId}>text</code>, <code${_scopeId}>callout</code>, <code${_scopeId}>list</code>, <code${_scopeId}>checklist</code>, <code${_scopeId}>timeline</code>, <code${_scopeId}>facts</code> or <code${_scopeId}>lines</code>. <code${_scopeId}>ask</code> tells the model what to write there.</li><li${_scopeId}><code${_scopeId}>editions</code>: what it makes, such as a morning and an evening. <code${_scopeId}>required</code> lists what the owner cannot leave out.</li><li${_scopeId}><code${_scopeId}>cut</code>: what gets shorter first when the page is too long.</li><li${_scopeId}><code${_scopeId}>theme</code>: a small CSS file, for your colours and fonts. It is optional.</li></ul>`);
						else return [
							createVNode("div", {
								class: "alta-code is-file fold-m",
								"data-lines": "33"
							}, [
								createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json: output")]),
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
											createVNode("span", { style: { "color": "#79B8FF" } }, "  \"renderings\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"message\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"page\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, "],")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "  \"page\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "\"size\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"A5\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "\"maxPages\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "2"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "\"theme\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"digest.css\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"sections\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"reads\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "      \"type\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"list\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "      \"title\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "\"en\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Worth reading\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "\"fr\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"À lire\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "      \"ask\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Things worth reading today. text: the title of the piece; note: in one sentence, why, and where it is.\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "      \"max\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "6")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    },")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"idea\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "      \"type\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"callout\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "      \"title\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "        \"en\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"The idea of the day\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "        \"fr\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"L'idée du jour\"")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      },")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "      \"ask\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"The one idea to keep from what was read.\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "      \"maxChars\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#79B8FF" } }, "300")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    }")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  },")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"editions\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"daily\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "      \"title\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "        \"en\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Reading digest\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "        \"fr\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Sélection de lecture\"")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      },")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "      \"sections\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"reads\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"idea\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, "],")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "      \"required\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"reads\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, "],")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "      \"renderings\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"message\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, "]")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    }")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  },")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#79B8FF" } }, "  \"cut\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"reads\""),
											createVNode("span", { style: { "color": "#E1E4E8" } }, "]")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "}")])
									])])
								]),
								createVNode("button", {
									class: "alta-code-unfold",
									type: "button",
									"aria-expanded": "false",
									onclick: "this.parentElement.classList.remove('fold-d','fold-m');this.setAttribute('aria-expanded','true')"
								}, [createVNode("span", { class: "en" }, "Show all 33 lines"), createVNode("span", { class: "fr" }, "Afficher les 33 lignes")])
							]),
							createVNode("p", { class: "example-source" }, [createVNode("a", { href: "https://github.com/altasystem-ai/alta/blob/main/examples/chart-module/reading-digest/chart.json" }, "examples/chart-module/reading-digest/chart.json#/output")]),
							createVNode("ul", null, [
								createVNode("li", null, [
									createVNode("code", null, "sections"),
									createTextVNode(": what it can hold. The "),
									createVNode("code", null, "type"),
									createTextVNode(" says what the data is, and Alta draws it: "),
									createVNode("code", null, "text"),
									createTextVNode(", "),
									createVNode("code", null, "callout"),
									createTextVNode(", "),
									createVNode("code", null, "list"),
									createTextVNode(", "),
									createVNode("code", null, "checklist"),
									createTextVNode(", "),
									createVNode("code", null, "timeline"),
									createTextVNode(", "),
									createVNode("code", null, "facts"),
									createTextVNode(" or "),
									createVNode("code", null, "lines"),
									createTextVNode(". "),
									createVNode("code", null, "ask"),
									createTextVNode(" tells the model what to write there.")
								]),
								createVNode("li", null, [
									createVNode("code", null, "editions"),
									createTextVNode(": what it makes, such as a morning and an evening. "),
									createVNode("code", null, "required"),
									createTextVNode(" lists what the owner cannot leave out.")
								]),
								createVNode("li", null, [createVNode("code", null, "cut"), createTextVNode(": what gets shorter first when the page is too long.")]),
								createVNode("li", null, [createVNode("code", null, "theme"), createTextVNode(": a small CSS file, for your colours and fonts. It is optional.")])
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Say which edition the automation makes",
					id: "edition"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<div class="alta-code is-file" data-lines="11"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>chart.json: automations</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>[</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;key&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;reading-digest&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;title&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Reading digest&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Sélection de lecture&quot;</span><span style="color:#E1E4E8;"${_scopeId}> },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;agent&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;main&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;schedule&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;daily&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;\$at&quot;</span><span style="color:#E1E4E8;"${_scopeId}> },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;message&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;automations/reading-digest.message.md&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;edition&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;daily&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;spends&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;model&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>]</span></span></code></pre></div></div><p class="example-source"${_scopeId}><a href="https://github.com/altasystem-ai/alta/blob/main/examples/chart-module/reading-digest/chart.json"${_scopeId}>examples/chart-module/reading-digest/chart.json#/automations</a></p><p${_scopeId}>The message says what the work is and what to do with the result, and nothing of the layout. Alta puts the rest before it.</p><div class="alta-code is-file" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>automations/reading-digest.message.md</span></div><div class="language-md" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>md</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>Make the reading digest of the day. Look for what is worth reading on the web first, and write only about pages that were really opened. Once it is made, send it to the owner: the text of the message, and the PDF when there is one.</span></span></code></pre></div></div><p class="example-source"${_scopeId}><a href="https://github.com/altasystem-ai/alta/blob/main/examples/chart-module/reading-digest/automations/reading-digest.message.md"${_scopeId}>examples/chart-module/reading-digest/automations/reading-digest.message.md</a></p>`);
						else return [
							createVNode("div", {
								class: "alta-code is-file",
								"data-lines": "11"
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
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"reading-digest\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"title\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"en\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Reading digest\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"fr\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Sélection de lecture\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"agent\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"main\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"schedule\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"daily\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"$at\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"message\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"automations/reading-digest.message.md\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"edition\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"daily\""),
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
							createVNode("p", { class: "example-source" }, [createVNode("a", { href: "https://github.com/altasystem-ai/alta/blob/main/examples/chart-module/reading-digest/chart.json" }, "examples/chart-module/reading-digest/chart.json#/automations")]),
							createVNode("p", null, "The message says what the work is and what to do with the result, and nothing of the layout. Alta puts the rest before it."),
							createVNode("div", {
								class: "alta-code is-file",
								"data-lines": "1"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "automations/reading-digest.message.md")]), createVNode("div", {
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
								}, [createVNode("code", null, [createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "Make the reading digest of the day. Look for what is worth reading on the web first, and write only about pages that were really opened. Once it is made, send it to the owner: the text of the message, and the PDF when there is one.")])])])
							])]),
							createVNode("p", { class: "example-source" }, [createVNode("a", { href: "https://github.com/altasystem-ai/alta/blob/main/examples/chart-module/reading-digest/automations/reading-digest.message.md" }, "examples/chart-module/reading-digest/automations/reading-digest.message.md")])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Try it from its folder",
					id: "try"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<div class="alta-code is-terminal" data-lines="2"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> lint</span><span style="color:#9ECBFF;"${_scopeId}> reading-digest</span></span>
<span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta-output</span><span style="color:#9ECBFF;"${_scopeId}> start</span><span style="color:#9ECBFF;"${_scopeId}> reading-digest</span><span style="color:#9ECBFF;"${_scopeId}> daily</span><span style="color:#79B8FF;"${_scopeId}> --from</span><span style="color:#9ECBFF;"${_scopeId}> reading-digest</span></span></code></pre></div></div><p${_scopeId}>The second command prints what the model is told: each section, the shape of its data, and the file to write. Write that file by hand once, then make the digest:</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta-output</span><span style="color:#9ECBFF;"${_scopeId}> make</span><span style="color:#9ECBFF;"${_scopeId}> reading-digest</span><span style="color:#9ECBFF;"${_scopeId}> daily</span><span style="color:#79B8FF;"${_scopeId}> --from</span><span style="color:#9ECBFF;"${_scopeId}> reading-digest</span></span></code></pre></div></div><p${_scopeId}>It prints the file of each rendering, or each thing to correct.</p>`);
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
										createVNode("span", { style: { "color": "#9ECBFF" } }, " lint"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " reading-digest")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#B392F0" } }, "alta-output"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " start"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " reading-digest"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " daily"),
										createVNode("span", { style: { "color": "#79B8FF" } }, " --from"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " reading-digest")
									])
								])])
							])]),
							createVNode("p", null, "The second command prints what the model is told: each section, the shape of its data, and the file to write. Write that file by hand once, then make the digest:"),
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
									createVNode("span", { style: { "color": "#B392F0" } }, "alta-output"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " make"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " reading-digest"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " daily"),
									createVNode("span", { style: { "color": "#79B8FF" } }, " --from"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " reading-digest")
								])])])
							])]),
							createVNode("p", null, "It prints the file of each rendering, or each thing to correct.")
						];
					}),
					_: 1
				}, _parent, _scopeId));
			} else return [
				createVNode(_component_Step, {
					title: "Name the sections",
					id: "declare"
				}, {
					default: withCtx(() => [
						createVNode("div", {
							class: "alta-code is-file fold-m",
							"data-lines": "33"
						}, [
							createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json: output")]),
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
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"renderings\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"message\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"page\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "],")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"page\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"size\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"A5\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"maxPages\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "2"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"theme\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"digest.css\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"sections\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"reads\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "      \"type\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"list\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "      \"title\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"en\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Worth reading\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"fr\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"À lire\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "      \"ask\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Things worth reading today. text: the title of the piece; note: in one sentence, why, and where it is.\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "      \"max\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "6")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    },")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"idea\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "      \"type\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"callout\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "      \"title\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "        \"en\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"The idea of the day\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "        \"fr\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"L'idée du jour\"")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      },")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "      \"ask\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"The one idea to keep from what was read.\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "      \"maxChars\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "300")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    }")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  },")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"editions\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"daily\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "      \"title\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "        \"en\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Reading digest\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "        \"fr\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Sélection de lecture\"")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      },")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "      \"sections\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"reads\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"idea\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "],")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "      \"required\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"reads\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "],")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "      \"renderings\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"message\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "]")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    }")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  },")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"cut\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"reads\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "]")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "}")])
								])])
							]),
							createVNode("button", {
								class: "alta-code-unfold",
								type: "button",
								"aria-expanded": "false",
								onclick: "this.parentElement.classList.remove('fold-d','fold-m');this.setAttribute('aria-expanded','true')"
							}, [createVNode("span", { class: "en" }, "Show all 33 lines"), createVNode("span", { class: "fr" }, "Afficher les 33 lignes")])
						]),
						createVNode("p", { class: "example-source" }, [createVNode("a", { href: "https://github.com/altasystem-ai/alta/blob/main/examples/chart-module/reading-digest/chart.json" }, "examples/chart-module/reading-digest/chart.json#/output")]),
						createVNode("ul", null, [
							createVNode("li", null, [
								createVNode("code", null, "sections"),
								createTextVNode(": what it can hold. The "),
								createVNode("code", null, "type"),
								createTextVNode(" says what the data is, and Alta draws it: "),
								createVNode("code", null, "text"),
								createTextVNode(", "),
								createVNode("code", null, "callout"),
								createTextVNode(", "),
								createVNode("code", null, "list"),
								createTextVNode(", "),
								createVNode("code", null, "checklist"),
								createTextVNode(", "),
								createVNode("code", null, "timeline"),
								createTextVNode(", "),
								createVNode("code", null, "facts"),
								createTextVNode(" or "),
								createVNode("code", null, "lines"),
								createTextVNode(". "),
								createVNode("code", null, "ask"),
								createTextVNode(" tells the model what to write there.")
							]),
							createVNode("li", null, [
								createVNode("code", null, "editions"),
								createTextVNode(": what it makes, such as a morning and an evening. "),
								createVNode("code", null, "required"),
								createTextVNode(" lists what the owner cannot leave out.")
							]),
							createVNode("li", null, [createVNode("code", null, "cut"), createTextVNode(": what gets shorter first when the page is too long.")]),
							createVNode("li", null, [createVNode("code", null, "theme"), createTextVNode(": a small CSS file, for your colours and fonts. It is optional.")])
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Say which edition the automation makes",
					id: "edition"
				}, {
					default: withCtx(() => [
						createVNode("div", {
							class: "alta-code is-file",
							"data-lines": "11"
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"reading-digest\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "    \"title\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"en\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Reading digest\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"fr\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Sélection de lecture\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "    \"agent\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"main\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "    \"schedule\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"daily\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"$at\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "    \"message\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"automations/reading-digest.message.md\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "    \"edition\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"daily\""),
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
						createVNode("p", { class: "example-source" }, [createVNode("a", { href: "https://github.com/altasystem-ai/alta/blob/main/examples/chart-module/reading-digest/chart.json" }, "examples/chart-module/reading-digest/chart.json#/automations")]),
						createVNode("p", null, "The message says what the work is and what to do with the result, and nothing of the layout. Alta puts the rest before it."),
						createVNode("div", {
							class: "alta-code is-file",
							"data-lines": "1"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "automations/reading-digest.message.md")]), createVNode("div", {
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
							}, [createVNode("code", null, [createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "Make the reading digest of the day. Look for what is worth reading on the web first, and write only about pages that were really opened. Once it is made, send it to the owner: the text of the message, and the PDF when there is one.")])])])
						])]),
						createVNode("p", { class: "example-source" }, [createVNode("a", { href: "https://github.com/altasystem-ai/alta/blob/main/examples/chart-module/reading-digest/automations/reading-digest.message.md" }, "examples/chart-module/reading-digest/automations/reading-digest.message.md")])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Try it from its folder",
					id: "try"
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, " reading-digest")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#B392F0" } }, "alta-output"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " start"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " reading-digest"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " daily"),
									createVNode("span", { style: { "color": "#79B8FF" } }, " --from"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " reading-digest")
								])
							])])
						])]),
						createVNode("p", null, "The second command prints what the model is told: each section, the shape of its data, and the file to write. Write that file by hand once, then make the digest:"),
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
								createVNode("span", { style: { "color": "#B392F0" } }, "alta-output"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " make"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " reading-digest"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " daily"),
								createVNode("span", { style: { "color": "#79B8FF" } }, " --from"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " reading-digest")
							])])])
						])]),
						createVNode("p", null, "It prints the file of each rendering, or each thing to correct.")
					]),
					_: 1
				})
			];
		}),
		_: 1
	}, _parent));
	_push(`<h2 id="what-the-owner-can-change" tabindex="-1">What the owner can change <a class="header-anchor" href="#what-the-owner-can-change" aria-label="Permalink to “What the owner can change”">​</a></h2><p>Everything you do not forbid, by <a href="/charts/guides/personalise">talking with an agent</a>: the sections and their order, their titles, how long they are, the language, the number of pages up to your limit, and whether it is a page, a message or a text to say aloud.</p><p>They can also ask for something you did not foresee, the price of a coin at the top of the page for example. Their agent adds a section of their own, or writes a small program that gives its data. Alta runs that program once before it keeps it. If it fails one day, the digest comes without that section and the agent is asked to repair it. <code>custom</code> limits these sections, and <code>&quot;custom&quot;: { &quot;max&quot;: 0 }</code> forbids them.</p><h2 id="when-the-chart-changes" tabindex="-1">When the chart changes <a class="header-anchor" href="#when-the-chart-changes" aria-label="Permalink to “When the chart changes”">​</a></h2><p>Change the sections freely in a new version. To rename one, add <code>&quot;renamed&quot;: { &quot;&lt;old id&gt;&quot;: &quot;&lt;new id&gt;&quot; }</code>, and what the owners chose follows. What no longer exists is set aside, and the digest is made as usual.</p><p>Every rule: <a href="/reference/advanced/specs/alta-chart-0.1#_9b-output">Output</a> in the standard.</p></div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("charts/guides/output.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var output_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, output_default as default };
