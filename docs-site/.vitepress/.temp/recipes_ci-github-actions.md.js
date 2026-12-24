import { resolveComponent, useSSRContext } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/recipes/ci-github-actions.md
var __pageData = JSON.parse("{\"title\":\"Check a repository in GitHub Actions\",\"description\":\"Run alta lint on every push and pull request, and keep the report when it fails.\",\"frontmatter\":{\"title\":\"Check a repository in GitHub Actions\",\"type\":\"guide\",\"description\":\"Run alta lint on every push and pull request, and keep the report when it fails.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/recipes/ci-github-actions.md\"}]]},\"headers\":[],\"relativePath\":\"recipes/ci-github-actions.md\",\"filePath\":\"recipes/ci-github-actions.md\"}");
var _sfc_main = { name: "recipes/ci-github-actions.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_NextSteps = resolveComponent("NextSteps");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="check-a-repository-in-github-actions" tabindex="-1">Check a repository in GitHub Actions <a class="header-anchor" href="#check-a-repository-in-github-actions" aria-label="Permalink to “Check a repository in GitHub Actions”">​</a></h1><p>By the end of this recipe, every push and pull request of the git repository that holds your charts is checked with <code>alta lint</code>, so a broken file is seen before it reaches the main branch.</p><h2 id="solution" tabindex="-1">Solution <a class="header-anchor" href="#solution" aria-label="Permalink to “Solution”">​</a></h2><p>Add this workflow to your repository as <code>.github/workflows/alta-check.yml</code>:</p><div class="alta-code is-file fold-m" data-lines="24"><div class="alta-code-head"><span class="alta-code-label">.github/workflows/alta-check.yml</span></div><div class="language-yaml" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">yaml</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#818e99;"># .github/workflows/alta-check.yml: checks every content file of the repository on each push and pull request.</span></span>
<span class="line"><span style="color:#85E89D;">name</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">alta lint</span></span>
<span class="line"><span style="color:#79B8FF;">on</span><span style="color:#E1E4E8;">: [</span><span style="color:#9ECBFF;">push</span><span style="color:#E1E4E8;">, </span><span style="color:#9ECBFF;">pull_request</span><span style="color:#E1E4E8;">]</span></span>
<span class="line"></span>
<span class="line"><span style="color:#85E89D;">jobs</span><span style="color:#E1E4E8;">:</span></span>
<span class="line"><span style="color:#85E89D;">  check</span><span style="color:#E1E4E8;">:</span></span>
<span class="line"><span style="color:#85E89D;">    runs-on</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">ubuntu-latest</span></span>
<span class="line"><span style="color:#85E89D;">    steps</span><span style="color:#E1E4E8;">:</span></span>
<span class="line"><span style="color:#E1E4E8;">      - </span><span style="color:#85E89D;">uses</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">actions/checkout@v4</span></span>
<span class="line"><span style="color:#E1E4E8;">      - </span><span style="color:#85E89D;">uses</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">actions/setup-node@v4</span></span>
<span class="line"><span style="color:#85E89D;">        with</span><span style="color:#E1E4E8;">:</span></span>
<span class="line"><span style="color:#85E89D;">          node-version</span><span style="color:#E1E4E8;">: </span><span style="color:#79B8FF;">22</span></span>
<span class="line"><span style="color:#E1E4E8;">      - </span><span style="color:#85E89D;">name</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">Install alta</span></span>
<span class="line"><span style="color:#85E89D;">        run</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">npm install --global @altasystem/cli</span></span>
<span class="line"><span style="color:#E1E4E8;">      - </span><span style="color:#85E89D;">name</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">Check the content</span></span>
<span class="line"><span style="color:#85E89D;">        run</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">alta lint .</span></span>
<span class="line"><span style="color:#E1E4E8;">      - </span><span style="color:#85E89D;">name</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">Keep the report as JSON</span></span>
<span class="line"><span style="color:#85E89D;">        if</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">failure()</span></span>
<span class="line"><span style="color:#85E89D;">        run</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">alta lint . --json &gt; alta-check.json || true</span></span>
<span class="line"><span style="color:#E1E4E8;">      - </span><span style="color:#85E89D;">uses</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">actions/upload-artifact@v4</span></span>
<span class="line"><span style="color:#85E89D;">        if</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">failure()</span></span>
<span class="line"><span style="color:#85E89D;">        with</span><span style="color:#E1E4E8;">:</span></span>
<span class="line"><span style="color:#85E89D;">          name</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">alta-check</span></span>
<span class="line"><span style="color:#85E89D;">          path</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">alta-check.json</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"><span class="en">Show all 24 lines</span><span class="fr">Afficher les 24 lignes</span></button></div><p class="example-source"><a href="https://github.com/altasystem-ai/alta/blob/main/examples/recipes/github/alta-check.yml">examples/recipes/github/alta-check.yml</a></p><p>Push it. Each run shows the same report as <code>alta lint</code> on your machine, and the job fails when a file has an error.</p><h2 id="how-it-works" tabindex="-1">How it works <a class="header-anchor" href="#how-it-works" aria-label="Permalink to “How it works”">​</a></h2><p>The job installs <code>alta</code> the way <a href="/start/install">Install the CLI</a> does, then runs <code>alta lint .</code>, which finds every content file of the repository: a chart folder, a <code>.json</code> with a <code>schema</code> field, or a folder an app recognises.</p><p><code>alta lint</code> exits with 1 when a file has an error, which fails the job. In that case a second run writes the same report as JSON (<code>alta.check/1</code>) and keeps it as an artifact you can download from the run&#39;s page.</p><h2 id="variants" tabindex="-1">Variants <a class="header-anchor" href="#variants" aria-label="Permalink to “Variants”">​</a></h2><ul><li><strong>Warnings fail too.</strong> Use <code>alta lint . --strict</code>.</li><li><strong>One folder only.</strong> Replace <code>.</code> with the folder, for example <code>alta lint charts/</code>.</li><li><strong>A fixed version of the command.</strong> <code>npm install --global @altasystem/cli@0.11.0</code> installs that version at every run, whatever is published later.</li><li><strong>Another CI.</strong> The command of the &quot;Install alta&quot; step and <code>alta lint .</code> work in any CI that has Node 20 or later.</li></ul>`);
	_push(ssrRenderComponent(_component_NextSteps, { items: [
		{
			title: "Publish a chart",
			text: "Pin a commit, list it in a charts repository.",
			link: "/marketplace/publish",
			kind: "guide"
		},
		{
			title: "alta lint",
			text: "Every option of the command.",
			link: "/reference/cli/lint",
			kind: "reference"
		},
		{
			title: "Errors",
			text: "Every problem alta lint reports, with its fix.",
			link: "/reference/errors",
			kind: "reference"
		}
	] }, null, _parent));
	_push(`</div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("recipes/ci-github-actions.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var ci_github_actions_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, ci_github_actions_default as default };
