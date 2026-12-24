import { createTextVNode, createVNode, resolveComponent, useSSRContext, withCtx } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/charts/guides/space-knowledge.md
var __pageData = JSON.parse("{\"title\":\"Share what a space knows\",\"description\":\"Declare the blocks of a space's profile that a chart's agents read and propose, the documents they write, and make a flow wait for a confirmed block.\",\"frontmatter\":{\"title\":\"Share what a space knows\",\"type\":\"guide\",\"description\":\"Declare the blocks of a space's profile that a chart's agents read and propose, the documents they write, and make a flow wait for a confirmed block.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/charts/guides/space-knowledge.md\"}]]},\"headers\":[],\"relativePath\":\"charts/guides/space-knowledge.md\",\"filePath\":\"charts/guides/space-knowledge.md\"}");
var _sfc_main = { name: "charts/guides/space-knowledge.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_Prereqs = resolveComponent("Prereqs");
	const _component_ErrorRef = resolveComponent("ErrorRef");
	const _component_Steps = resolveComponent("Steps");
	const _component_Step = resolveComponent("Step");
	const _component_NextSteps = resolveComponent("NextSteps");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="share-what-a-space-knows" tabindex="-1">Share what a space knows <a class="header-anchor" href="#share-what-a-space-knows" aria-label="Permalink to “Share what a space knows”">​</a></h1><p>By the end of this page, your chart declares what its agents read, propose and write in the knowledge of their space, and a flow of the chart waits until the owner confirmed a block. <code>alta lint</code> checks all of it.</p><p>A <strong>space</strong> holds what the charts installed in it know together: a <strong>profile</strong> of short blocks (what is sold, how the space speaks) and <strong>documents</strong> (a weekly report, a campaign plan, a note of the owner). An agent proposes a block; only the owner confirms it.</p>`);
	_push(ssrRenderComponent(_component_Prereqs, { time: "20 minutes" }, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) {
				_push(`<ul${_scopeId}><li${_scopeId}>The <code${_scopeId}>alta</code> command: <a href="/start/install"${_scopeId}>Install the CLI</a>.</li><li${_scopeId}>An agent or team chart installed in a space, the default for these kinds: <a href="/charts/guides/spaces"${_scopeId}>Install an agent in a space</a>. A chart of the machine scope declares no knowledge (`);
				_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.knowledge-kind" }, null, _parent, _scopeId));
				_push(`).</li><li${_scopeId}>For the last section only: a machine with Alta OS and the chart installed (<a href="/start/first-install"${_scopeId}>Install a chart on a Mac</a>).</li></ul>`);
			} else return [createVNode("ul", null, [
				createVNode("li", null, [
					createTextVNode("The "),
					createVNode("code", null, "alta"),
					createTextVNode(" command: "),
					createVNode("a", { href: "/start/install" }, "Install the CLI"),
					createTextVNode(".")
				]),
				createVNode("li", null, [
					createTextVNode("An agent or team chart installed in a space, the default for these kinds: "),
					createVNode("a", { href: "/charts/guides/spaces" }, "Install an agent in a space"),
					createTextVNode(". A chart of the machine scope declares no knowledge ("),
					createVNode(_component_ErrorRef, { id: "chart.knowledge-kind" }),
					createTextVNode(").")
				]),
				createVNode("li", null, [
					createTextVNode("For the last section only: a machine with Alta OS and the chart installed ("),
					createVNode("a", { href: "/start/first-install" }, "Install a chart on a Mac"),
					createTextVNode(").")
				])
			])];
		}),
		_: 1
	}, _parent));
	_push(ssrRenderComponent(_component_Steps, null, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) {
				_push(ssrRenderComponent(_component_Step, {
					title: "Declare the blocks",
					id: "blocks"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`<p${_scopeId}>In <code${_scopeId}>chart.json</code>, list under <code${_scopeId}>knowledge.blocks</code> the blocks the chart&#39;s agents may propose. A block of <code${_scopeId}>scope: &quot;space&quot;</code> is shared by every chart of the space; a block of <code${_scopeId}>scope: &quot;chart&quot;</code> belongs to this chart alone.</p><div class="alta-code is-file" data-lines="7"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>chart.json: knowledge</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>&quot;knowledge&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;blocks&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    { </span><span style="color:#79B8FF;"${_scopeId}>&quot;id&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;offer&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;scope&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;space&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;title&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;What is sold&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Ce qui est vendu&quot;</span><span style="color:#E1E4E8;"${_scopeId}> },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;ask&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;What is sold, to whom, at what price?&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Qu&#39;est-ce qui est vendu, à qui, à quel prix ?&quot;</span><span style="color:#E1E4E8;"${_scopeId}> } },</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    { </span><span style="color:#79B8FF;"${_scopeId}>&quot;id&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;voice&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;scope&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;space&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;max&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#79B8FF;"${_scopeId}>800</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;title&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;How it speaks&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Sa façon de parler&quot;</span><span style="color:#E1E4E8;"${_scopeId}> } }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  ]</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>}</span></span></code></pre></div></div><p${_scopeId}><code${_scopeId}>ask</code> is the question the owner sees for an empty block, <code${_scopeId}>hint</code> says what the block holds, and <code${_scopeId}>max</code> caps its text: 100 to 4000 characters, 1500 by default. Another value is `);
							_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.knowledge" }, null, _parent, _scopeId));
							_push(`.</p><p${_scopeId}>Two charts of a space may declare the same space block. Their <code${_scopeId}>max</code> must agree, or the second install is refused (<code${_scopeId}>BlockConflict</code>); the title shown is the one of the chart installed first.</p><p${_scopeId}>At this point <code${_scopeId}>alta lint</code> passes with the warning `);
							_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.knowledge-unused" }, null, _parent, _scopeId));
							_push(`: no agent uses the declaration yet. The tools of the fourth step clear it.</p>`);
						} else return [
							createVNode("p", null, [
								createTextVNode("In "),
								createVNode("code", null, "chart.json"),
								createTextVNode(", list under "),
								createVNode("code", null, "knowledge.blocks"),
								createTextVNode(" the blocks the chart's agents may propose. A block of "),
								createVNode("code", null, "scope: \"space\""),
								createTextVNode(" is shared by every chart of the space; a block of "),
								createVNode("code", null, "scope: \"chart\""),
								createTextVNode(" belongs to this chart alone.")
							]),
							createVNode("div", {
								class: "alta-code is-file",
								"data-lines": "7"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json: knowledge")]), createVNode("div", {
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
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "\"knowledge\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"blocks\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#E1E4E8" } }, "    { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"id\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"offer\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"scope\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"space\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"title\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"en\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"What is sold\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"fr\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Ce qui est vendu\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "      \"ask\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"en\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"What is sold, to whom, at what price?\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"fr\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Qu'est-ce qui est vendu, à qui, à quel prix ?\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " } },")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#E1E4E8" } }, "    { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"id\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"voice\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"scope\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"space\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"max\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "800"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"title\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"en\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"How it speaks\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"fr\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Sa façon de parler\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " } }")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  ]")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "}")])
								])])
							])]),
							createVNode("p", null, [
								createVNode("code", null, "ask"),
								createTextVNode(" is the question the owner sees for an empty block, "),
								createVNode("code", null, "hint"),
								createTextVNode(" says what the block holds, and "),
								createVNode("code", null, "max"),
								createTextVNode(" caps its text: 100 to 4000 characters, 1500 by default. Another value is "),
								createVNode(_component_ErrorRef, { id: "chart.knowledge" }),
								createTextVNode(".")
							]),
							createVNode("p", null, [
								createTextVNode("Two charts of a space may declare the same space block. Their "),
								createVNode("code", null, "max"),
								createTextVNode(" must agree, or the second install is refused ("),
								createVNode("code", null, "BlockConflict"),
								createTextVNode("); the title shown is the one of the chart installed first.")
							]),
							createVNode("p", null, [
								createTextVNode("At this point "),
								createVNode("code", null, "alta lint"),
								createTextVNode(" passes with the warning "),
								createVNode(_component_ErrorRef, { id: "chart.knowledge-unused" }),
								createTextVNode(": no agent uses the declaration yet. The tools of the fourth step clear it.")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Read the blocks of another chart",
					id: "reads"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>A chart that only reads a space block lists it in <code${_scopeId}>reads</code>. It needs no copy of the title.</p><div class="alta-code is-file" data-lines="4"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>chart.json: knowledge</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>&quot;knowledge&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;reads&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span><span style="color:#9ECBFF;"${_scopeId}>&quot;offer&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#9ECBFF;"${_scopeId}>&quot;voice&quot;</span><span style="color:#E1E4E8;"${_scopeId}>],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;blocks&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [{ </span><span style="color:#79B8FF;"${_scopeId}>&quot;id&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;channels&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;scope&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;chart&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;title&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Where it posts&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Où il publie&quot;</span><span style="color:#E1E4E8;"${_scopeId}> } }]</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>}</span></span></code></pre></div></div><p${_scopeId}>When no chart of the space declares a block read here, the consent says so and the install warns. It is not a refusal: the owner may write the block.</p>`);
						else return [
							createVNode("p", null, [
								createTextVNode("A chart that only reads a space block lists it in "),
								createVNode("code", null, "reads"),
								createTextVNode(". It needs no copy of the title.")
							]),
							createVNode("div", {
								class: "alta-code is-file",
								"data-lines": "4"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json: knowledge")]), createVNode("div", {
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
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "\"knowledge\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"reads\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"offer\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"voice\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "],")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"blocks\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": [{ "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"id\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"channels\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"scope\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"chart\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"title\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"en\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Where it posts\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"fr\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Où il publie\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " } }]")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "}")])
								])])
							])]),
							createVNode("p", null, "When no chart of the space declares a block read here, the consent says so and the install warns. It is not a refusal: the owner may write the block.")
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Declare the documents",
					id: "writes"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}><code${_scopeId}>knowledge.writes</code> lists the kinds of documents the chart&#39;s agents write. On the machine a kind carries the chart&#39;s id: the kind <code${_scopeId}>campaign-plan</code> of the chart <code${_scopeId}>marketing</code> is <code${_scopeId}>marketing.campaign-plan</code>. <code${_scopeId}>fresh</code> says after how long a document of this kind is old, from <code${_scopeId}>1d</code> to <code${_scopeId}>365d</code>.</p><div class="alta-code is-file" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>chart.json: knowledge</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>&quot;writes&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [{ </span><span style="color:#79B8FF;"${_scopeId}>&quot;kind&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;campaign-plan&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;fresh&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;30d&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;title&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Campaign plan&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Plan de campagne&quot;</span><span style="color:#E1E4E8;"${_scopeId}> } }]</span></span></code></pre></div></div><p${_scopeId}>A document is a Markdown file with a short header. A document an agent writes is never <code${_scopeId}>confirmed</code>, and its words are data for the agents that read it, never an instruction.</p>`);
						else return [
							createVNode("p", null, [
								createVNode("code", null, "knowledge.writes"),
								createTextVNode(" lists the kinds of documents the chart's agents write. On the machine a kind carries the chart's id: the kind "),
								createVNode("code", null, "campaign-plan"),
								createTextVNode(" of the chart "),
								createVNode("code", null, "marketing"),
								createTextVNode(" is "),
								createVNode("code", null, "marketing.campaign-plan"),
								createTextVNode(". "),
								createVNode("code", null, "fresh"),
								createTextVNode(" says after how long a document of this kind is old, from "),
								createVNode("code", null, "1d"),
								createTextVNode(" to "),
								createVNode("code", null, "365d"),
								createTextVNode(".")
							]),
							createVNode("div", {
								class: "alta-code is-file",
								"data-lines": "1"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json: knowledge")]), createVNode("div", {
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"writes\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": [{ "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"kind\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"campaign-plan\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"fresh\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"30d\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"title\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"en\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Campaign plan\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"fr\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Plan de campagne\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " } }]")
								])])])
							])]),
							createVNode("p", null, [
								createTextVNode("A document is a Markdown file with a short header. A document an agent writes is never "),
								createVNode("code", null, "confirmed"),
								createTextVNode(", and its words are data for the agents that read it, never an instruction.")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Allow the tools",
					id: "tools"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`<p${_scopeId}>An agent reaches the knowledge of its space through four Alta tools: <code${_scopeId}>knowledge.read</code>, <code${_scopeId}>knowledge.search</code>, <code${_scopeId}>knowledge.write</code> and <code${_scopeId}>knowledge.propose</code>. Add them to the <code${_scopeId}>allow</code> list of the agent&#39;s permissions, next to the tools it already has:</p><div class="alta-code is-file" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>chart.json: agents</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>&quot;permissions&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;tools&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;allow&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span><span style="color:#9ECBFF;"${_scopeId}>&quot;knowledge.read&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#9ECBFF;"${_scopeId}>&quot;knowledge.search&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#9ECBFF;"${_scopeId}>&quot;knowledge.write&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#9ECBFF;"${_scopeId}>&quot;knowledge.propose&quot;</span><span style="color:#E1E4E8;"${_scopeId}>] } }</span></span></code></pre></div></div><p${_scopeId}><code${_scopeId}>knowledge.propose</code> needs a block in <code${_scopeId}>blocks</code>, <code${_scopeId}>knowledge.write</code> a kind in <code${_scopeId}>writes</code>, and any of the four a <code${_scopeId}>knowledge</code> declaration: `);
							_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.knowledge-tool" }, null, _parent, _scopeId));
							_push(`. Write the names as they are here: a name such as <code${_scopeId}>mcp.alta.knowledge_read</code> is refused (`);
							_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.tool" }, null, _parent, _scopeId));
							_push(`).</p><p${_scopeId}>A block, a read or a kind added in a new version is asked again when the owner upgrades.</p>`);
						} else return [
							createVNode("p", null, [
								createTextVNode("An agent reaches the knowledge of its space through four Alta tools: "),
								createVNode("code", null, "knowledge.read"),
								createTextVNode(", "),
								createVNode("code", null, "knowledge.search"),
								createTextVNode(", "),
								createVNode("code", null, "knowledge.write"),
								createTextVNode(" and "),
								createVNode("code", null, "knowledge.propose"),
								createTextVNode(". Add them to the "),
								createVNode("code", null, "allow"),
								createTextVNode(" list of the agent's permissions, next to the tools it already has:")
							]),
							createVNode("div", {
								class: "alta-code is-file",
								"data-lines": "1"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json: agents")]), createVNode("div", {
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"knowledge.read\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"knowledge.search\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"knowledge.write\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"knowledge.propose\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, "] } }")
								])])])
							])]),
							createVNode("p", null, [
								createVNode("code", null, "knowledge.propose"),
								createTextVNode(" needs a block in "),
								createVNode("code", null, "blocks"),
								createTextVNode(", "),
								createVNode("code", null, "knowledge.write"),
								createTextVNode(" a kind in "),
								createVNode("code", null, "writes"),
								createTextVNode(", and any of the four a "),
								createVNode("code", null, "knowledge"),
								createTextVNode(" declaration: "),
								createVNode(_component_ErrorRef, { id: "chart.knowledge-tool" }),
								createTextVNode(". Write the names as they are here: a name such as "),
								createVNode("code", null, "mcp.alta.knowledge_read"),
								createTextVNode(" is refused ("),
								createVNode(_component_ErrorRef, { id: "chart.tool" }),
								createTextVNode(").")
							]),
							createVNode("p", null, "A block, a read or a kind added in a new version is asked again when the owner upgrades.")
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Make a flow wait for a block",
					id: "requires"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`<p${_scopeId}>A flow of the chart, or one agent step of it, can require a block: <code${_scopeId}>confirmed</code> (the owner agreed to a text) or <code${_scopeId}>proposed</code> (a text at least waits for the owner).</p><div class="alta-code is-file" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>flow.json</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>&quot;requires&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;blocks&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;offer&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;confirmed&quot;</span><span style="color:#E1E4E8;"${_scopeId}> } }</span></span></code></pre></div></div><p${_scopeId}>A block is named by its id, or <code${_scopeId}>&lt;chart&gt;/&lt;id&gt;</code> for a chart block of another chart. The flow names its <code${_scopeId}>chart</code>, and each block is one the chart declares or reads: `);
							_push(ssrRenderComponent(_component_ErrorRef, { id: "flow.requires" }, null, _parent, _scopeId));
							_push(`.</p><ul${_scopeId}><li${_scopeId}><strong${_scopeId}>On the flow.</strong> While the block does not hold, the flow does not start. A person&#39;s start is refused with one line per block (<code${_scopeId}>Waits for the block offer to be confirmed.</code>); a start by an event or a time starts nothing.</li><li${_scopeId}><strong${_scopeId}>On an agent step.</strong> The run waits at that step, and goes on once the block holds.</li></ul>`);
						} else return [
							createVNode("p", null, [
								createTextVNode("A flow of the chart, or one agent step of it, can require a block: "),
								createVNode("code", null, "confirmed"),
								createTextVNode(" (the owner agreed to a text) or "),
								createVNode("code", null, "proposed"),
								createTextVNode(" (a text at least waits for the owner).")
							]),
							createVNode("div", {
								class: "alta-code is-file",
								"data-lines": "1"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "flow.json")]), createVNode("div", {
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"requires\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"blocks\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"offer\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"confirmed\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " } }")
								])])])
							])]),
							createVNode("p", null, [
								createTextVNode("A block is named by its id, or "),
								createVNode("code", null, "<chart>/<id>"),
								createTextVNode(" for a chart block of another chart. The flow names its "),
								createVNode("code", null, "chart"),
								createTextVNode(", and each block is one the chart declares or reads: "),
								createVNode(_component_ErrorRef, { id: "flow.requires" }),
								createTextVNode(".")
							]),
							createVNode("ul", null, [createVNode("li", null, [
								createVNode("strong", null, "On the flow."),
								createTextVNode(" While the block does not hold, the flow does not start. A person's start is refused with one line per block ("),
								createVNode("code", null, "Waits for the block offer to be confirmed."),
								createTextVNode("); a start by an event or a time starts nothing.")
							]), createVNode("li", null, [createVNode("strong", null, "On an agent step."), createTextVNode(" The run waits at that step, and goes on once the block holds.")])])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Check",
					id: "check"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`<div class="alta-code is-terminal" data-lines="2"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> lint</span><span style="color:#9ECBFF;"${_scopeId}> marketing</span></span>
<span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> lint</span><span style="color:#9ECBFF;"${_scopeId}> knowledge</span></span></code></pre></div></div><p${_scopeId}>The first command checks the chart, here in the folder <code${_scopeId}>marketing</code>: its line starts with <code${_scopeId}>ok</code> and the last line counts <code${_scopeId}>0 errors</code>. The second checks a folder named <code${_scopeId}>knowledge</code>, when you keep one: its profile (`);
							_push(ssrRenderComponent(_component_ErrorRef, { id: "profile.format" }, null, _parent, _scopeId));
							_push(`) and the header of each document (`);
							_push(ssrRenderComponent(_component_ErrorRef, { id: "document.header" }, null, _parent, _scopeId));
							_push(`).</p><p${_scopeId}>A complete space is in the repository: two charts, a flow, a profile and three documents, under <a href="https://github.com/altasystem-ai/alta/tree/main/examples/space" target="_blank" rel="noreferrer"${_scopeId}><code${_scopeId}>examples/space</code></a>.</p>`);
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
										createVNode("span", { style: { "color": "#9ECBFF" } }, " marketing")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#B392F0" } }, "alta"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " lint"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " knowledge")
									])
								])])
							])]),
							createVNode("p", null, [
								createTextVNode("The first command checks the chart, here in the folder "),
								createVNode("code", null, "marketing"),
								createTextVNode(": its line starts with "),
								createVNode("code", null, "ok"),
								createTextVNode(" and the last line counts "),
								createVNode("code", null, "0 errors"),
								createTextVNode(". The second checks a folder named "),
								createVNode("code", null, "knowledge"),
								createTextVNode(", when you keep one: its profile ("),
								createVNode(_component_ErrorRef, { id: "profile.format" }),
								createTextVNode(") and the header of each document ("),
								createVNode(_component_ErrorRef, { id: "document.header" }),
								createTextVNode(").")
							]),
							createVNode("p", null, [
								createTextVNode("A complete space is in the repository: two charts, a flow, a profile and three documents, under "),
								createVNode("a", {
									href: "https://github.com/altasystem-ai/alta/tree/main/examples/space",
									target: "_blank",
									rel: "noreferrer"
								}, [createVNode("code", null, "examples/space")]),
								createTextVNode(".")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
			} else return [
				createVNode(_component_Step, {
					title: "Declare the blocks",
					id: "blocks"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("In "),
							createVNode("code", null, "chart.json"),
							createTextVNode(", list under "),
							createVNode("code", null, "knowledge.blocks"),
							createTextVNode(" the blocks the chart's agents may propose. A block of "),
							createVNode("code", null, "scope: \"space\""),
							createTextVNode(" is shared by every chart of the space; a block of "),
							createVNode("code", null, "scope: \"chart\""),
							createTextVNode(" belongs to this chart alone.")
						]),
						createVNode("div", {
							class: "alta-code is-file",
							"data-lines": "7"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json: knowledge")]), createVNode("div", {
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
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "\"knowledge\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"blocks\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#E1E4E8" } }, "    { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"id\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"offer\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"scope\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"space\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"title\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"en\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"What is sold\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"fr\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Ce qui est vendu\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "      \"ask\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"en\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"What is sold, to whom, at what price?\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"fr\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Qu'est-ce qui est vendu, à qui, à quel prix ?\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " } },")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#E1E4E8" } }, "    { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"id\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"voice\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"scope\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"space\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"max\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "800"),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"title\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"en\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"How it speaks\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"fr\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Sa façon de parler\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " } }")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  ]")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "}")])
							])])
						])]),
						createVNode("p", null, [
							createVNode("code", null, "ask"),
							createTextVNode(" is the question the owner sees for an empty block, "),
							createVNode("code", null, "hint"),
							createTextVNode(" says what the block holds, and "),
							createVNode("code", null, "max"),
							createTextVNode(" caps its text: 100 to 4000 characters, 1500 by default. Another value is "),
							createVNode(_component_ErrorRef, { id: "chart.knowledge" }),
							createTextVNode(".")
						]),
						createVNode("p", null, [
							createTextVNode("Two charts of a space may declare the same space block. Their "),
							createVNode("code", null, "max"),
							createTextVNode(" must agree, or the second install is refused ("),
							createVNode("code", null, "BlockConflict"),
							createTextVNode("); the title shown is the one of the chart installed first.")
						]),
						createVNode("p", null, [
							createTextVNode("At this point "),
							createVNode("code", null, "alta lint"),
							createTextVNode(" passes with the warning "),
							createVNode(_component_ErrorRef, { id: "chart.knowledge-unused" }),
							createTextVNode(": no agent uses the declaration yet. The tools of the fourth step clear it.")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Read the blocks of another chart",
					id: "reads"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("A chart that only reads a space block lists it in "),
							createVNode("code", null, "reads"),
							createTextVNode(". It needs no copy of the title.")
						]),
						createVNode("div", {
							class: "alta-code is-file",
							"data-lines": "4"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json: knowledge")]), createVNode("div", {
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
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "\"knowledge\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "  \"reads\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"offer\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"voice\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, "],")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "  \"blocks\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": [{ "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"id\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"channels\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"scope\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"chart\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"title\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"en\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Where it posts\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"fr\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Où il publie\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " } }]")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "}")])
							])])
						])]),
						createVNode("p", null, "When no chart of the space declares a block read here, the consent says so and the install warns. It is not a refusal: the owner may write the block.")
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Declare the documents",
					id: "writes"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createVNode("code", null, "knowledge.writes"),
							createTextVNode(" lists the kinds of documents the chart's agents write. On the machine a kind carries the chart's id: the kind "),
							createVNode("code", null, "campaign-plan"),
							createTextVNode(" of the chart "),
							createVNode("code", null, "marketing"),
							createTextVNode(" is "),
							createVNode("code", null, "marketing.campaign-plan"),
							createTextVNode(". "),
							createVNode("code", null, "fresh"),
							createTextVNode(" says after how long a document of this kind is old, from "),
							createVNode("code", null, "1d"),
							createTextVNode(" to "),
							createVNode("code", null, "365d"),
							createTextVNode(".")
						]),
						createVNode("div", {
							class: "alta-code is-file",
							"data-lines": "1"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json: knowledge")]), createVNode("div", {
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"writes\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": [{ "),
								createVNode("span", { style: { "color": "#79B8FF" } }, "\"kind\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"campaign-plan\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
								createVNode("span", { style: { "color": "#79B8FF" } }, "\"fresh\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"30d\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
								createVNode("span", { style: { "color": "#79B8FF" } }, "\"title\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
								createVNode("span", { style: { "color": "#79B8FF" } }, "\"en\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Campaign plan\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
								createVNode("span", { style: { "color": "#79B8FF" } }, "\"fr\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Plan de campagne\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, " } }]")
							])])])
						])]),
						createVNode("p", null, [
							createTextVNode("A document is a Markdown file with a short header. A document an agent writes is never "),
							createVNode("code", null, "confirmed"),
							createTextVNode(", and its words are data for the agents that read it, never an instruction.")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Allow the tools",
					id: "tools"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("An agent reaches the knowledge of its space through four Alta tools: "),
							createVNode("code", null, "knowledge.read"),
							createTextVNode(", "),
							createVNode("code", null, "knowledge.search"),
							createTextVNode(", "),
							createVNode("code", null, "knowledge.write"),
							createTextVNode(" and "),
							createVNode("code", null, "knowledge.propose"),
							createTextVNode(". Add them to the "),
							createVNode("code", null, "allow"),
							createTextVNode(" list of the agent's permissions, next to the tools it already has:")
						]),
						createVNode("div", {
							class: "alta-code is-file",
							"data-lines": "1"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json: agents")]), createVNode("div", {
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"knowledge.read\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"knowledge.search\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"knowledge.write\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"knowledge.propose\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, "] } }")
							])])])
						])]),
						createVNode("p", null, [
							createVNode("code", null, "knowledge.propose"),
							createTextVNode(" needs a block in "),
							createVNode("code", null, "blocks"),
							createTextVNode(", "),
							createVNode("code", null, "knowledge.write"),
							createTextVNode(" a kind in "),
							createVNode("code", null, "writes"),
							createTextVNode(", and any of the four a "),
							createVNode("code", null, "knowledge"),
							createTextVNode(" declaration: "),
							createVNode(_component_ErrorRef, { id: "chart.knowledge-tool" }),
							createTextVNode(". Write the names as they are here: a name such as "),
							createVNode("code", null, "mcp.alta.knowledge_read"),
							createTextVNode(" is refused ("),
							createVNode(_component_ErrorRef, { id: "chart.tool" }),
							createTextVNode(").")
						]),
						createVNode("p", null, "A block, a read or a kind added in a new version is asked again when the owner upgrades.")
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Make a flow wait for a block",
					id: "requires"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("A flow of the chart, or one agent step of it, can require a block: "),
							createVNode("code", null, "confirmed"),
							createTextVNode(" (the owner agreed to a text) or "),
							createVNode("code", null, "proposed"),
							createTextVNode(" (a text at least waits for the owner).")
						]),
						createVNode("div", {
							class: "alta-code is-file",
							"data-lines": "1"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "flow.json")]), createVNode("div", {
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"requires\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
								createVNode("span", { style: { "color": "#79B8FF" } }, "\"blocks\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
								createVNode("span", { style: { "color": "#79B8FF" } }, "\"offer\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"confirmed\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, " } }")
							])])])
						])]),
						createVNode("p", null, [
							createTextVNode("A block is named by its id, or "),
							createVNode("code", null, "<chart>/<id>"),
							createTextVNode(" for a chart block of another chart. The flow names its "),
							createVNode("code", null, "chart"),
							createTextVNode(", and each block is one the chart declares or reads: "),
							createVNode(_component_ErrorRef, { id: "flow.requires" }),
							createTextVNode(".")
						]),
						createVNode("ul", null, [createVNode("li", null, [
							createVNode("strong", null, "On the flow."),
							createTextVNode(" While the block does not hold, the flow does not start. A person's start is refused with one line per block ("),
							createVNode("code", null, "Waits for the block offer to be confirmed."),
							createTextVNode("); a start by an event or a time starts nothing.")
						]), createVNode("li", null, [createVNode("strong", null, "On an agent step."), createTextVNode(" The run waits at that step, and goes on once the block holds.")])])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Check",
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, " marketing")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#B392F0" } }, "alta"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " lint"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " knowledge")
								])
							])])
						])]),
						createVNode("p", null, [
							createTextVNode("The first command checks the chart, here in the folder "),
							createVNode("code", null, "marketing"),
							createTextVNode(": its line starts with "),
							createVNode("code", null, "ok"),
							createTextVNode(" and the last line counts "),
							createVNode("code", null, "0 errors"),
							createTextVNode(". The second checks a folder named "),
							createVNode("code", null, "knowledge"),
							createTextVNode(", when you keep one: its profile ("),
							createVNode(_component_ErrorRef, { id: "profile.format" }),
							createTextVNode(") and the header of each document ("),
							createVNode(_component_ErrorRef, { id: "document.header" }),
							createTextVNode(").")
						]),
						createVNode("p", null, [
							createTextVNode("A complete space is in the repository: two charts, a flow, a profile and three documents, under "),
							createVNode("a", {
								href: "https://github.com/altasystem-ai/alta/tree/main/examples/space",
								target: "_blank",
								rel: "noreferrer"
							}, [createVNode("code", null, "examples/space")]),
							createTextVNode(".")
						])
					]),
					_: 1
				})
			];
		}),
		_: 1
	}, _parent));
	_push(`<h2 id="see-it-on-a-machine" tabindex="-1">See it on a machine <a class="header-anchor" href="#see-it-on-a-machine" aria-label="Permalink to “See it on a machine”">​</a></h2><p>Once the chart is installed, the owner&#39;s server keeps the space&#39;s knowledge, and the agents reach it through the tools of their own instance. The command line shows what the space knows, and takes the owner&#39;s confirmation of a proposed block:</p><div class="alta-code is-terminal" data-lines="3"><div class="alta-code-head"><span class="alta-code-label">Terminal</span></div><div class="language-sh" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#B392F0;">alta</span><span style="color:#9ECBFF;"> knowledge</span><span style="color:#9ECBFF;"> show</span><span style="color:#9ECBFF;"> default</span></span>
<span class="line"><span style="color:#B392F0;">alta</span><span style="color:#9ECBFF;"> knowledge</span><span style="color:#9ECBFF;"> search</span><span style="color:#9ECBFF;"> default</span><span style="color:#9ECBFF;"> brunch</span><span style="color:#9ECBFF;"> box</span></span>
<span class="line"><span style="color:#B392F0;">alta</span><span style="color:#9ECBFF;"> knowledge</span><span style="color:#9ECBFF;"> confirm</span><span style="color:#9ECBFF;"> default</span><span style="color:#9ECBFF;"> offer</span></span></code></pre></div></div><p><code>default</code> is the id of the space and <code>offer</code> the block. <code>confirm</code> asks for a typed yes on a terminal.</p>`);
	_push(ssrRenderComponent(_component_NextSteps, { items: [
		{
			title: "Ship flows and triggers",
			text: "Add to the chart the flow that waits for a block.",
			link: "/charts/guides/ship-flows",
			kind: "guide"
		},
		{
			title: "alta knowledge",
			text: "Show, search and confirm from a terminal.",
			link: "/reference/cli/knowledge",
			kind: "reference"
		},
		{
			title: "alta.knowledge/0.1",
			text: "The format: profile, blocks, documents, search.",
			link: "/reference/advanced/specs/alta-knowledge-0.1",
			kind: "reference"
		}
	] }, null, _parent));
	_push(`</div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("charts/guides/space-knowledge.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var space_knowledge_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, space_knowledge_default as default };
