import { createVNode, resolveComponent, useSSRContext, withCtx } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/troubleshooting.md
var __pageData = JSON.parse("{\"title\":\"Troubleshooting\",\"description\":\"Find your symptom or your error message, and how to fix it: the most common mistakes in a chart, before and after.\",\"frontmatter\":{\"title\":\"Troubleshooting\",\"type\":\"reference\",\"outline\":[2,2],\"description\":\"Find your symptom or your error message, and how to fix it: the most common mistakes in a chart, before and after.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/troubleshooting.md\"}]]},\"headers\":[],\"relativePath\":\"troubleshooting.md\",\"filePath\":\"troubleshooting.md\"}");
var _sfc_main = { name: "troubleshooting.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_ErrorRef = resolveComponent("ErrorRef");
	const _component_BeforeAfter = resolveComponent("BeforeAfter");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="troubleshooting" tabindex="-1">Troubleshooting <a class="header-anchor" href="#troubleshooting" aria-label="Permalink to “Troubleshooting”">​</a></h1><p>Two ways in. <strong>By message</strong>: search the rule printed in brackets, <code>[chart.kind]</code>; every rule has its section on the <a href="/reference/errors">errors page</a>, and the most common ones are below, before and after. <strong>By symptom</strong>: something does not happen and nothing tells you why. A problem with an app&#39;s own files is on that app&#39;s troubleshooting page.</p><h2 id="by-symptom" tabindex="-1">By symptom <a class="header-anchor" href="#by-symptom" aria-label="Permalink to “By symptom”">​</a></h2><h3 id="command-not-found" tabindex="-1"><code>alta: command not found</code> <a class="header-anchor" href="#command-not-found" aria-label="Permalink to “alta: command not found”">​</a></h3><p><code>alta</code> is not on your path. Run the last line of <a href="/start/install">Install the CLI</a> again, or run every command through npm from the repository folder: <code>npm run alta -- lint my-agent</code>.</p><h3 id="skipped" tabindex="-1">My file is not checked <a class="header-anchor" href="#skipped" aria-label="Permalink to “My file is not checked”">​</a></h3><p><code>alta lint</code> checks a chart folder, and a <code>.json</code> file that has a <code>schema</code> field (or a folder an app recognises). A file without it, or with a misspelled one, is skipped:</p><div class="alta-code is-output" data-lines="2"><div class="alta-code-head"><span class="alta-code-label">Output</span></div><div class="language-text" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span>no content file found (a content file is a .json with a \`schema\` field, or a folder an app recognises)</span></span>
<span class="line"><span>0 checked, 0 errors, 0 warnings, 1 skipped (no schema)</span></span></code></pre></div></div><p>Write the schema as <code>alta chart new</code> does, for example <code>&quot;schema&quot;: &quot;alta.chart/0.1&quot;</code>. The <a href="/reference/standards/">standards</a> list every schema name.</p><h3 id="not-installable" tabindex="-1"><code>alta template</code> says the chart is not installable <a class="header-anchor" href="#not-installable" aria-label="Permalink to “alta template says the chart is not installable”">​</a></h3><p><code>alta template</code> plans the install on a machine, read only, and says why a step cannot run there: a system its parts leave out, a runtime that lacks what it asks for, a need no provider of that machine can meet. Try another machine with <code>--host</code> or another runtime with <code>--runtime</code> (<a href="/reference/cli/template">alta template</a>), or change the chart&#39;s <code>support</code> and <code>needs</code>.</p><h3 id="publish-not-git" tabindex="-1"><code>alta publish</code> says the folder is not in a git repository <a class="header-anchor" href="#publish-not-git" aria-label="Permalink to “alta publish says the folder is not in a git repository”">​</a></h3><p><code>alta publish</code> reads the commit, the remote and the files of a git repository; it sends nothing.</p><div class="alta-code is-output" data-lines="3"><div class="alta-code-head"><span class="alta-code-label">Output</span></div><div class="language-text" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span>not ready (dry run: nothing sent)</span></span>
<span class="line"><span>  problem: my-chart is not in a git repository</span></span>
<span class="line"><span>  1. Nothing was sent. Fix the problems above, then run \`alta publish\` again.</span></span></code></pre></div></div><p>Put the folder in a git repository with an https remote, commit, push, and run it again. See <a href="/recipes/pin-commit">Pin a commit and fill source</a>.</p><h2 id="by-message" tabindex="-1">By message: the most common <a class="header-anchor" href="#by-message" aria-label="Permalink to “By message: the most common”">​</a></h2><p>Each case starts from the chart of <code>alta chart new my-agent</code>, breaks one thing, and shows what <code>alta lint my-agent</code> prints. Fix the <strong>before</strong> into the <strong>after</strong> and the check passes (the warning on <code>source</code> stays until you publish).</p><h3 id="file-json" tabindex="-1">A comma too many <a class="header-anchor" href="#file-json" aria-label="Permalink to “A comma too many”">​</a></h3><p>Rule `);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "file.json" }, null, _parent));
	_push(`. The position printed points at the second comma.</p>`);
	_push(ssrRenderComponent(_component_BeforeAfter, null, {
		before: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<div class="alta-code is-file" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>chart.json</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>&quot;version&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;0.1.0&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,,</span></span></code></pre></div></div>`);
			else return [createVNode("div", {
				class: "alta-code is-file",
				"data-lines": "1"
			}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json")]), createVNode("div", {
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
					createVNode("span", { style: { "color": "#9ECBFF" } }, "\"version\""),
					createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
					createVNode("span", { style: { "color": "#9ECBFF" } }, "\"0.1.0\""),
					createVNode("span", { style: { "color": "#E1E4E8" } }, ",,")
				])])])
			])])];
		}),
		after: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<div class="alta-code is-file" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>chart.json</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>&quot;version&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;0.1.0&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span></code></pre></div></div>`);
			else return [createVNode("div", {
				class: "alta-code is-file",
				"data-lines": "1"
			}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json")]), createVNode("div", {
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
					createVNode("span", { style: { "color": "#9ECBFF" } }, "\"version\""),
					createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
					createVNode("span", { style: { "color": "#9ECBFF" } }, "\"0.1.0\""),
					createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
				])])])
			])])];
		}),
		_: 1
	}, _parent));
	_push(`<div class="alta-code is-output" data-lines="6"><div class="alta-code-head"><span class="alta-code-label">Output</span></div><div class="language-text" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span>FAIL my-agent/chart.json</span></span>
<span class="line"><span>     error: The file is not valid JSON. [file.json]</span></span>
<span class="line"><span>       detail: not JSON: Expected double-quoted property name in JSON at position 73 (line 4 column 22)</span></span>
<span class="line"><span>       fix: Look for a missing comma, a trailing comma or an unclosed quote near the position printed.</span></span>
<span class="line"><span>       docs: https://docs.altasystem.ai/reference/errors#file-json</span></span>
<span class="line"><span>1 checked, 1 error, 0 warnings</span></span></code></pre></div></div><h3 id="chart-unknown-key" tabindex="-1">A misspelled field name <a class="header-anchor" href="#chart-unknown-key" aria-label="Permalink to “A misspelled field name”">​</a></h3><p>Rule `);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.unknown-key" }, null, _parent));
	_push(`. A chart has a closed list of fields: a name it does not know is refused, never ignored.</p>`);
	_push(ssrRenderComponent(_component_BeforeAfter, null, {
		before: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<div class="alta-code is-file" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>chart.json</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>&quot;sumary&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span></code></pre></div></div>`);
			else return [createVNode("div", {
				class: "alta-code is-file",
				"data-lines": "1"
			}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json")]), createVNode("div", {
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
				}, [createVNode("code", null, [createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "\"sumary\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")])])])
			])])];
		}),
		after: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<div class="alta-code is-file" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>chart.json</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>&quot;summary&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span></code></pre></div></div>`);
			else return [createVNode("div", {
				class: "alta-code is-file",
				"data-lines": "1"
			}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json")]), createVNode("div", {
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
				}, [createVNode("code", null, [createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "\"summary\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")])])])
			])])];
		}),
		_: 1
	}, _parent));
	_push(`<div class="alta-code is-output" data-lines="12"><div class="alta-code-head"><span class="alta-code-label">Output</span></div><div class="language-text" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span>FAIL my-agent (chart)</span></span>
<span class="line"><span>     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])</span></span>
<span class="line"><span>     error: sumary: A key the object does not have (a typo is never ignored). [chart.unknown-key]</span></span>
<span class="line"><span>       fix: Check the spelling against the list the message gives, or move a note to &quot;\$comment&quot;.</span></span>
<span class="line"><span>       docs: https://docs.altasystem.ai/reference/errors#chart-unknown-key</span></span>
<span class="line"><span>     error: summary: A text is missing its English or its French (the chart&#39;s title, summary or why; a name; a title; an agent&#39;s summary). [chart.texts]</span></span>
<span class="line"><span>       fix: Write { &quot;en&quot;: &quot;…&quot;, &quot;fr&quot;: &quot;…&quot; }, or remove an optional text (a skill&#39;s or a proof&#39;s title, an agent&#39;s summary).</span></span>
<span class="line"><span>       docs: https://docs.altasystem.ai/reference/errors#chart-texts</span></span>
<span class="line"><span>     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]</span></span>
<span class="line"><span>       fix: Replace them with the commit git prints and the digest alta package prints.</span></span>
<span class="line"><span>       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder</span></span>
<span class="line"><span>1 checked, 2 errors, 1 warning</span></span></code></pre></div></div><h3 id="chart-kind" tabindex="-1">A kind that does not exist <a class="header-anchor" href="#chart-kind" aria-label="Permalink to “A kind that does not exist”">​</a></h3><p>Rule `);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.kind" }, null, _parent));
	_push(`. The message lists the kinds; each asks for its own sections.</p>`);
	_push(ssrRenderComponent(_component_BeforeAfter, null, {
		before: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<div class="alta-code is-file" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>chart.json</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>&quot;kind&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;agnet&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span></code></pre></div></div>`);
			else return [createVNode("div", {
				class: "alta-code is-file",
				"data-lines": "1"
			}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json")]), createVNode("div", {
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
					createVNode("span", { style: { "color": "#9ECBFF" } }, "\"kind\""),
					createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
					createVNode("span", { style: { "color": "#9ECBFF" } }, "\"agnet\""),
					createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
				])])])
			])])];
		}),
		after: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<div class="alta-code is-file" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>chart.json</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>&quot;kind&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;agent&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span></code></pre></div></div>`);
			else return [createVNode("div", {
				class: "alta-code is-file",
				"data-lines": "1"
			}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json")]), createVNode("div", {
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
					createVNode("span", { style: { "color": "#9ECBFF" } }, "\"kind\""),
					createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
					createVNode("span", { style: { "color": "#9ECBFF" } }, "\"agent\""),
					createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
				])])])
			])])];
		}),
		_: 1
	}, _parent));
	_push(`<div class="alta-code is-output" data-lines="9"><div class="alta-code-head"><span class="alta-code-label">Output</span></div><div class="language-text" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span>FAIL my-agent (chart)</span></span>
<span class="line"><span>     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])</span></span>
<span class="line"><span>     error: kind: The kind is unknown, or the chart lacks a section its kind must have (or has one it must not). [chart.kind]</span></span>
<span class="line"><span>       fix: Use agent, team, module, package, skill, system, runtime, content or bundle, with the sections the message names (a content chart carries one extension at least).</span></span>
<span class="line"><span>       docs: https://docs.altasystem.ai/reference/errors#chart-kind</span></span>
<span class="line"><span>     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]</span></span>
<span class="line"><span>       fix: Replace them with the commit git prints and the digest alta package prints.</span></span>
<span class="line"><span>       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder</span></span>
<span class="line"><span>1 checked, 1 error, 1 warning</span></span></code></pre></div></div><h3 id="chart-version" tabindex="-1">A version that is not semver <a class="header-anchor" href="#chart-version" aria-label="Permalink to “A version that is not semver”">​</a></h3><p>Rule `);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.version" }, null, _parent));
	_push(`. Three numbers: an upgrade and a rollback compare versions.</p>`);
	_push(ssrRenderComponent(_component_BeforeAfter, null, {
		before: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<div class="alta-code is-file" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>chart.json</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>&quot;version&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;1.0&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span></code></pre></div></div>`);
			else return [createVNode("div", {
				class: "alta-code is-file",
				"data-lines": "1"
			}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json")]), createVNode("div", {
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
					createVNode("span", { style: { "color": "#9ECBFF" } }, "\"version\""),
					createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
					createVNode("span", { style: { "color": "#9ECBFF" } }, "\"1.0\""),
					createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
				])])])
			])])];
		}),
		after: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<div class="alta-code is-file" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>chart.json</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>&quot;version&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;1.0.0&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span></code></pre></div></div>`);
			else return [createVNode("div", {
				class: "alta-code is-file",
				"data-lines": "1"
			}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json")]), createVNode("div", {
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
					createVNode("span", { style: { "color": "#9ECBFF" } }, "\"version\""),
					createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
					createVNode("span", { style: { "color": "#9ECBFF" } }, "\"1.0.0\""),
					createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
				])])])
			])])];
		}),
		_: 1
	}, _parent));
	_push(`<div class="alta-code is-output" data-lines="10"><div class="alta-code-head"><span class="alta-code-label">Output</span></div><div class="language-text" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span>FAIL my-agent (chart)</span></span>
<span class="line"><span>     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])</span></span>
<span class="line"><span>     error: version: The version is not semver. [chart.version]</span></span>
<span class="line"><span>       detail: version: a semver version such as 0.1.0 (chart.version)</span></span>
<span class="line"><span>       fix: Write a version such as &quot;0.1.0&quot;.</span></span>
<span class="line"><span>       docs: https://docs.altasystem.ai/reference/errors#chart-version</span></span>
<span class="line"><span>     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]</span></span>
<span class="line"><span>       fix: Replace them with the commit git prints and the digest alta package prints.</span></span>
<span class="line"><span>       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder</span></span>
<span class="line"><span>1 checked, 1 error, 1 warning</span></span></code></pre></div></div><h3 id="chart-texts" tabindex="-1">A text without its languages <a class="header-anchor" href="#chart-texts" aria-label="Permalink to “A text without its languages”">​</a></h3><p>Rule `);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.texts" }, null, _parent));
	_push(`. Every text the owner reads is an object with one entry per language.</p>`);
	_push(ssrRenderComponent(_component_BeforeAfter, null, {
		before: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<div class="alta-code is-file" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>chart.json</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>&quot;title&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;My Agent&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span></code></pre></div></div>`);
			else return [createVNode("div", {
				class: "alta-code is-file",
				"data-lines": "1"
			}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json")]), createVNode("div", {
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
					createVNode("span", { style: { "color": "#9ECBFF" } }, "\"title\""),
					createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
					createVNode("span", { style: { "color": "#9ECBFF" } }, "\"My Agent\""),
					createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
				])])])
			])])];
		}),
		after: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<div class="alta-code is-file" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>chart.json</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>&quot;title&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;My Agent&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;My Agent&quot;</span><span style="color:#E1E4E8;"${_scopeId}> },</span></span></code></pre></div></div>`);
			else return [createVNode("div", {
				class: "alta-code is-file",
				"data-lines": "1"
			}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json")]), createVNode("div", {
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
					createVNode("span", { style: { "color": "#9ECBFF" } }, "\"title\""),
					createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
					createVNode("span", { style: { "color": "#79B8FF" } }, "\"en\""),
					createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
					createVNode("span", { style: { "color": "#9ECBFF" } }, "\"My Agent\""),
					createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
					createVNode("span", { style: { "color": "#79B8FF" } }, "\"fr\""),
					createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
					createVNode("span", { style: { "color": "#9ECBFF" } }, "\"My Agent\""),
					createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
				])])])
			])])];
		}),
		_: 1
	}, _parent));
	_push(`<div class="alta-code is-output" data-lines="9"><div class="alta-code-head"><span class="alta-code-label">Output</span></div><div class="language-text" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span>FAIL my-agent (chart)</span></span>
<span class="line"><span>     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])</span></span>
<span class="line"><span>     error: title: A text is missing its English or its French (the chart&#39;s title, summary or why; a name; a title; an agent&#39;s summary). [chart.texts]</span></span>
<span class="line"><span>       fix: Write { &quot;en&quot;: &quot;…&quot;, &quot;fr&quot;: &quot;…&quot; }, or remove an optional text (a skill&#39;s or a proof&#39;s title, an agent&#39;s summary).</span></span>
<span class="line"><span>       docs: https://docs.altasystem.ai/reference/errors#chart-texts</span></span>
<span class="line"><span>     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]</span></span>
<span class="line"><span>       fix: Replace them with the commit git prints and the digest alta package prints.</span></span>
<span class="line"><span>       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder</span></span>
<span class="line"><span>1 checked, 1 error, 1 warning</span></span></code></pre></div></div><h3 id="chart-part-executor" tabindex="-1">An executor that is not in the list <a class="header-anchor" href="#chart-part-executor" aria-label="Permalink to “An executor that is not in the list”">​</a></h3><p>Rule `);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.part-executor" }, null, _parent));
	_push(`. A chart never holds a command: each part names an executor of the closed list.</p>`);
	_push(ssrRenderComponent(_component_BeforeAfter, null, {
		before: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<div class="alta-code is-file" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>chart.json</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>&quot;do&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;shell.run&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span></code></pre></div></div>`);
			else return [createVNode("div", {
				class: "alta-code is-file",
				"data-lines": "1"
			}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json")]), createVNode("div", {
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
					createVNode("span", { style: { "color": "#9ECBFF" } }, "\"do\""),
					createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
					createVNode("span", { style: { "color": "#9ECBFF" } }, "\"shell.run\""),
					createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
				])])])
			])])];
		}),
		after: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<div class="alta-code is-file" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>chart.json</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>&quot;do&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;agent.create&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span></code></pre></div></div>`);
			else return [createVNode("div", {
				class: "alta-code is-file",
				"data-lines": "1"
			}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json")]), createVNode("div", {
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
					createVNode("span", { style: { "color": "#9ECBFF" } }, "\"do\""),
					createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
					createVNode("span", { style: { "color": "#9ECBFF" } }, "\"agent.create\""),
					createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
				])])])
			])])];
		}),
		_: 1
	}, _parent));
	_push(`<div class="alta-code is-output fold-m" data-lines="13"><div class="alta-code-head"><span class="alta-code-label">Output</span></div><div class="language-text" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span>FAIL my-agent (chart)</span></span>
<span class="line"><span>     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])</span></span>
<span class="line"><span>     error: parts[0].do: A part runs an executor that is not in the closed list. [chart.part-executor]</span></span>
<span class="line"><span>       detail: parts[0].do: shell.run is not in the closed list of executors (chart.part-executor)</span></span>
<span class="line"><span>       fix: Use an executor of the closed list in do.</span></span>
<span class="line"><span>       docs: https://docs.altasystem.ai/reference/errors#chart-part-executor</span></span>
<span class="line"><span>     error: capabilities: capabilities differs from what the named executors need, or holds forge or pay. [chart.capabilities]</span></span>
<span class="line"><span>       fix: List exactly the capabilities the message gives.</span></span>
<span class="line"><span>       docs: https://docs.altasystem.ai/reference/errors#chart-capabilities</span></span>
<span class="line"><span>     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]</span></span>
<span class="line"><span>       fix: Replace them with the commit git prints and the digest alta package prints.</span></span>
<span class="line"><span>       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder</span></span>
<span class="line"><span>1 checked, 2 errors, 1 warning</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"><span class="en">Show all 13 lines</span><span class="fr">Afficher les 13 lignes</span></button></div><h3 id="chart-part-args" tabindex="-1">A part without its arguments <a class="header-anchor" href="#chart-part-args" aria-label="Permalink to “A part without its arguments”">​</a></h3><p>Rule `);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.part-args" }, null, _parent));
	_push(`. The message says what the executor takes.</p>`);
	_push(ssrRenderComponent(_component_BeforeAfter, null, {
		before: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<div class="alta-code is-file" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>chart.json</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>&quot;args&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {}</span></span></code></pre></div></div>`);
			else return [createVNode("div", {
				class: "alta-code is-file",
				"data-lines": "1"
			}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json")]), createVNode("div", {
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
				}, [createVNode("code", null, [createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "\"args\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {}")])])])
			])])];
		}),
		after: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<div class="alta-code is-file" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>chart.json</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>&quot;args&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;agent&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;helper&quot;</span><span style="color:#E1E4E8;"${_scopeId}> }</span></span></code></pre></div></div>`);
			else return [createVNode("div", {
				class: "alta-code is-file",
				"data-lines": "1"
			}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json")]), createVNode("div", {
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
					createVNode("span", { style: { "color": "#9ECBFF" } }, "\"args\""),
					createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
					createVNode("span", { style: { "color": "#79B8FF" } }, "\"agent\""),
					createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
					createVNode("span", { style: { "color": "#9ECBFF" } }, "\"helper\""),
					createVNode("span", { style: { "color": "#E1E4E8" } }, " }")
				])])])
			])])];
		}),
		_: 1
	}, _parent));
	_push(`<div class="alta-code is-output" data-lines="10"><div class="alta-code-head"><span class="alta-code-label">Output</span></div><div class="language-text" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span>FAIL my-agent (chart)</span></span>
<span class="line"><span>     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])</span></span>
<span class="line"><span>     error: parts[0].args: Arguments the executor refuses. [chart.part-args]</span></span>
<span class="line"><span>       detail: parts[0].args: agent.create: agent is required (chart.part-args)</span></span>
<span class="line"><span>       fix: Give the arguments the executor takes, of the right kind.</span></span>
<span class="line"><span>       docs: https://docs.altasystem.ai/reference/errors#chart-part-args</span></span>
<span class="line"><span>     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]</span></span>
<span class="line"><span>       fix: Replace them with the commit git prints and the digest alta package prints.</span></span>
<span class="line"><span>       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder</span></span>
<span class="line"><span>1 checked, 1 error, 1 warning</span></span></code></pre></div></div><h3 id="chart-part-requires" tabindex="-1">A part that waits for a need the chart does not have <a class="header-anchor" href="#chart-part-requires" aria-label="Permalink to “A part that waits for a need the chart does not have”">​</a></h3><p>Rule `);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.part-requires" }, null, _parent));
	_push(`. Declare the need in <code>needs</code>, or wait for one the chart has.</p>`);
	_push(ssrRenderComponent(_component_BeforeAfter, null, {
		before: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<div class="alta-code is-file" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>chart.json</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>&quot;requires&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span><span style="color:#9ECBFF;"${_scopeId}>&quot;need:voice&quot;</span><span style="color:#E1E4E8;"${_scopeId}>]</span></span></code></pre></div></div>`);
			else return [createVNode("div", {
				class: "alta-code is-file",
				"data-lines": "1"
			}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json")]), createVNode("div", {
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
					createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
					createVNode("span", { style: { "color": "#9ECBFF" } }, "\"need:voice\""),
					createVNode("span", { style: { "color": "#E1E4E8" } }, "]")
				])])])
			])])];
		}),
		after: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<div class="alta-code is-file" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>chart.json</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>&quot;requires&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span><span style="color:#9ECBFF;"${_scopeId}>&quot;need:mind&quot;</span><span style="color:#E1E4E8;"${_scopeId}>]</span></span></code></pre></div></div>`);
			else return [createVNode("div", {
				class: "alta-code is-file",
				"data-lines": "1"
			}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json")]), createVNode("div", {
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
					createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
					createVNode("span", { style: { "color": "#9ECBFF" } }, "\"need:mind\""),
					createVNode("span", { style: { "color": "#E1E4E8" } }, "]")
				])])])
			])])];
		}),
		_: 1
	}, _parent));
	_push(`<div class="alta-code is-output" data-lines="10"><div class="alta-code-head"><span class="alta-code-label">Output</span></div><div class="language-text" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span>FAIL my-agent (chart)</span></span>
<span class="line"><span>     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])</span></span>
<span class="line"><span>     error: parts[0].requires: requires names an unknown part or sign-in. [chart.part-requires]</span></span>
<span class="line"><span>       detail: parts[0].requires: need:voice: no such need (chart.part-requires)</span></span>
<span class="line"><span>       fix: Name parts of this chart, and sign-ins as &quot;signin:&lt;id&gt;&quot;.</span></span>
<span class="line"><span>       docs: https://docs.altasystem.ai/reference/errors#chart-part-requires</span></span>
<span class="line"><span>     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]</span></span>
<span class="line"><span>       fix: Replace them with the commit git prints and the digest alta package prints.</span></span>
<span class="line"><span>       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder</span></span>
<span class="line"><span>1 checked, 1 error, 1 warning</span></span></code></pre></div></div><h3 id="chart-ref-unknown" tabindex="-1">A reference to nothing <a class="header-anchor" href="#chart-ref-unknown" aria-label="Permalink to “A reference to nothing”">​</a></h3><p>Rule `);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.ref-unknown" }, null, _parent));
	_push(`. <code>need:&lt;id&gt;</code>, <code>value:&lt;id&gt;</code> and <code>signin:&lt;id&gt;</code> name an entry of this chart.</p>`);
	_push(ssrRenderComponent(_component_BeforeAfter, null, {
		before: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<div class="alta-code is-file" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>chart.json</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>&quot;model&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;need:brain&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span></code></pre></div></div>`);
			else return [createVNode("div", {
				class: "alta-code is-file",
				"data-lines": "1"
			}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json")]), createVNode("div", {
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
					createVNode("span", { style: { "color": "#9ECBFF" } }, "\"model\""),
					createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
					createVNode("span", { style: { "color": "#9ECBFF" } }, "\"need:brain\""),
					createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
				])])])
			])])];
		}),
		after: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<div class="alta-code is-file" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>chart.json</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>&quot;model&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;need:mind&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span></code></pre></div></div>`);
			else return [createVNode("div", {
				class: "alta-code is-file",
				"data-lines": "1"
			}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json")]), createVNode("div", {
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
					createVNode("span", { style: { "color": "#9ECBFF" } }, "\"model\""),
					createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
					createVNode("span", { style: { "color": "#9ECBFF" } }, "\"need:mind\""),
					createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
				])])])
			])])];
		}),
		_: 1
	}, _parent));
	_push(`<div class="alta-code is-output" data-lines="10"><div class="alta-code-head"><span class="alta-code-label">Output</span></div><div class="language-text" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span>FAIL my-agent (chart)</span></span>
<span class="line"><span>     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])</span></span>
<span class="line"><span>     error: agents[0].model: \$name is not a value of the chart, or need:&lt;id&gt; is not one of its needs. [chart.ref-unknown]</span></span>
<span class="line"><span>       detail: agents[0].model: need:brain is not a need of this chart (chart.ref-unknown)</span></span>
<span class="line"><span>       fix: Declare the value in values or the need in needs, or fix the name.</span></span>
<span class="line"><span>       docs: https://docs.altasystem.ai/reference/errors#chart-ref-unknown</span></span>
<span class="line"><span>     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]</span></span>
<span class="line"><span>       fix: Replace them with the commit git prints and the digest alta package prints.</span></span>
<span class="line"><span>       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder</span></span>
<span class="line"><span>1 checked, 1 error, 1 warning</span></span></code></pre></div></div><h3 id="chart-range" tabindex="-1">A required chart without a version range <a class="header-anchor" href="#chart-range" aria-label="Permalink to “A required chart without a version range”">​</a></h3><p>Rule `);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.range" }, null, _parent));
	_push(`. A range of semver versions, so an install picks one that fits.</p>`);
	_push(ssrRenderComponent(_component_BeforeAfter, null, {
		before: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<div class="alta-code is-file" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>chart.json</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>&quot;version&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;latest&quot;</span></span></code></pre></div></div>`);
			else return [createVNode("div", {
				class: "alta-code is-file",
				"data-lines": "1"
			}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json")]), createVNode("div", {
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
					createVNode("span", { style: { "color": "#9ECBFF" } }, "\"version\""),
					createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
					createVNode("span", { style: { "color": "#9ECBFF" } }, "\"latest\"")
				])])])
			])])];
		}),
		after: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<div class="alta-code is-file" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>chart.json</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>&quot;version&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;&gt;=0.1.0 &lt;1.0.0&quot;</span></span></code></pre></div></div>`);
			else return [createVNode("div", {
				class: "alta-code is-file",
				"data-lines": "1"
			}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json")]), createVNode("div", {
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
					createVNode("span", { style: { "color": "#9ECBFF" } }, "\"version\""),
					createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
					createVNode("span", { style: { "color": "#9ECBFF" } }, "\">=0.1.0 <1.0.0\"")
				])])])
			])])];
		}),
		_: 1
	}, _parent));
	_push(`<div class="alta-code is-output" data-lines="10"><div class="alta-code-head"><span class="alta-code-label">Output</span></div><div class="language-text" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span>FAIL my-agent (chart)</span></span>
<span class="line"><span>     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])</span></span>
<span class="line"><span>     error: requires.charts[0].version: A version range is not in the grammar. [chart.range]</span></span>
<span class="line"><span>       detail: requires.charts[0].version: latest: a range such as &quot;&gt;=0.1.0&quot; or &quot;^1.2.0&quot; (chart.range)</span></span>
<span class="line"><span>       fix: Write &quot;&gt;=0.1.0 &lt;1.0.0&quot;, &quot;^1.2.0&quot; or &quot;~1.2.0&quot; (no ||, * or x).</span></span>
<span class="line"><span>       docs: https://docs.altasystem.ai/reference/errors#chart-range</span></span>
<span class="line"><span>     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]</span></span>
<span class="line"><span>       fix: Replace them with the commit git prints and the digest alta package prints.</span></span>
<span class="line"><span>       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder</span></span>
<span class="line"><span>1 checked, 1 error, 1 warning</span></span></code></pre></div></div><h3 id="chart-proof-check" tabindex="-1">A proof with a check type that does not exist <a class="header-anchor" href="#chart-proof-check" aria-label="Permalink to “A proof with a check type that does not exist”">​</a></h3><p>Rule `);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.proof-check" }, null, _parent));
	_push(`. Without a known check type, the chart could never be proven ready.</p>`);
	_push(ssrRenderComponent(_component_BeforeAfter, null, {
		before: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<div class="alta-code is-file" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>chart.json</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>{ </span><span style="color:#79B8FF;"${_scopeId}>&quot;type&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;process&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;name&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;helper&quot;</span><span style="color:#E1E4E8;"${_scopeId}> }</span></span></code></pre></div></div>`);
			else return [createVNode("div", {
				class: "alta-code is-file",
				"data-lines": "1"
			}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json")]), createVNode("div", {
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
					createVNode("span", { style: { "color": "#79B8FF" } }, "\"type\""),
					createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
					createVNode("span", { style: { "color": "#9ECBFF" } }, "\"process\""),
					createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
					createVNode("span", { style: { "color": "#79B8FF" } }, "\"name\""),
					createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
					createVNode("span", { style: { "color": "#9ECBFF" } }, "\"helper\""),
					createVNode("span", { style: { "color": "#E1E4E8" } }, " }")
				])])])
			])])];
		}),
		after: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<div class="alta-code is-file" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>chart.json</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>{ </span><span style="color:#79B8FF;"${_scopeId}>&quot;type&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;agent&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;id&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;helper&quot;</span><span style="color:#E1E4E8;"${_scopeId}> }</span></span></code></pre></div></div>`);
			else return [createVNode("div", {
				class: "alta-code is-file",
				"data-lines": "1"
			}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json")]), createVNode("div", {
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
					createVNode("span", { style: { "color": "#79B8FF" } }, "\"type\""),
					createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
					createVNode("span", { style: { "color": "#9ECBFF" } }, "\"agent\""),
					createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
					createVNode("span", { style: { "color": "#79B8FF" } }, "\"id\""),
					createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
					createVNode("span", { style: { "color": "#9ECBFF" } }, "\"helper\""),
					createVNode("span", { style: { "color": "#E1E4E8" } }, " }")
				])])])
			])])];
		}),
		_: 1
	}, _parent));
	_push(`<div class="alta-code is-output" data-lines="10"><div class="alta-code-head"><span class="alta-code-label">Output</span></div><div class="language-text" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span>FAIL my-agent (chart)</span></span>
<span class="line"><span>     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])</span></span>
<span class="line"><span>     error: proofs.ready[0]: A proof is not a check of the closed list, or a check that reads an app instead of the machine. [chart.proof-check]</span></span>
<span class="line"><span>       detail: proofs.ready[0]: unknown check type process (chart.proof-check)</span></span>
<span class="line"><span>       fix: Use a read-only check type, e.g. { &quot;type&quot;: &quot;bin&quot;, &quot;name&quot;: &quot;ffmpeg&quot; }; several that must all hold go in all { of }.</span></span>
<span class="line"><span>       docs: https://docs.altasystem.ai/reference/errors#chart-proof-check</span></span>
<span class="line"><span>     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]</span></span>
<span class="line"><span>       fix: Replace them with the commit git prints and the digest alta package prints.</span></span>
<span class="line"><span>       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder</span></span>
<span class="line"><span>1 checked, 1 error, 1 warning</span></span></code></pre></div></div><h3 id="chart-alive-every" tabindex="-1">A proof of life without its period <a class="header-anchor" href="#chart-alive-every" aria-label="Permalink to “A proof of life without its period”">​</a></h3><p>Rule `);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.alive-every" }, null, _parent));
	_push(`. How often the machine checks it: a number and a unit, at least a minute.</p>`);
	_push(ssrRenderComponent(_component_BeforeAfter, null, {
		before: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<div class="alta-code is-file" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>chart.json</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>&quot;every&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;soon&quot;</span></span></code></pre></div></div>`);
			else return [createVNode("div", {
				class: "alta-code is-file",
				"data-lines": "1"
			}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json")]), createVNode("div", {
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
					createVNode("span", { style: { "color": "#9ECBFF" } }, "\"every\""),
					createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
					createVNode("span", { style: { "color": "#9ECBFF" } }, "\"soon\"")
				])])])
			])])];
		}),
		after: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<div class="alta-code is-file" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>chart.json</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>&quot;every&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;1h&quot;</span></span></code></pre></div></div>`);
			else return [createVNode("div", {
				class: "alta-code is-file",
				"data-lines": "1"
			}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json")]), createVNode("div", {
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
					createVNode("span", { style: { "color": "#9ECBFF" } }, "\"every\""),
					createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
					createVNode("span", { style: { "color": "#9ECBFF" } }, "\"1h\"")
				])])])
			])])];
		}),
		_: 1
	}, _parent));
	_push(`<div class="alta-code is-output" data-lines="10"><div class="alta-code-head"><span class="alta-code-label">Output</span></div><div class="language-text" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span>FAIL my-agent (chart)</span></span>
<span class="line"><span>     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])</span></span>
<span class="line"><span>     error: proofs.alive[0].every: An alive period under 5 minutes, a bad duration, or a bad grace. [chart.alive-every]</span></span>
<span class="line"><span>       detail: proofs.alive[0].every: a duration of 5m or more (default 15m) (chart.alive-every)</span></span>
<span class="line"><span>       fix: Write &quot;every&quot;: &quot;15m&quot; (5m at least) and a grace from 1 to 20.</span></span>
<span class="line"><span>       docs: https://docs.altasystem.ai/reference/errors#chart-alive-every</span></span>
<span class="line"><span>     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]</span></span>
<span class="line"><span>       fix: Replace them with the commit git prints and the digest alta package prints.</span></span>
<span class="line"><span>       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder</span></span>
<span class="line"><span>1 checked, 1 error, 1 warning</span></span></code></pre></div></div><p>Still stuck? Every rule is on the <a href="/reference/errors">errors page</a>, and every recipe on <a href="/recipes/">Recipes</a>.</p></div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("troubleshooting.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var troubleshooting_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, troubleshooting_default as default };
