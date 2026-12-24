import { resolveComponent, useSSRContext } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/reference/advanced/core-api/apps-app.md
var __pageData = JSON.parse("{\"title\":\"core/apps/app.ts\",\"description\":\"alta.app/0.1: the manifest of an app for Alta OS (docs/standards/alta-app-0.1.md, rfcs/0017). An app is a folder with this manifest (alta-app.json) and a static page (its view), built into the Alta OS app, listed by…\",\"frontmatter\":{\"title\":\"core/apps/app.ts\",\"type\":\"reference\",\"outline\":[2,3],\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/reference/advanced/core-api/apps-app.md\"}]],\"description\":\"alta.app/0.1: the manifest of an app for Alta OS (docs/standards/alta-app-0.1.md, rfcs/0017). An app is a folder with this manifest (alta-app.json) and a static page (its view), built into the Alta OS app, listed by…\"},\"headers\":[],\"relativePath\":\"reference/advanced/core-api/apps-app.md\",\"filePath\":\"reference/advanced/core-api/apps-app.md\"}");
var _sfc_main = { name: "reference/advanced/core-api/apps-app.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_Badge = resolveComponent("Badge");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="core-apps-app-ts" tabindex="-1"><code>core/apps/app.ts</code> <a class="header-anchor" href="#core-apps-app-ts" aria-label="Permalink to “core/apps/app.ts”">​</a></h1><p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/apps/app.ts"><code>core/apps/app.ts</code></a> · <code>npm run docs:gen</code></p><p>alta.app/0.1: the manifest of an app for Alta OS (docs/standards/alta-app-0.1.md, rfcs/0017). An app is a folder with this manifest (alta-app.json) and a static page (its <code>view</code>), built into the Alta OS app, listed by the server (GET /api/apps), served under /apps/&lt;app id&gt;/ and shown in a frame of Alta OS&#39;s page. The manifest is data: nothing in it is run, and it adds nothing to a closed list. Every message ends with its rule id in brackets (<code>(app.view)</code>), as the flows&#39; do: the SDK reads it from there.</p><p><strong>Standards that cite this file</strong>: <a href="/reference/advanced/specs/alta-app-0.1">alta.app/0.1: an app for Alta OS</a></p><h2 id="exports" tabindex="-1">Exports <a class="header-anchor" href="#exports" aria-label="Permalink to “Exports”">​</a></h2><h3 id="app-schema" tabindex="-1"><code>APP_SCHEMA</code> `);
	_push(ssrRenderComponent(_component_Badge, {
		type: "info",
		text: "const"
	}, null, _parent));
	_push(` <a class="header-anchor" href="#app-schema" aria-label="Permalink to “APP_SCHEMA”">​</a></h3><div class="language-ts" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">ts</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#F97583;">const</span><span style="color:#79B8FF;"> APP_SCHEMA</span><span style="color:#F97583;"> =</span><span style="color:#9ECBFF;"> &quot;alta.app/0.1&quot;</span></span></code></pre></div><h3 id="app-id" tabindex="-1"><code>APP_ID</code> `);
	_push(ssrRenderComponent(_component_Badge, {
		type: "info",
		text: "const"
	}, null, _parent));
	_push(` <a class="header-anchor" href="#app-id" aria-label="Permalink to “APP_ID”">​</a></h3><p>The app id: dotted, like a chart extension&#39;s (alta-chart-0.1 §3a).</p><div class="language-ts" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">ts</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#F97583;">const</span><span style="color:#79B8FF;"> APP_ID</span><span style="color:#F97583;"> =</span><span style="color:#9ECBFF;"> /</span><span style="color:#F97583;">^</span><span style="color:#79B8FF;">[a-z][a-z0-9]</span><span style="color:#F97583;">{0,31}</span><span style="color:#DBEDFF;">(</span><span style="color:#85E89D;font-weight:bold;">\\.</span><span style="color:#79B8FF;">[a-z][a-z0-9-]</span><span style="color:#F97583;">{0,31}</span><span style="color:#DBEDFF;">)</span><span style="color:#F97583;">{1,3}\$</span><span style="color:#9ECBFF;">/</span></span></code></pre></div><h3 id="nav-id" tabindex="-1"><code>NAV_ID</code> `);
	_push(ssrRenderComponent(_component_Badge, {
		type: "info",
		text: "const"
	}, null, _parent));
	_push(` <a class="header-anchor" href="#nav-id" aria-label="Permalink to “NAV_ID”">​</a></h3><div class="language-ts" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">ts</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#F97583;">const</span><span style="color:#79B8FF;"> NAV_ID</span><span style="color:#F97583;"> =</span><span style="color:#9ECBFF;"> /</span><span style="color:#F97583;">^</span><span style="color:#79B8FF;">[a-z][a-z0-9-]</span><span style="color:#F97583;">{0,31}\$</span><span style="color:#9ECBFF;">/</span></span></code></pre></div><h3 id="max-nav" tabindex="-1"><code>MAX_NAV</code> `);
	_push(ssrRenderComponent(_component_Badge, {
		type: "info",
		text: "const"
	}, null, _parent));
	_push(` <a class="header-anchor" href="#max-nav" aria-label="Permalink to “MAX_NAV”">​</a></h3><div class="language-ts" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">ts</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#F97583;">const</span><span style="color:#79B8FF;"> MAX_NAV</span><span style="color:#F97583;"> =</span><span style="color:#79B8FF;"> 8</span></span></code></pre></div><h3 id="icon-max-bytes" tabindex="-1"><code>ICON_MAX_BYTES</code> `);
	_push(ssrRenderComponent(_component_Badge, {
		type: "info",
		text: "const"
	}, null, _parent));
	_push(` <a class="header-anchor" href="#icon-max-bytes" aria-label="Permalink to “ICON_MAX_BYTES”">​</a></h3><div class="language-ts" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">ts</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#F97583;">const</span><span style="color:#79B8FF;"> ICON_MAX_BYTES</span><span style="color:#F97583;"> =</span><span style="color:#79B8FF;"> 16</span><span style="color:#F97583;"> *</span><span style="color:#79B8FF;"> 1024</span></span></code></pre></div><h3 id="registers" tabindex="-1"><code>REGISTERS</code> `);
	_push(ssrRenderComponent(_component_Badge, {
		type: "info",
		text: "const"
	}, null, _parent));
	_push(` <a class="header-anchor" href="#registers" aria-label="Permalink to “REGISTERS”">​</a></h3><div class="language-ts" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">ts</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#F97583;">const</span><span style="color:#79B8FF;"> REGISTERS</span><span style="color:#F97583;"> =</span><span style="color:#E1E4E8;"> [</span><span style="color:#9ECBFF;">&quot;impersonal&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#9ECBFF;">&quot;familiar&quot;</span><span style="color:#E1E4E8;">] </span><span style="color:#F97583;">as</span><span style="color:#F97583;"> const</span></span></code></pre></div><h3 id="appregister" tabindex="-1"><code>AppRegister</code> `);
	_push(ssrRenderComponent(_component_Badge, {
		type: "info",
		text: "type"
	}, null, _parent));
	_push(` <a class="header-anchor" href="#appregister" aria-label="Permalink to “AppRegister”">​</a></h3><div class="language-ts" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">ts</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#F97583;">type</span><span style="color:#B392F0;"> AppRegister</span><span style="color:#F97583;"> =</span><span style="color:#E1E4E8;"> (</span><span style="color:#F97583;">typeof</span><span style="color:#79B8FF;"> REGISTERS</span><span style="color:#E1E4E8;">)[</span><span style="color:#79B8FF;">number</span><span style="color:#E1E4E8;">];</span></span></code></pre></div><h3 id="apptext" tabindex="-1"><code>AppText</code> `);
	_push(ssrRenderComponent(_component_Badge, {
		type: "info",
		text: "interface"
	}, null, _parent));
	_push(` <a class="header-anchor" href="#apptext" aria-label="Permalink to “AppText”">​</a></h3><div class="language-ts" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">ts</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#F97583;">interface</span><span style="color:#B392F0;"> AppText</span><span style="color:#E1E4E8;"> { </span><span style="color:#FFAB70;">en</span><span style="color:#F97583;">:</span><span style="color:#79B8FF;"> string</span><span style="color:#E1E4E8;">; </span><span style="color:#FFAB70;">fr</span><span style="color:#F97583;">:</span><span style="color:#79B8FF;"> string</span><span style="color:#E1E4E8;"> }</span></span></code></pre></div><h3 id="appnav" tabindex="-1"><code>AppNav</code> `);
	_push(ssrRenderComponent(_component_Badge, {
		type: "info",
		text: "interface"
	}, null, _parent));
	_push(` <a class="header-anchor" href="#appnav" aria-label="Permalink to “AppNav”">​</a></h3><div class="language-ts" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">ts</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#F97583;">interface</span><span style="color:#B392F0;"> AppNav</span><span style="color:#E1E4E8;"> { </span><span style="color:#FFAB70;">id</span><span style="color:#F97583;">:</span><span style="color:#79B8FF;"> string</span><span style="color:#E1E4E8;">; </span><span style="color:#FFAB70;">label</span><span style="color:#F97583;">:</span><span style="color:#B392F0;"> AppText</span><span style="color:#E1E4E8;">; </span><span style="color:#FFAB70;">path</span><span style="color:#F97583;">:</span><span style="color:#79B8FF;"> string</span><span style="color:#E1E4E8;"> }</span></span></code></pre></div><h3 id="appmanifest" tabindex="-1"><code>AppManifest</code> `);
	_push(ssrRenderComponent(_component_Badge, {
		type: "info",
		text: "interface"
	}, null, _parent));
	_push(` <a class="header-anchor" href="#appmanifest" aria-label="Permalink to “AppManifest”">​</a></h3><div class="language-ts" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">ts</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#F97583;">interface</span><span style="color:#B392F0;"> AppManifest</span><span style="color:#E1E4E8;"> {</span></span>
<span class="line"><span style="color:#FFAB70;">  schema</span><span style="color:#F97583;">:</span><span style="color:#F97583;"> typeof</span><span style="color:#79B8FF;"> APP_SCHEMA</span><span style="color:#E1E4E8;">;</span></span>
<span class="line"><span style="color:#FFAB70;">  id</span><span style="color:#F97583;">:</span><span style="color:#79B8FF;"> string</span><span style="color:#E1E4E8;">;</span></span>
<span class="line"><span style="color:#FFAB70;">  name</span><span style="color:#F97583;">:</span><span style="color:#B392F0;"> AppText</span><span style="color:#E1E4E8;">;</span></span>
<span class="line"><span style="color:#FFAB70;">  summary</span><span style="color:#F97583;">:</span><span style="color:#B392F0;"> AppText</span><span style="color:#E1E4E8;">;</span></span>
<span class="line"><span style="color:#FFAB70;">  version</span><span style="color:#F97583;">:</span><span style="color:#79B8FF;"> string</span><span style="color:#E1E4E8;">;</span></span>
<span class="line"><span style="color:#FFAB70;">  requires</span><span style="color:#F97583;">?:</span><span style="color:#E1E4E8;"> { </span><span style="color:#FFAB70;">alta</span><span style="color:#F97583;">:</span><span style="color:#79B8FF;"> string</span><span style="color:#E1E4E8;"> };</span></span>
<span class="line"><span style="color:#FFAB70;">  view</span><span style="color:#F97583;">:</span><span style="color:#79B8FF;"> string</span><span style="color:#E1E4E8;">;</span></span>
<span class="line"><span style="color:#FFAB70;">  icon</span><span style="color:#F97583;">?:</span><span style="color:#79B8FF;"> string</span><span style="color:#E1E4E8;">;</span></span>
<span class="line"><span style="color:#FFAB70;">  nav</span><span style="color:#F97583;">:</span><span style="color:#B392F0;"> AppNav</span><span style="color:#E1E4E8;">[];</span></span>
<span class="line"><span style="color:#FFAB70;">  register</span><span style="color:#F97583;">?:</span><span style="color:#B392F0;"> AppRegister</span><span style="color:#E1E4E8;">;</span></span>
<span class="line"><span style="color:#FFAB70;">  docs</span><span style="color:#F97583;">?:</span><span style="color:#79B8FF;"> string</span><span style="color:#E1E4E8;">;</span></span>
<span class="line"><span style="color:#E1E4E8;">}</span></span></code></pre></div><h3 id="appenv" tabindex="-1"><code>AppEnv</code> `);
	_push(ssrRenderComponent(_component_Badge, {
		type: "info",
		text: "interface"
	}, null, _parent));
	_push(` <a class="header-anchor" href="#appenv" aria-label="Permalink to “AppEnv”">​</a></h3><p>What the folder holds, when the caller read it: each file&#39;s size by its path relative to the folder (&quot;view/index.html&quot;).</p><div class="language-ts" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">ts</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#F97583;">interface</span><span style="color:#B392F0;"> AppEnv</span><span style="color:#E1E4E8;"> { </span><span style="color:#FFAB70;">files</span><span style="color:#F97583;">?:</span><span style="color:#B392F0;"> Readonly</span><span style="color:#E1E4E8;">&lt;</span><span style="color:#B392F0;">Record</span><span style="color:#E1E4E8;">&lt;</span><span style="color:#79B8FF;">string</span><span style="color:#E1E4E8;">, </span><span style="color:#79B8FF;">number</span><span style="color:#E1E4E8;">&gt;&gt; }</span></span></code></pre></div><h3 id="insidepath" tabindex="-1"><code>insidePath</code> `);
	_push(ssrRenderComponent(_component_Badge, {
		type: "info",
		text: "const"
	}, null, _parent));
	_push(` <a class="header-anchor" href="#insidepath" aria-label="Permalink to “insidePath”">​</a></h3><p>A path inside the folder: relative, forward slashes, no <code>.</code> or <code>..</code> segment, no empty one.</p><div class="language-ts" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">ts</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#F97583;">const</span><span style="color:#B392F0;"> insidePath</span><span style="color:#F97583;"> =</span><span style="color:#E1E4E8;"> (</span><span style="color:#FFAB70;">p</span><span style="color:#F97583;">:</span><span style="color:#79B8FF;"> unknown</span><span style="color:#E1E4E8;">)</span><span style="color:#F97583;">:</span><span style="color:#FFAB70;"> p</span><span style="color:#F97583;"> is</span><span style="color:#79B8FF;"> string</span><span style="color:#F97583;"> =&gt;</span><span style="color:#E1E4E8;"> …</span></span></code></pre></div><h3 id="checkapp" tabindex="-1"><code>checkApp</code> `);
	_push(ssrRenderComponent(_component_Badge, {
		type: "info",
		text: "function"
	}, null, _parent));
	_push(` <a class="header-anchor" href="#checkapp" aria-label="Permalink to “checkApp”">​</a></h3><p>The problems of an app manifest (empty: valid). With <code>env.files</code>, the files it names are checked too.</p><div class="language-ts" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">ts</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#F97583;">function</span><span style="color:#B392F0;"> checkApp</span><span style="color:#E1E4E8;">(</span><span style="color:#FFAB70;">doc</span><span style="color:#F97583;">:</span><span style="color:#79B8FF;"> unknown</span><span style="color:#E1E4E8;">, </span><span style="color:#FFAB70;">env</span><span style="color:#F97583;">:</span><span style="color:#B392F0;"> AppEnv</span><span style="color:#F97583;"> =</span><span style="color:#E1E4E8;"> {})</span><span style="color:#F97583;">:</span><span style="color:#79B8FF;"> string</span><span style="color:#E1E4E8;">[]</span></span></code></pre></div><h3 id="checkapps" tabindex="-1"><code>checkApps</code> `);
	_push(ssrRenderComponent(_component_Badge, {
		type: "info",
		text: "function"
	}, null, _parent));
	_push(` <a class="header-anchor" href="#checkapps" aria-label="Permalink to “checkApps”">​</a></h3><p>The problems of the apps of one build or one server, together: each one&#39;s, and an id held twice.</p><div class="language-ts" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">ts</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#F97583;">function</span><span style="color:#B392F0;"> checkApps</span><span style="color:#E1E4E8;">(</span><span style="color:#FFAB70;">apps</span><span style="color:#F97583;">:</span><span style="color:#F97583;"> readonly</span><span style="color:#E1E4E8;"> { </span><span style="color:#FFAB70;">id</span><span style="color:#F97583;">?:</span><span style="color:#79B8FF;"> unknown</span><span style="color:#E1E4E8;">; </span><span style="color:#FFAB70;">where</span><span style="color:#F97583;">:</span><span style="color:#79B8FF;"> string</span><span style="color:#E1E4E8;"> }[])</span><span style="color:#F97583;">:</span><span style="color:#79B8FF;"> string</span><span style="color:#E1E4E8;">[]</span></span></code></pre></div></div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("reference/advanced/core-api/apps-app.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var apps_app_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, apps_app_default as default };
