import { resolveComponent, useSSRContext } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/reference/advanced/core-api/steps-text.md
var __pageData = JSON.parse("{\"title\":\"core/steps/text.ts\",\"description\":\"The words of a step, a check or a chart, in the reader's language. A text is an object by language ({ en, fr }), read in English when the reader's language is missing. The base of every other file of core/steps/.\",\"frontmatter\":{\"title\":\"core/steps/text.ts\",\"type\":\"reference\",\"outline\":[2,3],\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/reference/advanced/core-api/steps-text.md\"}]],\"description\":\"The words of a step, a check or a chart, in the reader's language. A text is an object by language ({ en, fr }), read in English when the reader's language is missing. The base of every other file of core/steps/.\"},\"headers\":[],\"relativePath\":\"reference/advanced/core-api/steps-text.md\",\"filePath\":\"reference/advanced/core-api/steps-text.md\"}");
var _sfc_main = { name: "reference/advanced/core-api/steps-text.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_Badge = resolveComponent("Badge");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="core-steps-text-ts" tabindex="-1"><code>core/steps/text.ts</code> <a class="header-anchor" href="#core-steps-text-ts" aria-label="Permalink to “core/steps/text.ts”">​</a></h1><p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/steps/text.ts"><code>core/steps/text.ts</code></a> · <code>npm run docs:gen</code></p><p>The words of a step, a check or a chart, in the reader&#39;s language. A text is an object by language ({ en, fr }), read in English when the reader&#39;s language is missing. The base of every other file of core/steps/.</p><p><strong>Standards that cite this file</strong>: No standard page cites this file yet.</p><h2 id="exports" tabindex="-1">Exports <a class="header-anchor" href="#exports" aria-label="Permalink to “Exports”">​</a></h2><h3 id="lang" tabindex="-1"><code>Lang</code> `);
	_push(ssrRenderComponent(_component_Badge, {
		type: "info",
		text: "type"
	}, null, _parent));
	_push(` <a class="header-anchor" href="#lang" aria-label="Permalink to “Lang”">​</a></h3><div class="language-ts" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">ts</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#F97583;">type</span><span style="color:#B392F0;"> Lang</span><span style="color:#F97583;"> =</span><span style="color:#9ECBFF;"> &quot;en&quot;</span><span style="color:#F97583;"> |</span><span style="color:#9ECBFF;"> &quot;fr&quot;</span><span style="color:#E1E4E8;">;</span></span></code></pre></div><h3 id="text" tabindex="-1"><code>Text</code> `);
	_push(ssrRenderComponent(_component_Badge, {
		type: "info",
		text: "type"
	}, null, _parent));
	_push(` <a class="header-anchor" href="#text" aria-label="Permalink to “Text”">​</a></h3><div class="language-ts" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">ts</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#F97583;">type</span><span style="color:#B392F0;"> Text</span><span style="color:#F97583;"> =</span><span style="color:#B392F0;"> Partial</span><span style="color:#E1E4E8;">&lt;</span><span style="color:#B392F0;">Record</span><span style="color:#E1E4E8;">&lt;</span><span style="color:#B392F0;">Lang</span><span style="color:#E1E4E8;">, </span><span style="color:#79B8FF;">string</span><span style="color:#E1E4E8;">&gt;&gt; </span><span style="color:#F97583;">|</span><span style="color:#79B8FF;"> null</span><span style="color:#F97583;"> |</span><span style="color:#79B8FF;"> undefined</span><span style="color:#E1E4E8;">;</span></span></code></pre></div><h3 id="t" tabindex="-1"><code>t</code> `);
	_push(ssrRenderComponent(_component_Badge, {
		type: "info",
		text: "const"
	}, null, _parent));
	_push(` <a class="header-anchor" href="#t" aria-label="Permalink to “t”">​</a></h3><p>A text in the reader&#39;s language, English when that language is missing, empty when there is none.</p><div class="language-ts" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">ts</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#F97583;">const</span><span style="color:#B392F0;"> t</span><span style="color:#F97583;"> =</span><span style="color:#E1E4E8;"> (</span><span style="color:#FFAB70;">x</span><span style="color:#F97583;">:</span><span style="color:#B392F0;"> Text</span><span style="color:#E1E4E8;">, </span><span style="color:#FFAB70;">lang</span><span style="color:#F97583;">:</span><span style="color:#B392F0;"> Lang</span><span style="color:#E1E4E8;">)</span><span style="color:#F97583;">:</span><span style="color:#79B8FF;"> string</span><span style="color:#F97583;"> =&gt;</span><span style="color:#E1E4E8;"> …</span></span></code></pre></div></div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("reference/advanced/core-api/steps-text.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var steps_text_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, steps_text_default as default };
