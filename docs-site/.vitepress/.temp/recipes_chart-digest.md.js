import { resolveComponent, useSSRContext } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/recipes/chart-digest.md
var __pageData = JSON.parse("{\"title\":\"Compute a chart's digest\",\"description\":\"Get the sha256 that proves the store installs exactly the files you wrote.\",\"frontmatter\":{\"title\":\"Compute a chart's digest\",\"type\":\"guide\",\"description\":\"Get the sha256 that proves the store installs exactly the files you wrote.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/recipes/chart-digest.md\"}]]},\"headers\":[],\"relativePath\":\"recipes/chart-digest.md\",\"filePath\":\"recipes/chart-digest.md\"}");
var _sfc_main = { name: "recipes/chart-digest.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_NextSteps = resolveComponent("NextSteps");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="compute-a-chart-s-digest" tabindex="-1">Compute a chart&#39;s digest <a class="header-anchor" href="#compute-a-chart-s-digest" aria-label="Permalink to “Compute a chart&#39;s digest”">​</a></h1><p>By the end of this recipe, you have the value of <code>source.sha256</code>: the digest of your chart&#39;s folder, the same value a charts repository computes again from your files. You need the <code>alta</code> command (<a href="/start/install">Install the CLI</a>).</p><h2 id="solution" tabindex="-1">Solution <a class="header-anchor" href="#solution" aria-label="Permalink to “Solution”">​</a></h2><p>Run <code>alta package</code> on the chart&#39;s folder. For the agent chart <code>alta chart new</code> creates:</p><div class="alta-code is-terminal" data-lines="2"><div class="alta-code-head"><span class="alta-code-label">Terminal</span></div><div class="language-sh" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#B392F0;">alta</span><span style="color:#9ECBFF;"> chart</span><span style="color:#9ECBFF;"> new</span><span style="color:#9ECBFF;"> morning-brief</span><span style="color:#79B8FF;"> --kind</span><span style="color:#9ECBFF;"> agent</span></span>
<span class="line"><span style="color:#B392F0;">alta</span><span style="color:#9ECBFF;"> package</span><span style="color:#9ECBFF;"> morning-brief</span></span></code></pre></div></div><div class="alta-code is-output" data-lines="9"><div class="alta-code-head"><span class="alta-code-label">Output</span></div><div class="language-text" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span>packaged 4 files into ./morning-brief.alta.tar (7168 bytes)</span></span>
<span class="line"><span>  archive sha256: 07204c8d7ca16689bdee428fb7cf62c247542a1a63d8984489ccc9ad67a6228a</span></span>
<span class="line"><span>  tree digest (the source.sha256 of a chart): 8fe9a59505cf1e87372f9a4403485c66760870d7be2e37dfc674d12743e5e3d9</span></span>
<span class="line"><span>  source block (the commit and the address come from \`alta publish\`):</span></span>
<span class="line"><span>    {</span></span>
<span class="line"><span>      &quot;git&quot;: &quot;https://&lt;your repository&gt;&quot;,</span></span>
<span class="line"><span>      &quot;commit&quot;: &quot;&lt;full commit of the push&gt;&quot;,</span></span>
<span class="line"><span>      &quot;sha256&quot;: &quot;8fe9a59505cf1e87372f9a4403485c66760870d7be2e37dfc674d12743e5e3d9&quot;</span></span>
<span class="line"><span>    }</span></span></code></pre></div></div><p>Copy the <strong>tree digest</strong> into <code>source.sha256</code>. The archive <code>morning-brief.alta.tar</code> is written in the folder the command runs in.</p><p>When the folder has a problem, <code>alta package</code> prints what <code>alta lint</code> prints, then <code>not packaged: fix the problems first</code>, and exits with 1. No archive is written: fix the problems and run it again.</p><h2 id="how-it-works" tabindex="-1">How it works <a class="header-anchor" href="#how-it-works" aria-label="Permalink to “How it works”">​</a></h2><p><code>alta package</code> checks the folder with the rules of <code>alta lint</code>, then computes two values:</p><ul><li>The <strong>tree digest</strong> covers the path and the bytes of every file, in a fixed order. It changes when any file changes and never depends on dates, permissions or the machine. It is the value the store computes again after cloning your repository: a chart whose files differ is refused.</li><li>The <strong>archive sha256</strong> is the digest of the <code>.alta.tar</code> file itself, for when you share the archive.</li></ul><h2 id="variants" tabindex="-1">Variants <a class="header-anchor" href="#variants" aria-label="Permalink to “Variants”">​</a></h2><ul><li><strong>For a script.</strong> <code>alta package morning-brief --json</code> prints the same values as JSON (<code>alta.pack/1</code>).</li><li><strong>Elsewhere.</strong> <code>--out dist/morning-brief.alta.tar</code> writes the archive where you want it.</li><li><strong>The whole source block.</strong> The digest of the folder as committed, with the address and the commit, comes from <code>alta publish</code>: see <a href="/recipes/pin-commit">Pin a commit and fill source</a>.</li></ul>`);
	_push(ssrRenderComponent(_component_NextSteps, { items: [
		{
			title: "Pin a commit and fill source",
			text: "The source block, from git.",
			link: "/recipes/pin-commit",
			kind: "guide"
		},
		{
			title: "Publish a chart",
			text: "Pin a commit and list it in a repository.",
			link: "/marketplace/publish",
			kind: "guide"
		},
		{
			title: "alta package",
			text: "Every option of the command.",
			link: "/reference/cli/package",
			kind: "reference"
		}
	] }, null, _parent));
	_push(`</div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("recipes/chart-digest.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var chart_digest_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, chart_digest_default as default };
