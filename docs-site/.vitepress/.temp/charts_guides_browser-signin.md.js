import { createTextVNode, createVNode, resolveComponent, useSSRContext, withCtx } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/charts/guides/browser-signin.md
var __pageData = JSON.parse("{\"title\":\"Sign an agent in to a site\",\"description\":\"Declare a browser need with its sites, check it with alta lint, and read the sign-in steps the owner gets for each site.\",\"frontmatter\":{\"title\":\"Sign an agent in to a site\",\"type\":\"guide\",\"description\":\"Declare a browser need with its sites, check it with alta lint, and read the sign-in steps the owner gets for each site.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/charts/guides/browser-signin.md\"}]]},\"headers\":[],\"relativePath\":\"charts/guides/browser-signin.md\",\"filePath\":\"charts/guides/browser-signin.md\"}");
var _sfc_main = { name: "charts/guides/browser-signin.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_Prereqs = resolveComponent("Prereqs");
	const _component_Steps = resolveComponent("Steps");
	const _component_Step = resolveComponent("Step");
	const _component_ErrorRef = resolveComponent("ErrorRef");
	const _component_Callout = resolveComponent("Callout");
	const _component_NextSteps = resolveComponent("NextSteps");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="sign-an-agent-in-to-a-site" tabindex="-1">Sign an agent in to a site <a class="header-anchor" href="#sign-an-agent-in-to-a-site" aria-label="Permalink to “Sign an agent in to a site”">​</a></h1><p>By the end of this page, the <code>morning-brief</code> chart asks for a browser signed in to two sites, <code>alta lint</code> accepts it, and you have read the sign-in steps its owner gets.</p><p>Some work happens on a website with no API: a webmail, a tablet&#39;s cloud, a supplier&#39;s portal. An agent can do it in a browser signed in to that site. You name the sites. The engine picks a browser that fits the owner&#39;s machine, and the owner signs in to each site once, in the real site: the chart never holds a password.</p>`);
	_push(ssrRenderComponent(_component_Prereqs, { time: "5 minutes" }, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<ul${_scopeId}><li${_scopeId}>The <code${_scopeId}>morning-brief</code> chart of the <a href="/start/quickstart"${_scopeId}>Quickstart</a>, or any agent chart made with <code${_scopeId}>alta chart new --kind agent</code>.</li><li${_scopeId}><a href="/charts/concepts/needs"${_scopeId}>Needs</a>: a browser is a need, like a mind.</li></ul>`);
			else return [createVNode("ul", null, [createVNode("li", null, [
				createTextVNode("The "),
				createVNode("code", null, "morning-brief"),
				createTextVNode(" chart of the "),
				createVNode("a", { href: "/start/quickstart" }, "Quickstart"),
				createTextVNode(", or any agent chart made with "),
				createVNode("code", null, "alta chart new --kind agent"),
				createTextVNode(".")
			]), createVNode("li", null, [createVNode("a", { href: "/charts/concepts/needs" }, "Needs"), createTextVNode(": a browser is a need, like a mind.")])])];
		}),
		_: 1
	}, _parent));
	_push(ssrRenderComponent(_component_Steps, null, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) {
				_push(ssrRenderComponent(_component_Step, {
					title: "Ask for a browser",
					id: "need"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`<p${_scopeId}>Add a browser need to <code${_scopeId}>needs</code>, with nothing in it yet:</p><div class="alta-code is-file" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>morning-brief/chart.json: needs.browser</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>&quot;browser&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {}</span></span></code></pre></div></div><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> lint</span><span style="color:#9ECBFF;"${_scopeId}> morning-brief</span></span></code></pre></div></div><div class="alta-code is-output" data-lines="9"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>ok   morning-brief (chart)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])</span></span>
<span class="line"${_scopeId}><span${_scopeId}>     warning: needs.browser.sites: A browser need&#39;s sites are not host names (a wildcard, a scheme, a path, an address), are more than 8, repeat one, or sites is on a need that is not a browser; a warning when a browser need lists no site. [chart.need-sites]</span></span>
<span class="line"${_scopeId}><span${_scopeId}>       fix: Write &quot;sites&quot;: [&quot;mail.google.com&quot;]: the host names where the agent must be signed in, one per site, in lower case.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>       docs: https://docs.altasystem.ai/reference/errors#chart-need-sites</span></span>
<span class="line"${_scopeId}><span${_scopeId}>     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]</span></span>
<span class="line"${_scopeId}><span${_scopeId}>       fix: Replace them with the commit git prints and the digest alta package prints.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder</span></span>
<span class="line"${_scopeId}><span${_scopeId}>1 checked, 0 errors, 2 warnings</span></span></code></pre></div></div><p${_scopeId}>The first line starts with <code${_scopeId}>ok</code>: the chart is valid. Lint adds a warning (`);
							_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.need-sites" }, null, _parent, _scopeId));
							_push(`): a browser signed in nowhere rarely helps, and the consent step could not say where it goes.</p>`);
						} else return [
							createVNode("p", null, [
								createTextVNode("Add a browser need to "),
								createVNode("code", null, "needs"),
								createTextVNode(", with nothing in it yet:")
							]),
							createVNode("div", {
								class: "alta-code is-file",
								"data-lines": "1"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "morning-brief/chart.json: needs.browser")]), createVNode("div", {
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
								}, [createVNode("code", null, [createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "\"browser\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {}")])])])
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
							createVNode("div", {
								class: "alta-code is-output",
								"data-lines": "9"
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
									createVNode("span", { class: "line" }, [createVNode("span", null, "     warning: needs.browser.sites: A browser need's sites are not host names (a wildcard, a scheme, a path, an address), are more than 8, repeat one, or sites is on a need that is not a browser; a warning when a browser need lists no site. [chart.need-sites]")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "       fix: Write \"sites\": [\"mail.google.com\"]: the host names where the agent must be signed in, one per site, in lower case.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "       docs: https://docs.altasystem.ai/reference/errors#chart-need-sites")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "       fix: Replace them with the commit git prints and the digest alta package prints.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "1 checked, 0 errors, 2 warnings")])
								])])
							])]),
							createVNode("p", null, [
								createTextVNode("The first line starts with "),
								createVNode("code", null, "ok"),
								createTextVNode(": the chart is valid. Lint adds a warning ("),
								createVNode(_component_ErrorRef, { id: "chart.need-sites" }),
								createTextVNode("): a browser signed in nowhere rarely helps, and the consent step could not say where it goes.")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Name the sites",
					id: "sites"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`<p${_scopeId}><code${_scopeId}>sites</code> lists where the agent must be signed in. Sites are online, so set the chart&#39;s level first: in <code${_scopeId}>chart.json</code>, change <code${_scopeId}>&quot;locality&quot;</code> from <code${_scopeId}>&quot;local-first&quot;</code> to <code${_scopeId}>&quot;cloud&quot;</code>. The browser still runs on the owner&#39;s machine. With <code${_scopeId}>local-first</code> left in place, lint adds `);
							_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.locality-floor" }, null, _parent, _scopeId));
							_push(` to the two results below.</p><p${_scopeId}>A site is a host name: no <code${_scopeId}>https://</code>, no path. Write an address instead and lint refuses it:</p><div class="alta-code is-file" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>morning-brief/chart.json: needs.browser</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>&quot;browser&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;sites&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span><span style="color:#9ECBFF;"${_scopeId}>&quot;https://mail.google.com/mail&quot;</span><span style="color:#E1E4E8;"${_scopeId}>] }</span></span></code></pre></div></div><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> lint</span><span style="color:#9ECBFF;"${_scopeId}> morning-brief</span></span></code></pre></div></div><div class="alta-code is-output" data-lines="9"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>FAIL morning-brief (chart)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])</span></span>
<span class="line"${_scopeId}><span${_scopeId}>     error: needs.browser.sites: A browser need&#39;s sites are not host names (a wildcard, a scheme, a path, an address), are more than 8, repeat one, or sites is on a need that is not a browser; a warning when a browser need lists no site. [chart.need-sites]</span></span>
<span class="line"${_scopeId}><span${_scopeId}>       fix: Write &quot;sites&quot;: [&quot;mail.google.com&quot;]: the host names where the agent must be signed in, one per site, in lower case.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>       docs: https://docs.altasystem.ai/reference/errors#chart-need-sites</span></span>
<span class="line"${_scopeId}><span${_scopeId}>     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]</span></span>
<span class="line"${_scopeId}><span${_scopeId}>       fix: Replace them with the commit git prints and the digest alta package prints.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder</span></span>
<span class="line"${_scopeId}><span${_scopeId}>1 checked, 1 error, 1 warning</span></span></code></pre></div></div><p${_scopeId}>The first line starts with <code${_scopeId}>FAIL</code> and the exit code is 1: the same rule is now an error. Write the host names, in lower case, 1 to 8 of them. The two fields then read:</p><div class="alta-code is-file" data-lines="12"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>morning-brief/chart.json: locality, needs</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>{</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;locality&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;cloud&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;needs&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;mind&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {},</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;browser&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;sites&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>        &quot;mail.google.com&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>        &quot;my.remarkable.com&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      ]</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>}</span></span></code></pre></div></div><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> lint</span><span style="color:#9ECBFF;"${_scopeId}> morning-brief</span></span></code></pre></div></div><div class="alta-code is-output" data-lines="6"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>ok   morning-brief (chart)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])</span></span>
<span class="line"${_scopeId}><span${_scopeId}>     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]</span></span>
<span class="line"${_scopeId}><span${_scopeId}>       fix: Replace them with the commit git prints and the digest alta package prints.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder</span></span>
<span class="line"${_scopeId}><span${_scopeId}>1 checked, 0 errors, 1 warning</span></span></code></pre></div></div><p${_scopeId}>The last line counts <code${_scopeId}>0 errors</code>. The remaining warning is the placeholder source, filled when you <a href="/marketplace/publish"${_scopeId}>publish</a>.</p>`);
						} else return [
							createVNode("p", null, [
								createVNode("code", null, "sites"),
								createTextVNode(" lists where the agent must be signed in. Sites are online, so set the chart's level first: in "),
								createVNode("code", null, "chart.json"),
								createTextVNode(", change "),
								createVNode("code", null, "\"locality\""),
								createTextVNode(" from "),
								createVNode("code", null, "\"local-first\""),
								createTextVNode(" to "),
								createVNode("code", null, "\"cloud\""),
								createTextVNode(". The browser still runs on the owner's machine. With "),
								createVNode("code", null, "local-first"),
								createTextVNode(" left in place, lint adds "),
								createVNode(_component_ErrorRef, { id: "chart.locality-floor" }),
								createTextVNode(" to the two results below.")
							]),
							createVNode("p", null, [
								createTextVNode("A site is a host name: no "),
								createVNode("code", null, "https://"),
								createTextVNode(", no path. Write an address instead and lint refuses it:")
							]),
							createVNode("div", {
								class: "alta-code is-file",
								"data-lines": "1"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "morning-brief/chart.json: needs.browser")]), createVNode("div", {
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"browser\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"sites\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"https://mail.google.com/mail\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, "] }")
								])])])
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
							createVNode("div", {
								class: "alta-code is-output",
								"data-lines": "9"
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
									createVNode("span", { class: "line" }, [createVNode("span", null, "     error: needs.browser.sites: A browser need's sites are not host names (a wildcard, a scheme, a path, an address), are more than 8, repeat one, or sites is on a need that is not a browser; a warning when a browser need lists no site. [chart.need-sites]")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "       fix: Write \"sites\": [\"mail.google.com\"]: the host names where the agent must be signed in, one per site, in lower case.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "       docs: https://docs.altasystem.ai/reference/errors#chart-need-sites")]),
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
								createTextVNode("The first line starts with "),
								createVNode("code", null, "FAIL"),
								createTextVNode(" and the exit code is 1: the same rule is now an error. Write the host names, in lower case, 1 to 8 of them. The two fields then read:")
							]),
							createVNode("div", {
								class: "alta-code is-file",
								"data-lines": "12"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "morning-brief/chart.json: locality, needs")]), createVNode("div", {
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
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"locality\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"cloud\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"needs\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"mind\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {},")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"browser\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "      \"sites\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "        \"mail.google.com\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ",")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "        \"my.remarkable.com\"")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      ]")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    }")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  }")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "}")])
								])])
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
								createTextVNode("The last line counts "),
								createVNode("code", null, "0 errors"),
								createTextVNode(". The remaining warning is the placeholder source, filled when you "),
								createVNode("a", { href: "/marketplace/publish" }, "publish"),
								createTextVNode(".")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Read what the owner gets",
					id: "owner"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`<p${_scopeId}><code${_scopeId}>alta template</code> prints the plan the owner reads before installing. It writes nothing. On a Mac, the agent gets a Chrome profile of its own, apart from the owner&#39;s: no popup, and the owner&#39;s own browsing stays out of reach. Each site is one sign-in step, done by the owner:</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> template</span><span style="color:#9ECBFF;"${_scopeId}> morning-brief</span></span></code></pre></div></div><div class="alta-code is-file" data-lines="12"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output: needs, network, sign-ins</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>needs:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  Thinking with the Claude subscription, a strong model · change</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  Browsing with a dedicated browser, signed in to mail.google.com and my.remarkable.com</span></span>
<span class="line"${_scopeId}><span${_scopeId}>network:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  Needs online services to work.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - Claude: It thinks with the Claude subscription: what it is asked goes to Claude. A paid account is needed. What leaves this machine: what it is asked.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - mail.google.com: The agent signs in to mail.google.com in its browser and uses it for the owner. An account is needed. What leaves this machine: what the agent does on the site, in the owner&#39;s name.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - my.remarkable.com: The agent signs in to my.remarkable.com in its browser and uses it for the owner. An account is needed. What leaves this machine: what the agent does on the site, in the owner&#39;s name.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>sign-ins:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  need-claude          signin.cli</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  need-browser-site-1  browser.signin</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  need-browser-site-2  browser.signin</span></span></code></pre></div></div><p${_scopeId}>Three sections of the plan are shown here. Under <code${_scopeId}>needs</code>, the browser line names both sites. Under <code${_scopeId}>network</code>, each site is an online service, with what leaves the machine. Under <code${_scopeId}>sign-ins</code>, <code${_scopeId}>need-browser-site-1</code> and <code${_scopeId}>need-browser-site-2</code> are the two steps the owner does. Each runs <code${_scopeId}>browser.signin</code>: a window of the agent&#39;s browser opens on the site, the owner signs in and quits the window, and the engine then reads, without any cookie&#39;s value, that the profile keeps a session for the site and until when. System › Sources lists each site with its state and a button to sign in again.</p><p${_scopeId}>On a hosted machine, the agent&#39;s browser is the one of the owner&#39;s server, and the plan says so:</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> template</span><span style="color:#9ECBFF;"${_scopeId}> morning-brief</span><span style="color:#79B8FF;"${_scopeId}> --host</span><span style="color:#9ECBFF;"${_scopeId}> hosted-paid</span></span></code></pre></div></div><div class="alta-code is-file" data-lines="7"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output: needs, sign-ins</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>needs:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  Thinking with the Claude subscription, a strong model · change</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  Browsing with a dedicated browser on the server, signed in to mail.google.com and my.remarkable.com</span></span>
<span class="line"${_scopeId}><span${_scopeId}>sign-ins:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  need-claude          signin.cli</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  need-browser-site-1  by you: Sign in to mail.google.com in the agent&#39;s browser, shown live in a window of the app (typed straight into the real site; nothing is recorded or kept)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  need-browser-site-2  by you: Sign in to my.remarkable.com in the agent&#39;s browser, shown live in a window of the app (typed straight into the real site; nothing is recorded or kept)</span></span></code></pre></div></div>`);
							_push(ssrRenderComponent(_component_Callout, { type: "soon" }, {
								default: withCtx((_, _push, _parent, _scopeId) => {
									if (_push) _push(`<p${_scopeId}>The live view named in these sign-in steps is designed, not built yet. <code${_scopeId}>--host hosted-paid</code> already prints the plan of a hosted machine, so a chart can be checked against it today.</p>`);
									else return [createVNode("p", null, [
										createTextVNode("The live view named in these sign-in steps is designed, not built yet. "),
										createVNode("code", null, "--host hosted-paid"),
										createTextVNode(" already prints the plan of a hosted machine, so a chart can be checked against it today.")
									])];
								}),
								_: 1
							}, _parent, _scopeId));
							_push(`<p${_scopeId}>On either machine, the owner types their password into the real site. On a hosted machine, the engine cannot see the session yet, so a site&#39;s step is done when the owner says so.</p>`);
						} else return [
							createVNode("p", null, [createVNode("code", null, "alta template"), createTextVNode(" prints the plan the owner reads before installing. It writes nothing. On a Mac, the agent gets a Chrome profile of its own, apart from the owner's: no popup, and the owner's own browsing stays out of reach. Each site is one sign-in step, done by the owner:")]),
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
								"data-lines": "12"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "Output: needs, network, sign-ins")]), createVNode("div", {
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
									createVNode("span", { class: "line" }, [createVNode("span", null, "needs:")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  Thinking with the Claude subscription, a strong model · change")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  Browsing with a dedicated browser, signed in to mail.google.com and my.remarkable.com")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "network:")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  Needs online services to work.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - Claude: It thinks with the Claude subscription: what it is asked goes to Claude. A paid account is needed. What leaves this machine: what it is asked.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - mail.google.com: The agent signs in to mail.google.com in its browser and uses it for the owner. An account is needed. What leaves this machine: what the agent does on the site, in the owner's name.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - my.remarkable.com: The agent signs in to my.remarkable.com in its browser and uses it for the owner. An account is needed. What leaves this machine: what the agent does on the site, in the owner's name.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "sign-ins:")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  need-claude          signin.cli")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  need-browser-site-1  browser.signin")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  need-browser-site-2  browser.signin")])
								])])
							])]),
							createVNode("p", null, [
								createTextVNode("Three sections of the plan are shown here. Under "),
								createVNode("code", null, "needs"),
								createTextVNode(", the browser line names both sites. Under "),
								createVNode("code", null, "network"),
								createTextVNode(", each site is an online service, with what leaves the machine. Under "),
								createVNode("code", null, "sign-ins"),
								createTextVNode(", "),
								createVNode("code", null, "need-browser-site-1"),
								createTextVNode(" and "),
								createVNode("code", null, "need-browser-site-2"),
								createTextVNode(" are the two steps the owner does. Each runs "),
								createVNode("code", null, "browser.signin"),
								createTextVNode(": a window of the agent's browser opens on the site, the owner signs in and quits the window, and the engine then reads, without any cookie's value, that the profile keeps a session for the site and until when. System › Sources lists each site with its state and a button to sign in again.")
							]),
							createVNode("p", null, "On a hosted machine, the agent's browser is the one of the owner's server, and the plan says so:"),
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
									createVNode("span", { style: { "color": "#79B8FF" } }, " --host"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " hosted-paid")
								])])])
							])]),
							createVNode("div", {
								class: "alta-code is-file",
								"data-lines": "7"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "Output: needs, sign-ins")]), createVNode("div", {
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
									createVNode("span", { class: "line" }, [createVNode("span", null, "needs:")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  Thinking with the Claude subscription, a strong model · change")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  Browsing with a dedicated browser on the server, signed in to mail.google.com and my.remarkable.com")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "sign-ins:")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  need-claude          signin.cli")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  need-browser-site-1  by you: Sign in to mail.google.com in the agent's browser, shown live in a window of the app (typed straight into the real site; nothing is recorded or kept)")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  need-browser-site-2  by you: Sign in to my.remarkable.com in the agent's browser, shown live in a window of the app (typed straight into the real site; nothing is recorded or kept)")])
								])])
							])]),
							createVNode(_component_Callout, { type: "soon" }, {
								default: withCtx(() => [createVNode("p", null, [
									createTextVNode("The live view named in these sign-in steps is designed, not built yet. "),
									createVNode("code", null, "--host hosted-paid"),
									createTextVNode(" already prints the plan of a hosted machine, so a chart can be checked against it today.")
								])]),
								_: 1
							}),
							createVNode("p", null, "On either machine, the owner types their password into the real site. On a hosted machine, the engine cannot see the session yet, so a site's step is done when the owner says so.")
						];
					}),
					_: 1
				}, _parent, _scopeId));
			} else return [
				createVNode(_component_Step, {
					title: "Ask for a browser",
					id: "need"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("Add a browser need to "),
							createVNode("code", null, "needs"),
							createTextVNode(", with nothing in it yet:")
						]),
						createVNode("div", {
							class: "alta-code is-file",
							"data-lines": "1"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "morning-brief/chart.json: needs.browser")]), createVNode("div", {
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
							}, [createVNode("code", null, [createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "\"browser\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {}")])])])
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
						createVNode("div", {
							class: "alta-code is-output",
							"data-lines": "9"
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
								createVNode("span", { class: "line" }, [createVNode("span", null, "     warning: needs.browser.sites: A browser need's sites are not host names (a wildcard, a scheme, a path, an address), are more than 8, repeat one, or sites is on a need that is not a browser; a warning when a browser need lists no site. [chart.need-sites]")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "       fix: Write \"sites\": [\"mail.google.com\"]: the host names where the agent must be signed in, one per site, in lower case.")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "       docs: https://docs.altasystem.ai/reference/errors#chart-need-sites")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "       fix: Replace them with the commit git prints and the digest alta package prints.")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "1 checked, 0 errors, 2 warnings")])
							])])
						])]),
						createVNode("p", null, [
							createTextVNode("The first line starts with "),
							createVNode("code", null, "ok"),
							createTextVNode(": the chart is valid. Lint adds a warning ("),
							createVNode(_component_ErrorRef, { id: "chart.need-sites" }),
							createTextVNode("): a browser signed in nowhere rarely helps, and the consent step could not say where it goes.")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Name the sites",
					id: "sites"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createVNode("code", null, "sites"),
							createTextVNode(" lists where the agent must be signed in. Sites are online, so set the chart's level first: in "),
							createVNode("code", null, "chart.json"),
							createTextVNode(", change "),
							createVNode("code", null, "\"locality\""),
							createTextVNode(" from "),
							createVNode("code", null, "\"local-first\""),
							createTextVNode(" to "),
							createVNode("code", null, "\"cloud\""),
							createTextVNode(". The browser still runs on the owner's machine. With "),
							createVNode("code", null, "local-first"),
							createTextVNode(" left in place, lint adds "),
							createVNode(_component_ErrorRef, { id: "chart.locality-floor" }),
							createTextVNode(" to the two results below.")
						]),
						createVNode("p", null, [
							createTextVNode("A site is a host name: no "),
							createVNode("code", null, "https://"),
							createTextVNode(", no path. Write an address instead and lint refuses it:")
						]),
						createVNode("div", {
							class: "alta-code is-file",
							"data-lines": "1"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "morning-brief/chart.json: needs.browser")]), createVNode("div", {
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"browser\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
								createVNode("span", { style: { "color": "#79B8FF" } }, "\"sites\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"https://mail.google.com/mail\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, "] }")
							])])])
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
						createVNode("div", {
							class: "alta-code is-output",
							"data-lines": "9"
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
								createVNode("span", { class: "line" }, [createVNode("span", null, "     error: needs.browser.sites: A browser need's sites are not host names (a wildcard, a scheme, a path, an address), are more than 8, repeat one, or sites is on a need that is not a browser; a warning when a browser need lists no site. [chart.need-sites]")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "       fix: Write \"sites\": [\"mail.google.com\"]: the host names where the agent must be signed in, one per site, in lower case.")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "       docs: https://docs.altasystem.ai/reference/errors#chart-need-sites")]),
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
							createTextVNode("The first line starts with "),
							createVNode("code", null, "FAIL"),
							createTextVNode(" and the exit code is 1: the same rule is now an error. Write the host names, in lower case, 1 to 8 of them. The two fields then read:")
						]),
						createVNode("div", {
							class: "alta-code is-file",
							"data-lines": "12"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "morning-brief/chart.json: locality, needs")]), createVNode("div", {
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
									createVNode("span", { style: { "color": "#79B8FF" } }, "  \"locality\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"cloud\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"needs\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"mind\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {},")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"browser\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "      \"sites\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "        \"mail.google.com\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ",")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "        \"my.remarkable.com\"")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      ]")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    }")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  }")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "}")])
							])])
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
							createTextVNode("The last line counts "),
							createVNode("code", null, "0 errors"),
							createTextVNode(". The remaining warning is the placeholder source, filled when you "),
							createVNode("a", { href: "/marketplace/publish" }, "publish"),
							createTextVNode(".")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Read what the owner gets",
					id: "owner"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [createVNode("code", null, "alta template"), createTextVNode(" prints the plan the owner reads before installing. It writes nothing. On a Mac, the agent gets a Chrome profile of its own, apart from the owner's: no popup, and the owner's own browsing stays out of reach. Each site is one sign-in step, done by the owner:")]),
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
							"data-lines": "12"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "Output: needs, network, sign-ins")]), createVNode("div", {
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
								createVNode("span", { class: "line" }, [createVNode("span", null, "needs:")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "  Thinking with the Claude subscription, a strong model · change")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "  Browsing with a dedicated browser, signed in to mail.google.com and my.remarkable.com")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "network:")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "  Needs online services to work.")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "  - Claude: It thinks with the Claude subscription: what it is asked goes to Claude. A paid account is needed. What leaves this machine: what it is asked.")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "  - mail.google.com: The agent signs in to mail.google.com in its browser and uses it for the owner. An account is needed. What leaves this machine: what the agent does on the site, in the owner's name.")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "  - my.remarkable.com: The agent signs in to my.remarkable.com in its browser and uses it for the owner. An account is needed. What leaves this machine: what the agent does on the site, in the owner's name.")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "sign-ins:")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "  need-claude          signin.cli")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "  need-browser-site-1  browser.signin")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "  need-browser-site-2  browser.signin")])
							])])
						])]),
						createVNode("p", null, [
							createTextVNode("Three sections of the plan are shown here. Under "),
							createVNode("code", null, "needs"),
							createTextVNode(", the browser line names both sites. Under "),
							createVNode("code", null, "network"),
							createTextVNode(", each site is an online service, with what leaves the machine. Under "),
							createVNode("code", null, "sign-ins"),
							createTextVNode(", "),
							createVNode("code", null, "need-browser-site-1"),
							createTextVNode(" and "),
							createVNode("code", null, "need-browser-site-2"),
							createTextVNode(" are the two steps the owner does. Each runs "),
							createVNode("code", null, "browser.signin"),
							createTextVNode(": a window of the agent's browser opens on the site, the owner signs in and quits the window, and the engine then reads, without any cookie's value, that the profile keeps a session for the site and until when. System › Sources lists each site with its state and a button to sign in again.")
						]),
						createVNode("p", null, "On a hosted machine, the agent's browser is the one of the owner's server, and the plan says so:"),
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
								createVNode("span", { style: { "color": "#79B8FF" } }, " --host"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " hosted-paid")
							])])])
						])]),
						createVNode("div", {
							class: "alta-code is-file",
							"data-lines": "7"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "Output: needs, sign-ins")]), createVNode("div", {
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
								createVNode("span", { class: "line" }, [createVNode("span", null, "needs:")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "  Thinking with the Claude subscription, a strong model · change")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "  Browsing with a dedicated browser on the server, signed in to mail.google.com and my.remarkable.com")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "sign-ins:")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "  need-claude          signin.cli")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "  need-browser-site-1  by you: Sign in to mail.google.com in the agent's browser, shown live in a window of the app (typed straight into the real site; nothing is recorded or kept)")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "  need-browser-site-2  by you: Sign in to my.remarkable.com in the agent's browser, shown live in a window of the app (typed straight into the real site; nothing is recorded or kept)")])
							])])
						])]),
						createVNode(_component_Callout, { type: "soon" }, {
							default: withCtx(() => [createVNode("p", null, [
								createTextVNode("The live view named in these sign-in steps is designed, not built yet. "),
								createVNode("code", null, "--host hosted-paid"),
								createTextVNode(" already prints the plan of a hosted machine, so a chart can be checked against it today.")
							])]),
							_: 1
						}),
						createVNode("p", null, "On either machine, the owner types their password into the real site. On a hosted machine, the engine cannot see the session yet, so a site's step is done when the owner says so.")
					]),
					_: 1
				})
			];
		}),
		_: 1
	}, _parent));
	_push(`<h2 id="good-to-know" tabindex="-1">Good to know <a class="header-anchor" href="#good-to-know" aria-label="Permalink to “Good to know”">​</a></h2><ul><li>Each site is an online service on the consent step, with what leaves the machine: what the agent does on the site, in the owner&#39;s name. A new version that adds a site goes through the consent step again.</li><li>Write <code>&quot;optional&quot;: true</code> when the chart works without the browser: the chart may then stay <code>local-first</code>. An owner who chose 100% local, or a machine with no browser for the agent (a Linux server), installs the chart without it.</li><li>Features: <code>downloads</code>, <code>uploads</code>, <code>headful</code> (a window on the owner&#39;s screen). A hosted machine has no <code>headful</code>: a chart that requires it cannot be installed there.</li><li>An owner may turn on, for their whole machine, the extension that drives their own Chrome. It is never the default, it reaches every site they are signed in to, and the consent step says so each time.</li><li>A chart names that extension only with <code>&quot;accept&quot;: [&quot;owner-chrome&quot;]</code>: its risk becomes high and, with that provider alone in <code>accept</code>, a machine where the extension is off cannot install the chart.</li></ul>`);
	_push(ssrRenderComponent(_component_NextSteps, { items: [
		{
			title: "Needs",
			text: "A mind, a channel, a browser: what the owner binds.",
			link: "/charts/concepts/needs",
			kind: "concept"
		},
		{
			title: "Declare online services",
			text: "Locality and the services a chart declares.",
			link: "/charts/guides/declare-services",
			kind: "guide"
		},
		{
			title: "Errors of alta lint",
			text: "chart.need-sites and the others.",
			link: "/reference/errors#chart-need-sites",
			kind: "reference"
		}
	] }, null, _parent));
	_push(`</div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("charts/guides/browser-signin.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var browser_signin_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, browser_signin_default as default };
