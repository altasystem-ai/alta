import { resolveComponent, useSSRContext } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/recipes/pin-commit.md
var __pageData = JSON.parse("{\"title\":\"Pin a commit and fill source\",\"description\":\"Get the address, the commit and the digest of a community chart from its git repository, without sending anything.\",\"frontmatter\":{\"title\":\"Pin a commit and fill source\",\"type\":\"guide\",\"description\":\"Get the address, the commit and the digest of a community chart from its git repository, without sending anything.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/recipes/pin-commit.md\"}]]},\"headers\":[],\"relativePath\":\"recipes/pin-commit.md\",\"filePath\":\"recipes/pin-commit.md\"}");
var _sfc_main = { name: "recipes/pin-commit.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_NextSteps = resolveComponent("NextSteps");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="pin-a-commit-and-fill-source" tabindex="-1">Pin a commit and fill source <a class="header-anchor" href="#pin-a-commit-and-fill-source" aria-label="Permalink to “Pin a commit and fill source”">​</a></h1><p>By the end of this recipe, the <code>source</code> block of your chart names the exact commit the store installs, with its address and its digest, all three read from git. You need the <code>alta</code> command (<a href="/start/install">Install the CLI</a>) and the chart&#39;s folder in a git repository whose remote has a public <code>https://</code> address.</p><h2 id="solution" tabindex="-1">Solution <a class="header-anchor" href="#solution" aria-label="Permalink to “Solution”">​</a></h2><p>Commit and push the chart&#39;s folder, then run <code>alta publish</code> on it. Here the chart is <code>morning-brief</code>, in the repository <code>~/my-charts</code>:</p><div class="alta-code is-terminal" data-lines="2"><div class="alta-code-head"><span class="alta-code-label">Terminal</span></div><div class="language-sh" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#B392F0;">git</span><span style="color:#9ECBFF;"> add</span><span style="color:#9ECBFF;"> morning-brief</span><span style="color:#E1E4E8;"> &amp;&amp; </span><span style="color:#B392F0;">git</span><span style="color:#9ECBFF;"> commit</span><span style="color:#79B8FF;"> -m</span><span style="color:#9ECBFF;"> &quot;Morning brief&quot;</span><span style="color:#E1E4E8;"> &amp;&amp; </span><span style="color:#B392F0;">git</span><span style="color:#9ECBFF;"> push</span></span>
<span class="line"><span style="color:#B392F0;">alta</span><span style="color:#9ECBFF;"> publish</span><span style="color:#9ECBFF;"> morning-brief</span></span></code></pre></div></div><div class="alta-code is-output fold-m" data-lines="21"><div class="alta-code-head"><span class="alta-code-label">Output</span></div><div class="language-text" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span>ready to publish (dry run: nothing sent)</span></span>
<span class="line"><span>  repository: ~/my-charts (folder morning-brief)</span></span>
<span class="line"><span>  remote: https://git.example.org/you/my-charts.git</span></span>
<span class="line"><span>  commit: 62b641301efeb3d9452409d3284bf88fa5b35689 (pushed)</span></span>
<span class="line"><span>  source:</span></span>
<span class="line"><span>    {</span></span>
<span class="line"><span>      &quot;git&quot;: &quot;https://git.example.org/you/my-charts.git&quot;,</span></span>
<span class="line"><span>      &quot;commit&quot;: &quot;62b641301efeb3d9452409d3284bf88fa5b35689&quot;,</span></span>
<span class="line"><span>      &quot;sha256&quot;: &quot;8fe9a59505cf1e87372f9a4403485c66760870d7be2e37dfc674d12743e5e3d9&quot;</span></span>
<span class="line"><span>    }</span></span>
<span class="line"><span>  pointer for a charts repository (sources/morning-brief.json):</span></span>
<span class="line"><span>    {</span></span>
<span class="line"><span>      &quot;git&quot;: &quot;https://git.example.org/you/my-charts.git&quot;,</span></span>
<span class="line"><span>      &quot;commit&quot;: &quot;62b641301efeb3d9452409d3284bf88fa5b35689&quot;,</span></span>
<span class="line"><span>      &quot;path&quot;: &quot;morning-brief&quot;,</span></span>
<span class="line"><span>      &quot;sha256&quot;: &quot;8fe9a59505cf1e87372f9a4403485c66760870d7be2e37dfc674d12743e5e3d9&quot;</span></span>
<span class="line"><span>    }</span></span>
<span class="line"><span>  1. Nothing was sent: publishing is a dry run in this version.</span></span>
<span class="line"><span>  2. Put this source in your chart.json (origin &quot;community&quot;); the content is in the folder morning-brief of the repository, commit and push.</span></span>
<span class="line"><span>  3. When the store imports it, it clones this commit, recomputes the tree digest and refuses any difference.</span></span>
<span class="line"><span>  4. To list it in a charts repository, open a pull request there that adds sources/morning-brief.json with the pointer above; its review builds the index entry (see https://docs.altasystem.ai/reference/advanced/specs/alta-index-0.1).</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"><span class="en">Show all 21 lines</span><span class="fr">Afficher les 21 lignes</span></button></div><p>The first line says <code>ready to publish</code>. Paste the <code>source</code> block into <code>chart.json</code>, next to <code>&quot;origin&quot;: &quot;community&quot;</code>, then commit and push again. On a tagged commit the block also holds <code>ref</code>:</p><div class="alta-code is-file" data-lines="6"><div class="alta-code-head"><span class="alta-code-label">chart.json</span></div><div class="language-json" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#E1E4E8;">{</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;git&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;https://git.example.org/someone/alta-reading-log&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;ref&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;v0.2.0&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;commit&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;3f2c9a1e8b7d6c5f4e3d2c1b0a9f8e7d6c5b4a39&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;sha256&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;9c1e2a7f0b3d4e5f60718293a4b5c6d7e8f90112233445566778899aabbccdd0&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">}</span></span></code></pre></div></div><p class="example-source"><a href="https://github.com/altasystem-ai/alta/blob/main/examples/chart-community/reading-log/chart.json">examples/chart-community/reading-log/chart.json#/source</a></p><h2 id="how-it-works" tabindex="-1">How it works <a class="header-anchor" href="#how-it-works" aria-label="Permalink to “How it works”">​</a></h2><p><code>alta publish</code> is a dry run: it sends nothing, and it only runs git commands that read. It checks the folder with the rules of <code>alta lint</code>, then that the repository has no uncommitted change and that the current commit is on a remote branch, as git last fetched it.</p><p>It prints the remote&#39;s https address, the full 40-character commit, the tag when the commit has one (<code>ref</code>), and the tree digest of the folder&#39;s files at that commit. Pinning the commit means the store installs exactly what you checked, even if the branch moves later.</p><h2 id="when-it-says-not-ready" tabindex="-1">When it says not ready <a class="header-anchor" href="#when-it-says-not-ready" aria-label="Permalink to “When it says not ready”">​</a></h2><p>The first line is then <code>not ready (dry run: nothing sent)</code>, followed by one <code>problem:</code> line per problem, and the command exits with 1.</p><table tabindex="0"><thead><tr><th>Problem</th><th>Fix</th></tr></thead><tbody><tr><td><code>the content does not pass \`alta lint\` </code></td><td>Run <code>alta lint morning-brief</code> and fix what it reports.</td></tr><tr><td><code>morning-brief is not in a git repository</code></td><td>Run the command in the clone that holds the folder.</td></tr><tr><td><code>the repository has uncommitted changes: commit them first</code></td><td>Commit every change of the repository, or set it aside.</td></tr><tr><td><code>no commit yet</code></td><td>Make the first commit.</td></tr><tr><td><code>this commit is not on any remote branch yet (as last fetched): push it first</code></td><td><code>git push</code>. When the push was made from another clone, <code>git fetch</code>.</td></tr><tr><td><code>no remote</code>, or <code>the remote … has no https address the import can clone without credentials</code></td><td>Give the repository a remote with a public <code>https://</code> address.</td></tr><tr><td><code>no tracked file in the folder</code></td><td><code>git add</code> the folder, then commit.</td></tr></tbody></table><h2 id="variants" tabindex="-1">Variants <a class="header-anchor" href="#variants" aria-label="Permalink to “Variants”">​</a></h2><ul><li><strong>A tag.</strong> Tag the commit (<code>git tag v0.2.0 &amp;&amp; git push --tags</code>) before <code>alta publish</code>: the block gets <code>&quot;ref&quot;: &quot;v0.2.0&quot;</code>.</li><li><strong>A folder in a bigger repository.</strong> Run it on the folder: the digest covers that folder only, and the output names it.</li><li><strong>For a script.</strong> <code>alta publish morning-brief --json</code> prints the report as JSON (<code>alta.publish/1</code>).</li></ul>`);
	_push(ssrRenderComponent(_component_NextSteps, { items: [
		{
			title: "Publish a chart",
			text: "Pin a commit and list it in a repository.",
			link: "/marketplace/publish",
			kind: "guide"
		},
		{
			title: "Compute a chart's digest",
			text: "The tree digest alone, with alta package.",
			link: "/recipes/chart-digest",
			kind: "guide"
		},
		{
			title: "alta publish",
			text: "Every option of the command.",
			link: "/reference/cli/publish",
			kind: "reference"
		}
	] }, null, _parent));
	_push(`</div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("recipes/pin-commit.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var pin_commit_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, pin_commit_default as default };
