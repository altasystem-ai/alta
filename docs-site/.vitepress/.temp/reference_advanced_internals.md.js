import { ssrRenderAttrs } from "vue/server-renderer";
import { useSSRContext } from "vue";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/reference/advanced/internals.md
var __pageData = JSON.parse("{\"title\":\"Internal contracts\",\"description\":\"Contracts between parts of Alta, not surfaces for authors.\",\"frontmatter\":{\"title\":\"Internal contracts\",\"type\":\"reference\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/reference/advanced/internals.md\"}]],\"description\":\"Contracts between parts of Alta, not surfaces for authors.\"},\"headers\":[],\"relativePath\":\"reference/advanced/internals.md\",\"filePath\":\"reference/advanced/internals.md\"}");
var _sfc_main = { name: "reference/advanced/internals.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="internal-contracts" tabindex="-1">Internal contracts <a class="header-anchor" href="#internal-contracts" aria-label="Permalink to “Internal contracts”">​</a></h1><p>Contracts between parts of Alta, not surfaces for authors.</p><ul><li><a href="/reference/advanced/specs/runs-routes-checks">Executors, run engine, routes, checks</a></li><li><a href="/reference/advanced/specs/hosted-mode">Local and hosted modes, capabilities, sandbox</a></li><li><a href="/reference/advanced/specs/alta-control-0.1">What a host provides in hosted mode</a></li><li><a href="/reference/advanced/specs/alta-install-0.1">The single install script</a></li><li><a href="/reference/advanced/specs/test-fakes">Fake programs and test servers</a></li></ul></div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("reference/advanced/internals.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var internals_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, internals_default as default };
