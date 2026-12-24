import { ssrRenderAttrs } from "vue/server-renderer";
import { useSSRContext } from "vue";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/reference/index.md
var __pageData = JSON.parse("{\"title\":\"Reference\",\"description\":\"Exact descriptions of every command, every field of chart.json, every error of alta lint, the SDK and the MCP server.\",\"frontmatter\":{\"title\":\"Reference\",\"type\":\"index\",\"description\":\"Exact descriptions of every command, every field of chart.json, every error of alta lint, the SDK and the MCP server.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/reference/index.md\"}]]},\"headers\":[],\"relativePath\":\"reference/index.md\",\"filePath\":\"reference/index.md\"}");
var _sfc_main = { name: "reference/index.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="reference" tabindex="-1">Reference <a class="header-anchor" href="#reference" aria-label="Permalink to “Reference”">​</a></h1><p>Exact descriptions, generated from the code. For a task, see the guides in <a href="/charts/">Charts</a>.</p><table tabindex="0"><thead><tr><th>To look up</th><th>Open</th></tr></thead><tbody><tr><td>A command of <code>alta</code>, its options and its output</td><td><a href="/reference/cli/">CLI</a></td></tr><tr><td>A field of <code>chart.json</code></td><td><a href="/reference/standards/chart">chart.json fields</a></td></tr><tr><td>An action a part may name</td><td><a href="/reference/standards/executors">Executors</a></td></tr><tr><td>A proof a chart may declare</td><td><a href="/reference/standards/checks">Check types</a></td></tr><tr><td>A problem <code>alta lint</code> reports, and its fix</td><td><a href="/reference/errors">Errors</a></td></tr><tr><td>A word these docs use</td><td><a href="/reference/glossary">Glossary</a></td></tr><tr><td>The same checks from TypeScript</td><td><a href="/reference/sdk/">SDK</a></td></tr><tr><td>The tools a coding agent gets</td><td><a href="/reference/mcp/">MCP server</a></td></tr><tr><td>Which file holds what</td><td><a href="/reference/standards/">Which file for what</a></td></tr></tbody></table><h2 id="for-implementers" tabindex="-1">For implementers <a class="header-anchor" href="#for-implementers" aria-label="Permalink to “For implementers”">​</a></h2><p>The normative text of each format, and the API of the engine&#39;s code, are generated in English only.</p><ul><li><a href="/reference/advanced/specs/">Specifications</a>: <code>alta.chart/0.1</code>, <code>alta.runtime/0.1</code>, <code>alta.flow/0.1</code> and the others.</li><li><a href="/reference/advanced/core-api/">Core API</a>: one page per file of the engine&#39;s core.</li><li><a href="/reference/advanced/">Advanced</a>: what these two hold, and who they are for.</li></ul></div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("reference/index.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var reference_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, reference_default as default };
