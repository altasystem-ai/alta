import { resolveComponent, useSSRContext } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/reference/advanced/core-api/spaces-space-id.md
var __pageData = JSON.parse("{\"title\":\"core/spaces/space-id.ts\",\"description\":\"The id of a space (RFC 0020 §1): a named partition of the machine. Pure.\",\"frontmatter\":{\"title\":\"core/spaces/space-id.ts\",\"type\":\"reference\",\"outline\":[2,3],\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/reference/advanced/core-api/spaces-space-id.md\"}]],\"description\":\"The id of a space (RFC 0020 §1): a named partition of the machine. Pure.\"},\"headers\":[],\"relativePath\":\"reference/advanced/core-api/spaces-space-id.md\",\"filePath\":\"reference/advanced/core-api/spaces-space-id.md\"}");
var _sfc_main = { name: "reference/advanced/core-api/spaces-space-id.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_Badge = resolveComponent("Badge");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="core-spaces-space-id-ts" tabindex="-1"><code>core/spaces/space-id.ts</code> <a class="header-anchor" href="#core-spaces-space-id-ts" aria-label="Permalink to “core/spaces/space-id.ts”">​</a></h1><p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/spaces/space-id.ts"><code>core/spaces/space-id.ts</code></a> · <code>npm run docs:gen</code></p><p>The id of a space (RFC 0020 §1): a named partition of the machine. Pure.</p><p><strong>Standards that cite this file</strong>: <a href="/reference/advanced/specs/alta-chart-0.1">alta.chart/0.1: the Agent Chart</a> · <a href="/reference/advanced/specs/alta-spaces-0.1">alta.spaces/0.1: the spaces of a machine</a> · <a href="/reference/advanced/specs/alta-thread-0.1">alta.thread/0.1: threads between agents of one space</a></p><h2 id="exports" tabindex="-1">Exports <a class="header-anchor" href="#exports" aria-label="Permalink to “Exports”">​</a></h2><h3 id="space-id" tabindex="-1"><code>SPACE_ID</code> `);
	_push(ssrRenderComponent(_component_Badge, {
		type: "info",
		text: "const"
	}, null, _parent));
	_push(` <a class="header-anchor" href="#space-id" aria-label="Permalink to “SPACE_ID”">​</a></h3><p>The id of a space (RFC 0020 §1): a named partition of the machine. Pure.</p><div class="language-ts" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">ts</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#F97583;">const</span><span style="color:#79B8FF;"> SPACE_ID</span><span style="color:#F97583;"> =</span><span style="color:#9ECBFF;"> /</span><span style="color:#F97583;">^</span><span style="color:#79B8FF;">[a-z][a-z0-9-]</span><span style="color:#F97583;">{1,31}\$</span><span style="color:#9ECBFF;">/</span></span></code></pre></div><h3 id="reserved-space-ids" tabindex="-1"><code>RESERVED_SPACE_IDS</code> `);
	_push(ssrRenderComponent(_component_Badge, {
		type: "info",
		text: "const"
	}, null, _parent));
	_push(` <a class="header-anchor" href="#reserved-space-ids" aria-label="Permalink to “RESERVED_SPACE_IDS”">​</a></h3><div class="language-ts" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">ts</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#F97583;">const</span><span style="color:#79B8FF;"> RESERVED_SPACE_IDS</span><span style="color:#F97583;"> =</span><span style="color:#E1E4E8;"> [</span><span style="color:#9ECBFF;">&#39;machine&#39;</span><span style="color:#E1E4E8;">, </span><span style="color:#9ECBFF;">&#39;all&#39;</span><span style="color:#E1E4E8;">, </span><span style="color:#9ECBFF;">&#39;any&#39;</span><span style="color:#E1E4E8;">, </span><span style="color:#9ECBFF;">&#39;spaces&#39;</span><span style="color:#E1E4E8;">, </span><span style="color:#9ECBFF;">&#39;charts&#39;</span><span style="color:#E1E4E8;">, </span><span style="color:#9ECBFF;">&#39;member&#39;</span><span style="color:#E1E4E8;">] </span><span style="color:#F97583;">as</span><span style="color:#F97583;"> const</span></span></code></pre></div><h3 id="default-space" tabindex="-1"><code>DEFAULT_SPACE</code> `);
	_push(ssrRenderComponent(_component_Badge, {
		type: "info",
		text: "const"
	}, null, _parent));
	_push(` <a class="header-anchor" href="#default-space" aria-label="Permalink to “DEFAULT_SPACE”">​</a></h3><div class="language-ts" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">ts</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#F97583;">const</span><span style="color:#79B8FF;"> DEFAULT_SPACE</span><span style="color:#F97583;"> =</span><span style="color:#9ECBFF;"> &#39;default&#39;</span></span></code></pre></div><h3 id="isspaceid" tabindex="-1"><code>isSpaceId</code> `);
	_push(ssrRenderComponent(_component_Badge, {
		type: "info",
		text: "function"
	}, null, _parent));
	_push(` <a class="header-anchor" href="#isspaceid" aria-label="Permalink to “isSpaceId”">​</a></h3><p>True when <code>id</code> may name a space: the grammar, no <code>--</code>, no trailing <code>-</code>, not a reserved word.</p><div class="language-ts" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">ts</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#F97583;">function</span><span style="color:#B392F0;"> isSpaceId</span><span style="color:#E1E4E8;">(</span><span style="color:#FFAB70;">id</span><span style="color:#F97583;">:</span><span style="color:#79B8FF;"> unknown</span><span style="color:#E1E4E8;">)</span><span style="color:#F97583;">:</span><span style="color:#FFAB70;"> id</span><span style="color:#F97583;"> is</span><span style="color:#79B8FF;"> string</span></span></code></pre></div></div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("reference/advanced/core-api/spaces-space-id.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var spaces_space_id_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, spaces_space_id_default as default };
