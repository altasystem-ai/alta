import { resolveComponent, useSSRContext } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/reference/mcp/index.md
var __pageData = JSON.parse("{\"title\":\"MCP\",\"description\":\"Alta speaks the Model Context Protocol: the author server lets a coding agent write and check a chart in one folder.\",\"frontmatter\":{\"title\":\"MCP\",\"type\":\"index\",\"description\":\"Alta speaks the Model Context Protocol: the author server lets a coding agent write and check a chart in one folder.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/reference/mcp/index.md\"}]]},\"headers\":[],\"relativePath\":\"reference/mcp/index.md\",\"filePath\":\"reference/mcp/index.md\"}");
var _sfc_main = { name: "reference/mcp/index.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_Badge = resolveComponent("Badge");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="mcp" tabindex="-1">MCP <a class="header-anchor" href="#mcp" aria-label="Permalink to “MCP”">​</a></h1><p>Alta speaks the Model Context Protocol, so a coding agent can use the same tools as an author: create a chart, read the reference, write files and check them.</p><table tabindex="0"><thead><tr><th>Profile</th><th>For</th><th>Status</th></tr></thead><tbody><tr><td><strong>Author</strong></td><td>Your coding agent writes content in one folder, with <a href="/reference/mcp/tools">the tools of the author server</a>, from <code>scaffold</code> to <code>check</code></td><td>`);
	_push(ssrRenderComponent(_component_Badge, {
		type: "tip",
		text: "Available"
	}, null, _parent));
	_push(`</td></tr><tr><td><strong>Machine</strong></td><td>An owner&#39;s agents read the machine&#39;s state and propose actions</td><td>`);
	_push(ssrRenderComponent(_component_Badge, {
		type: "warning",
		text: "Not available yet"
	}, null, _parent));
	_push(`</td></tr></tbody></table><p>Start with <a href="/reference/mcp/setup">Setup</a>. The author server never runs a command, never opens the network and never writes outside its root folder. Today it runs from a checkout of the repository, not from the npm package: without a checkout, an agent gets the same checks from the CLI (<a href="/start/agents">Use with an AI agent</a>).</p></div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("reference/mcp/index.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var mcp_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, mcp_default as default };
