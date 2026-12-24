import { resolveComponent, useSSRContext } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/recipes/editor-schemas.md
var __pageData = JSON.parse("{\"title\":\"Get autocomplete in an editor\",\"description\":\"Field names, allowed values and errors as you type, in VS Code or any editor that reads JSON Schema.\",\"frontmatter\":{\"title\":\"Get autocomplete in an editor\",\"type\":\"guide\",\"description\":\"Field names, allowed values and errors as you type, in VS Code or any editor that reads JSON Schema.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/recipes/editor-schemas.md\"}]]},\"headers\":[],\"relativePath\":\"recipes/editor-schemas.md\",\"filePath\":\"recipes/editor-schemas.md\"}");
var _sfc_main = { name: "recipes/editor-schemas.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_NextSteps = resolveComponent("NextSteps");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="get-autocomplete-in-an-editor" tabindex="-1">Get autocomplete in an editor <a class="header-anchor" href="#get-autocomplete-in-an-editor" aria-label="Permalink to “Get autocomplete in an editor”">​</a></h1><p>By the end of this recipe, your editor suggests field names and allowed values in <code>chart.json</code>, and underlines a mistake before you run <code>alta lint</code>. You need the <code>alta</code> command (<a href="/start/install">Install the CLI</a>).</p><h2 id="solution" tabindex="-1">Solution <a class="header-anchor" href="#solution" aria-label="Permalink to “Solution”">​</a></h2><p>Write the JSON Schemas into your project once:</p><div class="alta-code is-terminal" data-lines="1"><div class="alta-code-head"><span class="alta-code-label">Terminal</span></div><div class="language-sh" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#B392F0;">alta</span><span style="color:#9ECBFF;"> schemas</span><span style="color:#79B8FF;"> --out</span><span style="color:#9ECBFF;"> .alta/schemas</span></span></code></pre></div></div><p>The command answers with one line, such as <code>wrote 24 schemas to</code> followed by the folder. Then tell VS Code which schema goes with which file, in <code>.vscode/settings.json</code>:</p><div class="alta-code is-file fold-m" data-lines="16"><div class="alta-code-head"><span class="alta-code-label">.vscode/settings.json</span></div><div class="language-json" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#E1E4E8;">{</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;json.schemas&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#E1E4E8;">    {</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;fileMatch&quot;</span><span style="color:#E1E4E8;">: [</span><span style="color:#9ECBFF;">&quot;chart.json&quot;</span><span style="color:#E1E4E8;">],</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;url&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;./.alta/schemas/alta.chart.schema.json&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">    },</span></span>
<span class="line"><span style="color:#E1E4E8;">    {</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;fileMatch&quot;</span><span style="color:#E1E4E8;">: [</span><span style="color:#9ECBFF;">&quot;index.json&quot;</span><span style="color:#E1E4E8;">],</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;url&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;./.alta/schemas/alta.index.schema.json&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">    },</span></span>
<span class="line"><span style="color:#E1E4E8;">    {</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;fileMatch&quot;</span><span style="color:#E1E4E8;">: [</span><span style="color:#9ECBFF;">&quot;runtime.json&quot;</span><span style="color:#E1E4E8;">],</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;url&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;./.alta/schemas/alta.runtime.schema.json&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">    }</span></span>
<span class="line"><span style="color:#E1E4E8;">  ]</span></span>
<span class="line"><span style="color:#E1E4E8;">}</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"><span class="en">Show all 16 lines</span><span class="fr">Afficher les 16 lignes</span></button></div><p class="example-source"><a href="https://github.com/altasystem-ai/alta/blob/main/examples/recipes/vscode/settings.json">examples/recipes/vscode/settings.json</a></p><p>Open <code>chart.json</code>: typing <code>&quot;kind&quot;: &quot;</code> lists the chart kinds, and a misspelled field is underlined.</p><h2 id="how-it-works" tabindex="-1">How it works <a class="header-anchor" href="#how-it-works" aria-label="Permalink to “How it works”">​</a></h2><p><code>alta schemas</code> writes one JSON Schema per format, the same ones <code>alta lint</code> and the SDK use. The <code>json.schemas</code> setting maps file names to these schemas, so you need nothing inside your content files.</p><p>The schemas catch the shape of a file: names, types, closed lists. <code>alta lint</code> still does the rest, such as a reference to a need the chart does not declare.</p><h2 id="variants" tabindex="-1">Variants <a class="header-anchor" href="#variants" aria-label="Permalink to “Variants”">​</a></h2><ul><li><strong>Other editors.</strong> JetBrains IDEs: <em>Settings › Languages &amp; Frameworks › Schemas and DTDs › JSON Schema Mappings</em>, with the same files. Neovim and Helix: give the same mapping to the JSON language server.</li><li><strong>Keep them current.</strong> Run <code>alta schemas --out .alta/schemas</code> again after you update <code>alta</code>. <code>alta schemas --out .alta/schemas --check</code> writes nothing: it prints <code>schemas up to date</code>, or one <code>stale:</code> line per file that differs and exits with 1.</li><li><strong>Flows.</strong> The folder also holds <code>alta.flow.schema.json</code>: add an entry whose <code>fileMatch</code> is <code>flow.json</code>.</li><li><strong>Other file names.</strong> Add your names to <code>fileMatch</code>, for example <code>&quot;*.chart.json&quot;</code>.</li></ul>`);
	_push(ssrRenderComponent(_component_NextSteps, { items: [{
		title: "alta schemas",
		text: "Every option of the command.",
		link: "/reference/cli/schemas",
		kind: "reference"
	}, {
		title: "Check a repository in GitHub Actions",
		text: "alta lint on every pull request.",
		link: "/recipes/ci-github-actions",
		kind: "guide"
	}] }, null, _parent));
	_push(`</div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("recipes/editor-schemas.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var editor_schemas_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, editor_schemas_default as default };
