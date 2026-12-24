import { createTextVNode, createVNode, resolveComponent, useSSRContext, withCtx } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/marketplace/find-and-install.md
var __pageData = JSON.parse("{\"title\":\"Find and install a chart\",\"description\":\"Fetch the index of a charts repository, search it offline, pull a chart with its digest checked, and read its install plan before anything changes.\",\"frontmatter\":{\"title\":\"Find and install a chart\",\"type\":\"tutorial\",\"description\":\"Fetch the index of a charts repository, search it offline, pull a chart with its digest checked, and read its install plan before anything changes.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/marketplace/find-and-install.md\"}]]},\"headers\":[],\"relativePath\":\"marketplace/find-and-install.md\",\"filePath\":\"marketplace/find-and-install.md\"}");
var _sfc_main = { name: "marketplace/find-and-install.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_Prereqs = resolveComponent("Prereqs");
	const _component_Steps = resolveComponent("Steps");
	const _component_Step = resolveComponent("Step");
	const _component_NextSteps = resolveComponent("NextSteps");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="find-and-install-a-chart" tabindex="-1">Find and install a chart <a class="header-anchor" href="#find-and-install-a-chart" aria-label="Permalink to “Find and install a chart”">​</a></h1><p>By the end of this page, a chart from a charts repository is on your machine with its digest checked, and you have read its install plan. Nothing is installed until you run the last command again with <code>--yes</code>.</p><blockquote><p><strong>Alpha.</strong> The store is in alpha: charts repositories, the index format and the review process can still change.</p></blockquote>`);
	_push(ssrRenderComponent(_component_Prereqs, { time: "5 minutes" }, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<ul${_scopeId}><li${_scopeId}>The <code${_scopeId}>alta</code> command, on Node 20 or later: <a href="/start/install"${_scopeId}>install the CLI</a>.</li><li${_scopeId}>For the last step, Alta OS running on the machine: <code${_scopeId}>alta install</code> goes through its server (<a href="/start/first-install"${_scopeId}>Install a chart on a Mac</a>).</li></ul>`);
			else return [createVNode("ul", null, [createVNode("li", null, [
				createTextVNode("The "),
				createVNode("code", null, "alta"),
				createTextVNode(" command, on Node 20 or later: "),
				createVNode("a", { href: "/start/install" }, "install the CLI"),
				createTextVNode(".")
			]), createVNode("li", null, [
				createTextVNode("For the last step, Alta OS running on the machine: "),
				createVNode("code", null, "alta install"),
				createTextVNode(" goes through its server ("),
				createVNode("a", { href: "/start/first-install" }, "Install a chart on a Mac"),
				createTextVNode(").")
			])])];
		}),
		_: 1
	}, _parent));
	_push(`<h2 id="with-the-store-start-at-step-2" tabindex="-1">With the store, start at step 2 <a class="header-anchor" href="#with-the-store-start-at-step-2" aria-label="Permalink to “With the store, start at step 2”">​</a></h2><p>The steps below use an example repository of three charts, <code>https://charts.example.org/index.json</code>, so that every reader sees the same outputs. It is an example address, not a live repository. To run the steps for real, use the store: <code>alta</code> already knows it as the repository <code>alta</code>, with its key.</p><table tabindex="0"><thead><tr><th>Step</th><th>On this page</th><th>With the store</th></tr></thead><tbody><tr><td>1</td><td><code>alta repo add community … --key community.pub</code></td><td>nothing to do</td></tr><tr><td>2</td><td><code>alta repo update community</code></td><td><code>alta repo update alta</code></td></tr><tr><td>3</td><td><code>alta search notes</code></td><td>the same</td></tr><tr><td>4</td><td><code>alta pull sky-notes</code></td><td><code>alta pull note-keeper</code></td></tr><tr><td>5</td><td><code>alta install sky-notes</code></td><td><code>alta install note-keeper</code></td></tr></tbody></table><p>Without the <code>alta</code> command, the page of the machine does steps 2 and 4 for every chart of the store: in Alta OS, <strong>Charts</strong>, then <strong>Update the catalog</strong>. It shows what it downloads and where it writes before anything happens, and installs nothing. The charts then appear in the catalog, each added with its own agreement.</p>`);
	_push(ssrRenderComponent(_component_Steps, null, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) {
				_push(ssrRenderComponent(_component_Step, {
					title: "Add the repository",
					id: "add"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>Save the repository&#39;s public key first. Its maintainers publish it next to the index (here <code${_scopeId}>https://charts.example.org/repo-key.pub</code>) or on the repository&#39;s page. Keep it as <code${_scopeId}>community.pub</code> in the folder you run the commands from.</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> repo</span><span style="color:#9ECBFF;"${_scopeId}> add</span><span style="color:#9ECBFF;"${_scopeId}> community</span><span style="color:#9ECBFF;"${_scopeId}> https://charts.example.org/index.json</span><span style="color:#79B8FF;"${_scopeId}> --key</span><span style="color:#9ECBFF;"${_scopeId}> community.pub</span></span></code></pre></div></div><div class="alta-code is-output" data-lines="2"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>added community (https://charts.example.org/index.json); nothing was downloaded</span></span>
<span class="line"${_scopeId}><span${_scopeId}>next: alta repo update community</span></span></code></pre></div></div><p${_scopeId}><code${_scopeId}>nothing was downloaded</code>: the command only records the name, the address and the key. Every index of this repository is checked against that key from now on.</p>`);
						else return [
							createVNode("p", null, [
								createTextVNode("Save the repository's public key first. Its maintainers publish it next to the index (here "),
								createVNode("code", null, "https://charts.example.org/repo-key.pub"),
								createTextVNode(") or on the repository's page. Keep it as "),
								createVNode("code", null, "community.pub"),
								createTextVNode(" in the folder you run the commands from.")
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
							createVNode("p", null, [createVNode("code", null, "nothing was downloaded"), createTextVNode(": the command only records the name, the address and the key. Every index of this repository is checked against that key from now on.")])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Fetch its index",
					id: "update"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}><code${_scopeId}>alta repo update</code> downloads the index and the signature served next to it, then checks the signature with the repository&#39;s key. This command and <code${_scopeId}>alta pull</code> are the only two that use the network.</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> repo</span><span style="color:#9ECBFF;"${_scopeId}> update</span><span style="color:#9ECBFF;"${_scopeId}> community</span></span></code></pre></div></div><div class="alta-code is-output" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>community: 3 charts (signature verified with the key of community)</span></span></code></pre></div></div><p${_scopeId}><code${_scopeId}>signature verified</code> means the index is the one the repository signed. With a bad signature, a signature made with another key, or none at all, the index is refused and the one fetched before is kept.</p>`);
						else return [
							createVNode("p", null, [
								createVNode("code", null, "alta repo update"),
								createTextVNode(" downloads the index and the signature served next to it, then checks the signature with the repository's key. This command and "),
								createVNode("code", null, "alta pull"),
								createTextVNode(" are the only two that use the network.")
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
							createVNode("p", null, [createVNode("code", null, "signature verified"), createTextVNode(" means the index is the one the repository signed. With a bad signature, a signature made with another key, or none at all, the index is refused and the one fetched before is kept.")])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Search",
					id: "search"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}><code${_scopeId}>alta search</code> reads the indexes already fetched, offline. Each word must be found in the id, the title, the summary or the keywords.</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> search</span><span style="color:#9ECBFF;"${_scopeId}> notes</span></span></code></pre></div></div><div class="alta-code is-output" data-lines="2"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>CHART                    VERSION    KIND        LOCALITY        REPO           SUMMARY</span></span>
<span class="line"${_scopeId}><span${_scopeId}>sky-notes                0.1.0      agent       cloud           community      An agent that keeps short notes of what it is asked to remember.</span></span></code></pre></div></div><p${_scopeId}>Look at the <strong${_scopeId}>LOCALITY</strong> column. It says how much the chart needs the network once installed: <code${_scopeId}>local</code> works with the network off, <code${_scopeId}>local-first</code> uses it only for extras, <code${_scopeId}>cloud</code> needs the services it lists. To see only what works offline:</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> search</span><span style="color:#79B8FF;"${_scopeId}> --locality</span><span style="color:#9ECBFF;"${_scopeId}> local</span></span></code></pre></div></div><div class="alta-code is-output" data-lines="2"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>CHART                    VERSION    KIND        LOCALITY        REPO           SUMMARY</span></span>
<span class="line"${_scopeId}><span${_scopeId}>night-reading            1.0.0      content     local           community      One quest a night: read ten pages before sleep.</span></span></code></pre></div></div><table tabindex="0"${_scopeId}><thead${_scopeId}><tr${_scopeId}><th${_scopeId}>Filter</th><th${_scopeId}>Keeps</th></tr></thead><tbody${_scopeId}><tr${_scopeId}><td${_scopeId}><code${_scopeId}>--kind agent</code></td><td${_scopeId}>one kind of chart</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>--tier verified</code></td><td${_scopeId}>the charts of publishers of that tier: <code${_scopeId}>official</code>, <code${_scopeId}>verified</code> or <code${_scopeId}>community</code></td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>--free</code></td><td${_scopeId}>free charts</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>--fits</code></td><td${_scopeId}>the charts that support this machine</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>--repo community</code></td><td${_scopeId}>one repository</td></tr></tbody></table><p${_scopeId}>Add <code${_scopeId}>--json</code> for a script: it also gives the publisher&#39;s tier and why a version is not installable. See <a href="/charts/concepts/locality"${_scopeId}>Locality and online services</a>.</p>`);
						else return [
							createVNode("p", null, [createVNode("code", null, "alta search"), createTextVNode(" reads the indexes already fetched, offline. Each word must be found in the id, the title, the summary or the keywords.")]),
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, " search"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " notes")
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
									createVNode("span", { class: "line" }, [createVNode("span", null, "CHART                    VERSION    KIND        LOCALITY        REPO           SUMMARY")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "sky-notes                0.1.0      agent       cloud           community      An agent that keeps short notes of what it is asked to remember.")])
								])])
							])]),
							createVNode("p", null, [
								createTextVNode("Look at the "),
								createVNode("strong", null, "LOCALITY"),
								createTextVNode(" column. It says how much the chart needs the network once installed: "),
								createVNode("code", null, "local"),
								createTextVNode(" works with the network off, "),
								createVNode("code", null, "local-first"),
								createTextVNode(" uses it only for extras, "),
								createVNode("code", null, "cloud"),
								createTextVNode(" needs the services it lists. To see only what works offline:")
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, " search"),
									createVNode("span", { style: { "color": "#79B8FF" } }, " --locality"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " local")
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
									createVNode("span", { class: "line" }, [createVNode("span", null, "CHART                    VERSION    KIND        LOCALITY        REPO           SUMMARY")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "night-reading            1.0.0      content     local           community      One quest a night: read ten pages before sleep.")])
								])])
							])]),
							createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [createVNode("th", null, "Filter"), createVNode("th", null, "Keeps")])]), createVNode("tbody", null, [
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "--kind agent")]), createVNode("td", null, "one kind of chart")]),
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "--tier verified")]), createVNode("td", null, [
									createTextVNode("the charts of publishers of that tier: "),
									createVNode("code", null, "official"),
									createTextVNode(", "),
									createVNode("code", null, "verified"),
									createTextVNode(" or "),
									createVNode("code", null, "community")
								])]),
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "--free")]), createVNode("td", null, "free charts")]),
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "--fits")]), createVNode("td", null, "the charts that support this machine")]),
								createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "--repo community")]), createVNode("td", null, "one repository")])
							])]),
							createVNode("p", null, [
								createTextVNode("Add "),
								createVNode("code", null, "--json"),
								createTextVNode(" for a script: it also gives the publisher's tier and why a version is not installable. See "),
								createVNode("a", { href: "/charts/concepts/locality" }, "Locality and online services"),
								createTextVNode(".")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Pull the chart",
					id: "pull"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}><code${_scopeId}>alta pull</code> downloads the chart&#39;s archive, checks its sha256 and the digest of its files against the index, runs the checks of <code${_scopeId}>alta lint</code>, and keeps the folder for <code${_scopeId}>alta install</code>.</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> pull</span><span style="color:#9ECBFF;"${_scopeId}> sky-notes</span></span></code></pre></div></div><div class="alta-code is-output" data-lines="3"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>pulled sky-notes 0.1.0 from community into ~/.local/share/alta/charts/community/sky-notes</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  archive sha256 and tree digest match the index; alta lint passes</span></span>
<span class="line"${_scopeId}><span${_scopeId}>next: alta install sky-notes (through the machine&#39;s server, with your yes)</span></span></code></pre></div></div><p${_scopeId}>The second line is the proof that the files are the reviewed ones: the digests match the index. If one check fails, nothing is kept. To read a pulled chart before installing it, run <code${_scopeId}>alta chart inspect sky-notes</code>: it prints the publisher, the licence, the risk level and what each agent may do.</p><p${_scopeId}>A version whose review is not finished cannot be pulled. Pulling <code${_scopeId}>tea-timer</code> from the same repository prints:</p><div class="alta-code is-output" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>tea-timer 0.1.0 is not installable: its review is not finished: nothing is installable while a review is pending</span></span></code></pre></div></div>`);
						else return [
							createVNode("p", null, [
								createVNode("code", null, "alta pull"),
								createTextVNode(" downloads the chart's archive, checks its sha256 and the digest of its files against the index, runs the checks of "),
								createVNode("code", null, "alta lint"),
								createTextVNode(", and keeps the folder for "),
								createVNode("code", null, "alta install"),
								createTextVNode(".")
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, " pull"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " sky-notes")
								])])])
							])]),
							createVNode("div", {
								class: "alta-code is-output",
								"data-lines": "3"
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
									createVNode("span", { class: "line" }, [createVNode("span", null, "pulled sky-notes 0.1.0 from community into ~/.local/share/alta/charts/community/sky-notes")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  archive sha256 and tree digest match the index; alta lint passes")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "next: alta install sky-notes (through the machine's server, with your yes)")])
								])])
							])]),
							createVNode("p", null, [
								createTextVNode("The second line is the proof that the files are the reviewed ones: the digests match the index. If one check fails, nothing is kept. To read a pulled chart before installing it, run "),
								createVNode("code", null, "alta chart inspect sky-notes"),
								createTextVNode(": it prints the publisher, the licence, the risk level and what each agent may do.")
							]),
							createVNode("p", null, [
								createTextVNode("A version whose review is not finished cannot be pulled. Pulling "),
								createVNode("code", null, "tea-timer"),
								createTextVNode(" from the same repository prints:")
							]),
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
								}, [createVNode("code", null, [createVNode("span", { class: "line" }, [createVNode("span", null, "tea-timer 0.1.0 is not installable: its review is not finished: nothing is installable while a review is pending")])])])
							])])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Read the plan, then install",
					id: "install"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}><code${_scopeId}>alta install</code> asks the server of Alta OS for the plan: what the chart needs, its risk level with the reasons, what goes online, its sign-ins, each part with how it is undone, its proofs and its repairs.</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> install</span><span style="color:#9ECBFF;"${_scopeId}> sky-notes</span></span></code></pre></div></div><div class="alta-code is-output fold-m" data-lines="25"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>sky-notes 0.1.0 (agent) on http://127.0.0.1:8790: installable</span></span>
