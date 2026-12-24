import { createTextVNode, createVNode, resolveComponent, useSSRContext, withCtx } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/marketplace/publish.md
var __pageData = JSON.parse("{\"title\":\"Publish a chart\",\"description\":\"List a chart in the store: pin it to one commit and its digest with alta publish, then open a pull request to the community registry.\",\"frontmatter\":{\"title\":\"Publish a chart\",\"type\":\"guide\",\"description\":\"List a chart in the store: pin it to one commit and its digest with alta publish, then open a pull request to the community registry.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/marketplace/publish.md\"}]]},\"headers\":[],\"relativePath\":\"marketplace/publish.md\",\"filePath\":\"marketplace/publish.md\"}");
var _sfc_main = { name: "marketplace/publish.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_Prereqs = resolveComponent("Prereqs");
	const _component_Steps = resolveComponent("Steps");
	const _component_Step = resolveComponent("Step");
	const _component_NextSteps = resolveComponent("NextSteps");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="publish-a-chart" tabindex="-1">Publish a chart <a class="header-anchor" href="#publish-a-chart" aria-label="Permalink to “Publish a chart”">​</a></h1><p>By the end of this page, a pull request to the community registry lists your chart in the store, where anyone finds it with <code>alta search</code>. The chart stays in your own git repository: <code>alta publish</code> prints the two blocks that pin it to one commit and its digest. It sends nothing.</p><blockquote><p><strong>Alpha.</strong> The store is in alpha: charts repositories, the index format and the review process can still change.</p></blockquote>`);
	_push(ssrRenderComponent(_component_Prereqs, { time: "10 minutes" }, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<ul${_scopeId}><li${_scopeId}>A chart that passes <code${_scopeId}>alta lint</code>: here <code${_scopeId}>morning-brief</code>, from the <a href="/start/quickstart"${_scopeId}>Quickstart</a>.</li><li${_scopeId}>A git repository with a remote in <code${_scopeId}>https://</code>, readable without a password.</li><li${_scopeId}>A GitHub account: the pull request comes from a fork of <a href="https://github.com/altasystem-ai/registry" target="_blank" rel="noreferrer"${_scopeId}>the community registry</a>.</li><li${_scopeId}>In <code${_scopeId}>chart.json</code>: <code${_scopeId}>&quot;privacy&quot;: &quot;shareable&quot;</code> (<a href="/charts/guides/share"${_scopeId}>Share an agent</a>), a <code${_scopeId}>locality</code> and every online service the chart talks to (<a href="/charts/guides/declare-services"${_scopeId}>Declare online services</a>).</li><li${_scopeId}>In <code${_scopeId}>chart.json</code> too: <code${_scopeId}>&quot;publisher&quot;: { &quot;id&quot;: &quot;&lt;your id&gt;&quot;, &quot;name&quot;: &quot;…&quot; }</code>, the publisher id you take in the community registry (lower-case letters, digits and dashes).</li><li${_scopeId}>A free chart: paid charts are not open in the store.</li></ul>`);
			else return [createVNode("ul", null, [
				createVNode("li", null, [
					createTextVNode("A chart that passes "),
					createVNode("code", null, "alta lint"),
					createTextVNode(": here "),
					createVNode("code", null, "morning-brief"),
					createTextVNode(", from the "),
					createVNode("a", { href: "/start/quickstart" }, "Quickstart"),
					createTextVNode(".")
				]),
				createVNode("li", null, [
					createTextVNode("A git repository with a remote in "),
					createVNode("code", null, "https://"),
					createTextVNode(", readable without a password.")
				]),
				createVNode("li", null, [
					createTextVNode("A GitHub account: the pull request comes from a fork of "),
					createVNode("a", {
						href: "https://github.com/altasystem-ai/registry",
						target: "_blank",
						rel: "noreferrer"
					}, "the community registry"),
					createTextVNode(".")
				]),
				createVNode("li", null, [
					createTextVNode("In "),
					createVNode("code", null, "chart.json"),
					createTextVNode(": "),
					createVNode("code", null, "\"privacy\": \"shareable\""),
					createTextVNode(" ("),
					createVNode("a", { href: "/charts/guides/share" }, "Share an agent"),
					createTextVNode("), a "),
					createVNode("code", null, "locality"),
					createTextVNode(" and every online service the chart talks to ("),
					createVNode("a", { href: "/charts/guides/declare-services" }, "Declare online services"),
					createTextVNode(").")
				]),
				createVNode("li", null, [
					createTextVNode("In "),
					createVNode("code", null, "chart.json"),
					createTextVNode(" too: "),
					createVNode("code", null, "\"publisher\": { \"id\": \"<your id>\", \"name\": \"…\" }"),
					createTextVNode(", the publisher id you take in the community registry (lower-case letters, digits and dashes).")
				]),
				createVNode("li", null, "A free chart: paid charts are not open in the store.")
			])];
		}),
		_: 1
	}, _parent));
	_push(ssrRenderComponent(_component_Steps, null, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) {
				_push(ssrRenderComponent(_component_Step, {
					title: "Commit and push",
					id: "push"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}><code${_scopeId}>alta publish</code> only reads your repository: it never commits, pushes or fetches. Commit the chart&#39;s folder and push it first, so the commit it pins is one anyone can clone.</p><div class="alta-code is-terminal" data-lines="3"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>git</span><span style="color:#9ECBFF;"${_scopeId}> add</span><span style="color:#9ECBFF;"${_scopeId}> morning-brief</span></span>
<span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>git</span><span style="color:#9ECBFF;"${_scopeId}> commit</span><span style="color:#79B8FF;"${_scopeId}> -m</span><span style="color:#9ECBFF;"${_scopeId}> &quot;Morning brief&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>git</span><span style="color:#9ECBFF;"${_scopeId}> push</span></span></code></pre></div></div>`);
						else return [createVNode("p", null, [createVNode("code", null, "alta publish"), createTextVNode(" only reads your repository: it never commits, pushes or fetches. Commit the chart's folder and push it first, so the commit it pins is one anyone can clone.")]), createVNode("div", {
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
									createVNode("span", { style: { "color": "#B392F0" } }, "git"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " add"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#B392F0" } }, "git"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " commit"),
									createVNode("span", { style: { "color": "#79B8FF" } }, " -m"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " \"Morning brief\"")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#B392F0" } }, "git"), createVNode("span", { style: { "color": "#9ECBFF" } }, " push")])
							])])
						])])];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Get the source and the pointer",
					id: "publish"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}><code${_scopeId}>alta publish</code> checks the folder with the rules of <code${_scopeId}>alta lint</code>, checks that it is committed and pushed, and computes the digest of the folder at that commit.</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> publish</span><span style="color:#9ECBFF;"${_scopeId}> morning-brief</span></span></code></pre></div></div><div class="alta-code is-output fold-m" data-lines="21"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>ready to publish (dry run: nothing sent)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  repository: ~/my-charts (folder morning-brief)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  remote: https://git.example.org/you/my-charts.git</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  commit: 62b641301efeb3d9452409d3284bf88fa5b35689 (pushed)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  source:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>    {</span></span>
<span class="line"${_scopeId}><span${_scopeId}>      &quot;git&quot;: &quot;https://git.example.org/you/my-charts.git&quot;,</span></span>
<span class="line"${_scopeId}><span${_scopeId}>      &quot;commit&quot;: &quot;62b641301efeb3d9452409d3284bf88fa5b35689&quot;,</span></span>
<span class="line"${_scopeId}><span${_scopeId}>      &quot;sha256&quot;: &quot;8fe9a59505cf1e87372f9a4403485c66760870d7be2e37dfc674d12743e5e3d9&quot;</span></span>
<span class="line"${_scopeId}><span${_scopeId}>    }</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  pointer for a charts repository (sources/morning-brief.json):</span></span>
<span class="line"${_scopeId}><span${_scopeId}>    {</span></span>
<span class="line"${_scopeId}><span${_scopeId}>      &quot;git&quot;: &quot;https://git.example.org/you/my-charts.git&quot;,</span></span>
<span class="line"${_scopeId}><span${_scopeId}>      &quot;commit&quot;: &quot;62b641301efeb3d9452409d3284bf88fa5b35689&quot;,</span></span>
<span class="line"${_scopeId}><span${_scopeId}>      &quot;path&quot;: &quot;morning-brief&quot;,</span></span>
<span class="line"${_scopeId}><span${_scopeId}>      &quot;sha256&quot;: &quot;8fe9a59505cf1e87372f9a4403485c66760870d7be2e37dfc674d12743e5e3d9&quot;</span></span>
<span class="line"${_scopeId}><span${_scopeId}>    }</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  1. Nothing was sent: publishing is a dry run in this version.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  2. Put this source in your chart.json (origin &quot;community&quot;); the content is in the folder morning-brief of the repository, commit and push.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  3. When the store imports it, it clones this commit, recomputes the tree digest and refuses any difference.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  4. To list it in a charts repository, open a pull request there that adds sources/morning-brief.json with the pointer above; its review builds the index entry (see https://docs.altasystem.ai/reference/advanced/specs/alta-index-0.1).</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"${_scopeId}><span class="en"${_scopeId}>Show all 21 lines</span><span class="fr"${_scopeId}>Afficher les 21 lignes</span></button></div><p${_scopeId}>Look at the first line and at <code${_scopeId}>(pushed)</code> after the commit: the command is a dry run, and the commit is one a clone can reach. Two blocks follow: <code${_scopeId}>source</code> goes in the chart, the pointer goes to the community registry.</p>`);
						else return [
							createVNode("p", null, [
								createVNode("code", null, "alta publish"),
								createTextVNode(" checks the folder with the rules of "),
								createVNode("code", null, "alta lint"),
								createTextVNode(", checks that it is committed and pushed, and computes the digest of the folder at that commit.")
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, " publish"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief")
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
										createVNode("span", { class: "line" }, [createVNode("span", null, "ready to publish (dry run: nothing sent)")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  repository: ~/my-charts (folder morning-brief)")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  remote: https://git.example.org/you/my-charts.git")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  commit: 62b641301efeb3d9452409d3284bf88fa5b35689 (pushed)")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  source:")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "    {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "      \"git\": \"https://git.example.org/you/my-charts.git\",")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "      \"commit\": \"62b641301efeb3d9452409d3284bf88fa5b35689\",")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "      \"sha256\": \"8fe9a59505cf1e87372f9a4403485c66760870d7be2e37dfc674d12743e5e3d9\"")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "    }")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  pointer for a charts repository (sources/morning-brief.json):")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "    {")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "      \"git\": \"https://git.example.org/you/my-charts.git\",")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "      \"commit\": \"62b641301efeb3d9452409d3284bf88fa5b35689\",")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "      \"path\": \"morning-brief\",")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "      \"sha256\": \"8fe9a59505cf1e87372f9a4403485c66760870d7be2e37dfc674d12743e5e3d9\"")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "    }")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  1. Nothing was sent: publishing is a dry run in this version.")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  2. Put this source in your chart.json (origin \"community\"); the content is in the folder morning-brief of the repository, commit and push.")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  3. When the store imports it, it clones this commit, recomputes the tree digest and refuses any difference.")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", null, "  4. To list it in a charts repository, open a pull request there that adds sources/morning-brief.json with the pointer above; its review builds the index entry (see https://docs.altasystem.ai/reference/advanced/specs/alta-index-0.1).")])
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
								createTextVNode("Look at the first line and at "),
								createVNode("code", null, "(pushed)"),
								createTextVNode(" after the commit: the command is a dry run, and the commit is one a clone can reach. Two blocks follow: "),
								createVNode("code", null, "source"),
								createTextVNode(" goes in the chart, the pointer goes to the community registry.")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Put the source in the chart",
					id: "source"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>Copy the <code${_scopeId}>source</code> block into <code${_scopeId}>chart.json</code>, next to <code${_scopeId}>&quot;origin&quot;: &quot;community&quot;</code>, in place of the placeholder the template wrote. It says where the chart comes from: <code${_scopeId}>git</code> is an <code${_scopeId}>https://</code> address with no user name or password, <code${_scopeId}>commit</code> the full 40-character commit (never a branch, nor a tag alone), <code${_scopeId}>sha256</code> the digest. Never write <code${_scopeId}>verified</code>: a community chart that says it is verified is refused.</p><div class="alta-code is-file" data-lines="5"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>morning-brief/chart.json: source</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>{</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;git&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;https://git.example.org/you/my-charts.git&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;commit&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;62b641301efeb3d9452409d3284bf88fa5b35689&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;sha256&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;8fe9a59505cf1e87372f9a4403485c66760870d7be2e37dfc674d12743e5e3d9&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>}</span></span></code></pre></div></div><p${_scopeId}>Check the chart again: the placeholder warning is gone.</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> lint</span><span style="color:#9ECBFF;"${_scopeId}> morning-brief</span></span></code></pre></div></div><div class="alta-code is-output" data-lines="3"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>ok   morning-brief (chart)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])</span></span>
