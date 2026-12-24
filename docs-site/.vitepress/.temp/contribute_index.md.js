import { resolveComponent, useSSRContext } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/contribute/index.md
var __pageData = JSON.parse("{\"title\":\"Ways to contribute\",\"description\":\"Find the right way to help: a fix, a feature, a change to a standard, the docs, a chart for the store, or a security report.\",\"frontmatter\":{\"title\":\"Ways to contribute\",\"type\":\"index\",\"description\":\"Find the right way to help: a fix, a feature, a change to a standard, the docs, a chart for the store, or a security report.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/contribute/index.md\"}]]},\"headers\":[],\"relativePath\":\"contribute/index.md\",\"filePath\":\"contribute/index.md\"}");
var _sfc_main = { name: "contribute/index.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_NextSteps = resolveComponent("NextSteps");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="ways-to-contribute" tabindex="-1">Ways to contribute <a class="header-anchor" href="#ways-to-contribute" aria-label="Permalink to “Ways to contribute”">​</a></h1><p>Agent Charts is an open standard, and the repository that holds it takes every kind of help: a fixed typo, a clearer error message, a test that shows a bug, a new field in a standard. This page tells you where each kind of change goes, so your first message lands in the right place.</p><h2 id="pick-your-path" tabindex="-1">Pick your path <a class="header-anchor" href="#pick-your-path" aria-label="Permalink to “Pick your path”">​</a></h2><table tabindex="0"><thead><tr><th>You want to</th><th>Start with</th><th>Read</th></tr></thead><tbody><tr><td>Fix a typo, a broken link, a failing test, a bug you can show with a test</td><td>A pull request, directly</td><td><a href="/contribute/pull-request">Open a first pull request</a></td></tr><tr><td>Add a feature, an executor, a check type, anything a person will see</td><td>An issue that says what problem it solves</td><td><a href="https://github.com/altasystem-ai/alta/issues/new?template=feature.yml" target="_blank" rel="noreferrer">Open an issue</a></td></tr><tr><td>Add a field, a kind or a lint rule to a standard</td><td>An issue, then an RFC</td><td><a href="/contribute/standards">Propose a change to a standard</a></td></tr><tr><td>Improve a page of these docs</td><td>A pull request on the page (every page has an &quot;Edit this page&quot; link)</td><td><a href="/contribute/docs">Improve the docs</a></td></tr><tr><td>Share a chart you made (an agent, a team, a module, a skill)</td><td>A pull request to the community registry, not to this repository</td><td><a href="/marketplace/publish">Publish a chart</a></td></tr><tr><td>Report a vulnerability</td><td>A private report, never a public issue</td><td><a href="/contribute/security">Report a vulnerability</a></td></tr></tbody></table><p>Not sure? Open an issue and ask. A question is never a wrong issue.</p><h2 id="what-every-change-shares" tabindex="-1">What every change shares <a class="header-anchor" href="#what-every-change-shares" aria-label="Permalink to “What every change shares”">​</a></h2><ul><li><strong>The standard comes first.</strong> What the engine, the CLI or the server does with a chart, an index or a runtime adapter is written in a standard, and checked by the same code everywhere. If a standard can say what you need, use its fields. If it cannot, change the standard first.</li><li><strong>Actions come from a closed list.</strong> An action that changes the owner&#39;s machine is an executor from a closed list: it shows a plan, runs after the owner agrees, and never takes a shell string.</li><li><strong>Tests use fakes.</strong> No test writes to a real home folder, runs a real installer or signs in for real.</li><li><strong>Two languages.</strong> Every text an owner or an author reads exists in English and in French, with the same structure. These docs say &quot;you&quot; in English; their French addresses nobody (no &quot;tu&quot;, no &quot;vous&quot;, instructions in the infinitive). The words of an interface address nobody in both languages.</li><li><strong>One concern per pull request</strong>, and at most five open at a time.</li></ul><p>The full rules are in <a href="https://github.com/altasystem-ai/alta/blob/main/CONTRIBUTING.md" target="_blank" rel="noreferrer">CONTRIBUTING.md</a>. Everyone who takes part follows the <a href="https://github.com/altasystem-ai/alta/blob/main/CODE_OF_CONDUCT.md" target="_blank" rel="noreferrer">Code of Conduct</a>.</p><h2 id="which-licence-your-change-is-under" tabindex="-1">Which licence your change is under <a class="header-anchor" href="#which-licence-your-change-is-under" aria-label="Permalink to “Which licence your change is under”">​</a></h2><table tabindex="0"><thead><tr><th>Part</th><th>Licence</th></tr></thead><tbody><tr><td>The standard, the SDK, the CLI, the UI components, the conformance charts of the runtimes</td><td>Apache-2.0</td></tr><tr><td>The engine, the server, the apps, the desktop app</td><td>Functional Source License (FSL-1.1-ALv2)</td></tr></tbody></table><p>The <a href="https://github.com/altasystem-ai/alta/blob/main/CLA.md" target="_blank" rel="noreferrer">contributor licence agreement</a>, signed once, covers both. The split, folder by folder, is in <a href="https://github.com/altasystem-ai/alta/blob/main/LICENSE" target="_blank" rel="noreferrer">LICENSE</a>.</p><h2 id="getting-help" tabindex="-1">Getting help <a class="header-anchor" href="#getting-help" aria-label="Permalink to “Getting help”">​</a></h2><p>Start with these docs and the <a href="/reference/errors">errors page</a>: every <code>alta lint</code> message links to its rule and its fix. For anything else, <a href="https://github.com/altasystem-ai/alta/blob/main/SUPPORT.md" target="_blank" rel="noreferrer">SUPPORT.md</a> says where to ask. Maintainers answer on a best-effort basis, in English or French.</p>`);
	_push(ssrRenderComponent(_component_NextSteps, { items: [
		{
			title: "Open a first pull request",
			text: "Set up, run the checks, sign the CLA, open it.",
			link: "/contribute/pull-request",
			kind: "guide"
		},
		{
			title: "Propose a change to a standard",
			text: "From an issue to an accepted RFC.",
			link: "/contribute/standards",
			kind: "guide"
		},
		{
			title: "How decisions are made",
			text: "Roles, lazy consensus, becoming a maintainer.",
			link: "/contribute/governance",
			kind: "concept"
		}
	] }, null, _parent));
	_push(`</div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("contribute/index.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var contribute_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, contribute_default as default };
