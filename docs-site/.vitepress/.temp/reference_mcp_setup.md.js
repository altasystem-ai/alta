import { createTextVNode, createVNode, resolveComponent, useSSRContext, withCtx } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/reference/mcp/setup.md
var __pageData = JSON.parse("{\"title\":\"Set up the author MCP\",\"description\":\"Connect the author MCP server to a coding agent: the command, its two options, Claude Code and the clients that read a configuration file.\",\"frontmatter\":{\"title\":\"Set up the author MCP\",\"type\":\"reference\",\"description\":\"Connect the author MCP server to a coding agent: the command, its two options, Claude Code and the clients that read a configuration file.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/reference/mcp/setup.md\"}]]},\"headers\":[],\"relativePath\":\"reference/mcp/setup.md\",\"filePath\":\"reference/mcp/setup.md\"}");
var _sfc_main = { name: "reference/mcp/setup.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_Callout = resolveComponent("Callout");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="set-up-the-author-mcp" tabindex="-1">Set up the author MCP <a class="header-anchor" href="#set-up-the-author-mcp" aria-label="Permalink to “Set up the author MCP”">​</a></h1><p>The author server is started by the <code>alta</code> command: <code>alta mcp --author --root &lt;dir&gt;</code> speaks MCP on standard input and output, for one folder of content. Add it to your agent once; the agent starts it when it needs it.</p>`);
	_push(ssrRenderComponent(_component_Callout, { type: "note" }, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<p${_scopeId}>The author server is not in the npm package yet. It needs <code${_scopeId}>alta</code> installed from a checkout of the repository: see <a href="/start/install#from-the-repository"${_scopeId}>From the repository</a>. With the npm package, the command answers that the author server is not part of this package and exits with code 2.</p>`);
			else return [createVNode("p", null, [
				createTextVNode("The author server is not in the npm package yet. It needs "),
				createVNode("code", null, "alta"),
				createTextVNode(" installed from a checkout of the repository: see "),
				createVNode("a", { href: "/start/install#from-the-repository" }, "From the repository"),
				createTextVNode(". With the npm package, the command answers that the author server is not part of this package and exits with code 2.")
			])];
		}),
		_: 1
	}, _parent));
	_push(`<h2 id="command" tabindex="-1">The command <a class="header-anchor" href="#command" aria-label="Permalink to “The command”">​</a></h2><div class="language-text" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span>alta mcp --author --root &lt;dir&gt;</span></span></code></pre></div><table tabindex="0"><thead><tr><th>Option</th><th>Description</th></tr></thead><tbody><tr><td><code>--author</code></td><td>The author profile: scaffold, read, write and check content. The only profile available today.</td></tr><tr><td><code>--root</code></td><td>The folder the agent works in. It reads and writes nothing outside it, follows no link out of it, and writes only <code>.json</code>, <code>.md</code> and <code>.txt</code> files.</td></tr></tbody></table><h2 id="claude-code" tabindex="-1">Claude Code <a class="header-anchor" href="#claude-code" aria-label="Permalink to “Claude Code”">​</a></h2><p>From the folder of your content:</p><div class="alta-code is-terminal" data-lines="1"><div class="alta-code-head"><span class="alta-code-label">Terminal</span></div><div class="language-sh" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#B392F0;">claude</span><span style="color:#9ECBFF;"> mcp</span><span style="color:#9ECBFF;"> add</span><span style="color:#9ECBFF;"> alta-author</span><span style="color:#79B8FF;"> --</span><span style="color:#9ECBFF;"> alta</span><span style="color:#9ECBFF;"> mcp</span><span style="color:#79B8FF;"> --author</span><span style="color:#79B8FF;"> --root</span><span style="color:#9ECBFF;"> .</span></span></code></pre></div></div><h2 id="config-file" tabindex="-1">Claude Desktop, Cursor and other clients <a class="header-anchor" href="#config-file" aria-label="Permalink to “Claude Desktop, Cursor and other clients”">​</a></h2><p>Clients that read a configuration file take the same command. Put the full path of your folder in <code>--root</code>:</p><div class="alta-code is-file fold-m" data-lines="13"><div class="alta-code-head"><span class="alta-code-label">mcp.json</span></div><div class="language-json" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#E1E4E8;">{</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;mcpServers&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;alta-author&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;command&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;alta&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;args&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#9ECBFF;">        &quot;mcp&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#9ECBFF;">        &quot;--author&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#9ECBFF;">        &quot;--root&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#9ECBFF;">        &quot;/Users/you/my-content&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">      ]</span></span>
<span class="line"><span style="color:#E1E4E8;">    }</span></span>
<span class="line"><span style="color:#E1E4E8;">  }</span></span>
<span class="line"><span style="color:#E1E4E8;">}</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"><span class="en">Show all 13 lines</span><span class="fr">Afficher les 13 lignes</span></button></div><p class="example-source"><a href="https://github.com/altasystem-ai/alta/blob/main/examples/mcp/mcp.json">examples/mcp/mcp.json</a></p><h2 id="tools" tabindex="-1">What the agent can do <a class="header-anchor" href="#tools" aria-label="Permalink to “What the agent can do”">​</a></h2><p>Eleven tools: to learn (<code>docs</code>, <code>schema</code>, <code>executors</code>, <code>checks</code>), to write (<code>scaffold</code>, <code>list</code>, <code>read</code>, <code>write</code>) and to check (<code>step</code>, <code>check</code>, <code>pack</code>). Each is on <a href="/reference/mcp/tools">Tools of the author MCP</a>, with its arguments and an example. The server never runs a command and never opens the network.</p><p><a href="/start/agents">Use with an AI agent</a> walks through a first session.</p></div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("reference/mcp/setup.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var setup_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, setup_default as default };
