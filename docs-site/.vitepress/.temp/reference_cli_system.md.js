import { createVNode, resolveComponent, useSSRContext, withCtx } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/reference/cli/system.md
var __pageData = JSON.parse("{\"title\":\"alta system\",\"description\":\"alta system: the machine's settings, through its server.\",\"frontmatter\":{\"title\":\"alta system\",\"type\":\"reference\",\"split\":true,\"aside\":false,\"outline\":[2,2],\"description\":\"alta system: the machine's settings, through its server.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/reference/cli/system.md\"}]]},\"headers\":[],\"relativePath\":\"reference/cli/system.md\",\"filePath\":\"reference/cli/system.md\"}");
var _sfc_main = { name: "reference/cli/system.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_ToolTabs = resolveComponent("ToolTabs");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="alta-system" tabindex="-1"><code>alta system</code> <a class="header-anchor" href="#alta-system" aria-label="Permalink to “alta system”">​</a></h1><p>The machine&#39;s settings, through its server: which provider each kind of account goes to by default (what the agents think, speak, listen and search with); the plan of a change first, then, with --yes, the change for every agent that follows the default.</p><div class="alta-api"><div class="alta-api-text"><h2 id="usage" tabindex="-1">Usage <a class="header-anchor" href="#usage" aria-label="Permalink to “Usage”">​</a></h2><div class="alta-usage"><div class="language-text" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span>alta system bind &lt;kind&gt; &lt;provider&gt; [--yes] [--json] [--server &lt;url&gt;]</span></span></code></pre></div></div><h2 id="arguments" tabindex="-1">Arguments <a class="header-anchor" href="#arguments" aria-label="Permalink to “Arguments”">​</a></h2><div class="alta-params"><table tabindex="0"><thead><tr><th>Name</th><th></th><th>Description</th></tr></thead><tbody><tr><td><code>bind</code></td><td><strong>required</strong></td><td>bind: the machine&#39;s default provider of a kind. The plan says the agents that follow the default and change with it (each a new revision, its steps listed), those that keep their own and why, what leaves the machine through the new provider, and its sign-in when it is not connected yet. With --yes, the default is written and each of those agents changed; a failure on one is said and leaves the others changed. The server must be started with --allow-install.</td></tr><tr><td><code>kind</code></td><td><strong>required</strong></td><td>The kind of account: mind, browser, embeddings, database, speech or transcription (a channel is set on the channel&#39;s own page, alta space channel).</td></tr><tr><td><code>provider</code></td><td><strong>required</strong></td><td>A provider of that kind (claude, codex, gemini, antigravity, local; ollama, openai, voyage; qwen3-tts, openai-speech; whisper, openai-transcription; …).</td></tr></tbody></table></div><h2 id="options" tabindex="-1">Options <a class="header-anchor" href="#options" aria-label="Permalink to “Options”">​</a></h2><div class="alta-params"><table tabindex="0"><thead><tr><th>Name</th><th>Type</th><th>Default</th><th>Description</th></tr></thead><tbody><tr><td><code>--yes</code></td><td><em>flag</em></td><td></td><td>The owner&#39;s yes to the plan. Without it, nothing changes.</td></tr><tr><td><code>--json</code></td><td><em>flag</em></td><td></td><td>Print the plan, or the server&#39;s answer as JSON.</td></tr><tr><td><code>--server</code></td><td><em>string</em></td><td></td><td>The machine&#39;s server. By default the one this Mac runs, found by itself; for another, its token comes from the ALTA_TOKEN environment variable, never from an argument.</td></tr></tbody></table></div><h2 id="exit-codes" tabindex="-1">Exit codes <a class="header-anchor" href="#exit-codes" aria-label="Permalink to “Exit codes”">​</a></h2><div class="alta-params is-compact"><table tabindex="0"><thead><tr><th>Name</th><th>Description</th></tr></thead><tbody><tr><td><code>0</code></td><td>ok</td></tr><tr><td><code>1</code></td><td>problems found</td></tr><tr><td><code>2</code></td><td>bad usage</td></tr><tr><td><code>3</code></td><td>not in this version</td></tr></tbody></table></div></div><div class="alta-api-code"><h2 id="examples" tabindex="-1">Examples <a class="header-anchor" href="#examples" aria-label="Permalink to “Examples”">​</a></h2>`);
	_push(ssrRenderComponent(_component_ToolTabs, null, {
		cli: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<p class="alta-api-caption"${_scopeId}>What thinking with Gemini by default changes, nothing changed</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> system</span><span style="color:#9ECBFF;"${_scopeId}> bind</span><span style="color:#9ECBFF;"${_scopeId}> mind</span><span style="color:#9ECBFF;"${_scopeId}> gemini</span></span></code></pre></div></div><p class="alta-api-caption is-note"${_scopeId}>Reads the machine&#39;s state document from its server (GET /api/system), with the time it was computed; it changes nothing.</p><p class="alta-api-caption"${_scopeId}>Change it</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> system</span><span style="color:#9ECBFF;"${_scopeId}> bind</span><span style="color:#9ECBFF;"${_scopeId}> mind</span><span style="color:#9ECBFF;"${_scopeId}> gemini</span><span style="color:#79B8FF;"${_scopeId}> --yes</span></span></code></pre></div></div><p class="alta-api-caption is-note"${_scopeId}>Talks to the machine&#39;s server (ALTA_TOKEN set): it prints the plan, then each change and the proofs.</p>`);
			else return [
				createVNode("p", { class: "alta-api-caption" }, "What thinking with Gemini by default changes, nothing changed"),
				createVNode("div", {
					class: "alta-code is-terminal",
					"data-lines": "1"
				}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "Terminal")]), createVNode("div", {
					class: "language-sh",
					dir: "ltr"
				}, [
					createVNode("button", {
						title: "Copy code",
						"data-copied": "Copied",
						class: "copy"
					}),
					createVNode("span", { class: "lang" }, "sh"),
					createVNode("pre", {
						class: "shiki github-dark",
						style: {
							"background-color": "#24292e",
							"color": "#e1e4e8"
						},
						tabindex: "0",
						dir: "ltr"
					}, [createVNode("code", null, [createVNode("span", { class: "line" }, [
						createVNode("span", { style: { "color": "#B392F0" } }, "alta"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " system"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " bind"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " mind"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " gemini")
					])])])
				])]),
				createVNode("p", { class: "alta-api-caption is-note" }, "Reads the machine's state document from its server (GET /api/system), with the time it was computed; it changes nothing."),
				createVNode("p", { class: "alta-api-caption" }, "Change it"),
				createVNode("div", {
					class: "alta-code is-terminal",
					"data-lines": "1"
				}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "Terminal")]), createVNode("div", {
					class: "language-sh",
					dir: "ltr"
				}, [
					createVNode("button", {
						title: "Copy code",
						"data-copied": "Copied",
						class: "copy"
					}),
					createVNode("span", { class: "lang" }, "sh"),
					createVNode("pre", {
						class: "shiki github-dark",
						style: {
							"background-color": "#24292e",
							"color": "#e1e4e8"
						},
						tabindex: "0",
						dir: "ltr"
					}, [createVNode("code", null, [createVNode("span", { class: "line" }, [
						createVNode("span", { style: { "color": "#B392F0" } }, "alta"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " system"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " bind"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " mind"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " gemini"),
						createVNode("span", { style: { "color": "#79B8FF" } }, " --yes")
					])])])
				])]),
				createVNode("p", { class: "alta-api-caption is-note" }, "Talks to the machine's server (ALTA_TOKEN set): it prints the plan, then each change and the proofs.")
			];
		}),
		_: 1
	}, _parent));
	_push(`</div></div></div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("reference/cli/system.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var system_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, system_default as default };
