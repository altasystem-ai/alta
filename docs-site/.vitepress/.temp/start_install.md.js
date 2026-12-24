import { createTextVNode, createVNode, resolveComponent, useSSRContext, withCtx } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/start/install.md
var __pageData = JSON.parse("{\"title\":\"Install the CLI\",\"description\":\"Install the alta command from npm in one minute, and check that it works.\",\"frontmatter\":{\"title\":\"Install the CLI\",\"type\":\"tutorial\",\"description\":\"Install the alta command from npm in one minute, and check that it works.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/start/install.md\"}]]},\"headers\":[],\"relativePath\":\"start/install.md\",\"filePath\":\"start/install.md\"}");
var _sfc_main = { name: "start/install.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_Prereqs = resolveComponent("Prereqs");
	const _component_NextSteps = resolveComponent("NextSteps");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="install-the-cli" tabindex="-1">Install the CLI <a class="header-anchor" href="#install-the-cli" aria-label="Permalink to “Install the CLI”">​</a></h1><p>By the end of this page, the <code>alta</code> command is on your path and <code>alta help</code> lists its commands. <code>alta</code> creates, checks, packages and installs charts; it is published on npm as <code>@altasystem/cli</code>.</p>`);
	_push(ssrRenderComponent(_component_Prereqs, { time: "1 minute" }, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<ul${_scopeId}><li${_scopeId}>Node 20 or later (<code${_scopeId}>node --version</code>).</li></ul>`);
			else return [createVNode("ul", null, [createVNode("li", null, [
				createTextVNode("Node 20 or later ("),
				createVNode("code", null, "node --version"),
				createTextVNode(").")
			])])];
		}),
		_: 1
	}, _parent));
	_push(`<h2 id="install" tabindex="-1">Install <a class="header-anchor" href="#install" aria-label="Permalink to “Install”">​</a></h2><div class="alta-code is-terminal" data-lines="1"><div class="alta-code-head"><span class="alta-code-label">Terminal</span></div><div class="language-sh" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#B392F0;">npm</span><span style="color:#9ECBFF;"> install</span><span style="color:#79B8FF;"> --global</span><span style="color:#9ECBFF;"> @altasystem/cli</span></span></code></pre></div></div><p>This puts an <code>alta</code> command on your path. To update it, run the same line again.</p><h2 id="check-it-works" tabindex="-1">Check it works <a class="header-anchor" href="#check-it-works" aria-label="Permalink to “Check it works”">​</a></h2><div class="alta-code is-terminal" data-lines="1"><div class="alta-code-head"><span class="alta-code-label">Terminal</span></div><div class="language-sh" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#B392F0;">alta</span><span style="color:#9ECBFF;"> help</span></span></code></pre></div></div><p>It prints the version, then the commands: <code>chart</code>, <code>lint</code>, <code>package</code>, <code>install</code>, <code>status</code>, <code>repo</code>, <code>search</code>, <code>pull</code>… Then go to the <a href="/start/quickstart">Quickstart</a>: a first chart in 5 minutes.</p><h2 id="to-install-charts-on-your-mac" tabindex="-1">To install charts on your Mac <a class="header-anchor" href="#to-install-charts-on-your-mac" aria-label="Permalink to “To install charts on your Mac”">​</a></h2><p><code>alta chart new</code>, <code>alta lint</code>, <code>alta template</code> and <code>alta package</code> work on their own. <code>alta install</code>, <code>alta upgrade</code>, <code>alta status</code> and <code>alta uninstall</code> talk to the machine&#39;s server: on a Mac, that is the Alta OS app. Open it first, and <code>alta</code> finds it by itself. See <a href="/start/alta-os">Install Alta OS</a>, then <a href="/start/first-install">Install a chart on a Mac</a>.</p><h2 id="without-a-global-install" tabindex="-1">Without a global install <a class="header-anchor" href="#without-a-global-install" aria-label="Permalink to “Without a global install”">​</a></h2><p>If you cannot install globally (no rights on the npm folder, a shared machine), run <code>alta</code> through <code>npx</code>. Every command of these docs works the same way, with <code>npx @altasystem/cli</code> in place of <code>alta</code>:</p><div class="alta-code is-terminal" data-lines="2"><div class="alta-code-head"><span class="alta-code-label">Terminal</span></div><div class="language-sh" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#B392F0;">npx</span><span style="color:#9ECBFF;"> @altasystem/cli</span><span style="color:#9ECBFF;"> chart</span><span style="color:#9ECBFF;"> new</span><span style="color:#9ECBFF;"> morning-brief</span><span style="color:#79B8FF;"> --kind</span><span style="color:#9ECBFF;"> agent</span></span>
<span class="line"><span style="color:#B392F0;">npx</span><span style="color:#9ECBFF;"> @altasystem/cli</span><span style="color:#9ECBFF;"> lint</span><span style="color:#9ECBFF;"> morning-brief</span></span></code></pre></div></div><h2 id="from-the-repository" tabindex="-1">From the repository <a class="header-anchor" href="#from-the-repository" aria-label="Permalink to “From the repository”">​</a></h2><p>To work on <code>alta</code> itself, or for the commands that run from a copy of the Alta OS repository, install it from there. The command then points at that folder: keep it, and <code>git pull</code> in it to update <code>alta</code>.</p><div class="alta-code is-terminal" data-lines="4"><div class="alta-code-head"><span class="alta-code-label">Terminal</span></div><div class="language-sh" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#B392F0;">git</span><span style="color:#9ECBFF;"> clone</span><span style="color:#9ECBFF;"> https://github.com/altasystem-ai/alta.git</span></span>
<span class="line"><span style="color:#79B8FF;">cd</span><span style="color:#9ECBFF;"> alta</span></span>
<span class="line"><span style="color:#B392F0;">npm</span><span style="color:#9ECBFF;"> install</span></span>
<span class="line"><span style="color:#B392F0;">npm</span><span style="color:#9ECBFF;"> install</span><span style="color:#79B8FF;"> --global</span><span style="color:#9ECBFF;"> ./tools/cli</span></span></code></pre></div></div><h2 id="uninstall" tabindex="-1">Uninstall <a class="header-anchor" href="#uninstall" aria-label="Permalink to “Uninstall”">​</a></h2><div class="alta-code is-terminal" data-lines="1"><div class="alta-code-head"><span class="alta-code-label">Terminal</span></div><div class="language-sh" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#B392F0;">npm</span><span style="color:#9ECBFF;"> uninstall</span><span style="color:#79B8FF;"> --global</span><span style="color:#9ECBFF;"> @altasystem/cli</span></span></code></pre></div></div>`);
	_push(ssrRenderComponent(_component_NextSteps, { items: [
		{
			title: "Quickstart",
			text: "A first chart in 5 minutes, on any machine.",
			link: "/start/quickstart",
			kind: "tutorial"
		},
		{
			title: "Install a chart on a Mac",
			text: "Install Alta OS, then the chart of the Quickstart.",
			link: "/start/first-install",
			kind: "tutorial"
		},
		{
			title: "The alta command",
			text: "Every command, its options and outputs.",
			link: "/reference/cli/",
			kind: "reference"
		}
	] }, null, _parent));
	_push(`</div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("start/install.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var install_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, install_default as default };
