import { ssrRenderAttrs } from "vue/server-renderer";
import { useSSRContext } from "vue";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/reference/advanced/index.md
var __pageData = JSON.parse("{\"title\":\"Advanced\",\"description\":\"For contributors to Alta itself. Authors do not need these pages.\",\"frontmatter\":{\"title\":\"Advanced\",\"type\":\"index\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/reference/advanced/index.md\"}]],\"description\":\"For contributors to Alta itself. Authors do not need these pages.\"},\"headers\":[],\"relativePath\":\"reference/advanced/index.md\",\"filePath\":\"reference/advanced/index.md\"}");
var _sfc_main = { name: "reference/advanced/index.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="advanced" tabindex="-1">Advanced <a class="header-anchor" href="#advanced" aria-label="Permalink to “Advanced”">​</a></h1><p>For contributors to Alta itself. Authors do not need these pages.</p><ul><li><a href="/reference/advanced/specs/">Specifications</a>: the contracts as the maintainers write them.</li><li><a href="/reference/advanced/core-api/">Core API</a>: every export of the core, generated from the code.</li><li><a href="/reference/advanced/internals">Internal contracts</a>: run engine, hosted mode, client extension points.</li></ul></div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("reference/advanced/index.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var advanced_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, advanced_default as default };
