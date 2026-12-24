import { resolveComponent, useSSRContext } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/reference/advanced/core-api/platform-sha256.md
var __pageData = JSON.parse("{\"title\":\"core/platform/sha256.ts\",\"description\":\"sha256 (FIPS 180-4), synchronous and pure: the digest of a pack (packages/sdk/src/pack.ts) and the runtime name of an instance's Alta server (core/spaces/spaces.ts). No library, no disk: it runs in a page as in node.\",\"frontmatter\":{\"title\":\"core/platform/sha256.ts\",\"type\":\"reference\",\"outline\":[2,3],\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/reference/advanced/core-api/platform-sha256.md\"}]],\"description\":\"sha256 (FIPS 180-4), synchronous and pure: the digest of a pack (packages/sdk/src/pack.ts) and the runtime name of an instance's Alta server (core/spaces/spaces.ts). No library, no disk: it runs in a page as in node.\"},\"headers\":[],\"relativePath\":\"reference/advanced/core-api/platform-sha256.md\",\"filePath\":\"reference/advanced/core-api/platform-sha256.md\"}");
var _sfc_main = { name: "reference/advanced/core-api/platform-sha256.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_Badge = resolveComponent("Badge");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="core-platform-sha256-ts" tabindex="-1"><code>core/platform/sha256.ts</code> <a class="header-anchor" href="#core-platform-sha256-ts" aria-label="Permalink to “core/platform/sha256.ts”">​</a></h1><p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/platform/sha256.ts"><code>core/platform/sha256.ts</code></a> · <code>npm run docs:gen</code></p><p>sha256 (FIPS 180-4), synchronous and pure: the digest of a pack (packages/sdk/src/pack.ts) and the runtime name of an instance&#39;s Alta server (core/spaces/spaces.ts). No library, no disk: it runs in a page as in node.</p><p><strong>Standards that cite this file</strong>: No standard page cites this file yet.</p><h2 id="exports" tabindex="-1">Exports <a class="header-anchor" href="#exports" aria-label="Permalink to “Exports”">​</a></h2><h3 id="sha256" tabindex="-1"><code>sha256</code> `);
	_push(ssrRenderComponent(_component_Badge, {
		type: "info",
		text: "function"
	}, null, _parent));
	_push(` <a class="header-anchor" href="#sha256" aria-label="Permalink to “sha256”">​</a></h3><p>The sha256 of bytes (or of a string, as UTF-8), in lower-case hex.</p><div class="language-ts" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">ts</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#F97583;">function</span><span style="color:#B392F0;"> sha256</span><span style="color:#E1E4E8;">(</span><span style="color:#FFAB70;">input</span><span style="color:#F97583;">:</span><span style="color:#B392F0;"> Uint8Array</span><span style="color:#F97583;"> |</span><span style="color:#79B8FF;"> string</span><span style="color:#E1E4E8;">)</span><span style="color:#F97583;">:</span><span style="color:#79B8FF;"> string</span></span></code></pre></div></div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("reference/advanced/core-api/platform-sha256.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var platform_sha256_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, platform_sha256_default as default };
