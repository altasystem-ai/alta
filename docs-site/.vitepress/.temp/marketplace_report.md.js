import { createTextVNode, createVNode, resolveComponent, useSSRContext, withCtx } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/marketplace/report.md
var __pageData = JSON.parse("{\"title\":\"Report a chart\",\"description\":\"Tell the store or another charts repository that a chart is wrong or harmful: where to report, what to send, what happens next, and when to stay private.\",\"frontmatter\":{\"title\":\"Report a chart\",\"type\":\"guide\",\"description\":\"Tell the store or another charts repository that a chart is wrong or harmful: where to report, what to send, what happens next, and when to stay private.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/marketplace/report.md\"}]]},\"headers\":[],\"relativePath\":\"marketplace/report.md\",\"filePath\":\"marketplace/report.md\"}");
var _sfc_main = { name: "marketplace/report.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_Prereqs = resolveComponent("Prereqs");
	const _component_Steps = resolveComponent("Steps");
	const _component_Step = resolveComponent("Step");
	const _component_NextSteps = resolveComponent("NextSteps");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="report-a-chart" tabindex="-1">Report a chart <a class="header-anchor" href="#report-a-chart" aria-label="Permalink to “Report a chart”">​</a></h1><p>By the end of this page, your report is in front of a moderator of the charts repository the chart comes from, with what they need to act. A moderator can withdraw a version; machines then refuse to pull it. A security problem goes privately, never in a public report.</p><blockquote><p><strong>Alpha.</strong> The store is in alpha: charts repositories, the index format and the review process can still change.</p></blockquote>`);
	_push(ssrRenderComponent(_component_Prereqs, { time: "5 minutes" }, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<ul${_scopeId}><li${_scopeId}>The chart&#39;s id and its version, as <code${_scopeId}>alta search</code> shows them.</li><li${_scopeId}>For a chart of the store: a GitHub account, to fill in the report form of the community registry.</li><li${_scopeId}>For a chart of another charts repository: that repository added on your machine and updated once (<a href="/marketplace/add-a-repository"${_scopeId}>Add a repository</a>).</li></ul>`);
			else return [createVNode("ul", null, [
				createVNode("li", null, [
					createTextVNode("The chart's id and its version, as "),
					createVNode("code", null, "alta search"),
					createTextVNode(" shows them.")
				]),
				createVNode("li", null, "For a chart of the store: a GitHub account, to fill in the report form of the community registry."),
				createVNode("li", null, [
					createTextVNode("For a chart of another charts repository: that repository added on your machine and updated once ("),
					createVNode("a", { href: "/marketplace/add-a-repository" }, "Add a repository"),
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
					title: "Decide whether the report is public",
					id: "private"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>If the chart could harm someone&#39;s machine or data (it reaches hosts it does not declare, its text tells an agent to send data away, it tries to get around a check), <strong${_scopeId}>do not describe it in public</strong>: anyone could use it before it is withdrawn.</p><table tabindex="0"${_scopeId}><thead${_scopeId}><tr${_scopeId}><th${_scopeId}>The problem is in</th><th${_scopeId}>Report it</th></tr></thead><tbody${_scopeId}><tr${_scopeId}><td${_scopeId}>A chart of the store</td><td${_scopeId}>Privately: the <strong${_scopeId}>Security</strong> tab of the community registry, then <strong${_scopeId}>Report a vulnerability</strong>. Only moderators read it.</td></tr><tr${_scopeId}><td${_scopeId}>A chart of another charts repository</td><td${_scopeId}>Privately, to its maintainers.</td></tr><tr${_scopeId}><td${_scopeId}>Alta OS itself (a check that lets something through)</td><td${_scopeId}><a href="/contribute/security"${_scopeId}>Report a vulnerability</a>.</td></tr></tbody></table><p${_scopeId}>Anything else is a public report: a chart that does not do what its summary says, a service it does not declare, a misleading name.</p>`);
						else return [
							createVNode("p", null, [
								createTextVNode("If the chart could harm someone's machine or data (it reaches hosts it does not declare, its text tells an agent to send data away, it tries to get around a check), "),
								createVNode("strong", null, "do not describe it in public"),
								createTextVNode(": anyone could use it before it is withdrawn.")
							]),
							createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [createVNode("th", null, "The problem is in"), createVNode("th", null, "Report it")])]), createVNode("tbody", null, [
								createVNode("tr", null, [createVNode("td", null, "A chart of the store"), createVNode("td", null, [
									createTextVNode("Privately: the "),
									createVNode("strong", null, "Security"),
									createTextVNode(" tab of the community registry, then "),
									createVNode("strong", null, "Report a vulnerability"),
									createTextVNode(". Only moderators read it.")
								])]),
								createVNode("tr", null, [createVNode("td", null, "A chart of another charts repository"), createVNode("td", null, "Privately, to its maintainers.")]),
								createVNode("tr", null, [createVNode("td", null, "Alta OS itself (a check that lets something through)"), createVNode("td", null, [createVNode("a", { href: "/contribute/security" }, "Report a vulnerability"), createTextVNode(".")])])
							])]),
							createVNode("p", null, "Anything else is a public report: a chart that does not do what its summary says, a service it does not declare, a misleading name.")
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Find where the repository takes reports",
					id: "where"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>Every index carries its repository&#39;s report address in <code${_scopeId}>repo.report</code>. Read it from the index your machine fetched. For the store, the repository is <code${_scopeId}>alta</code>:</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>node</span><span style="color:#79B8FF;"${_scopeId}> -e</span><span style="color:#9ECBFF;"${_scopeId}> &#39;console.log(require(process.argv[1]).repo.report)&#39;</span><span style="color:#9ECBFF;"${_scopeId}> ~/.cache/alta/repos/alta/index.json</span></span></code></pre></div></div><p${_scopeId}>For the store, it prints the address of the <a href="https://github.com/altasystem-ai/registry/issues/new?template=report-chart.yml" target="_blank" rel="noreferrer"${_scopeId}>Report a chart form</a> of the community registry. For another repository, replace <code${_scopeId}>alta</code> with its name in <code${_scopeId}>alta repo list</code>.</p><p${_scopeId}>If the command answers <code${_scopeId}>Cannot find module</code>, the index was never fetched: run <code${_scopeId}>alta repo update alta</code> first.</p>`);
						else return [
							createVNode("p", null, [
								createTextVNode("Every index carries its repository's report address in "),
								createVNode("code", null, "repo.report"),
								createTextVNode(". Read it from the index your machine fetched. For the store, the repository is "),
								createVNode("code", null, "alta"),
								createTextVNode(":")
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
									createVNode("span", { style: { "color": "#79B8FF" } }, " -e"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " 'console.log(require(process.argv[1]).repo.report)'"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " ~/.cache/alta/repos/alta/index.json")
								])])])
							])]),
							createVNode("p", null, [
								createTextVNode("For the store, it prints the address of the "),
								createVNode("a", {
									href: "https://github.com/altasystem-ai/registry/issues/new?template=report-chart.yml",
									target: "_blank",
									rel: "noreferrer"
								}, "Report a chart form"),
								createTextVNode(" of the community registry. For another repository, replace "),
								createVNode("code", null, "alta"),
								createTextVNode(" with its name in "),
								createVNode("code", null, "alta repo list"),
								createTextVNode(".")
							]),
							createVNode("p", null, [
								createTextVNode("If the command answers "),
								createVNode("code", null, "Cannot find module"),
								createTextVNode(", the index was never fetched: run "),
								createVNode("code", null, "alta repo update alta"),
								createTextVNode(" first.")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Say what you saw",
					id: "what"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>The store&#39;s form asks for:</p><ul${_scopeId}><li${_scopeId}><strong${_scopeId}>Chart id</strong> and <strong${_scopeId}>Version</strong>. Leave the version empty when every version is concerned. <code${_scopeId}>alta search &lt;id&gt; --json</code> gives both, with the repository&#39;s name.</li><li${_scopeId}><strong${_scopeId}>What is wrong</strong>, from a list: harmful or hidden behaviour, a network use the chart does not declare, personal data or a secret, a chart that pretends to be someone else, a licence problem, a chart that does not work as its summary says.</li><li${_scopeId}><strong${_scopeId}>What you saw</strong>: which file, which step, what happened. Describe a harmful instruction; quoting it in full is not needed.</li></ul><p${_scopeId}>Never paste a password, a token or a personal message into a report, even one the chart asked for.</p>`);
						else return [
							createVNode("p", null, "The store's form asks for:"),
							createVNode("ul", null, [
								createVNode("li", null, [
									createVNode("strong", null, "Chart id"),
									createTextVNode(" and "),
									createVNode("strong", null, "Version"),
									createTextVNode(". Leave the version empty when every version is concerned. "),
									createVNode("code", null, "alta search <id> --json"),
									createTextVNode(" gives both, with the repository's name.")
								]),
								createVNode("li", null, [createVNode("strong", null, "What is wrong"), createTextVNode(", from a list: harmful or hidden behaviour, a network use the chart does not declare, personal data or a secret, a chart that pretends to be someone else, a licence problem, a chart that does not work as its summary says.")]),
								createVNode("li", null, [createVNode("strong", null, "What you saw"), createTextVNode(": which file, which step, what happened. Describe a harmful instruction; quoting it in full is not needed.")])
							]),
							createVNode("p", null, "Never paste a password, a token or a personal message into a report, even one the chart asked for.")
						];
					}),
					_: 1
				}, _parent, _scopeId));
			} else return [
				createVNode(_component_Step, {
					title: "Decide whether the report is public",
					id: "private"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("If the chart could harm someone's machine or data (it reaches hosts it does not declare, its text tells an agent to send data away, it tries to get around a check), "),
							createVNode("strong", null, "do not describe it in public"),
							createTextVNode(": anyone could use it before it is withdrawn.")
						]),
						createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [createVNode("th", null, "The problem is in"), createVNode("th", null, "Report it")])]), createVNode("tbody", null, [
							createVNode("tr", null, [createVNode("td", null, "A chart of the store"), createVNode("td", null, [
								createTextVNode("Privately: the "),
								createVNode("strong", null, "Security"),
								createTextVNode(" tab of the community registry, then "),
								createVNode("strong", null, "Report a vulnerability"),
								createTextVNode(". Only moderators read it.")
							])]),
							createVNode("tr", null, [createVNode("td", null, "A chart of another charts repository"), createVNode("td", null, "Privately, to its maintainers.")]),
							createVNode("tr", null, [createVNode("td", null, "Alta OS itself (a check that lets something through)"), createVNode("td", null, [createVNode("a", { href: "/contribute/security" }, "Report a vulnerability"), createTextVNode(".")])])
						])]),
						createVNode("p", null, "Anything else is a public report: a chart that does not do what its summary says, a service it does not declare, a misleading name.")
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Find where the repository takes reports",
					id: "where"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("Every index carries its repository's report address in "),
							createVNode("code", null, "repo.report"),
							createTextVNode(". Read it from the index your machine fetched. For the store, the repository is "),
							createVNode("code", null, "alta"),
							createTextVNode(":")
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
								createVNode("span", { style: { "color": "#79B8FF" } }, " -e"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " 'console.log(require(process.argv[1]).repo.report)'"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " ~/.cache/alta/repos/alta/index.json")
							])])])
						])]),
						createVNode("p", null, [
							createTextVNode("For the store, it prints the address of the "),
							createVNode("a", {
								href: "https://github.com/altasystem-ai/registry/issues/new?template=report-chart.yml",
								target: "_blank",
								rel: "noreferrer"
							}, "Report a chart form"),
							createTextVNode(" of the community registry. For another repository, replace "),
							createVNode("code", null, "alta"),
							createTextVNode(" with its name in "),
							createVNode("code", null, "alta repo list"),
							createTextVNode(".")
						]),
						createVNode("p", null, [
							createTextVNode("If the command answers "),
							createVNode("code", null, "Cannot find module"),
							createTextVNode(", the index was never fetched: run "),
							createVNode("code", null, "alta repo update alta"),
							createTextVNode(" first.")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Say what you saw",
					id: "what"
				}, {
					default: withCtx(() => [
						createVNode("p", null, "The store's form asks for:"),
						createVNode("ul", null, [
							createVNode("li", null, [
								createVNode("strong", null, "Chart id"),
								createTextVNode(" and "),
								createVNode("strong", null, "Version"),
								createTextVNode(". Leave the version empty when every version is concerned. "),
								createVNode("code", null, "alta search <id> --json"),
								createTextVNode(" gives both, with the repository's name.")
							]),
							createVNode("li", null, [createVNode("strong", null, "What is wrong"), createTextVNode(", from a list: harmful or hidden behaviour, a network use the chart does not declare, personal data or a secret, a chart that pretends to be someone else, a licence problem, a chart that does not work as its summary says.")]),
							createVNode("li", null, [createVNode("strong", null, "What you saw"), createTextVNode(": which file, which step, what happened. Describe a harmful instruction; quoting it in full is not needed.")])
						]),
						createVNode("p", null, "Never paste a password, a token or a personal message into a report, even one the chart asked for.")
					]),
					_: 1
				})
			];
		}),
		_: 1
	}, _parent));
	_push(`<h2 id="what-happens-next-in-the-store" tabindex="-1">What happens next in the store <a class="header-anchor" href="#what-happens-next-in-the-store" aria-label="Permalink to “What happens next in the store”">​</a></h2><p>The rules are those of the community registry, written in its <a href="https://github.com/altasystem-ai/registry/blob/main/MODERATION.md" target="_blank" rel="noreferrer">MODERATION.md</a>:</p><ol><li>A moderator reads every report within one working day.</li><li>Harmful content is withdrawn first and discussed after. A withdrawal names the versions and gives a reason.</li><li>A withdrawn version stays in the index, so machines learn about it at their next <code>alta repo update</code>. <code>alta search</code> shows it as not installable, and <code>alta pull</code> refuses it with the reason. Its archive is no longer served.</li><li>Nothing is removed from a machine. A chart already installed stays until its owner runs <code>alta uninstall &lt;chart&gt;</code>, which undoes each of its parts in reverse order.</li><li>The publisher is told, with the reason, and may appeal once within 30 days. A different moderator decides.</li></ol><p>Another charts repository sets its own rules and its own delays.</p>`);
	_push(ssrRenderComponent(_component_NextSteps, { items: [
		{
			title: "How charts are reviewed",
			text: "What is checked before a chart is listed.",
			link: "/marketplace/review",
			kind: "concept"
		},
		{
			title: "Badges",
			text: "Withdrawn and deprecated, and what they say.",
			link: "/marketplace/badges",
			kind: "concept"
		},
		{
			title: "alta uninstall",
			text: "Undo a chart, part by part.",
			link: "/reference/cli/uninstall",
			kind: "reference"
		}
	] }, null, _parent));
	_push(`</div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("marketplace/report.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var report_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, report_default as default };
