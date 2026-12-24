import { createTextVNode, createVNode, resolveComponent, useSSRContext, withCtx } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/charts/guides/declare-services.md
var __pageData = JSON.parse("{\"title\":\"Declare online services\",\"description\":\"Declare a chart's locality, its needs and each online service it uses, let alta lint say what is missing, then read what the owner sees before installing.\",\"frontmatter\":{\"title\":\"Declare online services\",\"type\":\"guide\",\"description\":\"Declare a chart's locality, its needs and each online service it uses, let alta lint say what is missing, then read what the owner sees before installing.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/charts/guides/declare-services.md\"}]]},\"headers\":[],\"relativePath\":\"charts/guides/declare-services.md\",\"filePath\":\"charts/guides/declare-services.md\"}");
var _sfc_main = { name: "charts/guides/declare-services.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_Prereqs = resolveComponent("Prereqs");
	const _component_Steps = resolveComponent("Steps");
	const _component_Step = resolveComponent("Step");
	const _component_ErrorRef = resolveComponent("ErrorRef");
	const _component_NextSteps = resolveComponent("NextSteps");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="declare-online-services" tabindex="-1">Declare online services <a class="header-anchor" href="#declare-online-services" aria-label="Permalink to “Declare online services”">​</a></h1><p>By the end of this page, your chart says how much it needs the network and which online services it talks to, <code>alta lint</code> agrees, and you have read what the owner sees before installing.</p><p>A mind or a channel is a <strong>need</strong>: the owner picks the provider, and you write nothing about it. A service your chart always uses is declared in <code>external</code>. <code>alta lint</code> sees every network use your chart names and says what is missing.</p>`);
	_push(ssrRenderComponent(_component_Prereqs, { time: "10 minutes" }, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<ul${_scopeId}><li${_scopeId}>The <code${_scopeId}>morning-brief</code> chart of the <a href="/start/quickstart"${_scopeId}>Quickstart</a>, or any agent chart made with <code${_scopeId}>alta chart new --kind agent</code>.</li><li${_scopeId}><a href="/charts/concepts/needs"${_scopeId}>Needs</a>, the three levels and the fields of a service: <a href="/charts/concepts/locality"${_scopeId}>Locality and online services</a>.</li></ul>`);
			else return [createVNode("ul", null, [createVNode("li", null, [
				createTextVNode("The "),
				createVNode("code", null, "morning-brief"),
				createTextVNode(" chart of the "),
				createVNode("a", { href: "/start/quickstart" }, "Quickstart"),
				createTextVNode(", or any agent chart made with "),
				createVNode("code", null, "alta chart new --kind agent"),
				createTextVNode(".")
			]), createVNode("li", null, [
				createVNode("a", { href: "/charts/concepts/needs" }, "Needs"),
				createTextVNode(", the three levels and the fields of a service: "),
				createVNode("a", { href: "/charts/concepts/locality" }, "Locality and online services"),
				createTextVNode(".")
			])])];
		}),
		_: 1
	}, _parent));
	_push(ssrRenderComponent(_component_Steps, null, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) {
				_push(ssrRenderComponent(_component_Step, {
					title: "Read what the skeleton declares",
					id: "read"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}><code${_scopeId}>alta chart new</code> already wrote the agent&#39;s level and its one need, a mind:</p><div class="alta-code is-file" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>morning-brief/chart.json: needs</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>{ </span><span style="color:#79B8FF;"${_scopeId}>&quot;mind&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {} }</span></span></code></pre></div></div><p${_scopeId}>The agent thinks with <code${_scopeId}>&quot;model&quot;: &quot;need:mind&quot;</code>. Next to it, <code${_scopeId}>&quot;locality&quot;: &quot;local-first&quot;</code>: the mind may be a model on the machine, and the agent may use the tool <code${_scopeId}>channel.send</code>, which reaches the network where the agent chooses. There is no Claude service to write: if the owner binds Claude, the engine adds it.</p>`);
						else return [
							createVNode("p", null, [createVNode("code", null, "alta chart new"), createTextVNode(" already wrote the agent's level and its one need, a mind:")]),
							createVNode("div", {
								class: "alta-code is-file",
								"data-lines": "1"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "morning-brief/chart.json: needs")]), createVNode("div", {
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
									createVNode("span", { style: { "color": "#E1E4E8" } }, "{ "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"mind\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": {} }")
								])])])
							])]),
							createVNode("p", null, [
								createTextVNode("The agent thinks with "),
								createVNode("code", null, "\"model\": \"need:mind\""),
								createTextVNode(". Next to it, "),
								createVNode("code", null, "\"locality\": \"local-first\""),
								createTextVNode(": the mind may be a model on the machine, and the agent may use the tool "),
								createVNode("code", null, "channel.send"),
								createTextVNode(", which reaches the network where the agent chooses. There is no Claude service to write: if the owner binds Claude, the engine adds it.")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Try to say less than the truth",
					id: "floor"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`<p${_scopeId}>Change <code${_scopeId}>&quot;locality&quot;: &quot;local-first&quot;</code> to <code${_scopeId}>&quot;locality&quot;: &quot;local&quot;</code> and lint:</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> lint</span><span style="color:#9ECBFF;"${_scopeId}> morning-brief</span></span></code></pre></div></div><div class="alta-code is-output" data-lines="10"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>FAIL morning-brief (chart)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])</span></span>
<span class="line"${_scopeId}><span${_scopeId}>     error: locality: The chart says it is more local than what it names allows: an executor, a sign-in, a model or a channel reaches the network. [chart.locality-floor]</span></span>
<span class="line"${_scopeId}><span${_scopeId}>       detail: locality: local is more local than what the chart names allows (local-first): agents[0].permissions.tools.allow: the tool channel.send reaches the network wherever the agent chooses (chart.locality-floor)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>       fix: Say the level the message names, or remove what reaches the network (the message lists each field).</span></span>
<span class="line"${_scopeId}><span${_scopeId}>       docs: https://docs.altasystem.ai/reference/errors#chart-locality-floor</span></span>
<span class="line"${_scopeId}><span${_scopeId}>     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]</span></span>
<span class="line"${_scopeId}><span${_scopeId}>       fix: Replace them with the commit git prints and the digest alta package prints.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder</span></span>
<span class="line"${_scopeId}><span${_scopeId}>1 checked, 1 error, 1 warning</span></span></code></pre></div></div><p${_scopeId}>The <code${_scopeId}>detail</code> line names what reaches the network: here the tool <code${_scopeId}>channel.send</code> (`);
							_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.locality-floor" }, null, _parent, _scopeId));
							_push(`). You cannot lower that floor by writing a different word; only by removing what reaches the network. Put <code${_scopeId}>&quot;local-first&quot;</code> back.</p>`);
						} else return [
							createVNode("p", null, [
								createTextVNode("Change "),
								createVNode("code", null, "\"locality\": \"local-first\""),
								createTextVNode(" to "),
								createVNode("code", null, "\"locality\": \"local\""),
								createTextVNode(" and lint:")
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
							createVNode("div", {
								class: "alta-code is-output",
								"data-lines": "10"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "Output")]), createVNode("div", {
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
									createVNode("span", { class: "line" }, [createVNode("span", null, "FAIL morning-brief (chart)")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "     error: locality: The chart says it is more local than what it names allows: an executor, a sign-in, a model or a channel reaches the network. [chart.locality-floor]")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "       detail: locality: local is more local than what the chart names allows (local-first): agents[0].permissions.tools.allow: the tool channel.send reaches the network wherever the agent chooses (chart.locality-floor)")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "       fix: Say the level the message names, or remove what reaches the network (the message lists each field).")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "       docs: https://docs.altasystem.ai/reference/errors#chart-locality-floor")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "       fix: Replace them with the commit git prints and the digest alta package prints.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "1 checked, 1 error, 1 warning")])
								])])
							])]),
							createVNode("p", null, [
								createTextVNode("The "),
								createVNode("code", null, "detail"),
								createTextVNode(" line names what reaches the network: here the tool "),
								createVNode("code", null, "channel.send"),
								createTextVNode(" ("),
								createVNode(_component_ErrorRef, { id: "chart.locality-floor" }),
								createTextVNode("). You cannot lower that floor by writing a different word; only by removing what reaches the network. Put "),
								createVNode("code", null, "\"local-first\""),
								createTextVNode(" back.")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Name a channel",
					id: "channel"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`<p${_scopeId}>Let the agent write to its owner on Telegram, by name: add a channel to the agent in <code${_scopeId}>agents[0]</code>.</p><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>{</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;channel&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;kind&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;telegram&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>}</span></span></code></pre></div><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> lint</span><span style="color:#9ECBFF;"${_scopeId}> morning-brief</span></span></code></pre></div></div><div class="alta-code is-output fold-m" data-lines="14"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>FAIL morning-brief (chart)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])</span></span>
<span class="line"${_scopeId}><span${_scopeId}>     error: agents[0].channel.kind: Something the chart names reaches the network (a part, a repair, a model, a channel, a skill download) and no service covers its phase and hosts. [external.undeclared]</span></span>
<span class="line"${_scopeId}><span${_scopeId}>       detail: agents[0].channel.kind: the agent talks on telegram: declare a service in phase run with api.telegram.org in external.services (external.undeclared)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>       fix: Add a service to external.services with the phase and the hosts the message lists (and the same when, if it depends on a value).</span></span>
<span class="line"${_scopeId}><span${_scopeId}>       docs: https://docs.altasystem.ai/reference/errors#external-undeclared</span></span>
<span class="line"${_scopeId}><span${_scopeId}>     error: locality: The chart says it is more local than what it names allows: an executor, a sign-in, a model or a channel reaches the network. [chart.locality-floor]</span></span>
<span class="line"${_scopeId}><span${_scopeId}>       detail: locality: local-first is more local than what the chart names allows (cloud): agents[0].channel.kind: the agent talks on telegram (chart.locality-floor)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>       fix: Say the level the message names, or remove what reaches the network (the message lists each field).</span></span>
<span class="line"${_scopeId}><span${_scopeId}>       docs: https://docs.altasystem.ai/reference/errors#chart-locality-floor</span></span>
<span class="line"${_scopeId}><span${_scopeId}>     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]</span></span>
<span class="line"${_scopeId}><span${_scopeId}>       fix: Replace them with the commit git prints and the digest alta package prints.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder</span></span>
<span class="line"${_scopeId}><span${_scopeId}>1 checked, 2 errors, 1 warning</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"${_scopeId}><span class="en"${_scopeId}>Show all 14 lines</span><span class="fr"${_scopeId}>Afficher les 14 lignes</span></button></div><p${_scopeId}>Two errors. The first one names the phase (<code${_scopeId}>run</code>) and the host (<code${_scopeId}>api.telegram.org</code>) to declare (`);
							_push(ssrRenderComponent(_component_ErrorRef, { id: "external.undeclared" }, null, _parent, _scopeId));
							_push(`); the second one names the level the chart now has, <code${_scopeId}>cloud</code>.</p>`);
						} else return [
							createVNode("p", null, [
								createTextVNode("Let the agent write to its owner on Telegram, by name: add a channel to the agent in "),
								createVNode("code", null, "agents[0]"),
								createTextVNode(".")
							]),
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
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"channel\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"kind\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"telegram\"")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  }")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "}")])
								])])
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
							createVNode("div", {
								class: "alta-code is-output fold-m",
								"data-lines": "14"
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
										createVNode("span", { class: "line" }, [createVNode("span", null, "FAIL morning-brief (chart)")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "     error: agents[0].channel.kind: Something the chart names reaches the network (a part, a repair, a model, a channel, a skill download) and no service covers its phase and hosts. [external.undeclared]")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "       detail: agents[0].channel.kind: the agent talks on telegram: declare a service in phase run with api.telegram.org in external.services (external.undeclared)")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "       fix: Add a service to external.services with the phase and the hosts the message lists (and the same when, if it depends on a value).")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "       docs: https://docs.altasystem.ai/reference/errors#external-undeclared")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "     error: locality: The chart says it is more local than what it names allows: an executor, a sign-in, a model or a channel reaches the network. [chart.locality-floor]")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "       detail: locality: local-first is more local than what the chart names allows (cloud): agents[0].channel.kind: the agent talks on telegram (chart.locality-floor)")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "       fix: Say the level the message names, or remove what reaches the network (the message lists each field).")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "       docs: https://docs.altasystem.ai/reference/errors#chart-locality-floor")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "       fix: Replace them with the commit git prints and the digest alta package prints.")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "1 checked, 2 errors, 1 warning")])
									])])
								]),
								createVNode("button", {
									class: "alta-code-unfold",
									type: "button",
									"aria-expanded": "false",
									onclick: "this.parentElement.classList.remove('fold-d','fold-m');this.setAttribute('aria-expanded','true')"
								}, [createVNode("span", { class: "en" }, "Show all 14 lines"), createVNode("span", { class: "fr" }, "Afficher les 14 lignes")])
							]),
							createVNode("p", null, [
								createTextVNode("Two errors. The first one names the phase ("),
								createVNode("code", null, "run"),
								createTextVNode(") and the host ("),
								createVNode("code", null, "api.telegram.org"),
								createTextVNode(") to declare ("),
								createVNode(_component_ErrorRef, { id: "external.undeclared" }),
								createTextVNode("); the second one names the level the chart now has, "),
								createVNode("code", null, "cloud"),
								createTextVNode(".")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Declare the service",
					id: "declare"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>Add the service to <code${_scopeId}>external.services</code>. Write the purpose for the owner, in both languages; say an account is needed, and what leaves the machine. Set <code${_scopeId}>&quot;locality&quot;: &quot;cloud&quot;</code>: the chart does not work without it.</p><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>{</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;id&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;telegram&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;name&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Telegram&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;purpose&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;The agent writes on Telegram.&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;L&#39;agent écrit sur Telegram.&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;hosts&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>    &quot;api.telegram.org&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  ],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;phase&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>    &quot;run&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  ],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;account&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;free&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;data&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>    &quot;messages&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  ]</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>}</span></span></code></pre></div><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> lint</span><span style="color:#9ECBFF;"${_scopeId}> morning-brief</span></span></code></pre></div></div><div class="alta-code is-output" data-lines="6"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>ok   morning-brief (chart)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])</span></span>
<span class="line"${_scopeId}><span${_scopeId}>     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]</span></span>
<span class="line"${_scopeId}><span${_scopeId}>       fix: Replace them with the commit git prints and the digest alta package prints.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder</span></span>
<span class="line"${_scopeId}><span${_scopeId}>1 checked, 0 errors, 1 warning</span></span></code></pre></div></div><p${_scopeId}>The first line starts with <code${_scopeId}>ok</code>. The remaining warning is the placeholder source, filled when you <a href="/marketplace/publish"${_scopeId}>publish</a>.</p><p${_scopeId}>This is the <strong${_scopeId}>pinned</strong> form: every owner needs Telegram. Keep it for a service your chart cannot do without (a weather service, your own API).</p>`);
						else return [
							createVNode("p", null, [
								createTextVNode("Add the service to "),
								createVNode("code", null, "external.services"),
								createTextVNode(". Write the purpose for the owner, in both languages; say an account is needed, and what leaves the machine. Set "),
								createVNode("code", null, "\"locality\": \"cloud\""),
								createTextVNode(": the chart does not work without it.")
							]),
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
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"id\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"telegram\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"name\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Telegram\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"purpose\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"en\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"The agent writes on Telegram.\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"fr\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"L'agent écrit sur Telegram.\"")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  },")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"hosts\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "    \"api.telegram.org\"")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  ],")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"phase\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "    \"run\"")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  ],")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"account\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"free\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"data\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "    \"messages\"")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  ]")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "}")])
								])])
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
							createVNode("div", {
								class: "alta-code is-output",
								"data-lines": "6"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "Output")]), createVNode("div", {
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
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   morning-brief (chart)")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "       fix: Replace them with the commit git prints and the digest alta package prints.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "1 checked, 0 errors, 1 warning")])
								])])
							])]),
							createVNode("p", null, [
								createTextVNode("The first line starts with "),
								createVNode("code", null, "ok"),
								createTextVNode(". The remaining warning is the placeholder source, filled when you "),
								createVNode("a", { href: "/marketplace/publish" }, "publish"),
								createTextVNode(".")
							]),
							createVNode("p", null, [
								createTextVNode("This is the "),
								createVNode("strong", null, "pinned"),
								createTextVNode(" form: every owner needs Telegram. Keep it for a service your chart cannot do without (a weather service, your own API).")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Or let the owner choose",
					id: "need"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>A channel is a need like a mind. Remove the service, put <code${_scopeId}>&quot;locality&quot;</code> back to <code${_scopeId}>&quot;local-first&quot;</code>, add a channel need, and point the agent at it:</p><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>{</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;needs&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;mind&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {},</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;channel&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {}</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;channel&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;need:channel&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>}</span></span></code></pre></div><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> lint</span><span style="color:#9ECBFF;"${_scopeId}> morning-brief</span></span></code></pre></div></div><div class="alta-code is-output" data-lines="6"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>ok   morning-brief (chart)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])</span></span>
<span class="line"${_scopeId}><span${_scopeId}>     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]</span></span>
<span class="line"${_scopeId}><span${_scopeId}>       fix: Replace them with the commit git prints and the digest alta package prints.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder</span></span>
<span class="line"${_scopeId}><span${_scopeId}>1 checked, 0 errors, 1 warning</span></span></code></pre></div></div><p${_scopeId}>Nothing to declare: the owner&#39;s channel is Telegram, WhatsApp, Slack, Discord or the local inbox, and the service, the sign-ins and the repairs come with it.</p>`);
						else return [
							createVNode("p", null, [
								createTextVNode("A channel is a need like a mind. Remove the service, put "),
								createVNode("code", null, "\"locality\""),
								createTextVNode(" back to "),
								createVNode("code", null, "\"local-first\""),
								createTextVNode(", add a channel need, and point the agent at it:")
							]),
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
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"needs\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"mind\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {},")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"channel\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {}")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  },")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"channel\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"need:channel\"")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "}")])
								])])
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
							createVNode("div", {
								class: "alta-code is-output",
								"data-lines": "6"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "Output")]), createVNode("div", {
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
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   morning-brief (chart)")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "       fix: Replace them with the commit git prints and the digest alta package prints.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "1 checked, 0 errors, 1 warning")])
								])])
							])]),
							createVNode("p", null, "Nothing to declare: the owner's channel is Telegram, WhatsApp, Slack, Discord or the local inbox, and the service, the sign-ins and the repairs come with it.")
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Read what the owner sees",
					id: "consent"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>The first step of the install is the consent step. It says which provider each need is bound to, then the risk and the services. <code${_scopeId}>alta template</code> prints the same plan, with nothing installed:</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> template</span><span style="color:#9ECBFF;"${_scopeId}> morning-brief</span></span></code></pre></div></div><div class="alta-code is-output fold-m" data-lines="35"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>morning-brief 0.1.0 (agent) on local: installable</span></span>
