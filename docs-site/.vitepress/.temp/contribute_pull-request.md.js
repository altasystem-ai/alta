import { createTextVNode, createVNode, resolveComponent, useSSRContext, withCtx } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/contribute/pull-request.md
var __pageData = JSON.parse("{\"title\":\"Open a first pull request\",\"description\":\"Get the repository, make one change, run the checks CI runs, sign the contributor licence agreement once, and open a pull request a maintainer can merge.\",\"frontmatter\":{\"title\":\"Open a first pull request\",\"type\":\"guide\",\"description\":\"Get the repository, make one change, run the checks CI runs, sign the contributor licence agreement once, and open a pull request a maintainer can merge.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/contribute/pull-request.md\"}]]},\"headers\":[],\"relativePath\":\"contribute/pull-request.md\",\"filePath\":\"contribute/pull-request.md\"}");
var _sfc_main = { name: "contribute/pull-request.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_Prereqs = resolveComponent("Prereqs");
	const _component_Steps = resolveComponent("Steps");
	const _component_Step = resolveComponent("Step");
	const _component_NextSteps = resolveComponent("NextSteps");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="open-a-first-pull-request" tabindex="-1">Open a first pull request <a class="header-anchor" href="#open-a-first-pull-request" aria-label="Permalink to “Open a first pull request”">​</a></h1><p>By the end of this page, one small change of yours is a pull request a maintainer can merge: a branch, the checks CI runs, a signed contributor licence agreement, and a description a reviewer can trust. Small fixes come straight here; a feature or a change to a standard starts with an issue (see <a href="/contribute/">Ways to contribute</a>).</p>`);
	_push(ssrRenderComponent(_component_Prereqs, { time: "20 minutes, most of it the checks" }, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<ul${_scopeId}><li${_scopeId}>Node 22.18 or later, and git.</li><li${_scopeId}>Google Chrome, for the browser tests.</li><li${_scopeId}>zsh, for the engine&#39;s tests (already on a Mac).</li><li${_scopeId}>A fork of the repository on GitHub.</li></ul>`);
			else return [createVNode("ul", null, [
				createVNode("li", null, "Node 22.18 or later, and git."),
				createVNode("li", null, "Google Chrome, for the browser tests."),
				createVNode("li", null, "zsh, for the engine's tests (already on a Mac)."),
				createVNode("li", null, "A fork of the repository on GitHub.")
			])];
		}),
		_: 1
	}, _parent));
	_push(ssrRenderComponent(_component_Steps, null, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) {
				_push(ssrRenderComponent(_component_Step, {
					title: "Get the code",
					id: "clone"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>Clone your fork and install the dependencies. <code${_scopeId}>&lt;you&gt;</code> is your GitHub handle. Nothing here signs in or changes your machine outside the folder.</p><div class="alta-code is-terminal" data-lines="4"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>git</span><span style="color:#9ECBFF;"${_scopeId}> clone</span><span style="color:#9ECBFF;"${_scopeId}> https://github.com/</span><span style="color:#F97583;"${_scopeId}>&lt;</span><span style="color:#9ECBFF;"${_scopeId}>yo</span><span style="color:#E1E4E8;"${_scopeId}>u</span><span style="color:#F97583;"${_scopeId}>&gt;</span><span style="color:#9ECBFF;"${_scopeId}>/alta.git</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>cd</span><span style="color:#9ECBFF;"${_scopeId}> alta</span></span>
<span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>npm</span><span style="color:#9ECBFF;"${_scopeId}> ci</span></span>
<span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>git</span><span style="color:#9ECBFF;"${_scopeId}> checkout</span><span style="color:#79B8FF;"${_scopeId}> -b</span><span style="color:#9ECBFF;"${_scopeId}> fix-the-thing</span></span></code></pre></div></div>`);
						else return [createVNode("p", null, [
							createTextVNode("Clone your fork and install the dependencies. "),
							createVNode("code", null, "<you>"),
							createTextVNode(" is your GitHub handle. Nothing here signs in or changes your machine outside the folder.")
						]), createVNode("div", {
							class: "alta-code is-terminal",
							"data-lines": "4"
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
									createVNode("span", { style: { "color": "#B392F0" } }, "git"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " clone"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " https://github.com/"),
									createVNode("span", { style: { "color": "#F97583" } }, "<"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "yo"),
									createVNode("span", { style: { "color": "#E1E4E8" } }, "u"),
									createVNode("span", { style: { "color": "#F97583" } }, ">"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "/alta.git")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "cd"), createVNode("span", { style: { "color": "#9ECBFF" } }, " alta")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#B392F0" } }, "npm"), createVNode("span", { style: { "color": "#9ECBFF" } }, " ci")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#B392F0" } }, "git"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " checkout"),
									createVNode("span", { style: { "color": "#79B8FF" } }, " -b"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " fix-the-thing")
								])
							])])
						])])];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Make the change",
					id: "change"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>Keep it to one concern. Three rules catch most first pull requests:</p><ul${_scopeId}><li${_scopeId}><strong${_scopeId}>The standard comes first.</strong> If your change is about what a chart, an index or a runtime adapter can say, read its page under <a href="/reference/standards/"${_scopeId}>Reference › Standards</a>. A new field or rule is a <a href="/contribute/standards"${_scopeId}>change to a standard</a>.</li><li${_scopeId}><strong${_scopeId}>Tests use fakes.</strong> Tests run with a temporary home folder, the fake programs of the repository and <code${_scopeId}>ALTA_SANDBOX=1</code>. Never write to a real <code${_scopeId}>~/.openclaw</code> or <code${_scopeId}>~/.config/alta</code>, and never weaken a fake to make a test pass.</li><li${_scopeId}><strong${_scopeId}>Two languages.</strong> A text an owner or an author reads exists in English and in French; interface words address nobody (no &quot;tu&quot;, no &quot;vous&quot;, no &quot;you&quot;).</li></ul><p${_scopeId}>Generated files (the reference pages of these docs, the JSON schemas) are regenerated, never edited by hand: <code${_scopeId}>npm run docs:gen</code> and <code${_scopeId}>npm run alta -- schemas</code>. Do not edit <code${_scopeId}>CHANGELOG.md</code>: it is written at release time.</p>`);
						else return [
							createVNode("p", null, "Keep it to one concern. Three rules catch most first pull requests:"),
							createVNode("ul", null, [
								createVNode("li", null, [
									createVNode("strong", null, "The standard comes first."),
									createTextVNode(" If your change is about what a chart, an index or a runtime adapter can say, read its page under "),
									createVNode("a", { href: "/reference/standards/" }, "Reference › Standards"),
									createTextVNode(". A new field or rule is a "),
									createVNode("a", { href: "/contribute/standards" }, "change to a standard"),
									createTextVNode(".")
								]),
								createVNode("li", null, [
									createVNode("strong", null, "Tests use fakes."),
									createTextVNode(" Tests run with a temporary home folder, the fake programs of the repository and "),
									createVNode("code", null, "ALTA_SANDBOX=1"),
									createTextVNode(". Never write to a real "),
									createVNode("code", null, "~/.openclaw"),
									createTextVNode(" or "),
									createVNode("code", null, "~/.config/alta"),
									createTextVNode(", and never weaken a fake to make a test pass.")
								]),
								createVNode("li", null, [createVNode("strong", null, "Two languages."), createTextVNode(" A text an owner or an author reads exists in English and in French; interface words address nobody (no \"tu\", no \"vous\", no \"you\").")])
							]),
							createVNode("p", null, [
								createTextVNode("Generated files (the reference pages of these docs, the JSON schemas) are regenerated, never edited by hand: "),
								createVNode("code", null, "npm run docs:gen"),
								createTextVNode(" and "),
								createVNode("code", null, "npm run alta -- schemas"),
								createTextVNode(". Do not edit "),
								createVNode("code", null, "CHANGELOG.md"),
								createTextVNode(": it is written at release time.")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Run the short loop while you work",
					id: "short-loop"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}><code${_scopeId}>check:changed</code> runs the lanes of CI narrowed to the files you touched: types, the unit tests related to them, content, docs, workflows, and the browser tests that name them.</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>npm</span><span style="color:#9ECBFF;"${_scopeId}> run</span><span style="color:#9ECBFF;"${_scopeId}> check:changed</span></span></code></pre></div></div><p${_scopeId}>It first prints the number of changed files and the lanes it chose, then runs each one. To see that plan and run nothing, add <code${_scopeId}>-- --dry-run</code>. The short loop does not replace the full checks below.</p>`);
						else return [
							createVNode("p", null, [createVNode("code", null, "check:changed"), createTextVNode(" runs the lanes of CI narrowed to the files you touched: types, the unit tests related to them, content, docs, workflows, and the browser tests that name them.")]),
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
									createVNode("span", { style: { "color": "#B392F0" } }, "npm"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " run"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " check:changed")
								])])])
							])]),
							createVNode("p", null, [
								createTextVNode("It first prints the number of changed files and the lanes it chose, then runs each one. To see that plan and run nothing, add "),
								createVNode("code", null, "-- --dry-run"),
								createTextVNode(". The short loop does not replace the full checks below.")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Run the full checks",
					id: "checks"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>These are the checks CI runs on every pull request. Run them before you push: a reviewer asks for their output.</p><div class="alta-code is-terminal" data-lines="8"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>npm</span><span style="color:#9ECBFF;"${_scopeId}> run</span><span style="color:#9ECBFF;"${_scopeId}> build</span></span>
<span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>npm</span><span style="color:#9ECBFF;"${_scopeId}> run</span><span style="color:#9ECBFF;"${_scopeId}> typecheck</span><span style="color:#818e99;"${_scopeId}>              # tsc: the page, core/, the packages, and the server (tsconfig.server.json)</span></span>
<span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>npm</span><span style="color:#9ECBFF;"${_scopeId}> run</span><span style="color:#9ECBFF;"${_scopeId}> lint</span><span style="color:#818e99;"${_scopeId}>                   # ESLint: server/ and runtimes/</span></span>
<span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>npx</span><span style="color:#9ECBFF;"${_scopeId}> vitest</span><span style="color:#9ECBFF;"${_scopeId}> run</span></span>
<span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>npm</span><span style="color:#9ECBFF;"${_scopeId}> run</span><span style="color:#9ECBFF;"${_scopeId}> check:content</span></span>
<span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>npm</span><span style="color:#9ECBFF;"${_scopeId}> run</span><span style="color:#9ECBFF;"${_scopeId}> docs:build</span></span>
<span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>npx</span><span style="color:#9ECBFF;"${_scopeId}> playwright</span><span style="color:#9ECBFF;"${_scopeId}> test</span><span style="color:#79B8FF;"${_scopeId}> --trace</span><span style="color:#9ECBFF;"${_scopeId}> off</span></span>
<span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>zsh</span><span style="color:#9ECBFF;"${_scopeId}> engine/tests/run.sh</span></span></code></pre></div></div><table tabindex="0"${_scopeId}><thead${_scopeId}><tr${_scopeId}><th${_scopeId}>Command</th><th${_scopeId}>What to know</th></tr></thead><tbody${_scopeId}><tr${_scopeId}><td${_scopeId}><code${_scopeId}>npm run check:content</code></td><td${_scopeId}>Runs <code${_scopeId}>alta lint</code> on all the content of the repository.</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>npm run docs:build</code></td><td${_scopeId}>Fails on a dead link or a stale generated page.</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>npx playwright test --trace off</code></td><td${_scopeId}>Starts local servers on ports 8799 and below. If they are taken, choose two free ones: <code${_scopeId}>ALTA_E2E_PORTS=8841,8842 npx playwright test --trace off</code>.</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>zsh engine/tests/run.sh</code></td><td${_scopeId}>The engine&#39;s own tests: needed when the change touches the engine.</td></tr></tbody></table><p${_scopeId}>For anything a person sees, look at it in a browser. For anything the docs tell a person to do, run it as they would.</p>`);
						else return [
							createVNode("p", null, "These are the checks CI runs on every pull request. Run them before you push: a reviewer asks for their output."),
							createVNode("div", {
								class: "alta-code is-terminal",
								"data-lines": "8"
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
										createVNode("span", { style: { "color": "#B392F0" } }, "npm"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " run"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " build")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#B392F0" } }, "npm"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " run"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " typecheck"),
										createVNode("span", { style: { "color": "#818e99" } }, "              # tsc: the page, core/, the packages, and the server (tsconfig.server.json)")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#B392F0" } }, "npm"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " run"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " lint"),
										createVNode("span", { style: { "color": "#818e99" } }, "                   # ESLint: server/ and runtimes/")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#B392F0" } }, "npx"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " vitest"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " run")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#B392F0" } }, "npm"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " run"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " check:content")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#B392F0" } }, "npm"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " run"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " docs:build")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#B392F0" } }, "npx"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " playwright"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " test"),
										createVNode("span", { style: { "color": "#79B8FF" } }, " --trace"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " off")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#B392F0" } }, "zsh"), createVNode("span", { style: { "color": "#9ECBFF" } }, " engine/tests/run.sh")])
								])])
							])]),
							createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [createVNode("th", null, "Command"), createVNode("th", null, "What to know")])]), createVNode("tbody", null, [
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "npm run check:content")]), createVNode("td", null, [
									createTextVNode("Runs "),
									createVNode("code", null, "alta lint"),
									createTextVNode(" on all the content of the repository.")
								])]),
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "npm run docs:build")]), createVNode("td", null, "Fails on a dead link or a stale generated page.")]),
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "npx playwright test --trace off")]), createVNode("td", null, [
									createTextVNode("Starts local servers on ports 8799 and below. If they are taken, choose two free ones: "),
									createVNode("code", null, "ALTA_E2E_PORTS=8841,8842 npx playwright test --trace off"),
									createTextVNode(".")
								])]),
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "zsh engine/tests/run.sh")]), createVNode("td", null, "The engine's own tests: needed when the change touches the engine.")])
							])]),
							createVNode("p", null, "For anything a person sees, look at it in a browser. For anything the docs tell a person to do, run it as they would.")
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Sign the contributor licence agreement, once",
					id: "sign-off"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>Before your first pull request is merged, read the <a href="https://github.com/altasystem-ai/alta/blob/main/CLA.md" target="_blank" rel="noreferrer"${_scopeId}>contributor licence agreement</a> and sign it: you keep your copyright and give Alta System the rights to ship your change under the repository&#39;s licences. Signing is one entry in <code${_scopeId}>.github/cla/signatures.json</code>, added in your pull request. Only a digest of your commit e-mail is stored, never the address:</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>node</span><span style="color:#9ECBFF;"${_scopeId}> scripts/ci/check-cla.mjs</span><span style="color:#79B8FF;"${_scopeId}> --hash</span><span style="color:#9ECBFF;"${_scopeId}> &quot;\$(</span><span style="color:#B392F0;"${_scopeId}>git</span><span style="color:#9ECBFF;"${_scopeId}> config user.email)&quot;</span></span></code></pre></div></div><p${_scopeId}>The command prints one line of 64 characters. Write it as <code${_scopeId}>email_sha256</code> in your entry, with <code${_scopeId}>login</code> (your GitHub handle), <code${_scopeId}>&quot;kind&quot;: &quot;individual&quot;</code>, <code${_scopeId}>&quot;version&quot;: &quot;1.0&quot;</code> and <code${_scopeId}>date</code> (the day, as <code${_scopeId}>YYYY-MM-DD</code>).</p><p${_scopeId}>The <code${_scopeId}>cla</code> check refuses a pull request with a commit whose author has not signed; it is switched off today, and the entry is still part of a first pull request. Contributing for a company? It signs the corporate agreement once for its employees.</p>`);
						else return [
							createVNode("p", null, [
								createTextVNode("Before your first pull request is merged, read the "),
								createVNode("a", {
									href: "https://github.com/altasystem-ai/alta/blob/main/CLA.md",
									target: "_blank",
									rel: "noreferrer"
								}, "contributor licence agreement"),
								createTextVNode(" and sign it: you keep your copyright and give Alta System the rights to ship your change under the repository's licences. Signing is one entry in "),
								createVNode("code", null, ".github/cla/signatures.json"),
								createTextVNode(", added in your pull request. Only a digest of your commit e-mail is stored, never the address:")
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
									createVNode("span", { style: { "color": "#B392F0" } }, "node"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " scripts/ci/check-cla.mjs"),
									createVNode("span", { style: { "color": "#79B8FF" } }, " --hash"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " \"$("),
									createVNode("span", { style: { "color": "#B392F0" } }, "git"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " config user.email)\"")
								])])])
							])]),
							createVNode("p", null, [
								createTextVNode("The command prints one line of 64 characters. Write it as "),
								createVNode("code", null, "email_sha256"),
								createTextVNode(" in your entry, with "),
								createVNode("code", null, "login"),
								createTextVNode(" (your GitHub handle), "),
								createVNode("code", null, "\"kind\": \"individual\""),
								createTextVNode(", "),
								createVNode("code", null, "\"version\": \"1.0\""),
								createTextVNode(" and "),
								createVNode("code", null, "date"),
								createTextVNode(" (the day, as "),
								createVNode("code", null, "YYYY-MM-DD"),
								createTextVNode(").")
							]),
							createVNode("p", null, [
								createTextVNode("The "),
								createVNode("code", null, "cla"),
								createTextVNode(" check refuses a pull request with a commit whose author has not signed; it is switched off today, and the entry is still part of a first pull request. Contributing for a company? It signs the corporate agreement once for its employees.")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Open the pull request",
					id: "open"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>Push the branch to your fork and open the pull request against <code${_scopeId}>main</code>. The template asks for five things:</p><ol${_scopeId}><li${_scopeId}><strong${_scopeId}>What problem this solves</strong>, and the issue it closes (<code${_scopeId}>Closes #123</code>).</li><li${_scopeId}><strong${_scopeId}>What changed</strong>, in a few lines.</li><li${_scopeId}><strong${_scopeId}>Evidence</strong>: the commands you ran and the end of what they printed; a screenshot for anything a person sees; the level the change was tried at (coded, tried on the fakes, opened on a real machine, played to the end on a real machine) and what was not tried. Only the last level lets a pull request say &quot;works&quot; or &quot;verified&quot;.</li><li${_scopeId}><strong${_scopeId}>The standard</strong> you read, and whether you changed one.</li><li${_scopeId}><strong${_scopeId}>Contributor licence agreement</strong>: the box that says you signed it.</li></ol><p${_scopeId}>If you changed a published package (the SDK, the UI components, the CLI), add a changeset with <code${_scopeId}>npm run changeset</code>; CI reminds you when one is missing.</p>`);
						else return [
							createVNode("p", null, [
								createTextVNode("Push the branch to your fork and open the pull request against "),
								createVNode("code", null, "main"),
								createTextVNode(". The template asks for five things:")
							]),
							createVNode("ol", null, [
								createVNode("li", null, [
									createVNode("strong", null, "What problem this solves"),
									createTextVNode(", and the issue it closes ("),
									createVNode("code", null, "Closes #123"),
									createTextVNode(").")
								]),
								createVNode("li", null, [createVNode("strong", null, "What changed"), createTextVNode(", in a few lines.")]),
								createVNode("li", null, [createVNode("strong", null, "Evidence"), createTextVNode(": the commands you ran and the end of what they printed; a screenshot for anything a person sees; the level the change was tried at (coded, tried on the fakes, opened on a real machine, played to the end on a real machine) and what was not tried. Only the last level lets a pull request say \"works\" or \"verified\".")]),
								createVNode("li", null, [createVNode("strong", null, "The standard"), createTextVNode(" you read, and whether you changed one.")]),
								createVNode("li", null, [createVNode("strong", null, "Contributor licence agreement"), createTextVNode(": the box that says you signed it.")])
							]),
							createVNode("p", null, [
								createTextVNode("If you changed a published package (the SDK, the UI components, the CLI), add a changeset with "),
								createVNode("code", null, "npm run changeset"),
								createTextVNode("; CI reminds you when one is missing.")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
			} else return [
				createVNode(_component_Step, {
					title: "Get the code",
					id: "clone"
				}, {
					default: withCtx(() => [createVNode("p", null, [
						createTextVNode("Clone your fork and install the dependencies. "),
						createVNode("code", null, "<you>"),
						createTextVNode(" is your GitHub handle. Nothing here signs in or changes your machine outside the folder.")
					]), createVNode("div", {
						class: "alta-code is-terminal",
						"data-lines": "4"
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
								createVNode("span", { style: { "color": "#B392F0" } }, "git"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " clone"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " https://github.com/"),
								createVNode("span", { style: { "color": "#F97583" } }, "<"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "yo"),
								createVNode("span", { style: { "color": "#E1E4E8" } }, "u"),
								createVNode("span", { style: { "color": "#F97583" } }, ">"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "/alta.git")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "cd"), createVNode("span", { style: { "color": "#9ECBFF" } }, " alta")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#B392F0" } }, "npm"), createVNode("span", { style: { "color": "#9ECBFF" } }, " ci")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#B392F0" } }, "git"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " checkout"),
								createVNode("span", { style: { "color": "#79B8FF" } }, " -b"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " fix-the-thing")
							])
						])])
					])])]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Make the change",
					id: "change"
				}, {
					default: withCtx(() => [
						createVNode("p", null, "Keep it to one concern. Three rules catch most first pull requests:"),
						createVNode("ul", null, [
							createVNode("li", null, [
								createVNode("strong", null, "The standard comes first."),
								createTextVNode(" If your change is about what a chart, an index or a runtime adapter can say, read its page under "),
								createVNode("a", { href: "/reference/standards/" }, "Reference › Standards"),
								createTextVNode(". A new field or rule is a "),
								createVNode("a", { href: "/contribute/standards" }, "change to a standard"),
								createTextVNode(".")
							]),
							createVNode("li", null, [
								createVNode("strong", null, "Tests use fakes."),
								createTextVNode(" Tests run with a temporary home folder, the fake programs of the repository and "),
								createVNode("code", null, "ALTA_SANDBOX=1"),
								createTextVNode(". Never write to a real "),
								createVNode("code", null, "~/.openclaw"),
								createTextVNode(" or "),
								createVNode("code", null, "~/.config/alta"),
								createTextVNode(", and never weaken a fake to make a test pass.")
							]),
							createVNode("li", null, [createVNode("strong", null, "Two languages."), createTextVNode(" A text an owner or an author reads exists in English and in French; interface words address nobody (no \"tu\", no \"vous\", no \"you\").")])
						]),
						createVNode("p", null, [
							createTextVNode("Generated files (the reference pages of these docs, the JSON schemas) are regenerated, never edited by hand: "),
							createVNode("code", null, "npm run docs:gen"),
							createTextVNode(" and "),
							createVNode("code", null, "npm run alta -- schemas"),
							createTextVNode(". Do not edit "),
							createVNode("code", null, "CHANGELOG.md"),
							createTextVNode(": it is written at release time.")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Run the short loop while you work",
					id: "short-loop"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [createVNode("code", null, "check:changed"), createTextVNode(" runs the lanes of CI narrowed to the files you touched: types, the unit tests related to them, content, docs, workflows, and the browser tests that name them.")]),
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
								createVNode("span", { style: { "color": "#B392F0" } }, "npm"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " run"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " check:changed")
							])])])
						])]),
						createVNode("p", null, [
							createTextVNode("It first prints the number of changed files and the lanes it chose, then runs each one. To see that plan and run nothing, add "),
							createVNode("code", null, "-- --dry-run"),
							createTextVNode(". The short loop does not replace the full checks below.")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Run the full checks",
					id: "checks"
				}, {
					default: withCtx(() => [
						createVNode("p", null, "These are the checks CI runs on every pull request. Run them before you push: a reviewer asks for their output."),
						createVNode("div", {
							class: "alta-code is-terminal",
							"data-lines": "8"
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
									createVNode("span", { style: { "color": "#B392F0" } }, "npm"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " run"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " build")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#B392F0" } }, "npm"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " run"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " typecheck"),
									createVNode("span", { style: { "color": "#818e99" } }, "              # tsc: the page, core/, the packages, and the server (tsconfig.server.json)")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#B392F0" } }, "npm"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " run"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " lint"),
									createVNode("span", { style: { "color": "#818e99" } }, "                   # ESLint: server/ and runtimes/")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#B392F0" } }, "npx"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " vitest"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " run")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#B392F0" } }, "npm"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " run"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " check:content")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#B392F0" } }, "npm"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " run"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " docs:build")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#B392F0" } }, "npx"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " playwright"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " test"),
									createVNode("span", { style: { "color": "#79B8FF" } }, " --trace"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " off")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#B392F0" } }, "zsh"), createVNode("span", { style: { "color": "#9ECBFF" } }, " engine/tests/run.sh")])
							])])
						])]),
						createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [createVNode("th", null, "Command"), createVNode("th", null, "What to know")])]), createVNode("tbody", null, [
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "npm run check:content")]), createVNode("td", null, [
								createTextVNode("Runs "),
								createVNode("code", null, "alta lint"),
								createTextVNode(" on all the content of the repository.")
							])]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "npm run docs:build")]), createVNode("td", null, "Fails on a dead link or a stale generated page.")]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "npx playwright test --trace off")]), createVNode("td", null, [
								createTextVNode("Starts local servers on ports 8799 and below. If they are taken, choose two free ones: "),
								createVNode("code", null, "ALTA_E2E_PORTS=8841,8842 npx playwright test --trace off"),
								createTextVNode(".")
							])]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "zsh engine/tests/run.sh")]), createVNode("td", null, "The engine's own tests: needed when the change touches the engine.")])
						])]),
						createVNode("p", null, "For anything a person sees, look at it in a browser. For anything the docs tell a person to do, run it as they would.")
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Sign the contributor licence agreement, once",
					id: "sign-off"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("Before your first pull request is merged, read the "),
							createVNode("a", {
								href: "https://github.com/altasystem-ai/alta/blob/main/CLA.md",
								target: "_blank",
								rel: "noreferrer"
							}, "contributor licence agreement"),
							createTextVNode(" and sign it: you keep your copyright and give Alta System the rights to ship your change under the repository's licences. Signing is one entry in "),
							createVNode("code", null, ".github/cla/signatures.json"),
							createTextVNode(", added in your pull request. Only a digest of your commit e-mail is stored, never the address:")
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
								createVNode("span", { style: { "color": "#B392F0" } }, "node"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " scripts/ci/check-cla.mjs"),
								createVNode("span", { style: { "color": "#79B8FF" } }, " --hash"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " \"$("),
								createVNode("span", { style: { "color": "#B392F0" } }, "git"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " config user.email)\"")
							])])])
						])]),
						createVNode("p", null, [
							createTextVNode("The command prints one line of 64 characters. Write it as "),
							createVNode("code", null, "email_sha256"),
							createTextVNode(" in your entry, with "),
							createVNode("code", null, "login"),
							createTextVNode(" (your GitHub handle), "),
							createVNode("code", null, "\"kind\": \"individual\""),
							createTextVNode(", "),
							createVNode("code", null, "\"version\": \"1.0\""),
							createTextVNode(" and "),
							createVNode("code", null, "date"),
							createTextVNode(" (the day, as "),
							createVNode("code", null, "YYYY-MM-DD"),
							createTextVNode(").")
						]),
						createVNode("p", null, [
							createTextVNode("The "),
							createVNode("code", null, "cla"),
							createTextVNode(" check refuses a pull request with a commit whose author has not signed; it is switched off today, and the entry is still part of a first pull request. Contributing for a company? It signs the corporate agreement once for its employees.")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Open the pull request",
					id: "open"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("Push the branch to your fork and open the pull request against "),
							createVNode("code", null, "main"),
							createTextVNode(". The template asks for five things:")
						]),
						createVNode("ol", null, [
							createVNode("li", null, [
								createVNode("strong", null, "What problem this solves"),
								createTextVNode(", and the issue it closes ("),
								createVNode("code", null, "Closes #123"),
								createTextVNode(").")
							]),
							createVNode("li", null, [createVNode("strong", null, "What changed"), createTextVNode(", in a few lines.")]),
							createVNode("li", null, [createVNode("strong", null, "Evidence"), createTextVNode(": the commands you ran and the end of what they printed; a screenshot for anything a person sees; the level the change was tried at (coded, tried on the fakes, opened on a real machine, played to the end on a real machine) and what was not tried. Only the last level lets a pull request say \"works\" or \"verified\".")]),
							createVNode("li", null, [createVNode("strong", null, "The standard"), createTextVNode(" you read, and whether you changed one.")]),
							createVNode("li", null, [createVNode("strong", null, "Contributor licence agreement"), createTextVNode(": the box that says you signed it.")])
						]),
						createVNode("p", null, [
							createTextVNode("If you changed a published package (the SDK, the UI components, the CLI), add a changeset with "),
							createVNode("code", null, "npm run changeset"),
							createTextVNode("; CI reminds you when one is missing.")
						])
					]),
					_: 1
				})
			];
		}),
		_: 1
	}, _parent));
	_push(`<h2 id="what-happens-next" tabindex="-1">What happens next <a class="header-anchor" href="#what-happens-next" aria-label="Permalink to “What happens next”">​</a></h2><p>A maintainer of the area reviews it (see <a href="/contribute/governance">How decisions are made</a>). Changes to security-sensitive code (the executors, the sign-ins, the server&#39;s HTTP and secrets code, the engine installer and hooks, the CI files, the lock file, the fakes) need a second maintainer. An automated reviewer may comment when a maintainer asks for it: it gives advice, it never approves or merges. Pull requests are squash-merged.</p><p>Written with an AI assistant? Welcome, under the same bar: you are the author, you read every line, and the evidence shows the checks you ran yourself. The rules a coding agent follows in the repository are in <a href="https://github.com/altasystem-ai/alta/blob/main/AGENTS.md" target="_blank" rel="noreferrer">AGENTS.md</a>.</p>`);
	_push(ssrRenderComponent(_component_NextSteps, { items: [
		{
			title: "Improve the docs",
			text: "How this site is built, and the checks a docs change runs.",
			link: "/contribute/docs",
			kind: "guide"
		},
		{
			title: "Propose a change to a standard",
			text: "A new field or rule starts as an RFC.",
			link: "/contribute/standards",
			kind: "guide"
		},
		{
			title: "Errors of alta lint",
			text: "Every rule, with its fix.",
			link: "/reference/errors",
			kind: "reference"
		}
	] }, null, _parent));
	_push(`</div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("contribute/pull-request.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var pull_request_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, pull_request_default as default };