<span class="line"${_scopeId}><span${_scopeId}>needs:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  Thinking with the Claude subscription, a strong model · change</span></span>
<span class="line"${_scopeId}><span${_scopeId}>risk:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  Risk: medium. The reasons are below.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - It installs programs on this machine.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - It needs a sign-in (Claude).</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - An agent may reach the network where it chooses (channel.send).</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - It talks to online services while it runs (Claude).</span></span>
<span class="line"${_scopeId}><span${_scopeId}>network:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  Needs online services to work.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - Claude: It thinks with the Claude subscription: what it is asked goes to Claude. A paid account is needed. What leaves this machine: what it is asked.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>sign-ins:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  need-claude          signin.cli</span></span>
<span class="line"${_scopeId}><span${_scopeId}>parts:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  bind-need-mind       runtime.bind {&quot;kind&quot;:&quot;mind&quot;,&quot;provider&quot;:&quot;claude&quot;}   no undo</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  agent                agent.create {&quot;agent&quot;:&quot;helper&quot;,&quot;chart&quot;:&quot;sky-notes&quot;}   undo: agent.archive</span></span>
<span class="line"${_scopeId}><span${_scopeId}>proofs:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  model</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  agent helper</span></span>
<span class="line"${_scopeId}><span${_scopeId}>repairs (policy auto, the default):</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  Always asked:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - Sign in to Claude again: a person must act.</span></span>
<span class="line"${_scopeId}><span${_scopeId}></span></span>
<span class="line"${_scopeId}><span${_scopeId}>Nothing changed. Run it again with --yes to install: each part runs as planned above, nothing else.</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"${_scopeId}><span class="en"${_scopeId}>Show all 25 lines</span><span class="fr"${_scopeId}>Afficher les 25 lignes</span></button></div><p${_scopeId}>The last line says <code${_scopeId}>Nothing changed</code>: without <code${_scopeId}>--yes</code>, the command only prints the plan. Read <code${_scopeId}>risk:</code> and <code${_scopeId}>network:</code> first. When the plan is the one you expect, run <code${_scopeId}>alta install sky-notes --yes</code>: each part runs in order, then its proofs are shown.</p>`);
						else return [
							createVNode("p", null, [createVNode("code", null, "alta install"), createTextVNode(" asks the server of Alta OS for the plan: what the chart needs, its risk level with the reasons, what goes online, its sign-ins, each part with how it is undone, its proofs and its repairs.")]),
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, " install"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " sky-notes")
								])])])
							])]),
							createVNode("div", {
								class: "alta-code is-output fold-m",
								"data-lines": "25"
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
										createVNode("span", { class: "line" }, [createVNode("span", null, "sky-notes 0.1.0 (agent) on http://127.0.0.1:8790: installable")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "needs:")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  Thinking with the Claude subscription, a strong model · change")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "risk:")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  Risk: medium. The reasons are below.")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  - It installs programs on this machine.")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  - It needs a sign-in (Claude).")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  - An agent may reach the network where it chooses (channel.send).")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  - It talks to online services while it runs (Claude).")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "network:")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  Needs online services to work.")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  - Claude: It thinks with the Claude subscription: what it is asked goes to Claude. A paid account is needed. What leaves this machine: what it is asked.")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "sign-ins:")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  need-claude          signin.cli")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "parts:")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  bind-need-mind       runtime.bind {\"kind\":\"mind\",\"provider\":\"claude\"}   no undo")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  agent                agent.create {\"agent\":\"helper\",\"chart\":\"sky-notes\"}   undo: agent.archive")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "proofs:")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  model")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  agent helper")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "repairs (policy auto, the default):")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  Always asked:")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  - Sign in to Claude again: a person must act.")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "Nothing changed. Run it again with --yes to install: each part runs as planned above, nothing else.")])
									])])
								]),
								createVNode("button", {
									class: "alta-code-unfold",
									type: "button",
									"aria-expanded": "false",
									onclick: "this.parentElement.classList.remove('fold-d','fold-m');this.setAttribute('aria-expanded','true')"
								}, [createVNode("span", { class: "en" }, "Show all 25 lines"), createVNode("span", { class: "fr" }, "Afficher les 25 lignes")])
							]),
							createVNode("p", null, [
								createTextVNode("The last line says "),
								createVNode("code", null, "Nothing changed"),
								createTextVNode(": without "),
								createVNode("code", null, "--yes"),
								createTextVNode(", the command only prints the plan. Read "),
								createVNode("code", null, "risk:"),
								createTextVNode(" and "),
								createVNode("code", null, "network:"),
								createTextVNode(" first. When the plan is the one you expect, run "),
								createVNode("code", null, "alta install sky-notes --yes"),
								createTextVNode(": each part runs in order, then its proofs are shown.")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
			} else return [
				createVNode(_component_Step, {
					title: "Add the repository",
					id: "add"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("Save the repository's public key first. Its maintainers publish it next to the index (here "),
							createVNode("code", null, "https://charts.example.org/repo-key.pub"),
							createTextVNode(") or on the repository's page. Keep it as "),
							createVNode("code", null, "community.pub"),
							createTextVNode(" in the folder you run the commands from.")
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
						createVNode("p", null, [createVNode("code", null, "nothing was downloaded"), createTextVNode(": the command only records the name, the address and the key. Every index of this repository is checked against that key from now on.")])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Fetch its index",
					id: "update"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createVNode("code", null, "alta repo update"),
							createTextVNode(" downloads the index and the signature served next to it, then checks the signature with the repository's key. This command and "),
							createVNode("code", null, "alta pull"),
							createTextVNode(" are the only two that use the network.")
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
						createVNode("p", null, [createVNode("code", null, "signature verified"), createTextVNode(" means the index is the one the repository signed. With a bad signature, a signature made with another key, or none at all, the index is refused and the one fetched before is kept.")])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Search",
					id: "search"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [createVNode("code", null, "alta search"), createTextVNode(" reads the indexes already fetched, offline. Each word must be found in the id, the title, the summary or the keywords.")]),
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, " search"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " notes")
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
								createVNode("span", { class: "line" }, [createVNode("span", null, "CHART                    VERSION    KIND        LOCALITY        REPO           SUMMARY")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "sky-notes                0.1.0      agent       cloud           community      An agent that keeps short notes of what it is asked to remember.")])
							])])
						])]),
						createVNode("p", null, [
							createTextVNode("Look at the "),
							createVNode("strong", null, "LOCALITY"),
							createTextVNode(" column. It says how much the chart needs the network once installed: "),
							createVNode("code", null, "local"),
							createTextVNode(" works with the network off, "),
							createVNode("code", null, "local-first"),
							createTextVNode(" uses it only for extras, "),
							createVNode("code", null, "cloud"),
							createTextVNode(" needs the services it lists. To see only what works offline:")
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, " search"),
								createVNode("span", { style: { "color": "#79B8FF" } }, " --locality"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " local")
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
								createVNode("span", { class: "line" }, [createVNode("span", null, "CHART                    VERSION    KIND        LOCALITY        REPO           SUMMARY")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "night-reading            1.0.0      content     local           community      One quest a night: read ten pages before sleep.")])
							])])
						])]),
						createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [createVNode("th", null, "Filter"), createVNode("th", null, "Keeps")])]), createVNode("tbody", null, [
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "--kind agent")]), createVNode("td", null, "one kind of chart")]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "--tier verified")]), createVNode("td", null, [
								createTextVNode("the charts of publishers of that tier: "),
								createVNode("code", null, "official"),
								createTextVNode(", "),
								createVNode("code", null, "verified"),
								createTextVNode(" or "),
								createVNode("code", null, "community")
							])]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "--free")]), createVNode("td", null, "free charts")]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "--fits")]), createVNode("td", null, "the charts that support this machine")]),
							createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "--repo community")]), createVNode("td", null, "one repository")])
						])]),
						createVNode("p", null, [
							createTextVNode("Add "),
							createVNode("code", null, "--json"),
							createTextVNode(" for a script: it also gives the publisher's tier and why a version is not installable. See "),
							createVNode("a", { href: "/charts/concepts/locality" }, "Locality and online services"),
							createTextVNode(".")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Pull the chart",
					id: "pull"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createVNode("code", null, "alta pull"),
							createTextVNode(" downloads the chart's archive, checks its sha256 and the digest of its files against the index, runs the checks of "),
							createVNode("code", null, "alta lint"),
							createTextVNode(", and keeps the folder for "),
							createVNode("code", null, "alta install"),
							createTextVNode(".")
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, " pull"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " sky-notes")
							])])])
						])]),
						createVNode("div", {
							class: "alta-code is-output",
							"data-lines": "3"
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
								createVNode("span", { class: "line" }, [createVNode("span", null, "pulled sky-notes 0.1.0 from community into ~/.local/share/alta/charts/community/sky-notes")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "  archive sha256 and tree digest match the index; alta lint passes")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "next: alta install sky-notes (through the machine's server, with your yes)")])
							])])
						])]),
						createVNode("p", null, [
							createTextVNode("The second line is the proof that the files are the reviewed ones: the digests match the index. If one check fails, nothing is kept. To read a pulled chart before installing it, run "),
							createVNode("code", null, "alta chart inspect sky-notes"),
							createTextVNode(": it prints the publisher, the licence, the risk level and what each agent may do.")
						]),
						createVNode("p", null, [
							createTextVNode("A version whose review is not finished cannot be pulled. Pulling "),
							createVNode("code", null, "tea-timer"),
							createTextVNode(" from the same repository prints:")
						]),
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
							}, [createVNode("code", null, [createVNode("span", { class: "line" }, [createVNode("span", null, "tea-timer 0.1.0 is not installable: its review is not finished: nothing is installable while a review is pending")])])])
						])])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Read the plan, then install",
					id: "install"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [createVNode("code", null, "alta install"), createTextVNode(" asks the server of Alta OS for the plan: what the chart needs, its risk level with the reasons, what goes online, its sign-ins, each part with how it is undone, its proofs and its repairs.")]),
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, " install"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " sky-notes")
							])])])
						])]),
						createVNode("div", {
							class: "alta-code is-output fold-m",
							"data-lines": "25"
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
									createVNode("span", { class: "line" }, [createVNode("span", null, "sky-notes 0.1.0 (agent) on http://127.0.0.1:8790: installable")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "needs:")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  Thinking with the Claude subscription, a strong model · change")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "risk:")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  Risk: medium. The reasons are below.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - It installs programs on this machine.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - It needs a sign-in (Claude).")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - An agent may reach the network where it chooses (channel.send).")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - It talks to online services while it runs (Claude).")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "network:")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  Needs online services to work.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - Claude: It thinks with the Claude subscription: what it is asked goes to Claude. A paid account is needed. What leaves this machine: what it is asked.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "sign-ins:")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  need-claude          signin.cli")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "parts:")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  bind-need-mind       runtime.bind {\"kind\":\"mind\",\"provider\":\"claude\"}   no undo")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  agent                agent.create {\"agent\":\"helper\",\"chart\":\"sky-notes\"}   undo: agent.archive")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "proofs:")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  model")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  agent helper")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "repairs (policy auto, the default):")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  Always asked:")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  - Sign in to Claude again: a person must act.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "Nothing changed. Run it again with --yes to install: each part runs as planned above, nothing else.")])
								])])
							]),
							createVNode("button", {
								class: "alta-code-unfold",
								type: "button",
								"aria-expanded": "false",
								onclick: "this.parentElement.classList.remove('fold-d','fold-m');this.setAttribute('aria-expanded','true')"
							}, [createVNode("span", { class: "en" }, "Show all 25 lines"), createVNode("span", { class: "fr" }, "Afficher les 25 lignes")])
						]),
						createVNode("p", null, [
							createTextVNode("The last line says "),
							createVNode("code", null, "Nothing changed"),
							createTextVNode(": without "),
							createVNode("code", null, "--yes"),
							createTextVNode(", the command only prints the plan. Read "),
							createVNode("code", null, "risk:"),
							createTextVNode(" and "),
							createVNode("code", null, "network:"),
							createTextVNode(" first. When the plan is the one you expect, run "),
							createVNode("code", null, "alta install sky-notes --yes"),
							createTextVNode(": each part runs in order, then its proofs are shown.")
						])
					]),
					_: 1
				})
			];
		}),
		_: 1
	}, _parent));
	_push(`<h2 id="if-something-fails" tabindex="-1">If something fails <a class="header-anchor" href="#if-something-fails" aria-label="Permalink to “If something fails”">​</a></h2><table tabindex="0"><thead><tr><th>Message</th><th>Cause</th><th>Fix</th></tr></thead><tbody><tr><td><code>--key: community.pub is not an Ed25519 public key</code></td><td>The key file is missing, or is not the repository&#39;s public key.</td><td>Save the key its maintainers publish, then run the command again.</td></tr><tr><td><code>not updated: … no signature; an unsigned index is refused</code></td><td>The repository serves no <code>index.json.sig</code>.</td><td>Ask its maintainers to sign the index.</td></tr><tr><td><code>not updated: … the signature does not hold</code></td><td>The index was not signed with the key you gave.</td><td>Get the right key, remove the repository and add it again.</td></tr><tr><td><code>no chart &lt;id&gt; in the cached indexes</code></td><td>The index was never fetched, or the id is wrong.</td><td>Run <code>alta repo update</code>, then <code>alta search &lt;id&gt;</code>.</td></tr><tr><td><code>&lt;id&gt; is in &lt;one&gt; and &lt;other&gt;: say which with --repo</code></td><td>Two repositories list the same id.</td><td>Add <code>--repo &lt;name&gt;</code>.</td></tr><tr><td><code>is not installable: its review is not finished</code></td><td>The version&#39;s review status is <code>pending</code>.</td><td>Wait for the review, or pull an earlier version: <code>alta pull &lt;id&gt;@&lt;version&gt;</code>.</td></tr><tr><td><code>no server of this machine is running</code></td><td>Alta OS is not running.</td><td>Open Alta OS, then run <code>alta install</code> again.</td></tr></tbody></table><h2 id="what-you-did" tabindex="-1">What you did <a class="header-anchor" href="#what-you-did" aria-label="Permalink to “What you did”">​</a></h2><ul><li>Fetched the index of a charts repository once, with its signature checked.</li><li>Found a chart offline, by words and by what it needs online.</li><li>Downloaded exactly the files that were reviewed, checked on your machine, and read their plan.</li></ul>`);
	_push(ssrRenderComponent(_component_NextSteps, { items: [
		{
			title: "Badges",
			text: "What official, verified and community say about a chart.",
			link: "/marketplace/badges",
			kind: "concept"
		},
		{
			title: "Add a repository",
			text: "List, update and remove the repositories of this machine.",
			link: "/marketplace/add-a-repository",
			kind: "guide"
		},
		{
			title: "alta install",
			text: "Every option, and the exit codes.",
			link: "/reference/cli/install",
			kind: "reference"
		}
	] }, null, _parent));
	_push(`</div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("marketplace/find-and-install.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var find_and_install_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, find_and_install_default as default };
