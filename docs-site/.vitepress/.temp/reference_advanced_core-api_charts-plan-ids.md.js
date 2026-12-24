import { resolveComponent, useSSRContext } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/reference/advanced/core-api/charts-plan-ids.md
var __pageData = JSON.parse("{\"title\":\"core/charts/plan-ids.ts\",\"description\":\"The ids of the steps an install plan generates (core/charts/plan.ts). On their own, with no import, so that any layer above reads them without loading the plan.\",\"frontmatter\":{\"title\":\"core/charts/plan-ids.ts\",\"type\":\"reference\",\"outline\":[2,3],\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/reference/advanced/core-api/charts-plan-ids.md\"}]],\"description\":\"The ids of the steps an install plan generates (core/charts/plan.ts). On their own, with no import, so that any layer above reads them without loading the plan.\"},\"headers\":[],\"relativePath\":\"reference/advanced/core-api/charts-plan-ids.md\",\"filePath\":\"reference/advanced/core-api/charts-plan-ids.md\"}");
var _sfc_main = { name: "reference/advanced/core-api/charts-plan-ids.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_Badge = resolveComponent("Badge");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="core-charts-plan-ids-ts" tabindex="-1"><code>core/charts/plan-ids.ts</code> <a class="header-anchor" href="#core-charts-plan-ids-ts" aria-label="Permalink to “core/charts/plan-ids.ts”">​</a></h1><p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/charts/plan-ids.ts"><code>core/charts/plan-ids.ts</code></a> · <code>npm run docs:gen</code></p><p>The ids of the steps an install plan generates (core/charts/plan.ts). On their own, with no import, so that any layer above reads them without loading the plan.</p><p><strong>Standards that cite this file</strong>: No standard page cites this file yet.</p><h2 id="exports" tabindex="-1">Exports <a class="header-anchor" href="#exports" aria-label="Permalink to “Exports”">​</a></h2><h3 id="isgeneratedstepid" tabindex="-1"><code>isGeneratedStepId</code> `);
	_push(ssrRenderComponent(_component_Badge, {
		type: "info",
		text: "const"
	}, null, _parent));
	_push(` <a class="header-anchor" href="#isgeneratedstepid" aria-label="Permalink to “isGeneratedStepId”">​</a></h3><p>Is this a step id the install plan generates (RFC 0003 §2): <code>consent</code>, <code>project</code> (a project instance&#39;s folder, RFC 0029 §4), <code>requires-&lt;chart&gt;</code>, <code>member-&lt;chart&gt;</code> (a bundle&#39;s, RFC 0037), <code>need-&lt;id&gt;</code>, <code>value-&lt;id&gt;</code>, <code>signin-&lt;id&gt;</code> (and <code>signin-need-…</code>), <code>part-&lt;id&gt;</code> (and <code>part-bind-need-&lt;id&gt;</code>, <code>part-main</code>), <code>retire-&lt;id&gt;</code> (a part an upgrade takes away), <code>ready-&lt;n&gt;</code>? These ids are a contract: the machine&#39;s todos, the saves and the renderers name them.</p><div class="language-ts" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">ts</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#F97583;">const</span><span style="color:#B392F0;"> isGeneratedStepId</span><span style="color:#F97583;"> =</span><span style="color:#E1E4E8;"> (</span><span style="color:#FFAB70;">id</span><span style="color:#F97583;">:</span><span style="color:#79B8FF;"> unknown</span><span style="color:#E1E4E8;">)</span><span style="color:#F97583;">:</span><span style="color:#79B8FF;"> boolean</span><span style="color:#F97583;"> =&gt;</span><span style="color:#E1E4E8;"> …</span></span></code></pre></div></div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("reference/advanced/core-api/charts-plan-ids.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var charts_plan_ids_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, charts_plan_ids_default as default };
