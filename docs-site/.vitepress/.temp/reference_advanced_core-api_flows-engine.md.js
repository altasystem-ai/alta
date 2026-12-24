import { resolveComponent, useSSRContext } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/reference/advanced/core-api/flows-engine.md
var __pageData = JSON.parse("{\"title\":\"core/flows/engine.ts\",\"description\":\"alta.flow-engine/0.1: the manifest of an engine of flows (docs/standards/alta-flow-0.1.md §8). The engines are a closed list of two (RFC 0011): Inngest and the local engine; a flow never names one. The manifest says…\",\"frontmatter\":{\"title\":\"core/flows/engine.ts\",\"type\":\"reference\",\"outline\":[2,3],\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/reference/advanced/core-api/flows-engine.md\"}]],\"description\":\"alta.flow-engine/0.1: the manifest of an engine of flows (docs/standards/alta-flow-0.1.md §8). The engines are a closed list of two (RFC 0011): Inngest and the local engine; a flow never names one. The manifest says…\"},\"headers\":[],\"relativePath\":\"reference/advanced/core-api/flows-engine.md\",\"filePath\":\"reference/advanced/core-api/flows-engine.md\"}");
var _sfc_main = { name: "reference/advanced/core-api/flows-engine.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_Badge = resolveComponent("Badge");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="core-flows-engine-ts" tabindex="-1"><code>core/flows/engine.ts</code> <a class="header-anchor" href="#core-flows-engine-ts" aria-label="Permalink to “core/flows/engine.ts”">​</a></h1><p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/flows/engine.ts"><code>core/flows/engine.ts</code></a> · <code>npm run docs:gen</code></p><p>alta.flow-engine/0.1: the manifest of an engine of flows (docs/standards/alta-flow-0.1.md §8). The engines are a closed list of two (RFC 0011): Inngest and the local engine; a flow never names one. The manifest says what the engine of a run can do, for the API and a page. Every engine moves runs with the same rules (core/flows/run.ts) and answers the same four commands: start, answer, cancel, status.</p><p><strong>Standards that cite this file</strong>: <a href="/reference/advanced/specs/alta-flow-0.1">alta.flow/0.1: a flow of work</a></p><h2 id="exports" tabindex="-1">Exports <a class="header-anchor" href="#exports" aria-label="Permalink to “Exports”">​</a></h2><h3 id="engine-schema" tabindex="-1"><code>ENGINE_SCHEMA</code> `);
	_push(ssrRenderComponent(_component_Badge, {
		type: "info",
		text: "const"
	}, null, _parent));
	_push(` <a class="header-anchor" href="#engine-schema" aria-label="Permalink to “ENGINE_SCHEMA”">​</a></h3><div class="language-ts" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">ts</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#F97583;">const</span><span style="color:#79B8FF;"> ENGINE_SCHEMA</span><span style="color:#F97583;"> =</span><span style="color:#9ECBFF;"> &quot;alta.flow-engine/0.1&quot;</span></span></code></pre></div><h3 id="engine-capabilities" tabindex="-1"><code>ENGINE_CAPABILITIES</code> `);
	_push(ssrRenderComponent(_component_Badge, {
		type: "info",
		text: "const"
	}, null, _parent));
	_push(` <a class="header-anchor" href="#engine-capabilities" aria-label="Permalink to “ENGINE_CAPABILITIES”">​</a></h3><p>What an engine of flows can do (closed).</p><div class="language-ts" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">ts</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#F97583;">const</span><span style="color:#79B8FF;"> ENGINE_CAPABILITIES</span><span style="color:#F97583;"> =</span><span style="color:#E1E4E8;"> [ </span><span style="color:#9ECBFF;">&quot;durable&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#818e99;">// a run survives a restart of the engine&#39;s process and of the machine &quot;wait.people&quot;,</span><span style="color:#818e99;"> // waits days for a …</span></span></code></pre></div><h3 id="enginecapability" tabindex="-1"><code>EngineCapability</code> `);
	_push(ssrRenderComponent(_component_Badge, {
		type: "info",
		text: "type"
	}, null, _parent));
	_push(` <a class="header-anchor" href="#enginecapability" aria-label="Permalink to “EngineCapability”">​</a></h3><div class="language-ts" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">ts</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#F97583;">type</span><span style="color:#B392F0;"> EngineCapability</span><span style="color:#F97583;"> =</span><span style="color:#E1E4E8;"> (</span><span style="color:#F97583;">typeof</span><span style="color:#79B8FF;"> ENGINE_CAPABILITIES</span><span style="color:#E1E4E8;">)[</span><span style="color:#79B8FF;">number</span><span style="color:#E1E4E8;">];</span></span></code></pre></div><h3 id="flowengine" tabindex="-1"><code>FlowEngine</code> `);
	_push(ssrRenderComponent(_component_Badge, {
		type: "info",
		text: "interface"
	}, null, _parent));
	_push(` <a class="header-anchor" href="#flowengine" aria-label="Permalink to “FlowEngine”">​</a></h3><div class="language-ts" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">ts</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#F97583;">interface</span><span style="color:#B392F0;"> FlowEngine</span><span style="color:#E1E4E8;"> {</span></span>
<span class="line"><span style="color:#FFAB70;">  schema</span><span style="color:#F97583;">:</span><span style="color:#F97583;"> typeof</span><span style="color:#79B8FF;"> ENGINE_SCHEMA</span><span style="color:#E1E4E8;">;</span></span>
<span class="line"><span style="color:#FFAB70;">  id</span><span style="color:#F97583;">:</span><span style="color:#79B8FF;"> string</span><span style="color:#E1E4E8;">;</span></span>
<span class="line"><span style="color:#FFAB70;">  title</span><span style="color:#F97583;">:</span><span style="color:#E1E4E8;"> { </span><span style="color:#FFAB70;">en</span><span style="color:#F97583;">:</span><span style="color:#79B8FF;"> string</span><span style="color:#E1E4E8;">; </span><span style="color:#FFAB70;">fr</span><span style="color:#F97583;">:</span><span style="color:#79B8FF;"> string</span><span style="color:#E1E4E8;"> };</span></span>
<span class="line"><span style="color:#FFAB70;">  adapter</span><span style="color:#F97583;">:</span><span style="color:#79B8FF;"> string</span><span style="color:#E1E4E8;">;</span></span>
<span class="line"><span style="color:#818e99;">  /** The program it needs, outside Alta (absent: none). */</span></span>
<span class="line"><span style="color:#FFAB70;">  needs</span><span style="color:#F97583;">?:</span><span style="color:#E1E4E8;"> { </span><span style="color:#FFAB70;">program</span><span style="color:#F97583;">:</span><span style="color:#79B8FF;"> string</span><span style="color:#E1E4E8;">; </span><span style="color:#FFAB70;">version</span><span style="color:#F97583;">:</span><span style="color:#79B8FF;"> string</span><span style="color:#E1E4E8;"> };</span></span>
<span class="line"><span style="color:#FFAB70;">  capabilities</span><span style="color:#F97583;">:</span><span style="color:#B392F0;"> Record</span><span style="color:#E1E4E8;">&lt;</span><span style="color:#B392F0;">EngineCapability</span><span style="color:#E1E4E8;">, </span><span style="color:#79B8FF;">boolean</span><span style="color:#E1E4E8;">&gt;;</span></span>
<span class="line"><span style="color:#818e99;">  /** Where it runs: on the owner&#39;s machine, on a server, or both. */</span></span>
<span class="line"><span style="color:#FFAB70;">  hosts</span><span style="color:#F97583;">:</span><span style="color:#E1E4E8;"> (</span><span style="color:#9ECBFF;">&quot;local&quot;</span><span style="color:#F97583;"> |</span><span style="color:#9ECBFF;"> &quot;server&quot;</span><span style="color:#E1E4E8;">)[];</span></span>
<span class="line"><span style="color:#E1E4E8;">}</span></span></code></pre></div><h3 id="engine-id" tabindex="-1"><code>ENGINE_ID</code> `);
	_push(ssrRenderComponent(_component_Badge, {
		type: "info",
		text: "const"
	}, null, _parent));
	_push(` <a class="header-anchor" href="#engine-id" aria-label="Permalink to “ENGINE_ID”">​</a></h3><div class="language-ts" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">ts</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#F97583;">const</span><span style="color:#79B8FF;"> ENGINE_ID</span><span style="color:#F97583;"> =</span><span style="color:#9ECBFF;"> /</span><span style="color:#F97583;">^</span><span style="color:#79B8FF;">[a-z][a-z0-9-]</span><span style="color:#F97583;">{1,31}\$</span><span style="color:#9ECBFF;">/</span></span></code></pre></div><h3 id="checkengine" tabindex="-1"><code>checkEngine</code> `);
	_push(ssrRenderComponent(_component_Badge, {
		type: "info",
		text: "function"
	}, null, _parent));
	_push(` <a class="header-anchor" href="#checkengine" aria-label="Permalink to “checkEngine”">​</a></h3><p>Problems of an engine&#39;s manifest (empty = valid).</p><div class="language-ts" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">ts</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#F97583;">function</span><span style="color:#B392F0;"> checkEngine</span><span style="color:#E1E4E8;">(</span><span style="color:#FFAB70;">e</span><span style="color:#F97583;">:</span><span style="color:#79B8FF;"> unknown</span><span style="color:#E1E4E8;">)</span><span style="color:#F97583;">:</span><span style="color:#79B8FF;"> string</span><span style="color:#E1E4E8;">[]</span></span></code></pre></div></div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("reference/advanced/core-api/flows-engine.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var flows_engine_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, flows_engine_default as default };
