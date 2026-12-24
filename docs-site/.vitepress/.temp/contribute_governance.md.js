import { resolveComponent, useSSRContext } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/contribute/governance.md
var __pageData = JSON.parse("{\"title\":\"How decisions are made\",\"description\":\"Who decides what in Alta OS, how a disagreement is settled, and how a contributor becomes a maintainer.\",\"frontmatter\":{\"title\":\"How decisions are made\",\"type\":\"concept\",\"description\":\"Who decides what in Alta OS, how a disagreement is settled, and how a contributor becomes a maintainer.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/contribute/governance.md\"}]]},\"headers\":[],\"relativePath\":\"contribute/governance.md\",\"filePath\":\"contribute/governance.md\"}");
var _sfc_main = { name: "contribute/governance.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_NextSteps = resolveComponent("NextSteps");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="how-decisions-are-made" tabindex="-1">How decisions are made <a class="header-anchor" href="#how-decisions-are-made" aria-label="Permalink to “How decisions are made”">​</a></h1><p>By the end of this page, you know who holds which role, what happens when people disagree, and how you can become a maintainer. Most changes go ahead by lazy consensus: a maintainer proposes, and if no maintainer objects, it lands.</p><p>Alta OS is a young project with one company behind it; the rules say so plainly and leave room to grow.</p><h2 id="roles" tabindex="-1">Roles <a class="header-anchor" href="#roles" aria-label="Permalink to “Roles”">​</a></h2><table tabindex="0"><thead><tr><th>Role</th><th>Who</th><th>What they do</th></tr></thead><tbody><tr><td><strong>Owner</strong></td><td>Alta System, the company that started the project</td><td>Appoints the first maintainers, breaks ties, decides licence and trademark questions, runs the official catalog</td></tr><tr><td><strong>Maintainers</strong></td><td>Listed per area in <a href="https://github.com/altasystem-ai/alta/blob/main/MAINTAINERS.md" target="_blank" rel="noreferrer">MAINTAINERS.md</a></td><td>Review and merge in their area, triage issues, run releases, shepherd RFCs</td></tr><tr><td><strong>Contributors</strong></td><td>Anyone who opens an issue, a pull request or an RFC</td><td>Propose changes</td></tr><tr><td><strong>Publishers</strong></td><td>Authors of charts listed in the store or in another charts repository</td><td>Own their charts: update them, withdraw them, appeal a moderation decision</td></tr><tr><td><strong>Moderators</strong></td><td>Maintainers of the community registry, the charts repository behind the store</td><td>Review submitted charts, set their audit status, withdraw a chart, handle reports</td></tr></tbody></table><h2 id="how-a-decision-is-made" tabindex="-1">How a decision is made <a class="header-anchor" href="#how-a-decision-is-made" aria-label="Permalink to “How a decision is made”">​</a></h2><ul><li><strong>Lazy consensus.</strong> A proposal (a pull request, an issue) goes ahead if no maintainer objects within a reasonable time: a few days for code, two weeks for a change to a standard.</li><li><strong>An objection says what would lift it.</strong> Maintainers look for agreement in the open, on the issue or the pull request.</li><li><strong>Ties.</strong> If maintainers cannot agree, the owner decides for now, and writes the reason where the discussion happened. This tie-break is meant to move to a small steering group once there are maintainers from outside the owner.</li><li><strong>Security fixes</strong> may be merged without the usual wait, and discussed after disclosure.</li></ul><p>A change to a standard follows its own, slower path: see <a href="/contribute/standards">Propose a change to a standard</a>.</p><h2 id="review" tabindex="-1">Review <a class="header-anchor" href="#review" aria-label="Permalink to “Review”">​</a></h2><p>A maintainer of the area reviews each pull request. Changes to security-sensitive code (executors, sign-ins, the server&#39;s HTTP and secrets code, the engine installer and hooks, the CI files, the lock file, the fakes) need a second maintainer. An automated reviewer may comment when a maintainer asks; it never approves or merges.</p><h2 id="becoming-a-maintainer" tabindex="-1">Becoming a maintainer <a class="header-anchor" href="#becoming-a-maintainer" aria-label="Permalink to “Becoming a maintainer”">​</a></h2><ul><li>Anyone with a steady record of good contributions in an area can be nominated by a maintainer, or can ask. Reviews count as much as code.</li><li>The maintainers of the area discuss it; with no objection after a week, the owner adds you to the maintainers and to the code owners of the area.</li><li>After six months without activity, a maintainer is asked whether they want to stay. Anyone can step down at any time and is then listed as emeritus.</li><li>A maintainer can be removed for a breach of the <a href="https://github.com/altasystem-ai/alta/blob/main/CODE_OF_CONDUCT.md" target="_blank" rel="noreferrer">Code of Conduct</a> or a repeated abuse of merge rights, by the owner, after hearing them.</li></ul><p>The rules in full, and how they change: <a href="https://github.com/altasystem-ai/alta/blob/main/GOVERNANCE.md" target="_blank" rel="noreferrer">GOVERNANCE.md</a>. Changing them takes a pull request, two weeks of comment and the owner&#39;s approval.</p>`);
	_push(ssrRenderComponent(_component_NextSteps, { items: [
		{
			title: "Open a first pull request",
			text: "From a branch to a merged change.",
			link: "/contribute/pull-request",
			kind: "guide"
		},
		{
			title: "Propose a change to a standard",
			text: "The RFC process, step by step.",
			link: "/contribute/standards",
			kind: "guide"
		},
		{
			title: "How charts are reviewed",
			text: "What moderators check before a chart is installable.",
			link: "/marketplace/review",
			kind: "concept"
		}
	] }, null, _parent));
	_push(`</div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("contribute/governance.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var governance_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, governance_default as default };
