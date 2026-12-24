import { ssrRenderAttrs } from "vue/server-renderer";
import { useSSRContext } from "vue";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/reference/standards/index.md
var __pageData = JSON.parse("{\"title\":\"Which file for what\",\"description\":\"Each file names its standard in its schema field. alta lint finds the right validator from it.\",\"frontmatter\":{\"title\":\"Which file for what\",\"type\":\"index\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/reference/standards/index.md\"}]],\"description\":\"Each file names its standard in its schema field. alta lint finds the right validator from it.\"},\"headers\":[],\"relativePath\":\"reference/standards/index.md\",\"filePath\":\"reference/standards/index.md\"}");
var _sfc_main = { name: "reference/standards/index.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="which-file-for-what" tabindex="-1">Which file for what <a class="header-anchor" href="#which-file-for-what" aria-label="Permalink to “Which file for what”">​</a></h1><p>Each file names its standard in its <code>schema</code> field. <code>alta lint</code> finds the right validator from it.</p><table tabindex="0"><thead><tr><th>Standard</th><th>File</th><th>Create it</th></tr></thead><tbody><tr><td><a href="/reference/standards/chart">Agent Chart</a></td><td><code>chart.json</code> (a folder)</td><td><a href="/reference/cli/chart"><code>alta chart new</code></a></td></tr><tr><td><a href="/reference/standards/support">Support</a></td><td>inside <code>chart.json</code></td><td></td></tr><tr><td><a href="/runtimes/reference">Runtime adapter</a></td><td><code>runtime.json</code></td><td><a href="/reference/cli/runtime"><code>alta runtime new</code></a></td></tr><tr><td><a href="/reference/advanced/specs/alta-index-0.1">Repository index</a></td><td><code>index.json</code></td><td><a href="/reference/cli/repo"><code>alta repo index</code></a></td></tr><tr><td><a href="/reference/standards/closed-lists">Closed lists</a></td><td>step kinds, checks, executors</td><td></td></tr></tbody></table><p>An app built on Alta OS can register standards of its own: <code>alta lint</code> then reads its files too, with the same report.</p><p>The JSON Schemas of every standard are in the repository, in <a href="https://github.com/altasystem-ai/alta/tree/main/docs/standards/schemas" target="_blank" rel="noreferrer">docs/standards/schemas</a>.</p></div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("reference/standards/index.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var standards_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, standards_default as default };
