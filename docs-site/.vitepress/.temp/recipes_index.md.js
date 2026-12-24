import { ssrRenderAttrs } from "vue/server-renderer";
import { useSSRContext } from "vue";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/recipes/index.md
var __pageData = JSON.parse("{\"title\":\"Recipes\",\"description\":\"One problem, one solution to copy: CI, editor schemas, a script, a chart's digest and source.\",\"frontmatter\":{\"title\":\"Recipes\",\"type\":\"index\",\"description\":\"One problem, one solution to copy: CI, editor schemas, a script, a chart's digest and source.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/recipes/index.md\"}]]},\"headers\":[],\"relativePath\":\"recipes/index.md\",\"filePath\":\"recipes/index.md\"}");
var _sfc_main = { name: "recipes/index.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="recipes" tabindex="-1">Recipes <a class="header-anchor" href="#recipes" aria-label="Permalink to “Recipes”">​</a></h1><p>One problem, one solution you can copy. Each recipe is short: the solution first, then how it works and a few variants.</p><h2 id="write-and-check" tabindex="-1">Write and check <a class="header-anchor" href="#write-and-check" aria-label="Permalink to “Write and check”">​</a></h2><table tabindex="0"><thead><tr><th>Recipe</th><th>You get</th></tr></thead><tbody><tr><td><a href="/recipes/editor-schemas">Get autocomplete in an editor</a></td><td>Field names and allowed values as you type, from the JSON Schemas</td></tr><tr><td><a href="/recipes/ci-github-actions">Check a repository in GitHub Actions</a></td><td><code>alta lint</code> on every push and pull request</td></tr><tr><td><a href="/recipes/validate-from-node">Check a file from a Node script</a></td><td>The SDK&#39;s <code>validate</code> in your own tool</td></tr></tbody></table><h2 id="charts" tabindex="-1">Charts <a class="header-anchor" href="#charts" aria-label="Permalink to “Charts”">​</a></h2><table tabindex="0"><thead><tr><th>Recipe</th><th>You get</th></tr></thead><tbody><tr><td><a href="/recipes/chart-digest">Compute a chart&#39;s digest</a></td><td>The <code>source.sha256</code> a charts repository computes again</td></tr><tr><td><a href="/recipes/pin-commit">Pin a commit and fill source</a></td><td>The <code>source</code> block of a community chart, from git</td></tr></tbody></table><p>Something does not work? See <a href="/troubleshooting">Troubleshooting</a>.</p></div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("recipes/index.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var recipes_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, recipes_default as default };
