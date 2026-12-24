import { createTextVNode, createVNode, resolveComponent, useSSRContext, withCtx } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/contribute/docs.md
var __pageData = JSON.parse("{\"title\":\"Improve the docs\",\"description\":\"Run this site on your machine, change a page in English and French, follow the writing rules, and pass the checks that keep every command and output true.\",\"frontmatter\":{\"title\":\"Improve the docs\",\"type\":\"guide\",\"description\":\"Run this site on your machine, change a page in English and French, follow the writing rules, and pass the checks that keep every command and output true.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/contribute/docs.md\"}]]},\"headers\":[],\"relativePath\":\"contribute/docs.md\",\"filePath\":\"contribute/docs.md\"}");
var _sfc_main = { name: "contribute/docs.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_Prereqs = resolveComponent("Prereqs");
	const _component_Steps = resolveComponent("Steps");
	const _component_Step = resolveComponent("Step");
	const _component_NextSteps = resolveComponent("NextSteps");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="improve-the-docs" tabindex="-1">Improve the docs <a class="header-anchor" href="#improve-the-docs" aria-label="Permalink to “Improve the docs”">​</a></h1><p>By the end of this page, a page of this site is changed in both languages, seen live on your machine, and passes the checks CI runs. The rule behind every page: what the docs tell a person to run, someone ran, and what they show as output is what the command printed.</p>`);
	_push(ssrRenderComponent(_component_Prereqs, { time: "10 minutes" }, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<ul${_scopeId}><li${_scopeId}>The repository, installed: see <a href="/contribute/pull-request"${_scopeId}>Open a first pull request</a>.</li></ul>`);
			else return [createVNode("ul", null, [createVNode("li", null, [
				createTextVNode("The repository, installed: see "),
				createVNode("a", { href: "/contribute/pull-request" }, "Open a first pull request"),
				createTextVNode(".")
			])])];
		}),
		_: 1
	}, _parent));
	_push(ssrRenderComponent(_component_Steps, null, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) {
				_push(ssrRenderComponent(_component_Step, {
					title: "Run the site",
					id: "dev"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>The site is built with VitePress, from the <code${_scopeId}>docs-site</code> folder. Start it and open the address it prints; a page reloads as you save it.</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>npm</span><span style="color:#9ECBFF;"${_scopeId}> run</span><span style="color:#9ECBFF;"${_scopeId}> docs:dev</span></span></code></pre></div></div><p${_scopeId}>Every page has an &quot;Edit this page&quot; link at the bottom that opens its file on GitHub.</p>`);
						else return [
							createVNode("p", null, [
								createTextVNode("The site is built with VitePress, from the "),
								createVNode("code", null, "docs-site"),
								createTextVNode(" folder. Start it and open the address it prints; a page reloads as you save it.")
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
									createVNode("span", { style: { "color": "#B392F0" } }, "npm"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " run"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " docs:dev")
								])])])
							])]),
							createVNode("p", null, "Every page has an \"Edit this page\" link at the bottom that opens its file on GitHub.")
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Find the file",
					id: "find"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>A page&#39;s address is its path: <code${_scopeId}>/start/quickstart</code> is <code${_scopeId}>docs-site/start/quickstart.md</code>, and its French version is <code${_scopeId}>docs-site/fr/start/quickstart.md</code>. Two kinds of pages live there:</p><ul${_scopeId}><li${_scopeId}><strong${_scopeId}>Written by hand</strong>: their front matter says <code${_scopeId}>type: guide</code> (or tutorial, concept, reference, index), without quotes. Edit them.</li><li${_scopeId}><strong${_scopeId}>Generated</strong>: the reference of the CLI, the SDK, the author MCP, the errors, the fields of each standard and the troubleshooting page. Their front matter says <code${_scopeId}>type: &quot;reference&quot;</code>, with quotes. Do not edit them: change their source (the standard, the code, or the generator in <code${_scopeId}>docs-site/scripts/</code>), then regenerate.</li></ul><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>npm</span><span style="color:#9ECBFF;"${_scopeId}> run</span><span style="color:#9ECBFF;"${_scopeId}> docs:gen</span></span></code></pre></div></div>`);
						else return [
							createVNode("p", null, [
								createTextVNode("A page's address is its path: "),
								createVNode("code", null, "/start/quickstart"),
								createTextVNode(" is "),
								createVNode("code", null, "docs-site/start/quickstart.md"),
								createTextVNode(", and its French version is "),
								createVNode("code", null, "docs-site/fr/start/quickstart.md"),
								createTextVNode(". Two kinds of pages live there:")
							]),
							createVNode("ul", null, [createVNode("li", null, [
								createVNode("strong", null, "Written by hand"),
								createTextVNode(": their front matter says "),
								createVNode("code", null, "type: guide"),
								createTextVNode(" (or tutorial, concept, reference, index), without quotes. Edit them.")
							]), createVNode("li", null, [
								createVNode("strong", null, "Generated"),
								createTextVNode(": the reference of the CLI, the SDK, the author MCP, the errors, the fields of each standard and the troubleshooting page. Their front matter says "),
								createVNode("code", null, "type: \"reference\""),
								createTextVNode(", with quotes. Do not edit them: change their source (the standard, the code, or the generator in "),
								createVNode("code", null, "docs-site/scripts/"),
								createTextVNode("), then regenerate.")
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
									createVNode("span", { style: { "color": "#B392F0" } }, "npm"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " run"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " docs:gen")
								])])])
							])])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Write the page",
					id: "write"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>Each page does one job and has one type: a tutorial, a guide, a concept or a reference. Seven rules hold on every page:</p><ol${_scopeId}><li${_scopeId}><strong${_scopeId}>The outcome first.</strong> The <code${_scopeId}>description</code> (160 characters at most) and the paragraph under the title say what the reader has at the end: &quot;By the end of this page, …&quot;.</li><li${_scopeId}><strong${_scopeId}>A block to copy within the first screen</strong>, for a tutorial or a guide.</li><li${_scopeId}><strong${_scopeId}>Real output only.</strong> An output is never typed from memory. The line before its block is an example marker: an HTML comment that starts with <code${_scopeId}>example:</code> and names a file (and, for JSON, a pointer such as <code${_scopeId}>#/parts</code>). The build prints the file in place of the block. Outputs come from <code${_scopeId}>docs-site/.generated/</code>, written by a generator that runs the real <code${_scopeId}>alta</code> in a temporary folder. After an output, say what to look at.</li><li${_scopeId}><strong${_scopeId}>One word per thing</strong>: chart, value, need, sign-in, part, proof, repair, grant, release, digest, catalog, repository, index, publisher, locality, owner, plan card, store. The <a href="/reference/glossary"${_scopeId}>glossary</a> defines each one.</li><li${_scopeId}><strong${_scopeId}>A next step at the bottom</strong>: the NextSteps component, with up to three cards that point to existing pages.</li><li${_scopeId}><strong${_scopeId}>English and French twins.</strong> The French page sits at the same path under <code${_scopeId}>docs-site/fr/</code>, with the same headings in the same order, the same commands, the same example markers and the same components.</li><li${_scopeId}><strong${_scopeId}>French addresses nobody.</strong> No &quot;tu&quot;, no &quot;vous&quot;: an instruction is in the infinitive (&quot;Lancer la commande&quot;), a description is impersonal. English says &quot;you&quot;.</li></ol><p${_scopeId}>Write plain sentences, in paragraphs of four lines at most, and use a table when the reader compares things. A page about the standard or the engine names no app. A new page also needs its entry in the sidebar, <code${_scopeId}>docs-site/.vitepress/nav.ts</code>, or the docs tests report it as an orphan.</p><p${_scopeId}>The components (Steps, Prereqs, Callout, NextSteps, ErrorRef) are in <code${_scopeId}>docs-site/.vitepress/theme/components/</code>; look at an existing page of the same type and follow it.</p>`);
						else return [
							createVNode("p", null, "Each page does one job and has one type: a tutorial, a guide, a concept or a reference. Seven rules hold on every page:"),
							createVNode("ol", null, [
								createVNode("li", null, [
									createVNode("strong", null, "The outcome first."),
									createTextVNode(" The "),
									createVNode("code", null, "description"),
									createTextVNode(" (160 characters at most) and the paragraph under the title say what the reader has at the end: \"By the end of this page, …\".")
								]),
								createVNode("li", null, [createVNode("strong", null, "A block to copy within the first screen"), createTextVNode(", for a tutorial or a guide.")]),
								createVNode("li", null, [
									createVNode("strong", null, "Real output only."),
									createTextVNode(" An output is never typed from memory. The line before its block is an example marker: an HTML comment that starts with "),
									createVNode("code", null, "example:"),
									createTextVNode(" and names a file (and, for JSON, a pointer such as "),
									createVNode("code", null, "#/parts"),
									createTextVNode("). The build prints the file in place of the block. Outputs come from "),
									createVNode("code", null, "docs-site/.generated/"),
									createTextVNode(", written by a generator that runs the real "),
									createVNode("code", null, "alta"),
									createTextVNode(" in a temporary folder. After an output, say what to look at.")
								]),
								createVNode("li", null, [
									createVNode("strong", null, "One word per thing"),
									createTextVNode(": chart, value, need, sign-in, part, proof, repair, grant, release, digest, catalog, repository, index, publisher, locality, owner, plan card, store. The "),
									createVNode("a", { href: "/reference/glossary" }, "glossary"),
									createTextVNode(" defines each one.")
								]),
								createVNode("li", null, [createVNode("strong", null, "A next step at the bottom"), createTextVNode(": the NextSteps component, with up to three cards that point to existing pages.")]),
								createVNode("li", null, [
									createVNode("strong", null, "English and French twins."),
									createTextVNode(" The French page sits at the same path under "),
									createVNode("code", null, "docs-site/fr/"),
									createTextVNode(", with the same headings in the same order, the same commands, the same example markers and the same components.")
								]),
								createVNode("li", null, [createVNode("strong", null, "French addresses nobody."), createTextVNode(" No \"tu\", no \"vous\": an instruction is in the infinitive (\"Lancer la commande\"), a description is impersonal. English says \"you\".")])
							]),
							createVNode("p", null, [
								createTextVNode("Write plain sentences, in paragraphs of four lines at most, and use a table when the reader compares things. A page about the standard or the engine names no app. A new page also needs its entry in the sidebar, "),
								createVNode("code", null, "docs-site/.vitepress/nav.ts"),
								createTextVNode(", or the docs tests report it as an orphan.")
							]),
							createVNode("p", null, [
								createTextVNode("The components (Steps, Prereqs, Callout, NextSteps, ErrorRef) are in "),
								createVNode("code", null, "docs-site/.vitepress/theme/components/"),
								createTextVNode("; look at an existing page of the same type and follow it.")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Run the checks",
					id: "checks"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}><code${_scopeId}>docs:build</code> first checks that every generated page is up to date, then builds the site and fails on a dead link. The tests check that every page has its type and its French twin, that no internal word slipped in, that every example marker points at a real value, and that the quickstarts still run as written.</p><div class="alta-code is-terminal" data-lines="3"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>npm</span><span style="color:#9ECBFF;"${_scopeId}> run</span><span style="color:#9ECBFF;"${_scopeId}> docs:build</span></span>
<span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>npx</span><span style="color:#9ECBFF;"${_scopeId}> vitest</span><span style="color:#9ECBFF;"${_scopeId}> run</span><span style="color:#9ECBFF;"${_scopeId}> tests/docs-site.test.ts</span><span style="color:#9ECBFF;"${_scopeId}> tests/docs-snippets.test.ts</span></span>
<span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>node</span><span style="color:#9ECBFF;"${_scopeId}> docs-site/scripts/audit.mjs</span></span></code></pre></div></div><p${_scopeId}>The last command scores every page against the rules above (outcome first, a block to copy, real output, a next step, a French twin, one word per thing) and prints what each page misses. Run every command your page tells a reader to run, the way they would, in a temporary folder.</p><p${_scopeId}>While you write, <code${_scopeId}>npm run check:changed</code> runs the docs build and the vocabulary test only when a page changed.</p>`);
						else return [
							createVNode("p", null, [createVNode("code", null, "docs:build"), createTextVNode(" first checks that every generated page is up to date, then builds the site and fails on a dead link. The tests check that every page has its type and its French twin, that no internal word slipped in, that every example marker points at a real value, and that the quickstarts still run as written.")]),
							createVNode("div", {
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
										createVNode("span", { style: { "color": "#B392F0" } }, "npm"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " run"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " docs:build")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#B392F0" } }, "npx"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " vitest"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " run"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " tests/docs-site.test.ts"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " tests/docs-snippets.test.ts")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#B392F0" } }, "node"), createVNode("span", { style: { "color": "#9ECBFF" } }, " docs-site/scripts/audit.mjs")])
								])])
							])]),
							createVNode("p", null, "The last command scores every page against the rules above (outcome first, a block to copy, real output, a next step, a French twin, one word per thing) and prints what each page misses. Run every command your page tells a reader to run, the way they would, in a temporary folder."),
							createVNode("p", null, [
								createTextVNode("While you write, "),
								createVNode("code", null, "npm run check:changed"),
								createTextVNode(" runs the docs build and the vocabulary test only when a page changed.")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
			} else return [
				createVNode(_component_Step, {
					title: "Run the site",
					id: "dev"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("The site is built with VitePress, from the "),
							createVNode("code", null, "docs-site"),
							createTextVNode(" folder. Start it and open the address it prints; a page reloads as you save it.")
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
								createVNode("span", { style: { "color": "#B392F0" } }, "npm"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " run"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " docs:dev")
							])])])
						])]),
						createVNode("p", null, "Every page has an \"Edit this page\" link at the bottom that opens its file on GitHub.")
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Find the file",
					id: "find"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("A page's address is its path: "),
							createVNode("code", null, "/start/quickstart"),
							createTextVNode(" is "),
							createVNode("code", null, "docs-site/start/quickstart.md"),
							createTextVNode(", and its French version is "),
							createVNode("code", null, "docs-site/fr/start/quickstart.md"),
							createTextVNode(". Two kinds of pages live there:")
						]),
						createVNode("ul", null, [createVNode("li", null, [
							createVNode("strong", null, "Written by hand"),
							createTextVNode(": their front matter says "),
							createVNode("code", null, "type: guide"),
							createTextVNode(" (or tutorial, concept, reference, index), without quotes. Edit them.")
						]), createVNode("li", null, [
							createVNode("strong", null, "Generated"),
							createTextVNode(": the reference of the CLI, the SDK, the author MCP, the errors, the fields of each standard and the troubleshooting page. Their front matter says "),
							createVNode("code", null, "type: \"reference\""),
							createTextVNode(", with quotes. Do not edit them: change their source (the standard, the code, or the generator in "),
							createVNode("code", null, "docs-site/scripts/"),
							createTextVNode("), then regenerate.")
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
								createVNode("span", { style: { "color": "#B392F0" } }, "npm"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " run"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " docs:gen")
							])])])
						])])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Write the page",
					id: "write"
				}, {
					default: withCtx(() => [
						createVNode("p", null, "Each page does one job and has one type: a tutorial, a guide, a concept or a reference. Seven rules hold on every page:"),
						createVNode("ol", null, [
							createVNode("li", null, [
								createVNode("strong", null, "The outcome first."),
								createTextVNode(" The "),
								createVNode("code", null, "description"),
								createTextVNode(" (160 characters at most) and the paragraph under the title say what the reader has at the end: \"By the end of this page, …\".")
							]),
							createVNode("li", null, [createVNode("strong", null, "A block to copy within the first screen"), createTextVNode(", for a tutorial or a guide.")]),
							createVNode("li", null, [
								createVNode("strong", null, "Real output only."),
								createTextVNode(" An output is never typed from memory. The line before its block is an example marker: an HTML comment that starts with "),
								createVNode("code", null, "example:"),
								createTextVNode(" and names a file (and, for JSON, a pointer such as "),
								createVNode("code", null, "#/parts"),
								createTextVNode("). The build prints the file in place of the block. Outputs come from "),
								createVNode("code", null, "docs-site/.generated/"),
								createTextVNode(", written by a generator that runs the real "),
								createVNode("code", null, "alta"),
								createTextVNode(" in a temporary folder. After an output, say what to look at.")
							]),
							createVNode("li", null, [
								createVNode("strong", null, "One word per thing"),
								createTextVNode(": chart, value, need, sign-in, part, proof, repair, grant, release, digest, catalog, repository, index, publisher, locality, owner, plan card, store. The "),
								createVNode("a", { href: "/reference/glossary" }, "glossary"),
								createTextVNode(" defines each one.")
							]),
							createVNode("li", null, [createVNode("strong", null, "A next step at the bottom"), createTextVNode(": the NextSteps component, with up to three cards that point to existing pages.")]),
							createVNode("li", null, [
								createVNode("strong", null, "English and French twins."),
								createTextVNode(" The French page sits at the same path under "),
								createVNode("code", null, "docs-site/fr/"),
								createTextVNode(", with the same headings in the same order, the same commands, the same example markers and the same components.")
							]),
							createVNode("li", null, [createVNode("strong", null, "French addresses nobody."), createTextVNode(" No \"tu\", no \"vous\": an instruction is in the infinitive (\"Lancer la commande\"), a description is impersonal. English says \"you\".")])
						]),
						createVNode("p", null, [
							createTextVNode("Write plain sentences, in paragraphs of four lines at most, and use a table when the reader compares things. A page about the standard or the engine names no app. A new page also needs its entry in the sidebar, "),
							createVNode("code", null, "docs-site/.vitepress/nav.ts"),
							createTextVNode(", or the docs tests report it as an orphan.")
						]),
						createVNode("p", null, [
							createTextVNode("The components (Steps, Prereqs, Callout, NextSteps, ErrorRef) are in "),
							createVNode("code", null, "docs-site/.vitepress/theme/components/"),
							createTextVNode("; look at an existing page of the same type and follow it.")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Run the checks",
					id: "checks"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [createVNode("code", null, "docs:build"), createTextVNode(" first checks that every generated page is up to date, then builds the site and fails on a dead link. The tests check that every page has its type and its French twin, that no internal word slipped in, that every example marker points at a real value, and that the quickstarts still run as written.")]),
						createVNode("div", {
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
									createVNode("span", { style: { "color": "#B392F0" } }, "npm"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " run"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " docs:build")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#B392F0" } }, "npx"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " vitest"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " run"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " tests/docs-site.test.ts"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " tests/docs-snippets.test.ts")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#B392F0" } }, "node"), createVNode("span", { style: { "color": "#9ECBFF" } }, " docs-site/scripts/audit.mjs")])
							])])
						])]),
						createVNode("p", null, "The last command scores every page against the rules above (outcome first, a block to copy, real output, a next step, a French twin, one word per thing) and prints what each page misses. Run every command your page tells a reader to run, the way they would, in a temporary folder."),
						createVNode("p", null, [
							createTextVNode("While you write, "),
							createVNode("code", null, "npm run check:changed"),
							createTextVNode(" runs the docs build and the vocabulary test only when a page changed.")
						])
					]),
					_: 1
				})
			];
		}),
		_: 1
	}, _parent));
	_push(`<p>Then open the pull request as for any change: <a href="/contribute/pull-request">Open a first pull request</a>. A docs change needs the evidence too: the checks above, and a screenshot of the page in light and dark mode if you changed how it looks.</p>`);
	_push(ssrRenderComponent(_component_NextSteps, { items: [
		{
			title: "Open a first pull request",
			text: "The checks, the CLA, the evidence, the review.",
			link: "/contribute/pull-request",
			kind: "guide"
		},
		{
			title: "Glossary",
			text: "The one word for each thing, with its definition.",
			link: "/reference/glossary",
			kind: "reference"
		},
		{
			title: "Errors of alta lint",
			text: "The generated page every lint message links to.",
			link: "/reference/errors",
			kind: "reference"
		}
	] }, null, _parent));
	_push(`</div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("contribute/docs.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var docs_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, docs_default as default };
