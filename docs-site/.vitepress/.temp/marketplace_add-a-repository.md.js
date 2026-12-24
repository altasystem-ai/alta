import { createTextVNode, createVNode, resolveComponent, useSSRContext, withCtx } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/marketplace/add-a-repository.md
var __pageData = JSON.parse("{\"title\":\"Add a repository\",\"description\":\"Make a machine read one more charts repository: add it with its key, fetch its index, list what the machine uses, and remove one without losing anything.\",\"frontmatter\":{\"title\":\"Add a repository\",\"type\":\"guide\",\"description\":\"Make a machine read one more charts repository: add it with its key, fetch its index, list what the machine uses, and remove one without losing anything.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/marketplace/add-a-repository.md\"}]]},\"headers\":[],\"relativePath\":\"marketplace/add-a-repository.md\",\"filePath\":\"marketplace/add-a-repository.md\"}");
var _sfc_main = { name: "marketplace/add-a-repository.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_Prereqs = resolveComponent("Prereqs");
	const _component_Steps = resolveComponent("Steps");
	const _component_Step = resolveComponent("Step");
	const _component_NextSteps = resolveComponent("NextSteps");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="add-a-repository" tabindex="-1">Add a repository <a class="header-anchor" href="#add-a-repository" aria-label="Permalink to “Add a repository”">​</a></h1><p>By the end of this page, your machine reads charts from one more charts repository, and you know how to list, refresh and remove the ones it uses. The store needs none of this: <code>alta</code> knows it from the start as the repository <code>alta</code>.</p><blockquote><p><strong>Alpha.</strong> The store is in alpha: charts repositories, the index format and the review process can still change.</p></blockquote>`);
	_push(ssrRenderComponent(_component_Prereqs, { time: "3 minutes" }, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<ul${_scopeId}><li${_scopeId}>The <code${_scopeId}>alta</code> command, on Node 20 or later: <a href="/start/install"${_scopeId}>install the CLI</a>.</li><li${_scopeId}>The address of the repository&#39;s <code${_scopeId}>index.json</code>, from its maintainers: <code${_scopeId}>https://</code>, with no user name or password in it. Here <code${_scopeId}>https://charts.example.org/index.json</code>, an example address.</li><li${_scopeId}>The repository&#39;s public key, a file its maintainers publish. Here it is saved as <code${_scopeId}>community.pub</code>.</li></ul>`);
			else return [createVNode("ul", null, [
				createVNode("li", null, [
					createTextVNode("The "),
					createVNode("code", null, "alta"),
					createTextVNode(" command, on Node 20 or later: "),
					createVNode("a", { href: "/start/install" }, "install the CLI"),
					createTextVNode(".")
				]),
				createVNode("li", null, [
					createTextVNode("The address of the repository's "),
					createVNode("code", null, "index.json"),
					createTextVNode(", from its maintainers: "),
					createVNode("code", null, "https://"),
					createTextVNode(", with no user name or password in it. Here "),
					createVNode("code", null, "https://charts.example.org/index.json"),
					createTextVNode(", an example address.")
				]),
				createVNode("li", null, [
					createTextVNode("The repository's public key, a file its maintainers publish. Here it is saved as "),
					createVNode("code", null, "community.pub"),
					createTextVNode(".")
				])
			])];
		}),
		_: 1
	}, _parent));
	_push(ssrRenderComponent(_component_Steps, null, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) {
				_push(ssrRenderComponent(_component_Step, {
					title: "Add it",
					id: "add"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>Choose the name: lower-case letters, digits and dashes, 2 to 32 characters, starting with a letter. <code${_scopeId}>--key</code> names the public key file: every index of this repository is checked against it.</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> repo</span><span style="color:#9ECBFF;"${_scopeId}> add</span><span style="color:#9ECBFF;"${_scopeId}> community</span><span style="color:#9ECBFF;"${_scopeId}> https://charts.example.org/index.json</span><span style="color:#79B8FF;"${_scopeId}> --key</span><span style="color:#9ECBFF;"${_scopeId}> community.pub</span></span></code></pre></div></div><div class="alta-code is-output" data-lines="2"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>added community (https://charts.example.org/index.json); nothing was downloaded</span></span>
<span class="line"${_scopeId}><span${_scopeId}>next: alta repo update community</span></span></code></pre></div></div><p${_scopeId}>Adding writes one entry to the list of this machine&#39;s repositories and downloads nothing.</p>`);
						else return [
							createVNode("p", null, [
								createTextVNode("Choose the name: lower-case letters, digits and dashes, 2 to 32 characters, starting with a letter. "),
								createVNode("code", null, "--key"),
								createTextVNode(" names the public key file: every index of this repository is checked against it.")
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, " repo"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " add"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " community"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " https://charts.example.org/index.json"),
									createVNode("span", { style: { "color": "#79B8FF" } }, " --key"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " community.pub")
								])])])
							])]),
							createVNode("div", {
								class: "alta-code is-output",
								"data-lines": "2"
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
									createVNode("span", { class: "line" }, [createVNode("span", null, "added community (https://charts.example.org/index.json); nothing was downloaded")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "next: alta repo update community")])
								])])
							])]),
							createVNode("p", null, "Adding writes one entry to the list of this machine's repositories and downloads nothing.")
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "See what this machine uses",
					id: "list"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> repo</span><span style="color:#9ECBFF;"${_scopeId}> list</span></span></code></pre></div></div><div class="alta-code is-output" data-lines="2"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>alta             - charts  https://registry.altasystem.ai/index.json  never updated (alta repo update)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>community        - charts  https://charts.example.org/index.json  never updated (alta repo update)</span></span></code></pre></div></div><p${_scopeId}>Two repositories: <code${_scopeId}>alta</code>, the store, which every machine knows from the start, and <code${_scopeId}>community</code>, the one you added. Both say <code${_scopeId}>never updated</code>: no index was fetched yet.</p>`);
						else return [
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, " repo"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " list")
								])])])
							])]),
							createVNode("div", {
								class: "alta-code is-output",
								"data-lines": "2"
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
									createVNode("span", { class: "line" }, [createVNode("span", null, "alta             - charts  https://registry.altasystem.ai/index.json  never updated (alta repo update)")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "community        - charts  https://charts.example.org/index.json  never updated (alta repo update)")])
								])])
							])]),
							createVNode("p", null, [
								createTextVNode("Two repositories: "),
								createVNode("code", null, "alta"),
								createTextVNode(", the store, which every machine knows from the start, and "),
								createVNode("code", null, "community"),
								createTextVNode(", the one you added. Both say "),
								createVNode("code", null, "never updated"),
								createTextVNode(": no index was fetched yet.")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Fetch the indexes",
					id: "update"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}><code${_scopeId}>alta repo update</code> fetches the index of the repository you name. Without a name, it fetches the index of every repository, the store included.</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> repo</span><span style="color:#9ECBFF;"${_scopeId}> update</span><span style="color:#9ECBFF;"${_scopeId}> community</span></span></code></pre></div></div><div class="alta-code is-output" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>community: 3 charts (signature verified with the key of community)</span></span></code></pre></div></div><p${_scopeId}><code${_scopeId}>signature verified</code> means the index is the one the repository signed with its key. The list now shows the number of charts and the date:</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> repo</span><span style="color:#9ECBFF;"${_scopeId}> list</span></span></code></pre></div></div><div class="alta-code is-output" data-lines="2"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>alta             - charts  https://registry.altasystem.ai/index.json  never updated (alta repo update)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>community        3 charts  https://charts.example.org/index.json  updated 2026-12-05 09:00</span></span></code></pre></div></div><p${_scopeId}>An update sends nothing about you or the machine: one request per index, with <code${_scopeId}>alta-cli/&lt;version&gt;</code> as its only identifying header. It asks for the index again only if it changed.</p>`);
						else return [
							createVNode("p", null, [createVNode("code", null, "alta repo update"), createTextVNode(" fetches the index of the repository you name. Without a name, it fetches the index of every repository, the store included.")]),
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, " repo"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " update"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " community")
								])])])
							])]),
							createVNode("div", {
								class: "alta-code is-output",
								"data-lines": "1"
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
								}, [createVNode("code", null, [createVNode("span", { class: "line" }, [createVNode("span", null, "community: 3 charts (signature verified with the key of community)")])])])
							])]),
							createVNode("p", null, [createVNode("code", null, "signature verified"), createTextVNode(" means the index is the one the repository signed with its key. The list now shows the number of charts and the date:")]),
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, " repo"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " list")
								])])])
							])]),
							createVNode("div", {
								class: "alta-code is-output",
								"data-lines": "2"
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
									createVNode("span", { class: "line" }, [createVNode("span", null, "alta             - charts  https://registry.altasystem.ai/index.json  never updated (alta repo update)")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "community        3 charts  https://charts.example.org/index.json  updated 2026-12-05 09:00")])
								])])
							])]),
							createVNode("p", null, [
								createTextVNode("An update sends nothing about you or the machine: one request per index, with "),
								createVNode("code", null, "alta-cli/<version>"),
								createTextVNode(" as its only identifying header. It asks for the index again only if it changed.")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Remove it",
					id: "remove"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>Removing forgets the address and moves the cached index to the archive. Nothing is deleted, and the charts already pulled from the repository stay where they are.</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> repo</span><span style="color:#9ECBFF;"${_scopeId}> remove</span><span style="color:#9ECBFF;"${_scopeId}> community</span></span></code></pre></div></div><div class="alta-code is-output" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>removed community; its cached index was moved to ~/.local/share/archive/2026-12-05/repo-community.&lt;time&gt; Charts already pulled from it stay where they are.</span></span></code></pre></div></div>`);
						else return [
							createVNode("p", null, "Removing forgets the address and moves the cached index to the archive. Nothing is deleted, and the charts already pulled from the repository stay where they are."),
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, " repo"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " remove"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " community")
								])])])
							])]),
							createVNode("div", {
								class: "alta-code is-output",
								"data-lines": "1"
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
								}, [createVNode("code", null, [createVNode("span", { class: "line" }, [createVNode("span", null, "removed community; its cached index was moved to ~/.local/share/archive/2026-12-05/repo-community.<time> Charts already pulled from it stay where they are.")])])])
							])])
						];
					}),
					_: 1
				}, _parent, _scopeId));
			} else return [
				createVNode(_component_Step, {
					title: "Add it",
					id: "add"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("Choose the name: lower-case letters, digits and dashes, 2 to 32 characters, starting with a letter. "),
							createVNode("code", null, "--key"),
							createTextVNode(" names the public key file: every index of this repository is checked against it.")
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, " repo"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " add"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " community"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " https://charts.example.org/index.json"),
								createVNode("span", { style: { "color": "#79B8FF" } }, " --key"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " community.pub")
							])])])
						])]),
						createVNode("div", {
							class: "alta-code is-output",
							"data-lines": "2"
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
								createVNode("span", { class: "line" }, [createVNode("span", null, "added community (https://charts.example.org/index.json); nothing was downloaded")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "next: alta repo update community")])
							])])
						])]),
						createVNode("p", null, "Adding writes one entry to the list of this machine's repositories and downloads nothing.")
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "See what this machine uses",
					id: "list"
				}, {
					default: withCtx(() => [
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, " repo"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " list")
							])])])
						])]),
						createVNode("div", {
							class: "alta-code is-output",
							"data-lines": "2"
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
								createVNode("span", { class: "line" }, [createVNode("span", null, "alta             - charts  https://registry.altasystem.ai/index.json  never updated (alta repo update)")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "community        - charts  https://charts.example.org/index.json  never updated (alta repo update)")])
							])])
						])]),
						createVNode("p", null, [
							createTextVNode("Two repositories: "),
							createVNode("code", null, "alta"),
							createTextVNode(", the store, which every machine knows from the start, and "),
							createVNode("code", null, "community"),
							createTextVNode(", the one you added. Both say "),
							createVNode("code", null, "never updated"),
							createTextVNode(": no index was fetched yet.")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Fetch the indexes",
					id: "update"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [createVNode("code", null, "alta repo update"), createTextVNode(" fetches the index of the repository you name. Without a name, it fetches the index of every repository, the store included.")]),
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, " repo"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " update"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " community")
							])])])
						])]),
						createVNode("div", {
							class: "alta-code is-output",
							"data-lines": "1"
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
							}, [createVNode("code", null, [createVNode("span", { class: "line" }, [createVNode("span", null, "community: 3 charts (signature verified with the key of community)")])])])
						])]),
						createVNode("p", null, [createVNode("code", null, "signature verified"), createTextVNode(" means the index is the one the repository signed with its key. The list now shows the number of charts and the date:")]),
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, " repo"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " list")
							])])])
						])]),
						createVNode("div", {
							class: "alta-code is-output",
							"data-lines": "2"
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
								createVNode("span", { class: "line" }, [createVNode("span", null, "alta             - charts  https://registry.altasystem.ai/index.json  never updated (alta repo update)")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "community        3 charts  https://charts.example.org/index.json  updated 2026-12-05 09:00")])
							])])
						])]),
						createVNode("p", null, [
							createTextVNode("An update sends nothing about you or the machine: one request per index, with "),
							createVNode("code", null, "alta-cli/<version>"),
							createTextVNode(" as its only identifying header. It asks for the index again only if it changed.")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Remove it",
					id: "remove"
				}, {
					default: withCtx(() => [
						createVNode("p", null, "Removing forgets the address and moves the cached index to the archive. Nothing is deleted, and the charts already pulled from the repository stay where they are."),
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, " repo"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " remove"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " community")
							])])])
						])]),
						createVNode("div", {
							class: "alta-code is-output",
							"data-lines": "1"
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
							}, [createVNode("code", null, [createVNode("span", { class: "line" }, [createVNode("span", null, "removed community; its cached index was moved to ~/.local/share/archive/2026-12-05/repo-community.<time> Charts already pulled from it stay where they are.")])])])
						])])
					]),
					_: 1
				})
			];
		}),
		_: 1
	}, _parent));
	_push(`<h2 id="the-store-removed-and-put-back" tabindex="-1">The store, removed and put back <a class="header-anchor" href="#the-store-removed-and-put-back" aria-label="Permalink to “The store, removed and put back”">​</a></h2><p>The store is removed like any repository: <code>alta repo remove alta</code>. To put it back, save the file <code>index-key.pub</code> from the root of the <a href="https://github.com/altasystem-ai/registry" target="_blank" rel="noreferrer">community registry</a>, then run <code>alta repo add alta https://registry.altasystem.ai/index.json --key index-key.pub</code>.</p><h2 id="a-repository-without-a-signature" tabindex="-1">A repository without a signature <a class="header-anchor" href="#a-repository-without-a-signature" aria-label="Permalink to “A repository without a signature”">​</a></h2><p><code>alta repo update</code> refuses two cases: an index with no signature next to it, and a signed index from a repository added without <code>--key</code>, because nothing can check that signature.</p><p>For a repository you run yourself, <code>--insecure-unsigned</code> on <code>alta repo add</code> accepts its index anyway, and every use prints a warning. Never use it for an address someone sent you.</p><h2 id="if-something-fails" tabindex="-1">If something fails <a class="header-anchor" href="#if-something-fails" aria-label="Permalink to “If something fails”">​</a></h2><table tabindex="0"><thead><tr><th>Message</th><th>Cause</th><th>Fix</th></tr></thead><tbody><tr><td><code>a repository named community is already there</code></td><td>The name is taken on this machine.</td><td><code>alta repo remove community</code> first, or choose another name.</td></tr><tr><td><code>the address must be an https address</code></td><td>The address is <code>http://</code> or not an address.</td><td>Use the <code>https://</code> address of the <code>index.json</code>.</td></tr><tr><td><code>the address must not carry a user name or a password</code></td><td>The address holds credentials.</td><td>Ask for an address anyone can read.</td></tr><tr><td><code>not updated: … (the previous index is kept)</code></td><td>The index could not be fetched or checked; the sentence says why.</td><td>Fix the cause, then run <code>alta repo update</code> again. Searches keep using the previous index.</td></tr></tbody></table><h2 id="where-things-are-kept" tabindex="-1">Where things are kept <a class="header-anchor" href="#where-things-are-kept" aria-label="Permalink to “Where things are kept”">​</a></h2><table tabindex="0"><thead><tr><th>What</th><th>Where</th></tr></thead><tbody><tr><td>The repositories of this machine</td><td><code>~/.config/alta/repos.json</code>, readable by you only. The file exists once you add or remove one.</td></tr><tr><td>Their indexes, as last fetched</td><td><code>~/.cache/alta/repos/&lt;name&gt;/</code></td></tr><tr><td>The charts you pulled</td><td><code>~/.local/share/alta/charts/&lt;name&gt;/&lt;chart&gt;/</code></td></tr><tr><td>The cached index of a removed repository</td><td><code>~/.local/share/archive/&lt;date&gt;/</code></td></tr></tbody></table>`);
	_push(ssrRenderComponent(_component_NextSteps, { items: [
		{
			title: "Find and install a chart",
			text: "Search the indexes, pull a chart, read its plan.",
			link: "/marketplace/find-and-install",
			kind: "tutorial"
		},
		{
			title: "Run a charts repository",
			text: "Serve an index for a team or a community.",
			link: "/marketplace/run-a-repository",
			kind: "guide"
		},
		{
			title: "alta repo",
			text: "Every subcommand and option.",
			link: "/reference/cli/repo",
			kind: "reference"
		}
	] }, null, _parent));
	_push(`</div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("marketplace/add-a-repository.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var add_a_repository_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, add_a_repository_default as default };
