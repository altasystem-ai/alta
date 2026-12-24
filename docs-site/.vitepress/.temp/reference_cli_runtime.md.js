import { createTextVNode, createVNode, resolveComponent, useSSRContext, withCtx } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/reference/cli/runtime.md
var __pageData = JSON.parse("{\"title\":\"alta runtime\",\"description\":\"alta runtime: the runtimes agents run on: the adapters of the registry and what each can do, a skeleton adapter, the conformance charts against an adapter.\",\"frontmatter\":{\"title\":\"alta runtime\",\"type\":\"reference\",\"split\":true,\"aside\":false,\"outline\":[2,2],\"description\":\"alta runtime: the runtimes agents run on: the adapters of the registry and what each can do, a skeleton adapter, the conformance charts against an adapter.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/reference/cli/runtime.md\"}]]},\"headers\":[],\"relativePath\":\"reference/cli/runtime.md\",\"filePath\":\"reference/cli/runtime.md\"}");
var _sfc_main = { name: "reference/cli/runtime.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_ToolTabs = resolveComponent("ToolTabs");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="alta-runtime" tabindex="-1"><code>alta runtime</code> <a class="header-anchor" href="#alta-runtime" aria-label="Permalink to “alta runtime”">​</a></h1><p>The runtimes agents run on: the adapters of the registry and what each can do, a skeleton adapter, the conformance charts against an adapter.</p><div class="alta-api"><div class="alta-api-text"><h2 id="usage" tabindex="-1">Usage <a class="header-anchor" href="#usage" aria-label="Permalink to “Usage”">​</a></h2><div class="alta-usage"><div class="language-text" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span>alta runtime list [--json] | new &lt;id&gt; | test &lt;id&gt; [--live] [--json]</span></span></code></pre></div></div><h2 id="arguments" tabindex="-1">Arguments <a class="header-anchor" href="#arguments" aria-label="Permalink to “Arguments”">​</a></h2><div class="alta-params"><table tabindex="0"><thead><tr><th>Name</th><th></th><th>Description</th></tr></thead><tbody><tr><td>\`list</td><td>new</td><td>test\`</td></tr><tr><td><code>id</code></td><td><em>optional</em></td><td>new, test: the adapter&#39;s id, 2 to 32 lower-case letters, digits and dashes.</td></tr></tbody></table></div><h2 id="options" tabindex="-1">Options <a class="header-anchor" href="#options" aria-label="Permalink to “Options”">​</a></h2><div class="alta-params"><table tabindex="0"><thead><tr><th>Name</th><th>Type</th><th>Default</th><th>Description</th></tr></thead><tbody><tr><td><code>--json</code></td><td><em>flag</em></td><td></td><td>Print the result (alta.runtimes/1, alta.runtime-test/1) as JSON.</td></tr><tr><td><code>--live</code></td><td><em>flag</em></td><td></td><td>test: also drive the verbs on the runtime itself, through the server&#39;s dispatcher, in the home ALTA_USER_HOME names (required): each conformance chart&#39;s agents rendered, checked, located, their automations turned on and off, then removed. It writes to that runtime: a test machine, or the sandbox with the fakes.</td></tr></tbody></table></div><h2 id="exit-codes" tabindex="-1">Exit codes <a class="header-anchor" href="#exit-codes" aria-label="Permalink to “Exit codes”">​</a></h2><div class="alta-params is-compact"><table tabindex="0"><thead><tr><th>Name</th><th>Description</th></tr></thead><tbody><tr><td><code>0</code></td><td>ok</td></tr><tr><td><code>1</code></td><td>problems found</td></tr><tr><td><code>2</code></td><td>bad usage</td></tr><tr><td><code>3</code></td><td>not in this version</td></tr></tbody></table></div></div><div class="alta-api-code"><h2 id="examples" tabindex="-1">Examples <a class="header-anchor" href="#examples" aria-label="Permalink to “Examples”">​</a></h2>`);
	_push(ssrRenderComponent(_component_ToolTabs, null, {
		cli: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<p class="alta-api-caption"${_scopeId}>The runtimes this version knows</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> runtime</span><span style="color:#9ECBFF;"${_scopeId}> list</span></span></code></pre></div></div><div class="alta-code is-output fold-m" data-lines="15"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>openclaw  OpenClaw · adapter 0.1.0 · runtime &gt;=2026.11.0 · runs on the machine</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  installed here: no (runtime-openclaw has no release on this machine)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  native    agent.persistent, agent.files, skills, schedule, channel, browser, mcp, multi-agent, permissions.tools, exec.allowlist, mind.choice, mind.local, transcription, phones, accounts</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  provides  mind: claude, codex, gemini, antigravity, local · channel: telegram, whatsapp, slack, discord, inbox · browser: agent-chrome, vm-chromium, owner-chrome</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  repairs   service.restart, runtime.recover, runtime.link, runtime.rollback, channel.reconnect, signin.refresh, automation.rerun</span></span>
<span class="line"${_scopeId}><span${_scopeId}></span></span>
<span class="line"${_scopeId}><span${_scopeId}>hermes  Hermes Agent · adapter 0.3.0 · runtime &gt;=1.0.8 &lt;1.1.0 · runs on the machine</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  installed here: no (runtime-hermes has no release on this machine)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  native    agent.persistent, schedule, channel, browser, mcp, mind.choice, mind.local</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  assisted  agent.files, skills, multi-agent, permissions.tools</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  none      exec.allowlist, transcription, phones, accounts</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  provides  mind: claude, codex, local · channel: telegram · browser: agent-chrome, vm-chromium</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  repairs   service.restart, runtime.recover, automation.rerun, runtime.link</span></span>
<span class="line"${_scopeId}><span${_scopeId}></span></span>
<span class="line"${_scopeId}><span${_scopeId}>2 runtimes in the registry</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"${_scopeId}><span class="en"${_scopeId}>Show all 15 lines</span><span class="fr"${_scopeId}>Afficher les 15 lignes</span></button></div><p class="alta-api-caption"${_scopeId}>The conformance charts on an adapter</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> runtime</span><span style="color:#9ECBFF;"${_scopeId}> test</span><span style="color:#9ECBFF;"${_scopeId}> openclaw</span></span></code></pre></div></div><div class="alta-code is-output fold-m" data-lines="24"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>ok   -      manifest                 openclaw passes the rules of alta.runtime/0.1</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   hello  lint                     passes alta lint</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   hello  capabilities             agent.persistent, agent.files, permissions.tools</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   hello  on openclaw              ok</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   hello  case on openclaw         ok</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   hello  case without schedule    ok</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   hello  case without agent.files blocked (Needs agent files; OpenClaw cannot give an agent its files.)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   clock  lint                     passes alta lint</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   clock  capabilities             agent.persistent, agent.files, schedule (optional), permissions.tools</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   clock  on openclaw              ok</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   clock  case on openclaw         ok</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   clock  case without schedule    degraded without automations[0]</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   drill  lint                     passes alta lint</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   drill  capabilities             agent.persistent, agent.files, schedule, channel, multi-agent, permissions.tools</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   drill  on openclaw              ok</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   drill  case on openclaw         ok</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   drill  case without schedule    blocked (Needs schedules; OpenClaw cannot run them.)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   drill  case without multi-agent blocked (Needs agents that talk to each other; OpenClaw cannot connect them.)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   threads lint threads-lead        passes alta lint</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   threads lint threads-member      passes alta lint</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   threads thread.open              mapped to alta__thread_open, Alta&#39;s own server</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   threads thread.read              mapped to alta__thread_read, Alta&#39;s own server</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   -      adapter                  skipped: its code runs only with the sandbox on (ALTA_SANDBOX=1, a temporary ALTA_USER_HOME, the fakes on ALTA_BIN_PATH)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>conformant: 0 failed, 23 checked</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"${_scopeId}><span class="en"${_scopeId}>Show all 24 lines</span><span class="fr"${_scopeId}>Afficher les 24 lignes</span></button></div><p class="alta-api-caption"${_scopeId}>A skeleton adapter</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> runtime</span><span style="color:#9ECBFF;"${_scopeId}> new</span><span style="color:#9ECBFF;"${_scopeId}> my-runtime</span></span></code></pre></div></div><div class="alta-code is-output" data-lines="3"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>created runtimes/my-runtime/runtime.json, runtimes/my-runtime/adapter.mjs, runtimes/my-runtime/adapter.test.mjs, runtimes/my-runtime/runtime-my-runtime/chart.json</span></span>
<span class="line"${_scopeId}><span${_scopeId}>next: fill runtime.json honestly (a capability it cannot enforce stays &quot;none&quot;), write detect, then each verb&#39;s plan first;</span></span>
<span class="line"${_scopeId}><span${_scopeId}>      \`alta runtime test my-runtime\` runs the conformance charts; add the manifest to core/runtimes/registry.ts when it passes</span></span></code></pre></div></div><p class="alta-api-caption"${_scopeId}>The skeleton is honest: every chart is blocked</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> runtime</span><span style="color:#9ECBFF;"${_scopeId}> test</span><span style="color:#9ECBFF;"${_scopeId}> my-runtime</span></span></code></pre></div></div><div class="alta-code is-output fold-m" data-lines="21"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>ok   -      manifest                 my-runtime passes the rules of alta.runtime/0.1</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   hello  lint                     passes alta lint</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   hello  capabilities             agent.persistent, agent.files, permissions.tools</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   hello  on my-runtime            blocked (Needs agents; My Runtime cannot keep an agent.)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   hello  case without schedule    skipped: my-runtime lacks more than that</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   hello  case without agent.files blocked (Needs agents; My Runtime cannot keep an agent.)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   clock  lint                     passes alta lint</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   clock  capabilities             agent.persistent, agent.files, schedule (optional), permissions.tools</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   clock  on my-runtime            blocked (Needs agents; My Runtime cannot keep an agent.)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   clock  case without schedule    skipped: my-runtime lacks more than that</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   drill  lint                     passes alta lint</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   drill  capabilities             agent.persistent, agent.files, schedule, channel, multi-agent, permissions.tools</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   drill  on my-runtime            blocked (Needs agents; My Runtime cannot keep an agent.)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   drill  case without schedule    blocked (Needs agents; My Runtime cannot keep an agent.)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   drill  case without multi-agent blocked (Needs agents; My Runtime cannot keep an agent.)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   threads lint threads-lead        passes alta lint</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   threads lint threads-member      passes alta lint</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   threads thread.open              narrowed: left out of the map (the agent answers threads, it opens none)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   threads thread.read              narrowed: left out of the map (the agent answers threads, it opens none)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ok   -      adapter                  skipped: its code runs only with the sandbox on (ALTA_SANDBOX=1, a temporary ALTA_USER_HOME, the fakes on ALTA_BIN_PATH)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>conformant: 0 failed, 20 checked</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"${_scopeId}><span class="en"${_scopeId}>Show all 21 lines</span><span class="fr"${_scopeId}>Afficher les 21 lignes</span></button></div>`);
			else return [
				createVNode("p", { class: "alta-api-caption" }, "The runtimes this version knows"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " runtime"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " list")
					])])])
				])]),
				createVNode("div", {
					class: "alta-code is-output fold-m",
					"data-lines": "15"
				}, [
					createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "Output")]),
					createVNode("div", {
						class: "language-text",
						dir: "ltr"
					}, [
						createVNode("button", {
							title: "Copy code",
							"data-copied": "Copied",
							class: "copy"
						}),
						createVNode("span", { class: "lang" }, "text"),
						createVNode("pre", {
							class: "shiki github-dark",
							style: {
								"background-color": "#24292e",
								"color": "#e1e4e8"
							},
							tabindex: "0",
							dir: "ltr"
						}, [createVNode("code", null, [
							createVNode("span", { class: "line" }, [createVNode("span", null, "openclaw  OpenClaw · adapter 0.1.0 · runtime >=2026.11.0 · runs on the machine")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  installed here: no (runtime-openclaw has no release on this machine)")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  native    agent.persistent, agent.files, skills, schedule, channel, browser, mcp, multi-agent, permissions.tools, exec.allowlist, mind.choice, mind.local, transcription, phones, accounts")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  provides  mind: claude, codex, gemini, antigravity, local · channel: telegram, whatsapp, slack, discord, inbox · browser: agent-chrome, vm-chromium, owner-chrome")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  repairs   service.restart, runtime.recover, runtime.link, runtime.rollback, channel.reconnect, signin.refresh, automation.rerun")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "hermes  Hermes Agent · adapter 0.3.0 · runtime >=1.0.8 <1.1.0 · runs on the machine")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  installed here: no (runtime-hermes has no release on this machine)")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  native    agent.persistent, schedule, channel, browser, mcp, mind.choice, mind.local")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  assisted  agent.files, skills, multi-agent, permissions.tools")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  none      exec.allowlist, transcription, phones, accounts")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  provides  mind: claude, codex, local · channel: telegram · browser: agent-chrome, vm-chromium")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  repairs   service.restart, runtime.recover, automation.rerun, runtime.link")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "2 runtimes in the registry")])
						])])
					]),
					createVNode("button", {
						class: "alta-code-unfold",
						type: "button",
						"aria-expanded": "false",
						onclick: "this.parentElement.classList.remove('fold-d','fold-m');this.setAttribute('aria-expanded','true')"
					}, [createVNode("span", { class: "en" }, "Show all 15 lines"), createVNode("span", { class: "fr" }, "Afficher les 15 lignes")])
				]),
				createVNode("p", { class: "alta-api-caption" }, "The conformance charts on an adapter"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " runtime"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " test"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " openclaw")
					])])])
				])]),
				createVNode("div", {
					class: "alta-code is-output fold-m",
					"data-lines": "24"
				}, [
					createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "Output")]),
					createVNode("div", {
						class: "language-text",
						dir: "ltr"
					}, [
						createVNode("button", {
							title: "Copy code",
							"data-copied": "Copied",
							class: "copy"
						}),
						createVNode("span", { class: "lang" }, "text"),
						createVNode("pre", {
							class: "shiki github-dark",
							style: {
								"background-color": "#24292e",
								"color": "#e1e4e8"
							},
							tabindex: "0",
							dir: "ltr"
						}, [createVNode("code", null, [
							createVNode("span", { class: "line" }, [createVNode("span", null, "ok   -      manifest                 openclaw passes the rules of alta.runtime/0.1")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "ok   hello  lint                     passes alta lint")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "ok   hello  capabilities             agent.persistent, agent.files, permissions.tools")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "ok   hello  on openclaw              ok")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "ok   hello  case on openclaw         ok")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "ok   hello  case without schedule    ok")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "ok   hello  case without agent.files blocked (Needs agent files; OpenClaw cannot give an agent its files.)")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "ok   clock  lint                     passes alta lint")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "ok   clock  capabilities             agent.persistent, agent.files, schedule (optional), permissions.tools")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "ok   clock  on openclaw              ok")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "ok   clock  case on openclaw         ok")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "ok   clock  case without schedule    degraded without automations[0]")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "ok   drill  lint                     passes alta lint")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "ok   drill  capabilities             agent.persistent, agent.files, schedule, channel, multi-agent, permissions.tools")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "ok   drill  on openclaw              ok")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "ok   drill  case on openclaw         ok")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "ok   drill  case without schedule    blocked (Needs schedules; OpenClaw cannot run them.)")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "ok   drill  case without multi-agent blocked (Needs agents that talk to each other; OpenClaw cannot connect them.)")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "ok   threads lint threads-lead        passes alta lint")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "ok   threads lint threads-member      passes alta lint")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "ok   threads thread.open              mapped to alta__thread_open, Alta's own server")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "ok   threads thread.read              mapped to alta__thread_read, Alta's own server")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "ok   -      adapter                  skipped: its code runs only with the sandbox on (ALTA_SANDBOX=1, a temporary ALTA_USER_HOME, the fakes on ALTA_BIN_PATH)")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "conformant: 0 failed, 23 checked")])
						])])
					]),
					createVNode("button", {
						class: "alta-code-unfold",
						type: "button",
						"aria-expanded": "false",
						onclick: "this.parentElement.classList.remove('fold-d','fold-m');this.setAttribute('aria-expanded','true')"
					}, [createVNode("span", { class: "en" }, "Show all 24 lines"), createVNode("span", { class: "fr" }, "Afficher les 24 lignes")])
				]),
				createVNode("p", { class: "alta-api-caption" }, "A skeleton adapter"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " runtime"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " new"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " my-runtime")
					])])])
				])]),
				createVNode("div", {
					class: "alta-code is-output",
					"data-lines": "3"
				}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "Output")]), createVNode("div", {
					class: "language-text",
					dir: "ltr"
				}, [
					createVNode("button", {
						title: "Copy code",
						"data-copied": "Copied",
						class: "copy"
					}),
					createVNode("span", { class: "lang" }, "text"),
					createVNode("pre", {
						class: "shiki github-dark",
						style: {
							"background-color": "#24292e",
							"color": "#e1e4e8"
						},
						tabindex: "0",
						dir: "ltr"
					}, [createVNode("code", null, [
						createVNode("span", { class: "line" }, [createVNode("span", null, "created runtimes/my-runtime/runtime.json, runtimes/my-runtime/adapter.mjs, runtimes/my-runtime/adapter.test.mjs, runtimes/my-runtime/runtime-my-runtime/chart.json")]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [createVNode("span", null, "next: fill runtime.json honestly (a capability it cannot enforce stays \"none\"), write detect, then each verb's plan first;")]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [createVNode("span", null, "      `alta runtime test my-runtime` runs the conformance charts; add the manifest to core/runtimes/registry.ts when it passes")])
					])])
				])]),
				createVNode("p", { class: "alta-api-caption" }, "The skeleton is honest: every chart is blocked"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " runtime"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " test"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " my-runtime")
					])])])
				])]),
				createVNode("div", {
					class: "alta-code is-output fold-m",
					"data-lines": "21"
				}, [
					createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "Output")]),
					createVNode("div", {
						class: "language-text",
						dir: "ltr"
					}, [
						createVNode("button", {
							title: "Copy code",
							"data-copied": "Copied",
							class: "copy"
						}),
						createVNode("span", { class: "lang" }, "text"),
						createVNode("pre", {
							class: "shiki github-dark",
							style: {
								"background-color": "#24292e",
								"color": "#e1e4e8"
							},
							tabindex: "0",
							dir: "ltr"
						}, [createVNode("code", null, [
							createVNode("span", { class: "line" }, [createVNode("span", null, "ok   -      manifest                 my-runtime passes the rules of alta.runtime/0.1")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "ok   hello  lint                     passes alta lint")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "ok   hello  capabilities             agent.persistent, agent.files, permissions.tools")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "ok   hello  on my-runtime            blocked (Needs agents; My Runtime cannot keep an agent.)")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "ok   hello  case without schedule    skipped: my-runtime lacks more than that")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "ok   hello  case without agent.files blocked (Needs agents; My Runtime cannot keep an agent.)")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "ok   clock  lint                     passes alta lint")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "ok   clock  capabilities             agent.persistent, agent.files, schedule (optional), permissions.tools")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "ok   clock  on my-runtime            blocked (Needs agents; My Runtime cannot keep an agent.)")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "ok   clock  case without schedule    skipped: my-runtime lacks more than that")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "ok   drill  lint                     passes alta lint")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "ok   drill  capabilities             agent.persistent, agent.files, schedule, channel, multi-agent, permissions.tools")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "ok   drill  on my-runtime            blocked (Needs agents; My Runtime cannot keep an agent.)")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "ok   drill  case without schedule    blocked (Needs agents; My Runtime cannot keep an agent.)")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "ok   drill  case without multi-agent blocked (Needs agents; My Runtime cannot keep an agent.)")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "ok   threads lint threads-lead        passes alta lint")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "ok   threads lint threads-member      passes alta lint")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "ok   threads thread.open              narrowed: left out of the map (the agent answers threads, it opens none)")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "ok   threads thread.read              narrowed: left out of the map (the agent answers threads, it opens none)")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "ok   -      adapter                  skipped: its code runs only with the sandbox on (ALTA_SANDBOX=1, a temporary ALTA_USER_HOME, the fakes on ALTA_BIN_PATH)")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "conformant: 0 failed, 20 checked")])
						])])
					]),
					createVNode("button", {
						class: "alta-code-unfold",
						type: "button",
						"aria-expanded": "false",
						onclick: "this.parentElement.classList.remove('fold-d','fold-m');this.setAttribute('aria-expanded','true')"
					}, [createVNode("span", { class: "en" }, "Show all 21 lines"), createVNode("span", { class: "fr" }, "Afficher les 21 lignes")])
				])
			];
		}),
		json: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<p class="alta-api-caption"${_scopeId}>For a script</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> runtime</span><span style="color:#9ECBFF;"${_scopeId}> list</span><span style="color:#79B8FF;"${_scopeId}> --json</span></span></code></pre></div></div><div class="alta-code is-output fold-d fold-m" data-lines="135"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>{</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;schema&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;alta.runtimes/1&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;runtimes&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;id&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;openclaw&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;title&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;OpenClaw&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;OpenClaw&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;adapter&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;0.1.0&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;runtime&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;&gt;=2026.11.0&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;chart&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;runtime-openclaw&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;local&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#79B8FF;"${_scopeId}>true</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;hosts&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;platforms&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>          {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>            &quot;os&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;macos&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>          },</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>          {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>            &quot;os&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;linux&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>          }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>        ],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;hosted&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;ok&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;capabilities&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;agent.persistent&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;native&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;agent.files&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;native&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;skills&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;native&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;schedule&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;native&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;channel&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;native&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;browser&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;native&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;mcp&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;native&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;multi-agent&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;native&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;permissions.tools&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;native&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;exec.allowlist&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;native&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;mind.choice&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;native&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;mind.local&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;native&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;transcription&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;native&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;phones&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;native&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;accounts&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;native&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;provides&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;mind&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>          &quot;claude&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>          &quot;codex&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>          &quot;gemini&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>          &quot;antigravity&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>          &quot;local&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>        ],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;channel&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>          &quot;telegram&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>          &quot;whatsapp&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>          &quot;slack&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>          &quot;discord&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>          &quot;inbox&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>        ],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;browser&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>          &quot;agent-chrome&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>          &quot;vm-chromium&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>          &quot;owner-chrome&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>        ]</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;repairs&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>        &quot;service.restart&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>        &quot;runtime.recover&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>        &quot;runtime.link&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>        &quot;runtime.rollback&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>        &quot;channel.reconnect&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>        &quot;signin.refresh&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>        &quot;automation.rerun&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      ],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;installed&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#79B8FF;"${_scopeId}>null</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    },</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;id&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;hermes&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;title&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Hermes Agent&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Hermes Agent&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;adapter&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;0.3.0&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;runtime&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;&gt;=1.0.8 &lt;1.1.0&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;chart&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;runtime-hermes&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;local&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#79B8FF;"${_scopeId}>true</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;hosts&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;platforms&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>          {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>            &quot;os&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;macos&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>          },</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>          {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>            &quot;os&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;linux&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>          }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>        ],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;hosted&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;ok&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;capabilities&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;agent.persistent&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;native&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;agent.files&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;assisted&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;skills&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;assisted&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;schedule&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;native&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;channel&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;native&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;browser&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;native&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;mcp&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;native&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;multi-agent&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;assisted&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;permissions.tools&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;assisted&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;exec.allowlist&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;none&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;mind.choice&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;native&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;mind.local&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;native&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;transcription&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;none&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;phones&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;none&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;accounts&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;none&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;provides&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;mind&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>          &quot;claude&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>          &quot;codex&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>          &quot;local&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>        ],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;channel&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>          &quot;telegram&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>        ],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;browser&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>          &quot;agent-chrome&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>          &quot;vm-chromium&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>        ]</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;repairs&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>        &quot;service.restart&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>        &quot;runtime.recover&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>        &quot;automation.rerun&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>        &quot;runtime.link&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      ],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;installed&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#79B8FF;"${_scopeId}>null</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  ]</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>}</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"${_scopeId}><span class="en"${_scopeId}>Show all 135 lines</span><span class="fr"${_scopeId}>Afficher les 135 lignes</span></button></div>`);
			else return [
				createVNode("p", { class: "alta-api-caption" }, "For a script"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " runtime"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " list"),
						createVNode("span", { style: { "color": "#79B8FF" } }, " --json")
					])])])
				])]),
				createVNode("div", {
					class: "alta-code is-output fold-d fold-m",
					"data-lines": "135"
				}, [
					createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "Output")]),
					createVNode("div", {
						class: "language-json",
						dir: "ltr"
					}, [
						createVNode("button", {
							title: "Copy code",
							"data-copied": "Copied",
							class: "copy"
						}),
						createVNode("span", { class: "lang" }, "json"),
						createVNode("pre", {
							class: "shiki github-dark",
							style: {
								"background-color": "#24292e",
								"color": "#e1e4e8"
							},
							tabindex: "0",
							dir: "ltr"
						}, [createVNode("code", null, [
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "{")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "  \"schema\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"alta.runtimes/1\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"runtimes\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    {")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "      \"id\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"openclaw\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "      \"title\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "        \"en\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"OpenClaw\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "        \"fr\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"OpenClaw\"")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      },")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "      \"adapter\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"0.1.0\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "      \"runtime\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\">=2026.11.0\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "      \"chart\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"runtime-openclaw\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "      \"local\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#79B8FF" } }, "true"),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "      \"hosts\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "        \"platforms\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "          {")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "            \"os\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"macos\"")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "          },")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "          {")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "            \"os\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"linux\"")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "          }")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "        ],")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "        \"hosted\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"ok\"")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      },")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "      \"capabilities\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "        \"agent.persistent\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"native\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "        \"agent.files\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"native\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "        \"skills\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"native\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "        \"schedule\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"native\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "        \"channel\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"native\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "        \"browser\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"native\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "        \"mcp\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"native\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "        \"multi-agent\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"native\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "        \"permissions.tools\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"native\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "        \"exec.allowlist\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"native\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "        \"mind.choice\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"native\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "        \"mind.local\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"native\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "        \"transcription\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"native\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "        \"phones\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"native\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "        \"accounts\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"native\"")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      },")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "      \"provides\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "        \"mind\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "          \"claude\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ",")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "          \"codex\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ",")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "          \"gemini\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ",")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "          \"antigravity\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ",")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "          \"local\"")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "        ],")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "        \"channel\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "          \"telegram\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ",")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "          \"whatsapp\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ",")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "          \"slack\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ",")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "          \"discord\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ",")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "          \"inbox\"")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "        ],")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "        \"browser\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "          \"agent-chrome\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ",")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "          \"vm-chromium\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ",")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "          \"owner-chrome\"")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "        ]")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      },")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "      \"repairs\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "        \"service.restart\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ",")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "        \"runtime.recover\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ",")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "        \"runtime.link\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ",")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "        \"runtime.rollback\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ",")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "        \"channel.reconnect\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ",")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "        \"signin.refresh\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ",")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "        \"automation.rerun\"")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      ],")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "      \"installed\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#79B8FF" } }, "null")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    },")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    {")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "      \"id\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"hermes\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "      \"title\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "        \"en\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Hermes Agent\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "        \"fr\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Hermes Agent\"")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      },")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "      \"adapter\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"0.3.0\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "      \"runtime\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\">=1.0.8 <1.1.0\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "      \"chart\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"runtime-hermes\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "      \"local\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#79B8FF" } }, "true"),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "      \"hosts\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "        \"platforms\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "          {")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "            \"os\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"macos\"")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "          },")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "          {")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "            \"os\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"linux\"")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "          }")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "        ],")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "        \"hosted\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"ok\"")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      },")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "      \"capabilities\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "        \"agent.persistent\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"native\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "        \"agent.files\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"assisted\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "        \"skills\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"assisted\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "        \"schedule\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"native\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "        \"channel\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"native\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "        \"browser\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"native\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "        \"mcp\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"native\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "        \"multi-agent\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"assisted\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "        \"permissions.tools\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"assisted\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "        \"exec.allowlist\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"none\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "        \"mind.choice\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"native\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "        \"mind.local\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"native\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "        \"transcription\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"none\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "        \"phones\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"none\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "        \"accounts\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"none\"")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      },")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "      \"provides\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "        \"mind\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "          \"claude\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ",")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "          \"codex\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ",")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "          \"local\"")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "        ],")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "        \"channel\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "          \"telegram\"")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "        ],")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "        \"browser\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "          \"agent-chrome\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ",")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "          \"vm-chromium\"")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "        ]")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      },")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "      \"repairs\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "        \"service.restart\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ",")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "        \"runtime.recover\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ",")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "        \"automation.rerun\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ",")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "        \"runtime.link\"")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      ],")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "      \"installed\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#79B8FF" } }, "null")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    }")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  ]")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "}")])
						])])
					]),
					createVNode("button", {
						class: "alta-code-unfold",
						type: "button",
						"aria-expanded": "false",
						onclick: "this.parentElement.classList.remove('fold-d','fold-m');this.setAttribute('aria-expanded','true')"
					}, [createVNode("span", { class: "en" }, "Show all 135 lines"), createVNode("span", { class: "fr" }, "Afficher les 135 lignes")])
				])
			];
		}),
		_: 1
	}, _parent));
	_push(`</div></div><h2 id="see-also" tabindex="-1">See also <a class="header-anchor" href="#see-also" aria-label="Permalink to “See also”">​</a></h2><ul><li><a href="/runtimes/">Runtimes</a></li><li><a href="/runtimes/write-an-adapter">Write an adapter</a></li><li><a href="/runtimes/reference">Adapter reference</a></li></ul></div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("reference/cli/runtime.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var runtime_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, runtime_default as default };
