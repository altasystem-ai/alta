import { resolveComponent, useSSRContext } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/reference/advanced/core-api/platform-entities.md
var __pageData = JSON.parse("{\"title\":\"core/platform/entities.ts\",\"description\":\"What a machine has, by kind, and the roles of its agents: the words the system map (alta.map/1), a chart's agents (role) and an app's checks name them with. Neutral: no app's own word lives here; each app that draws…\",\"frontmatter\":{\"title\":\"core/platform/entities.ts\",\"type\":\"reference\",\"outline\":[2,3],\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/reference/advanced/core-api/platform-entities.md\"}]],\"description\":\"What a machine has, by kind, and the roles of its agents: the words the system map (alta.map/1), a chart's agents (role) and an app's checks name them with. Neutral: no app's own word lives here; each app that draws…\"},\"headers\":[],\"relativePath\":\"reference/advanced/core-api/platform-entities.md\",\"filePath\":\"reference/advanced/core-api/platform-entities.md\"}");
var _sfc_main = { name: "reference/advanced/core-api/platform-entities.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_Badge = resolveComponent("Badge");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="core-platform-entities-ts" tabindex="-1"><code>core/platform/entities.ts</code> <a class="header-anchor" href="#core-platform-entities-ts" aria-label="Permalink to “core/platform/entities.ts”">​</a></h1><p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/platform/entities.ts"><code>core/platform/entities.ts</code></a> · <code>npm run docs:gen</code></p><p>What a machine has, by kind, and the roles of its agents: the words the system map (alta.map/1), a chart&#39;s agents (<code>role</code>) and an app&#39;s checks name them with. Neutral: no app&#39;s own word lives here; each app that draws the map decides how a kind looks and what it is called.</p><p><strong>Standards that cite this file</strong>: No standard page cites this file yet.</p><h2 id="exports" tabindex="-1">Exports <a class="header-anchor" href="#exports" aria-label="Permalink to “Exports”">​</a></h2><h3 id="entity-kinds" tabindex="-1"><code>ENTITY_KINDS</code> `);
	_push(ssrRenderComponent(_component_Badge, {
		type: "info",
		text: "const"
	}, null, _parent));
	_push(` <a class="header-anchor" href="#entity-kinds" aria-label="Permalink to “ENTITY_KINDS”">​</a></h3><p>Neutral kinds. Every look of the map must give each of them a label (a contract test checks it).</p><div class="language-ts" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">ts</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#F97583;">const</span><span style="color:#79B8FF;"> ENTITY_KINDS</span><span style="color:#F97583;"> =</span><span style="color:#E1E4E8;"> [ </span><span style="color:#9ECBFF;">&quot;core&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#818e99;">// the main agent at the centre (memory, the one you talk to) &quot;agent&quot;,</span><span style="color:#818e99;"> // one of the four core agents around …</span></span></code></pre></div><h3 id="entitykind" tabindex="-1"><code>EntityKind</code> `);
	_push(ssrRenderComponent(_component_Badge, {
		type: "info",
		text: "type"
	}, null, _parent));
	_push(` <a class="header-anchor" href="#entitykind" aria-label="Permalink to “EntityKind”">​</a></h3><div class="language-ts" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">ts</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#F97583;">type</span><span style="color:#B392F0;"> EntityKind</span><span style="color:#F97583;"> =</span><span style="color:#E1E4E8;"> (</span><span style="color:#F97583;">typeof</span><span style="color:#79B8FF;"> ENTITY_KINDS</span><span style="color:#E1E4E8;">)[</span><span style="color:#79B8FF;">number</span><span style="color:#E1E4E8;">];</span></span></code></pre></div><h3 id="agent-roles" tabindex="-1"><code>AGENT_ROLES</code> `);
	_push(ssrRenderComponent(_component_Badge, {
		type: "info",
		text: "const"
	}, null, _parent));
	_push(` <a class="header-anchor" href="#agent-roles" aria-label="Permalink to “AGENT_ROLES”">​</a></h3><div class="language-ts" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">ts</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#F97583;">const</span><span style="color:#79B8FF;"> AGENT_ROLES</span><span style="color:#F97583;"> =</span><span style="color:#E1E4E8;"> [</span><span style="color:#9ECBFF;">&quot;daemon&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#9ECBFF;">&quot;architect&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#9ECBFF;">&quot;operator&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#9ECBFF;">&quot;reviewer&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#9ECBFF;">&quot;guardian&quot;</span><span style="color:#E1E4E8;">] </span><span style="color:#F97583;">as</span><span style="color:#F97583;"> const</span></span></code></pre></div><h3 id="agentrole" tabindex="-1"><code>AgentRole</code> `);
	_push(ssrRenderComponent(_component_Badge, {
		type: "info",
		text: "type"
	}, null, _parent));
	_push(` <a class="header-anchor" href="#agentrole" aria-label="Permalink to “AgentRole”">​</a></h3><div class="language-ts" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">ts</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#F97583;">type</span><span style="color:#B392F0;"> AgentRole</span><span style="color:#F97583;"> =</span><span style="color:#E1E4E8;"> (</span><span style="color:#F97583;">typeof</span><span style="color:#79B8FF;"> AGENT_ROLES</span><span style="color:#E1E4E8;">)[</span><span style="color:#79B8FF;">number</span><span style="color:#E1E4E8;">];</span></span></code></pre></div></div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("reference/advanced/core-api/platform-entities.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var platform_entities_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, platform_entities_default as default };