<span class="line"${_scopeId}><span${_scopeId}>runtime: Morning Brief will run on OpenClaw (openclaw)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  requires: agent.persistent, agent.files, channel, permissions.tools</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  result: ok</span></span>
<span class="line"${_scopeId}><span${_scopeId}>needs:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  Thinking with the Claude subscription, a strong model · change</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  Messages sent on Telegram · change</span></span>
<span class="line"${_scopeId}><span${_scopeId}>risk:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  Risk: medium. The reasons are below.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - It installs programs on this machine.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - It needs a sign-in (Claude, Telegram).</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - An agent writes on a messaging channel (Telegram).</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - An agent may reach the network where it chooses (channel.send).</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - It talks to online services while it runs (Claude, Telegram).</span></span>
<span class="line"${_scopeId}><span${_scopeId}>network:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  Needs online services to work.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - Claude: It thinks with the Claude subscription: what it is asked goes to Claude. A paid account is needed. What leaves this machine: what it is asked.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - Telegram: It sends its messages on Telegram. An account is needed. What leaves this machine: messages.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>requires:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  alta-os</span></span>
<span class="line"${_scopeId}><span${_scopeId}>sign-ins:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  need-claude          signin.cli</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  need-telegram        channel.connect  (asks: token)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  need-telegram-pair   channel.pair-approve  (asks: code)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>parts:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  bind-need-mind       runtime.bind {&quot;kind&quot;:&quot;mind&quot;,&quot;provider&quot;:&quot;claude&quot;}   no undo</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  agent                agent.create {&quot;agent&quot;:&quot;morning-brief&quot;,&quot;chart&quot;:&quot;morning-brief&quot;}   undo: agent.archive</span></span>
<span class="line"${_scopeId}><span${_scopeId}>proofs:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  model</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  agent morning-brief</span></span>
<span class="line"${_scopeId}><span${_scopeId}>repairs (policy auto, the default):</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  Always asked:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - Sign in to Claude again: a person must act.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - Reconnect Telegram: a person must act.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - Pair Telegram again: a person must act.</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"${_scopeId}><span class="en"${_scopeId}>Show all 35 lines</span><span class="fr"${_scopeId}>Afficher les 35 lignes</span></button></div><p${_scopeId}>Under <code${_scopeId}>needs</code>, each line is a need with its provider. With nothing chosen yet, the engine proposes the first provider of each kind, with &quot;change&quot;. An owner who chose &quot;100% local&quot;:</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> template</span><span style="color:#9ECBFF;"${_scopeId}> morning-brief</span><span style="color:#79B8FF;"${_scopeId}> --local-only</span></span></code></pre></div></div><div class="alta-code is-output fold-m" data-lines="21"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>morning-brief 0.1.0 (agent) on local: installable</span></span>
<span class="line"${_scopeId}><span${_scopeId}>runtime: Morning Brief will run on OpenClaw (openclaw)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  requires: agent.persistent, agent.files, channel, permissions.tools, mind.local</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  result: ok</span></span>
<span class="line"${_scopeId}><span${_scopeId}>needs:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  Thinking with a model on this machine</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  Messages sent to the local inbox</span></span>
<span class="line"${_scopeId}><span${_scopeId}>risk:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  Risk: medium. The reasons are below.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - It installs programs on this machine.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - An agent may reach the network where it chooses (channel.send).</span></span>
<span class="line"${_scopeId}><span${_scopeId}>network:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  Works with the network off. Some extras use online services.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>requires:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  alta-os</span></span>
<span class="line"${_scopeId}><span${_scopeId}>parts:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  bind-need-mind       runtime.bind {&quot;kind&quot;:&quot;mind&quot;,&quot;provider&quot;:&quot;local&quot;}   no undo</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  agent                agent.create {&quot;agent&quot;:&quot;morning-brief&quot;,&quot;chart&quot;:&quot;morning-brief&quot;}   undo: agent.archive</span></span>
<span class="line"${_scopeId}><span${_scopeId}>proofs:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  model</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  agent morning-brief</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"${_scopeId}><span class="en"${_scopeId}>Show all 21 lines</span><span class="fr"${_scopeId}>Afficher les 21 lignes</span></button></div><p${_scopeId}>Claude and Telegram are gone, and so are their sign-ins: the same chart, bound to a model on the machine and the local inbox. <code${_scopeId}>--bind mind=local,channel=inbox</code> picks them one by one.</p>`);
						else return [
							createVNode("p", null, [
								createTextVNode("The first step of the install is the consent step. It says which provider each need is bound to, then the risk and the services. "),
								createVNode("code", null, "alta template"),
								createTextVNode(" prints the same plan, with nothing installed:")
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
								class: "alta-code is-output fold-m",
								"data-lines": "35"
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
										createVNode("span", { class: "line" }, [createVNode("span", null, "morning-brief 0.1.0 (agent) on local: installable")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "runtime: Morning Brief will run on OpenClaw (openclaw)")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  requires: agent.persistent, agent.files, channel, permissions.tools")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  result: ok")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "needs:")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  Thinking with the Claude subscription, a strong model · change")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  Messages sent on Telegram · change")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "risk:")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  Risk: medium. The reasons are below.")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  - It installs programs on this machine.")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  - It needs a sign-in (Claude, Telegram).")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  - An agent writes on a messaging channel (Telegram).")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  - An agent may reach the network where it chooses (channel.send).")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  - It talks to online services while it runs (Claude, Telegram).")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "network:")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  Needs online services to work.")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  - Claude: It thinks with the Claude subscription: what it is asked goes to Claude. A paid account is needed. What leaves this machine: what it is asked.")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  - Telegram: It sends its messages on Telegram. An account is needed. What leaves this machine: messages.")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "requires:")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  alta-os")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "sign-ins:")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  need-claude          signin.cli")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  need-telegram        channel.connect  (asks: token)")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  need-telegram-pair   channel.pair-approve  (asks: code)")]),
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
										createVNode("span", { class: "line" }, [createVNode("span", null, "  - Reconnect Telegram: a person must act.")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  - Pair Telegram again: a person must act.")])
									])])
								]),
								createVNode("button", {
									class: "alta-code-unfold",
									type: "button",
									"aria-expanded": "false",
									onclick: "this.parentElement.classList.remove('fold-d','fold-m');this.setAttribute('aria-expanded','true')"
								}, [createVNode("span", { class: "en" }, "Show all 35 lines"), createVNode("span", { class: "fr" }, "Afficher les 35 lignes")])
							]),
							createVNode("p", null, [
								createTextVNode("Under "),
								createVNode("code", null, "needs"),
								createTextVNode(", each line is a need with its provider. With nothing chosen yet, the engine proposes the first provider of each kind, with \"change\". An owner who chose \"100% local\":")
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief"),
									createVNode("span", { style: { "color": "#79B8FF" } }, " --local-only")
								])])])
							])]),
							createVNode("div", {
								class: "alta-code is-output fold-m",
								"data-lines": "21"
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
										createVNode("span", { class: "line" }, [createVNode("span", null, "morning-brief 0.1.0 (agent) on local: installable")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "runtime: Morning Brief will run on OpenClaw (openclaw)")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  requires: agent.persistent, agent.files, channel, permissions.tools, mind.local")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  result: ok")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "needs:")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  Thinking with a model on this machine")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  Messages sent to the local inbox")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "risk:")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  Risk: medium. The reasons are below.")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  - It installs programs on this machine.")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  - An agent may reach the network where it chooses (channel.send).")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "network:")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  Works with the network off. Some extras use online services.")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "requires:")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  alta-os")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "parts:")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  bind-need-mind       runtime.bind {\"kind\":\"mind\",\"provider\":\"local\"}   no undo")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  agent                agent.create {\"agent\":\"morning-brief\",\"chart\":\"morning-brief\"}   undo: agent.archive")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "proofs:")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  model")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  agent morning-brief")])
									])])
								]),
								createVNode("button", {
									class: "alta-code-unfold",
									type: "button",
									"aria-expanded": "false",
									onclick: "this.parentElement.classList.remove('fold-d','fold-m');this.setAttribute('aria-expanded','true')"
								}, [createVNode("span", { class: "en" }, "Show all 21 lines"), createVNode("span", { class: "fr" }, "Afficher les 21 lignes")])
							]),
							createVNode("p", null, [
								createTextVNode("Claude and Telegram are gone, and so are their sign-ins: the same chart, bound to a model on the machine and the local inbox. "),
								createVNode("code", null, "--bind mind=local,channel=inbox"),
								createTextVNode(" picks them one by one.")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
			} else return [
				createVNode(_component_Step, {
					title: "Read what the skeleton declares",
					id: "read"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [createVNode("code", null, "alta chart new"), createTextVNode(" already wrote the agent's level and its one need, a mind:")]),
						createVNode("div", {
							class: "alta-code is-file",
							"data-lines": "1"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "morning-brief/chart.json: needs")]), createVNode("div", {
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
								createVNode("span", { style: { "color": "#E1E4E8" } }, "{ "),
								createVNode("span", { style: { "color": "#79B8FF" } }, "\"mind\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": {} }")
							])])])
						])]),
						createVNode("p", null, [
							createTextVNode("The agent thinks with "),
							createVNode("code", null, "\"model\": \"need:mind\""),
							createTextVNode(". Next to it, "),
							createVNode("code", null, "\"locality\": \"local-first\""),
							createTextVNode(": the mind may be a model on the machine, and the agent may use the tool "),
							createVNode("code", null, "channel.send"),
							createTextVNode(", which reaches the network where the agent chooses. There is no Claude service to write: if the owner binds Claude, the engine adds it.")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Try to say less than the truth",
					id: "floor"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("Change "),
							createVNode("code", null, "\"locality\": \"local-first\""),
							createTextVNode(" to "),
							createVNode("code", null, "\"locality\": \"local\""),
							createTextVNode(" and lint:")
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
						createVNode("div", {
							class: "alta-code is-output",
							"data-lines": "10"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "Output")]), createVNode("div", {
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
								createVNode("span", { class: "line" }, [createVNode("span", null, "FAIL morning-brief (chart)")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "     error: locality: The chart says it is more local than what it names allows: an executor, a sign-in, a model or a channel reaches the network. [chart.locality-floor]")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "       detail: locality: local is more local than what the chart names allows (local-first): agents[0].permissions.tools.allow: the tool channel.send reaches the network wherever the agent chooses (chart.locality-floor)")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "       fix: Say the level the message names, or remove what reaches the network (the message lists each field).")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "       docs: https://docs.altasystem.ai/reference/errors#chart-locality-floor")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "       fix: Replace them with the commit git prints and the digest alta package prints.")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "1 checked, 1 error, 1 warning")])
							])])
						])]),
						createVNode("p", null, [
							createTextVNode("The "),
							createVNode("code", null, "detail"),
							createTextVNode(" line names what reaches the network: here the tool "),
							createVNode("code", null, "channel.send"),
							createTextVNode(" ("),
							createVNode(_component_ErrorRef, { id: "chart.locality-floor" }),
							createTextVNode("). You cannot lower that floor by writing a different word; only by removing what reaches the network. Put "),
							createVNode("code", null, "\"local-first\""),
							createTextVNode(" back.")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Name a channel",
					id: "channel"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("Let the agent write to its owner on Telegram, by name: add a channel to the agent in "),
							createVNode("code", null, "agents[0]"),
							createTextVNode(".")
						]),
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
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"channel\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "    \"kind\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"telegram\"")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  }")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "}")])
							])])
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
						createVNode("div", {
							class: "alta-code is-output fold-m",
							"data-lines": "14"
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
									createVNode("span", { class: "line" }, [createVNode("span", null, "FAIL morning-brief (chart)")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "     error: agents[0].channel.kind: Something the chart names reaches the network (a part, a repair, a model, a channel, a skill download) and no service covers its phase and hosts. [external.undeclared]")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "       detail: agents[0].channel.kind: the agent talks on telegram: declare a service in phase run with api.telegram.org in external.services (external.undeclared)")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "       fix: Add a service to external.services with the phase and the hosts the message lists (and the same when, if it depends on a value).")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "       docs: https://docs.altasystem.ai/reference/errors#external-undeclared")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "     error: locality: The chart says it is more local than what it names allows: an executor, a sign-in, a model or a channel reaches the network. [chart.locality-floor]")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "       detail: locality: local-first is more local than what the chart names allows (cloud): agents[0].channel.kind: the agent talks on telegram (chart.locality-floor)")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "       fix: Say the level the message names, or remove what reaches the network (the message lists each field).")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "       docs: https://docs.altasystem.ai/reference/errors#chart-locality-floor")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "       fix: Replace them with the commit git prints and the digest alta package prints.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "1 checked, 2 errors, 1 warning")])
								])])
							]),
							createVNode("button", {
								class: "alta-code-unfold",
								type: "button",
								"aria-expanded": "false",
								onclick: "this.parentElement.classList.remove('fold-d','fold-m');this.setAttribute('aria-expanded','true')"
							}, [createVNode("span", { class: "en" }, "Show all 14 lines"), createVNode("span", { class: "fr" }, "Afficher les 14 lignes")])
						]),
						createVNode("p", null, [
							createTextVNode("Two errors. The first one names the phase ("),
							createVNode("code", null, "run"),
							createTextVNode(") and the host ("),
							createVNode("code", null, "api.telegram.org"),
							createTextVNode(") to declare ("),
							createVNode(_component_ErrorRef, { id: "external.undeclared" }),
							createTextVNode("); the second one names the level the chart now has, "),
							createVNode("code", null, "cloud"),
							createTextVNode(".")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Declare the service",
					id: "declare"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("Add the service to "),
							createVNode("code", null, "external.services"),
							createTextVNode(". Write the purpose for the owner, in both languages; say an account is needed, and what leaves the machine. Set "),
							createVNode("code", null, "\"locality\": \"cloud\""),
							createTextVNode(": the chart does not work without it.")
						]),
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
									createVNode("span", { style: { "color": "#79B8FF" } }, "  \"id\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"telegram\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "  \"name\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Telegram\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"purpose\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "    \"en\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"The agent writes on Telegram.\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "    \"fr\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"L'agent écrit sur Telegram.\"")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  },")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"hosts\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "    \"api.telegram.org\"")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  ],")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"phase\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "    \"run\"")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  ],")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "  \"account\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"free\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"data\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "    \"messages\"")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  ]")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "}")])
							])])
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
						createVNode("div", {
							class: "alta-code is-output",
							"data-lines": "6"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "Output")]), createVNode("div", {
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
								createVNode("span", { class: "line" }, [createVNode("span", null, "ok   morning-brief (chart)")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "       fix: Replace them with the commit git prints and the digest alta package prints.")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "1 checked, 0 errors, 1 warning")])
							])])
						])]),
						createVNode("p", null, [
							createTextVNode("The first line starts with "),
							createVNode("code", null, "ok"),
							createTextVNode(". The remaining warning is the placeholder source, filled when you "),
							createVNode("a", { href: "/marketplace/publish" }, "publish"),
							createTextVNode(".")
						]),
						createVNode("p", null, [
							createTextVNode("This is the "),
							createVNode("strong", null, "pinned"),
							createTextVNode(" form: every owner needs Telegram. Keep it for a service your chart cannot do without (a weather service, your own API).")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Or let the owner choose",
					id: "need"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("A channel is a need like a mind. Remove the service, put "),
							createVNode("code", null, "\"locality\""),
							createTextVNode(" back to "),
							createVNode("code", null, "\"local-first\""),
							createTextVNode(", add a channel need, and point the agent at it:")
						]),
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
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"needs\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"mind\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {},")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"channel\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {}")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  },")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "  \"channel\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"need:channel\"")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "}")])
							])])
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
						createVNode("div", {
							class: "alta-code is-output",
							"data-lines": "6"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "Output")]), createVNode("div", {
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
								createVNode("span", { class: "line" }, [createVNode("span", null, "ok   morning-brief (chart)")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "       fix: Replace them with the commit git prints and the digest alta package prints.")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "1 checked, 0 errors, 1 warning")])
							])])
						])]),
						createVNode("p", null, "Nothing to declare: the owner's channel is Telegram, WhatsApp, Slack, Discord or the local inbox, and the service, the sign-ins and the repairs come with it.")
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Read what the owner sees",
					id: "consent"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("The first step of the install is the consent step. It says which provider each need is bound to, then the risk and the services. "),
							createVNode("code", null, "alta template"),
							createTextVNode(" prints the same plan, with nothing installed:")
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
							class: "alta-code is-output fold-m",
							"data-lines": "35"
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
									createVNode("span", { class: "line" }, [createVNode("span", null, "morning-brief 0.1.0 (agent) on local: installable")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "runtime: Morning Brief will run on OpenClaw (openclaw)")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  requires: agent.persistent, agent.files, channel, permissions.tools")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  result: ok")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "needs:")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  Thinking with the Claude subscription, a strong model · change")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  Messages sent on Telegram · change")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "risk:")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  Risk: medium. The reasons are below.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - It installs programs on this machine.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - It needs a sign-in (Claude, Telegram).")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - An agent writes on a messaging channel (Telegram).")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - An agent may reach the network where it chooses (channel.send).")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - It talks to online services while it runs (Claude, Telegram).")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "network:")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  Needs online services to work.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - Claude: It thinks with the Claude subscription: what it is asked goes to Claude. A paid account is needed. What leaves this machine: what it is asked.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - Telegram: It sends its messages on Telegram. An account is needed. What leaves this machine: messages.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "requires:")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  alta-os")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "sign-ins:")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  need-claude          signin.cli")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  need-telegram        channel.connect  (asks: token)")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  need-telegram-pair   channel.pair-approve  (asks: code)")]),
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
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - Reconnect Telegram: a person must act.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - Pair Telegram again: a person must act.")])
								])])
							]),
							createVNode("button", {
								class: "alta-code-unfold",
								type: "button",
								"aria-expanded": "false",
								onclick: "this.parentElement.classList.remove('fold-d','fold-m');this.setAttribute('aria-expanded','true')"
							}, [createVNode("span", { class: "en" }, "Show all 35 lines"), createVNode("span", { class: "fr" }, "Afficher les 35 lignes")])
						]),
						createVNode("p", null, [
							createTextVNode("Under "),
							createVNode("code", null, "needs"),
							createTextVNode(", each line is a need with its provider. With nothing chosen yet, the engine proposes the first provider of each kind, with \"change\". An owner who chose \"100% local\":")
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief"),
								createVNode("span", { style: { "color": "#79B8FF" } }, " --local-only")
							])])])
						])]),
						createVNode("div", {
							class: "alta-code is-output fold-m",
							"data-lines": "21"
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
									createVNode("span", { class: "line" }, [createVNode("span", null, "morning-brief 0.1.0 (agent) on local: installable")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "runtime: Morning Brief will run on OpenClaw (openclaw)")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  requires: agent.persistent, agent.files, channel, permissions.tools, mind.local")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  result: ok")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "needs:")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  Thinking with a model on this machine")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  Messages sent to the local inbox")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "risk:")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  Risk: medium. The reasons are below.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - It installs programs on this machine.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - An agent may reach the network where it chooses (channel.send).")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "network:")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  Works with the network off. Some extras use online services.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "requires:")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  alta-os")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "parts:")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  bind-need-mind       runtime.bind {\"kind\":\"mind\",\"provider\":\"local\"}   no undo")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  agent                agent.create {\"agent\":\"morning-brief\",\"chart\":\"morning-brief\"}   undo: agent.archive")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "proofs:")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  model")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  agent morning-brief")])
								])])
							]),
							createVNode("button", {
								class: "alta-code-unfold",
								type: "button",
								"aria-expanded": "false",
								onclick: "this.parentElement.classList.remove('fold-d','fold-m');this.setAttribute('aria-expanded','true')"
							}, [createVNode("span", { class: "en" }, "Show all 21 lines"), createVNode("span", { class: "fr" }, "Afficher les 21 lignes")])
						]),
						createVNode("p", null, [
							createTextVNode("Claude and Telegram are gone, and so are their sign-ins: the same chart, bound to a model on the machine and the local inbox. "),
							createVNode("code", null, "--bind mind=local,channel=inbox"),
							createTextVNode(" picks them one by one.")
						])
					]),
					_: 1
				})
			];
		}),
		_: 1
	}, _parent));
	_push(`<h2 id="which-level-to-declare" tabindex="-1">Which level to declare <a class="header-anchor" href="#which-level-to-declare" aria-label="Permalink to “Which level to declare”">​</a></h2><ul><li>Everything works offline, nothing at run time reaches the network: <code>local</code>.</li><li>The chart works offline and some extras are online: <code>local-first</code>, and mark each of those services <code>&quot;required&quot;: false</code>. A need whose providers include a local one stays here.</li><li>It needs a service to do its job: <code>cloud</code>.</li><li>A download at install time only (a model, a package): <code>&quot;phase&quot;: [&quot;install&quot;]</code>, which does not change the level.</li></ul><p>The store lists a chart with needs at the worst case of its providers, and says &quot;can run 100% local&quot; when every need has a local provider.</p><h2 id="pitfalls" tabindex="-1">Pitfalls <a class="header-anchor" href="#pitfalls" aria-label="Permalink to “Pitfalls”">​</a></h2><table tabindex="0"><thead><tr><th>Do</th><th>Avoid</th></tr></thead><tbody><tr><td>A need for a mind or a channel: <code>&quot;needs&quot;: { &quot;mind&quot;: {} }</code></td><td>A value that asks &quot;Claude or local?&quot;, or Claude written in <code>external</code></td></tr><tr><td>One service per company or product, with every host it reaches</td><td>One service per host</td></tr><tr><td>A purpose that says what leaves the machine, and addresses nobody: &quot;The town of the forecast goes to the weather service.&quot;</td><td>A purpose that sells (&quot;powered by the best AI&quot;), or that says &quot;you&quot;: `);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.texts-address" }, null, _parent));
	_push(`</td></tr><tr><td>An account in <code>account</code>, and the credential in a sign-in</td><td>A key, a token or a password anywhere in the chart</td></tr></tbody></table>`);
	_push(ssrRenderComponent(_component_NextSteps, { items: [
		{
			title: "Needs",
			text: "A mind, a channel: what the owner binds.",
			link: "/charts/concepts/needs",
			kind: "concept"
		},
		{
			title: "Locality and online services",
			text: "The levels, the floor, and what is not checked.",
			link: "/charts/concepts/locality",
			kind: "concept"
		},
		{
			title: "Errors of alta lint",
			text: "external.undeclared, chart.locality-floor and the others.",
			link: "/reference/errors#external-undeclared",
			kind: "reference"
		}
	] }, null, _parent));
	_push(`</div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("charts/guides/declare-services.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var declare_services_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, declare_services_default as default };