<span class="line"${_scopeId}><span${_scopeId}>1 checked, 0 errors, 0 warnings</span></span></code></pre></div></div><p${_scopeId}>Look at the last line: <code${_scopeId}>0 errors, 0 warnings</code>. The community registry refuses a chart with a warning. Commit and push this change too.</p>`);
						else return [
							createVNode("p", null, [
								createTextVNode("Copy the "),
								createVNode("code", null, "source"),
								createTextVNode(" block into "),
								createVNode("code", null, "chart.json"),
								createTextVNode(", next to "),
								createVNode("code", null, "\"origin\": \"community\""),
								createTextVNode(", in place of the placeholder the template wrote. It says where the chart comes from: "),
								createVNode("code", null, "git"),
								createTextVNode(" is an "),
								createVNode("code", null, "https://"),
								createTextVNode(" address with no user name or password, "),
								createVNode("code", null, "commit"),
								createTextVNode(" the full 40-character commit (never a branch, nor a tag alone), "),
								createVNode("code", null, "sha256"),
								createTextVNode(" the digest. Never write "),
								createVNode("code", null, "verified"),
								createTextVNode(": a community chart that says it is verified is refused.")
							]),
							createVNode("div", {
								class: "alta-code is-file",
								"data-lines": "5"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "morning-brief/chart.json: source")]), createVNode("div", {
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
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"git\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"https://git.example.org/you/my-charts.git\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"commit\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"62b641301efeb3d9452409d3284bf88fa5b35689\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"sha256\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"8fe9a59505cf1e87372f9a4403485c66760870d7be2e37dfc674d12743e5e3d9\"")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "}")])
								])])
							])]),
							createVNode("p", null, "Check the chart again: the placeholder warning is gone."),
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
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   morning-brief (chart)")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "1 checked, 0 errors, 0 warnings")])
								])])
							])]),
							createVNode("p", null, [
								createTextVNode("Look at the last line: "),
								createVNode("code", null, "0 errors, 0 warnings"),
								createTextVNode(". The community registry refuses a chart with a warning. Commit and push this change too.")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Open a pull request to the community registry",
					id: "pointer"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>The store lists a chart kept in your repository with a pointer: one file, <code${_scopeId}>sources/&lt;chart id&gt;.json</code>, holding a commit and the digest of the chart&#39;s folder at that commit.</p><p${_scopeId}>The commit you pushed in step 3 is the one to point at: it holds the real <code${_scopeId}>source</code> block. Run <code${_scopeId}>alta publish morning-brief</code> once more and take the pointer it prints now, with its new commit and its new digest. The <code${_scopeId}>source</code> block in <code${_scopeId}>chart.json</code> stays as it is, one commit behind.</p><div class="alta-code is-file" data-lines="6"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>sources/morning-brief.json</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>{</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;git&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;https://git.example.org/you/my-charts.git&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;commit&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;62b641301efeb3d9452409d3284bf88fa5b35689&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;path&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;morning-brief&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;sha256&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;8fe9a59505cf1e87372f9a4403485c66760870d7be2e37dfc674d12743e5e3d9&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>}</span></span></code></pre></div></div><p${_scopeId}>In a fork of the community registry, add:</p><table tabindex="0"${_scopeId}><thead${_scopeId}><tr${_scopeId}><th${_scopeId}>File</th><th${_scopeId}>What it holds</th></tr></thead><tbody${_scopeId}><tr${_scopeId}><td${_scopeId}><code${_scopeId}>sources/morning-brief.json</code></td><td${_scopeId}>The pointer. The file name is the chart&#39;s <code${_scopeId}>id</code>.</td></tr><tr${_scopeId}><td${_scopeId}><code${_scopeId}>publishers/&lt;your id&gt;.json</code></td><td${_scopeId}>The first time only: the <code${_scopeId}>id</code> your chart names in <code${_scopeId}>publisher</code>, a <code${_scopeId}>name</code>, <code${_scopeId}>&quot;tier&quot;: &quot;community&quot;</code> and <code${_scopeId}>github</code>, the GitHub handle that opens the pull request.</td></tr></tbody></table><p${_scopeId}>Then open the pull request: its template asks for the output of <code${_scopeId}>alta lint --strict</code> and of <code${_scopeId}>alta package</code>. A small chart can also live in the community registry itself, in <code${_scopeId}>charts/&lt;chart id&gt;/</code>, with no pointer.</p>`);
						else return [
							createVNode("p", null, [
								createTextVNode("The store lists a chart kept in your repository with a pointer: one file, "),
								createVNode("code", null, "sources/<chart id>.json"),
								createTextVNode(", holding a commit and the digest of the chart's folder at that commit.")
							]),
							createVNode("p", null, [
								createTextVNode("The commit you pushed in step 3 is the one to point at: it holds the real "),
								createVNode("code", null, "source"),
								createTextVNode(" block. Run "),
								createVNode("code", null, "alta publish morning-brief"),
								createTextVNode(" once more and take the pointer it prints now, with its new commit and its new digest. The "),
								createVNode("code", null, "source"),
								createTextVNode(" block in "),
								createVNode("code", null, "chart.json"),
								createTextVNode(" stays as it is, one commit behind.")
							]),
							createVNode("div", {
								class: "alta-code is-file",
								"data-lines": "6"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "sources/morning-brief.json")]), createVNode("div", {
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
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"git\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"https://git.example.org/you/my-charts.git\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"commit\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"62b641301efeb3d9452409d3284bf88fa5b35689\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"path\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"morning-brief\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"sha256\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"8fe9a59505cf1e87372f9a4403485c66760870d7be2e37dfc674d12743e5e3d9\"")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "}")])
								])])
							])]),
							createVNode("p", null, "In a fork of the community registry, add:"),
							createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [createVNode("th", null, "File"), createVNode("th", null, "What it holds")])]), createVNode("tbody", null, [createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "sources/morning-brief.json")]), createVNode("td", null, [
								createTextVNode("The pointer. The file name is the chart's "),
								createVNode("code", null, "id"),
								createTextVNode(".")
							])]), createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "publishers/<your id>.json")]), createVNode("td", null, [
								createTextVNode("The first time only: the "),
								createVNode("code", null, "id"),
								createTextVNode(" your chart names in "),
								createVNode("code", null, "publisher"),
								createTextVNode(", a "),
								createVNode("code", null, "name"),
								createTextVNode(", "),
								createVNode("code", null, "\"tier\": \"community\""),
								createTextVNode(" and "),
								createVNode("code", null, "github"),
								createTextVNode(", the GitHub handle that opens the pull request.")
							])])])]),
							createVNode("p", null, [
								createTextVNode("Then open the pull request: its template asks for the output of "),
								createVNode("code", null, "alta lint --strict"),
								createTextVNode(" and of "),
								createVNode("code", null, "alta package"),
								createTextVNode(". A small chart can also live in the community registry itself, in "),
								createVNode("code", null, "charts/<chart id>/"),
								createTextVNode(", with no pointer.")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
			} else return [
				createVNode(_component_Step, {
					title: "Commit and push",
					id: "push"
				}, {
					default: withCtx(() => [createVNode("p", null, [createVNode("code", null, "alta publish"), createTextVNode(" only reads your repository: it never commits, pushes or fetches. Commit the chart's folder and push it first, so the commit it pins is one anyone can clone.")]), createVNode("div", {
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
								createVNode("span", { style: { "color": "#B392F0" } }, "git"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " add"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#B392F0" } }, "git"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " commit"),
								createVNode("span", { style: { "color": "#79B8FF" } }, " -m"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " \"Morning brief\"")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#B392F0" } }, "git"), createVNode("span", { style: { "color": "#9ECBFF" } }, " push")])
						])])
					])])]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Get the source and the pointer",
					id: "publish"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createVNode("code", null, "alta publish"),
							createTextVNode(" checks the folder with the rules of "),
							createVNode("code", null, "alta lint"),
							createTextVNode(", checks that it is committed and pushed, and computes the digest of the folder at that commit.")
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, " publish"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief")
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
									createVNode("span", { class: "line" }, [createVNode("span", null, "ready to publish (dry run: nothing sent)")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  repository: ~/my-charts (folder morning-brief)")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  remote: https://git.example.org/you/my-charts.git")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  commit: 62b641301efeb3d9452409d3284bf88fa5b35689 (pushed)")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  source:")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "    {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "      \"git\": \"https://git.example.org/you/my-charts.git\",")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "      \"commit\": \"62b641301efeb3d9452409d3284bf88fa5b35689\",")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "      \"sha256\": \"8fe9a59505cf1e87372f9a4403485c66760870d7be2e37dfc674d12743e5e3d9\"")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "    }")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  pointer for a charts repository (sources/morning-brief.json):")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "    {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "      \"git\": \"https://git.example.org/you/my-charts.git\",")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "      \"commit\": \"62b641301efeb3d9452409d3284bf88fa5b35689\",")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "      \"path\": \"morning-brief\",")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "      \"sha256\": \"8fe9a59505cf1e87372f9a4403485c66760870d7be2e37dfc674d12743e5e3d9\"")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "    }")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  1. Nothing was sent: publishing is a dry run in this version.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  2. Put this source in your chart.json (origin \"community\"); the content is in the folder morning-brief of the repository, commit and push.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  3. When the store imports it, it clones this commit, recomputes the tree digest and refuses any difference.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "  4. To list it in a charts repository, open a pull request there that adds sources/morning-brief.json with the pointer above; its review builds the index entry (see https://docs.altasystem.ai/reference/advanced/specs/alta-index-0.1).")])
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
							createTextVNode("Look at the first line and at "),
							createVNode("code", null, "(pushed)"),
							createTextVNode(" after the commit: the command is a dry run, and the commit is one a clone can reach. Two blocks follow: "),
							createVNode("code", null, "source"),
							createTextVNode(" goes in the chart, the pointer goes to the community registry.")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Put the source in the chart",
					id: "source"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("Copy the "),
							createVNode("code", null, "source"),
							createTextVNode(" block into "),
							createVNode("code", null, "chart.json"),
							createTextVNode(", next to "),
							createVNode("code", null, "\"origin\": \"community\""),
							createTextVNode(", in place of the placeholder the template wrote. It says where the chart comes from: "),
							createVNode("code", null, "git"),
							createTextVNode(" is an "),
							createVNode("code", null, "https://"),
							createTextVNode(" address with no user name or password, "),
							createVNode("code", null, "commit"),
							createTextVNode(" the full 40-character commit (never a branch, nor a tag alone), "),
							createVNode("code", null, "sha256"),
							createTextVNode(" the digest. Never write "),
							createVNode("code", null, "verified"),
							createTextVNode(": a community chart that says it is verified is refused.")
						]),
						createVNode("div", {
							class: "alta-code is-file",
							"data-lines": "5"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "morning-brief/chart.json: source")]), createVNode("div", {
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
									createVNode("span", { style: { "color": "#79B8FF" } }, "  \"git\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"https://git.example.org/you/my-charts.git\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "  \"commit\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"62b641301efeb3d9452409d3284bf88fa5b35689\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "  \"sha256\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"8fe9a59505cf1e87372f9a4403485c66760870d7be2e37dfc674d12743e5e3d9\"")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "}")])
							])])
						])]),
						createVNode("p", null, "Check the chart again: the placeholder warning is gone."),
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
								createVNode("span", { class: "line" }, [createVNode("span", null, "ok   morning-brief (chart)")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "1 checked, 0 errors, 0 warnings")])
							])])
						])]),
						createVNode("p", null, [
							createTextVNode("Look at the last line: "),
							createVNode("code", null, "0 errors, 0 warnings"),
							createTextVNode(". The community registry refuses a chart with a warning. Commit and push this change too.")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Open a pull request to the community registry",
					id: "pointer"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("The store lists a chart kept in your repository with a pointer: one file, "),
							createVNode("code", null, "sources/<chart id>.json"),
							createTextVNode(", holding a commit and the digest of the chart's folder at that commit.")
						]),
						createVNode("p", null, [
							createTextVNode("The commit you pushed in step 3 is the one to point at: it holds the real "),
							createVNode("code", null, "source"),
							createTextVNode(" block. Run "),
							createVNode("code", null, "alta publish morning-brief"),
							createTextVNode(" once more and take the pointer it prints now, with its new commit and its new digest. The "),
							createVNode("code", null, "source"),
							createTextVNode(" block in "),
							createVNode("code", null, "chart.json"),
							createTextVNode(" stays as it is, one commit behind.")
						]),
						createVNode("div", {
							class: "alta-code is-file",
							"data-lines": "6"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "sources/morning-brief.json")]), createVNode("div", {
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
									createVNode("span", { style: { "color": "#79B8FF" } }, "  \"git\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"https://git.example.org/you/my-charts.git\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "  \"commit\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"62b641301efeb3d9452409d3284bf88fa5b35689\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "  \"path\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"morning-brief\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "  \"sha256\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"8fe9a59505cf1e87372f9a4403485c66760870d7be2e37dfc674d12743e5e3d9\"")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "}")])
							])])
						])]),
						createVNode("p", null, "In a fork of the community registry, add:"),
						createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [createVNode("th", null, "File"), createVNode("th", null, "What it holds")])]), createVNode("tbody", null, [createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "sources/morning-brief.json")]), createVNode("td", null, [
							createTextVNode("The pointer. The file name is the chart's "),
							createVNode("code", null, "id"),
							createTextVNode(".")
						])]), createVNode("tr", null, [createVNode("td", null, [createVNode("code", null, "publishers/<your id>.json")]), createVNode("td", null, [
							createTextVNode("The first time only: the "),
							createVNode("code", null, "id"),
							createTextVNode(" your chart names in "),
							createVNode("code", null, "publisher"),
							createTextVNode(", a "),
							createVNode("code", null, "name"),
							createTextVNode(", "),
							createVNode("code", null, "\"tier\": \"community\""),
							createTextVNode(" and "),
							createVNode("code", null, "github"),
							createTextVNode(", the GitHub handle that opens the pull request.")
						])])])]),
						createVNode("p", null, [
							createTextVNode("Then open the pull request: its template asks for the output of "),
							createVNode("code", null, "alta lint --strict"),
							createTextVNode(" and of "),
							createVNode("code", null, "alta package"),
							createTextVNode(". A small chart can also live in the community registry itself, in "),
							createVNode("code", null, "charts/<chart id>/"),
							createTextVNode(", with no pointer.")
						])
					]),
					_: 1
				})
			];
		}),
		_: 1
	}, _parent));
	_push(`<h2 id="what-the-pull-request-is-checked-for" tabindex="-1">What the pull request is checked for <a class="header-anchor" href="#what-the-pull-request-is-checked-for" aria-label="Permalink to “What the pull request is checked for”">​</a></h2><p>The checks run on every pull request, with no secret. The first four refuse the pull request; the last one gives the version a status.</p><table tabindex="0"><thead><tr><th>Check</th><th>Refuses when</th></tr></thead><tbody><tr><td>What may change</td><td>The pull request touches another publisher&#39;s chart or file, the index, or the registry&#39;s own files; a published version changes without a new <code>version</code>; the <code>id</code> is reserved or was used before</td></tr><tr><td>Lint</td><td><code>alta lint --strict</code> reports an error or a warning</td></tr><tr><td>Digest</td><td>The folder at <code>commit</code> does not have the digest of the pointer</td></tr><tr><td>File types</td><td>A file is not text (<code>.md</code>, <code>.txt</code>, <code>.json</code>, <code>LICENSE</code>, <code>NOTICE</code>) or an image (<code>.png</code>, <code>.webp</code>, <code>.jpg</code>), or is executable, a link, an archive or hidden</td></tr><tr><td>Text audit</td><td>Never: it reads every text file and gives <code>pass</code>, <code>warn</code> or <code>review</code></td></tr></tbody></table><p>Reserved ids start with <code>alta-</code>, <code>core-</code>, <code>openclaw-</code>, <code>claude-</code> or <code>official-</code>. With <code>review</code>, a moderator reads the files before merging, and the version stays <code>pending</code> (listed, not installable) until the moderator records a decision. <a href="/marketplace/review">How charts are reviewed</a> lists what each status means.</p><p>A moderator merges. The store&#39;s index is then rebuilt and signed. A version whose status is <code>pass</code>, <code>warn</code> or <code>review</code> is installable at the next <code>alta repo update</code> of each machine. The registry&#39;s own guide, <a href="https://github.com/altasystem-ai/registry/blob/main/PUBLISHING.md" target="_blank" rel="noreferrer">PUBLISHING.md</a>, has the publisher file in full, the wording that triggers a <code>review</code>, and the &quot;Submit a chart&quot; form for a chart sent without a pull request.</p><h2 id="a-new-version" tabindex="-1">A new version <a class="header-anchor" href="#a-new-version" aria-label="Permalink to “A new version”">​</a></h2><p>Change the chart, raise its <code>version</code>, write what changed in <code>changes</code>, commit, push, and run <code>alta publish</code> again: a new commit is a new digest, so it is a new pointer and a new pull request. A published version never changes. A new version that asks for more (a new service, a new sign-in, more permissions) asks the owner again before it installs.</p><p>To deprecate, rename or withdraw your chart, open an issue or a pull request in the community registry that says so: a moderator records it, and nothing is deleted from the index.</p><h2 id="pitfalls" tabindex="-1">Pitfalls <a class="header-anchor" href="#pitfalls" aria-label="Permalink to “Pitfalls”">​</a></h2><table tabindex="0"><thead><tr><th>Do</th><th>Avoid</th></tr></thead><tbody><tr><td>The full commit, 40 characters</td><td>A branch or a tag: they move</td></tr><tr><td>An <code>https://</code> address anyone can clone</td><td>An address with a user name, a password or a token: refused</td></tr><tr><td>The pointer printed after the last push</td><td>The pointer of an earlier commit: its chart still has the placeholder <code>source</code></td></tr><tr><td>The same rules as any chart: closed list, a proof for each part, <code>support</code>, <code>locality</code></td><td>Expecting a community chart to do more: it never runs code, and never ships scripts</td></tr><tr><td>Saying in the summary what your chart does</td><td>Calling it verified: refused</td></tr></tbody></table>`);
	_push(ssrRenderComponent(_component_NextSteps, { items: [
		{
			title: "How charts are reviewed",
			text: "The checks, the statuses, and who sets them.",
			link: "/marketplace/review",
			kind: "concept"
		},
		{
			title: "Check a repository in GitHub Actions",
			text: "alta lint on every pull request.",
			link: "/recipes/ci-github-actions",
			kind: "guide"
		},
		{
			title: "alta publish",
			text: "Every option of the command.",
			link: "/reference/cli/publish",
			kind: "reference"
		}
	] }, null, _parent));
	_push(`</div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("marketplace/publish.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var publish_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, publish_default as default };
