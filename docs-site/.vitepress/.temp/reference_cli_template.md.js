import { createTextVNode, createVNode, resolveComponent, useSSRContext, withCtx } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/reference/cli/template.md
var __pageData = JSON.parse("{\"title\":\"alta template\",\"description\":\"alta template: what installing the chart does on a machine: the runtime it runs on, its values, the charts it requires, its sign-ins, parts and proofs.\",\"frontmatter\":{\"title\":\"alta template\",\"type\":\"reference\",\"split\":true,\"aside\":false,\"outline\":[2,2],\"description\":\"alta template: what installing the chart does on a machine: the runtime it runs on, its values, the charts it requires, its sign-ins, parts and proofs.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/reference/cli/template.md\"}]]},\"headers\":[],\"relativePath\":\"reference/cli/template.md\",\"filePath\":\"reference/cli/template.md\"}");
var _sfc_main = { name: "reference/cli/template.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_ToolTabs = resolveComponent("ToolTabs");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="alta-template" tabindex="-1"><code>alta template</code> <a class="header-anchor" href="#alta-template" aria-label="Permalink to “alta template”">​</a></h1><p>What installing the chart does on a machine: the runtime it runs on, its values, the charts it requires, its sign-ins, parts and proofs, what it repairs by itself and what it always asks (read only; alias: chart plan).</p><div class="alta-api"><div class="alta-api-text"><h2 id="usage" tabindex="-1">Usage <a class="header-anchor" href="#usage" aria-label="Permalink to “Usage”">​</a></h2><div class="alta-usage"><div class="language-text" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span>alta template &lt;dir&gt; [--values &lt;file&gt;] [--bind &lt;need=provider,…&gt;] [--local-only] [--host &lt;host&gt;] [--runtime &lt;id&gt;] [--consent] [--json]</span></span></code></pre></div></div><h2 id="arguments" tabindex="-1">Arguments <a class="header-anchor" href="#arguments" aria-label="Permalink to “Arguments”">​</a></h2><div class="alta-params"><table tabindex="0"><thead><tr><th>Name</th><th></th><th>Description</th></tr></thead><tbody><tr><td><code>dir</code></td><td><strong>required</strong></td><td>The chart folder.</td></tr></tbody></table></div><h2 id="options" tabindex="-1">Options <a class="header-anchor" href="#options" aria-label="Permalink to “Options”">​</a></h2><div class="alta-params"><table tabindex="0"><thead><tr><th>Name</th><th>Type</th><th>Default</th><th>Description</th></tr></thead><tbody><tr><td><code>--values</code></td><td><em>string</em></td><td></td><td>A JSON file with the values the owner chooses.</td></tr><tr><td><code>--bind</code></td><td><em>string</em></td><td></td><td>The provider of each need, need=provider, comma separated (such as mind=local,channel=inbox): the owner&#39;s &quot;change&quot;. Absent: the owner&#39;s own choice.</td></tr><tr><td><code>--local-only</code></td><td><em>flag</em></td><td></td><td>100% local: only providers that keep everything on the machine.</td></tr><tr><td><code>--host</code></td><td><em>string</em></td><td><em>Default: local</em></td><td>The machine, one of local, hosted-free, hosted-paid.</td></tr><tr><td><code>--runtime</code></td><td><em>string</em></td><td></td><td>The runtime to plan on, one of openclaw, hermes (alta runtime list). Absent: the one the rules choose (the machine&#39;s own, else the chart&#39;s preference, else the registry&#39;s order).</td></tr><tr><td><code>--consent</code></td><td><em>flag</em></td><td></td><td>Only the consent step: what the owner agrees to before anything runs (what the chart asks for, each need and its provider, the risk level and its reasons, what it uses online, what repairs itself), as the step says it. With --json, the result always carries it (<code>consent</code>).</td></tr><tr><td><code>--json</code></td><td><em>flag</em></td><td></td><td>Print the result (alta.template/1) as JSON.</td></tr></tbody></table></div><h2 id="exit-codes" tabindex="-1">Exit codes <a class="header-anchor" href="#exit-codes" aria-label="Permalink to “Exit codes”">​</a></h2><div class="alta-params is-compact"><table tabindex="0"><thead><tr><th>Name</th><th>Description</th></tr></thead><tbody><tr><td><code>0</code></td><td>ok</td></tr><tr><td><code>1</code></td><td>problems found</td></tr><tr><td><code>2</code></td><td>bad usage</td></tr><tr><td><code>3</code></td><td>not in this version</td></tr></tbody></table></div></div><div class="alta-api-code"><h2 id="examples" tabindex="-1">Examples <a class="header-anchor" href="#examples" aria-label="Permalink to “Examples”">​</a></h2>`);
	_push(ssrRenderComponent(_component_ToolTabs, null, {
		cli: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<p class="alta-api-caption"${_scopeId}>What installing it does</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> template</span><span style="color:#9ECBFF;"${_scopeId}> my-agent</span></span></code></pre></div></div><div class="alta-code is-output fold-m" data-lines="28"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>my-agent 0.1.0 (agent) on local: installable</span></span>
<span class="line"${_scopeId}><span${_scopeId}>runtime: My Agent will run on OpenClaw (openclaw)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  requires: agent.persistent, agent.files, permissions.tools</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  result: ok</span></span>
<span class="line"${_scopeId}><span${_scopeId}>needs:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  Thinking with the Claude subscription, a strong model · change</span></span>
<span class="line"${_scopeId}><span${_scopeId}>risk:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  Risk: medium. The reasons are below.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - It installs programs on this machine.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - It needs a sign-in (Claude).</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - An agent may reach the network where it chooses (channel.send).</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - It talks to online services while it runs (Claude).</span></span>
<span class="line"${_scopeId}><span${_scopeId}>network:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  Needs online services to work.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - Claude: It thinks with the Claude subscription: what it is asked goes to Claude. A paid account is needed. What leaves this machine: what it is asked.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>requires:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  alta-os</span></span>
<span class="line"${_scopeId}><span${_scopeId}>sign-ins:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  need-claude          signin.cli</span></span>
<span class="line"${_scopeId}><span${_scopeId}>parts:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  bind-need-mind       runtime.bind {&quot;kind&quot;:&quot;mind&quot;,&quot;provider&quot;:&quot;claude&quot;}   no undo</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  agent                agent.create {&quot;agent&quot;:&quot;my-agent&quot;,&quot;chart&quot;:&quot;my-agent&quot;}   undo: agent.archive</span></span>
<span class="line"${_scopeId}><span${_scopeId}>proofs:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  model</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  agent my-agent</span></span>
<span class="line"${_scopeId}><span${_scopeId}>repairs (policy auto, the default):</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  Always asked:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - Sign in to Claude again: a person must act.</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"${_scopeId}><span class="en"${_scopeId}>Show all 28 lines</span><span class="fr"${_scopeId}>Afficher les 28 lignes</span></button></div><p class="alta-api-caption"${_scopeId}>What the owner agrees to</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> template</span><span style="color:#9ECBFF;"${_scopeId}> my-agent</span><span style="color:#79B8FF;"${_scopeId}> --consent</span></span></code></pre></div></div><div class="alta-code is-output fold-m" data-lines="17"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>What this asks for</span></span>
<span class="line"${_scopeId}><span${_scopeId}></span></span>
<span class="line"${_scopeId}><span${_scopeId}>Asked by My Agent: 1 agent: My Agent; 1 sign-in. Each change shows its own card before it runs.</span></span>
<span class="line"${_scopeId}><span${_scopeId}></span></span>
<span class="line"${_scopeId}><span${_scopeId}>- Thinking with the Claude subscription, a strong model · change</span></span>
<span class="line"${_scopeId}><span${_scopeId}></span></span>
<span class="line"${_scopeId}><span${_scopeId}>Risk: medium. The reasons are below.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>- It installs programs on this machine.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>- It needs a sign-in (Claude).</span></span>
<span class="line"${_scopeId}><span${_scopeId}>- An agent may reach the network where it chooses (channel.send).</span></span>
<span class="line"${_scopeId}><span${_scopeId}>- It talks to online services while it runs (Claude).</span></span>
<span class="line"${_scopeId}><span${_scopeId}></span></span>
<span class="line"${_scopeId}><span${_scopeId}>Needs online services to work.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>- Claude: It thinks with the Claude subscription: what it is asked goes to Claude. A paid account is needed. What leaves this machine: what it is asked.</span></span>
<span class="line"${_scopeId}><span${_scopeId}></span></span>
<span class="line"${_scopeId}><span${_scopeId}>Always asked:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>- Sign in to Claude again: a person must act.</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"${_scopeId}><span class="en"${_scopeId}>Show all 17 lines</span><span class="fr"${_scopeId}>Afficher les 17 lignes</span></button></div><p class="alta-api-caption"${_scopeId}>On a hosted machine</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> template</span><span style="color:#9ECBFF;"${_scopeId}> my-agent</span><span style="color:#79B8FF;"${_scopeId}> --host</span><span style="color:#9ECBFF;"${_scopeId}> hosted-free</span></span></code></pre></div></div><div class="alta-code is-output fold-m" data-lines="28"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>my-agent 0.1.0 (agent) on hosted-free: installable</span></span>
<span class="line"${_scopeId}><span${_scopeId}>runtime: My Agent will run on OpenClaw (openclaw)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  requires: agent.persistent, agent.files, permissions.tools</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  result: ok</span></span>
<span class="line"${_scopeId}><span${_scopeId}>needs:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  Thinking with the Claude subscription, a strong model · change</span></span>
<span class="line"${_scopeId}><span${_scopeId}>risk:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  Risk: medium. The reasons are below.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - It installs programs on this machine.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - It needs a sign-in (Claude).</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - An agent may reach the network where it chooses (channel.send).</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - It talks to online services while it runs (Claude).</span></span>
<span class="line"${_scopeId}><span${_scopeId}>network:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  Needs online services to work.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - Claude: It thinks with the Claude subscription: what it is asked goes to Claude. A paid account is needed. What leaves this machine: what it is asked.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>requires:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  alta-os</span></span>
<span class="line"${_scopeId}><span${_scopeId}>sign-ins:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  need-claude          signin.cli</span></span>
<span class="line"${_scopeId}><span${_scopeId}>parts:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  bind-need-mind       runtime.bind {&quot;kind&quot;:&quot;mind&quot;,&quot;provider&quot;:&quot;claude&quot;}   no undo</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  agent                agent.create {&quot;agent&quot;:&quot;my-agent&quot;,&quot;chart&quot;:&quot;my-agent&quot;}   undo: agent.archive</span></span>
<span class="line"${_scopeId}><span${_scopeId}>proofs:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  model</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  agent my-agent</span></span>
<span class="line"${_scopeId}><span${_scopeId}>repairs (policy auto, the default):</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  Always asked:</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - Sign in to Claude again: a person must act.</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"${_scopeId}><span class="en"${_scopeId}>Show all 28 lines</span><span class="fr"${_scopeId}>Afficher les 28 lignes</span></button></div>`);
			else return [
				createVNode("p", { class: "alta-api-caption" }, "What installing it does"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " template"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " my-agent")
					])])])
				])]),
				createVNode("div", {
					class: "alta-code is-output fold-m",
					"data-lines": "28"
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
							createVNode("span", { class: "line" }, [createVNode("span", null, "my-agent 0.1.0 (agent) on local: installable")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "runtime: My Agent will run on OpenClaw (openclaw)")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  requires: agent.persistent, agent.files, permissions.tools")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  result: ok")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "needs:")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  Thinking with the Claude subscription, a strong model · change")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "risk:")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  Risk: medium. The reasons are below.")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  - It installs programs on this machine.")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  - It needs a sign-in (Claude).")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  - An agent may reach the network where it chooses (channel.send).")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  - It talks to online services while it runs (Claude).")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "network:")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  Needs online services to work.")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  - Claude: It thinks with the Claude subscription: what it is asked goes to Claude. A paid account is needed. What leaves this machine: what it is asked.")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "requires:")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  alta-os")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "sign-ins:")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  need-claude          signin.cli")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "parts:")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  bind-need-mind       runtime.bind {\"kind\":\"mind\",\"provider\":\"claude\"}   no undo")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  agent                agent.create {\"agent\":\"my-agent\",\"chart\":\"my-agent\"}   undo: agent.archive")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "proofs:")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  model")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  agent my-agent")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "repairs (policy auto, the default):")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  Always asked:")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  - Sign in to Claude again: a person must act.")])
						])])
					]),
					createVNode("button", {
						class: "alta-code-unfold",
						type: "button",
						"aria-expanded": "false",
						onclick: "this.parentElement.classList.remove('fold-d','fold-m');this.setAttribute('aria-expanded','true')"
					}, [createVNode("span", { class: "en" }, "Show all 28 lines"), createVNode("span", { class: "fr" }, "Afficher les 28 lignes")])
				]),
				createVNode("p", { class: "alta-api-caption" }, "What the owner agrees to"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " template"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " my-agent"),
						createVNode("span", { style: { "color": "#79B8FF" } }, " --consent")
					])])])
				])]),
				createVNode("div", {
					class: "alta-code is-output fold-m",
					"data-lines": "17"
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
							createVNode("span", { class: "line" }, [createVNode("span", null, "What this asks for")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "Asked by My Agent: 1 agent: My Agent; 1 sign-in. Each change shows its own card before it runs.")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "- Thinking with the Claude subscription, a strong model · change")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "Risk: medium. The reasons are below.")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "- It installs programs on this machine.")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "- It needs a sign-in (Claude).")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "- An agent may reach the network where it chooses (channel.send).")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "- It talks to online services while it runs (Claude).")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "Needs online services to work.")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "- Claude: It thinks with the Claude subscription: what it is asked goes to Claude. A paid account is needed. What leaves this machine: what it is asked.")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "Always asked:")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "- Sign in to Claude again: a person must act.")])
						])])
					]),
					createVNode("button", {
						class: "alta-code-unfold",
						type: "button",
						"aria-expanded": "false",
						onclick: "this.parentElement.classList.remove('fold-d','fold-m');this.setAttribute('aria-expanded','true')"
					}, [createVNode("span", { class: "en" }, "Show all 17 lines"), createVNode("span", { class: "fr" }, "Afficher les 17 lignes")])
				]),
				createVNode("p", { class: "alta-api-caption" }, "On a hosted machine"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " template"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " my-agent"),
						createVNode("span", { style: { "color": "#79B8FF" } }, " --host"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " hosted-free")
					])])])
				])]),
				createVNode("div", {
					class: "alta-code is-output fold-m",
					"data-lines": "28"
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
							createVNode("span", { class: "line" }, [createVNode("span", null, "my-agent 0.1.0 (agent) on hosted-free: installable")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "runtime: My Agent will run on OpenClaw (openclaw)")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  requires: agent.persistent, agent.files, permissions.tools")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  result: ok")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "needs:")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  Thinking with the Claude subscription, a strong model · change")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "risk:")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  Risk: medium. The reasons are below.")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  - It installs programs on this machine.")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  - It needs a sign-in (Claude).")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  - An agent may reach the network where it chooses (channel.send).")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  - It talks to online services while it runs (Claude).")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "network:")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  Needs online services to work.")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  - Claude: It thinks with the Claude subscription: what it is asked goes to Claude. A paid account is needed. What leaves this machine: what it is asked.")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "requires:")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  alta-os")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "sign-ins:")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  need-claude          signin.cli")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "parts:")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  bind-need-mind       runtime.bind {\"kind\":\"mind\",\"provider\":\"claude\"}   no undo")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  agent                agent.create {\"agent\":\"my-agent\",\"chart\":\"my-agent\"}   undo: agent.archive")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "proofs:")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  model")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  agent my-agent")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "repairs (policy auto, the default):")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  Always asked:")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  - Sign in to Claude again: a person must act.")])
						])])
					]),
					createVNode("button", {
						class: "alta-code-unfold",
						type: "button",
						"aria-expanded": "false",
						onclick: "this.parentElement.classList.remove('fold-d','fold-m');this.setAttribute('aria-expanded','true')"
					}, [createVNode("span", { class: "en" }, "Show all 28 lines"), createVNode("span", { class: "fr" }, "Afficher les 28 lignes")])
				])
			];
		}),
		json: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<p class="alta-api-caption"${_scopeId}>For a script</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> template</span><span style="color:#9ECBFF;"${_scopeId}> my-agent</span><span style="color:#79B8FF;"${_scopeId}> --json</span></span></code></pre></div></div><div class="alta-code is-output fold-d fold-m" data-lines="150"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>{</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;schema&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;alta.template/1&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;chart&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;my-agent&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;version&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;0.1.0&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;host&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;local&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;values&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {},</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;bindings&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;mind&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;claude&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;installable&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;ok&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#79B8FF;"${_scopeId}>true</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;repairPolicy&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;auto&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;repairs&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;id&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;need-claude-again&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;kind&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;signin.again&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;title&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Sign in to Claude again&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Se reconnecter à Claude&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;class&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;person&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;alone&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#79B8FF;"${_scopeId}>false</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;asked&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;person&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  ],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;runtime&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;required&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;cap&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;agent.persistent&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;optional&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#79B8FF;"${_scopeId}>false</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;sources&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>          {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>            &quot;at&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;agents[0]&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>            &quot;optional&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#79B8FF;"${_scopeId}>false</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>          }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>        ]</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      },</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;cap&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;agent.files&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;optional&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#79B8FF;"${_scopeId}>false</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;sources&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>          {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>            &quot;at&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;agents[0].files&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>            &quot;optional&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#79B8FF;"${_scopeId}>false</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>          }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>        ]</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      },</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;cap&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;permissions.tools&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;optional&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#79B8FF;"${_scopeId}>false</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;sources&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>          {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>            &quot;at&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;agents[0]&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>            &quot;optional&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#79B8FF;"${_scopeId}>false</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>          }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>        ]</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    ],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;id&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;openclaw&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;state&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;ok&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;leftOut&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;reasons&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: []</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;consent&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;title&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;What this asks for&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Ce que ça demande&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;text&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Asked by My Agent: 1 agent: My Agent; 1 sign-in. Each change shows its own card before it runs.</span><span style="color:#79B8FF;"${_scopeId}>\\n\\n</span><span style="color:#9ECBFF;"${_scopeId}>- Thinking with the Claude subscription, a strong model · change</span><span style="color:#79B8FF;"${_scopeId}>\\n\\n</span><span style="color:#9ECBFF;"${_scopeId}>Risk: medium. The reasons are below.</span><span style="color:#79B8FF;"${_scopeId}>\\n</span><span style="color:#9ECBFF;"${_scopeId}>- It installs programs on this machine.</span><span style="color:#79B8FF;"${_scopeId}>\\n</span><span style="color:#9ECBFF;"${_scopeId}>- It needs a sign-in (Claude).</span><span style="color:#79B8FF;"${_scopeId}>\\n</span><span style="color:#9ECBFF;"${_scopeId}>- An agent may reach the network where it chooses (channel.send).</span><span style="color:#79B8FF;"${_scopeId}>\\n</span><span style="color:#9ECBFF;"${_scopeId}>- It talks to online services while it runs (Claude).</span><span style="color:#79B8FF;"${_scopeId}>\\n\\n</span><span style="color:#9ECBFF;"${_scopeId}>Needs online services to work.</span><span style="color:#79B8FF;"${_scopeId}>\\n</span><span style="color:#9ECBFF;"${_scopeId}>- Claude: It thinks with the Claude subscription: what it is asked goes to Claude. A paid account is needed. What leaves this machine: what it is asked.</span><span style="color:#79B8FF;"${_scopeId}>\\n\\n</span><span style="color:#9ECBFF;"${_scopeId}>Always asked:</span><span style="color:#79B8FF;"${_scopeId}>\\n</span><span style="color:#9ECBFF;"${_scopeId}>- Sign in to Claude again: a person must act.&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Demandé par « My Agent » : 1 agent : My Agent ; 1 connexion. Chaque changement montre sa propre carte avant de tourner.</span><span style="color:#79B8FF;"${_scopeId}>\\n\\n</span><span style="color:#9ECBFF;"${_scopeId}>- Réflexion avec l&#39;abonnement Claude, un modèle fort · changer</span><span style="color:#79B8FF;"${_scopeId}>\\n\\n</span><span style="color:#9ECBFF;"${_scopeId}>Risque : moyen. Les raisons sont ci-dessous.</span><span style="color:#79B8FF;"${_scopeId}>\\n</span><span style="color:#9ECBFF;"${_scopeId}>- Il installe des programmes sur cette machine.</span><span style="color:#79B8FF;"${_scopeId}>\\n</span><span style="color:#9ECBFF;"${_scopeId}>- Il demande une connexion (Claude).</span><span style="color:#79B8FF;"${_scopeId}>\\n</span><span style="color:#9ECBFF;"${_scopeId}>- Un agent peut aller sur le réseau où il veut (channel.send).</span><span style="color:#79B8FF;"${_scopeId}>\\n</span><span style="color:#9ECBFF;"${_scopeId}>- Il parle à des services en ligne quand il tourne (Claude).</span><span style="color:#79B8FF;"${_scopeId}>\\n\\n</span><span style="color:#9ECBFF;"${_scopeId}>A besoin de services en ligne pour marcher.</span><span style="color:#79B8FF;"${_scopeId}>\\n</span><span style="color:#9ECBFF;"${_scopeId}>- Claude : Il pense avec l&#39;abonnement Claude : ce qu&#39;on lui demande part chez Claude. Il faut un compte payant. Ce qui sort de cette machine : ce qu&#39;on lui demande.</span><span style="color:#79B8FF;"${_scopeId}>\\n\\n</span><span style="color:#9ECBFF;"${_scopeId}>Toujours demandé :</span><span style="color:#79B8FF;"${_scopeId}>\\n</span><span style="color:#9ECBFF;"${_scopeId}>- Se reconnecter à Claude : quelqu&#39;un doit agir.&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;risk&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;level&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;medium&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;reasons&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>        {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>          &quot;rule&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;risk.install&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>          &quot;level&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;medium&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>          &quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;It installs programs on this machine.&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>          &quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Il installe des programmes sur cette machine.&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>        },</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>        {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>          &quot;rule&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;risk.signin&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>          &quot;level&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;medium&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>          &quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;It needs a sign-in (Claude).&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>          &quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Il demande une connexion (Claude).&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>        },</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>        {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>          &quot;rule&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;risk.net-tool&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>          &quot;level&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;medium&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>          &quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;An agent may reach the network where it chooses (channel.send).&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>          &quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Un agent peut aller sur le réseau où il veut (channel.send).&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>        },</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>        {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>          &quot;rule&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;risk.run-service&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>          &quot;level&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;medium&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>          &quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;It talks to online services while it runs (Claude).&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>          &quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Il parle à des services en ligne quand il tourne (Claude).&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>        }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      ]</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;needs&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;need&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;mind&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;kind&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;mind&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;status&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;choose&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;provider&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;claude&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;candidates&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>          &quot;claude&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>          &quot;codex&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>          &quot;gemini&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>          &quot;antigravity&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>          &quot;local&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>        ],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>        &quot;optional&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#79B8FF;"${_scopeId}>false</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    ],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;asks&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>        &quot;1 agent: My Agent&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>        &quot;1 sign-in&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      ],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>        &quot;1 agent : My Agent&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>        &quot;1 connexion&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      ]</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;online&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>        &quot;Needs online services to work.&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>        &quot;- Claude: It thinks with the Claude subscription: what it is asked goes to Claude. A paid account is needed. What leaves this machine: what it is asked.&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      ],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>        &quot;A besoin de services en ligne pour marcher.&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>        &quot;- Claude : Il pense avec l&#39;abonnement Claude : ce qu&#39;on lui demande part chez Claude. Il faut un compte payant. Ce qui sort de cette machine : ce qu&#39;on lui demande.&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      ]</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;repairs&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>        &quot;Always asked:&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>        &quot;- Sign in to Claude again: a person must act.&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      ],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>        &quot;Toujours demandé :&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>        &quot;- Se reconnecter à Claude : quelqu&#39;un doit agir.&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      ]</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>}</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"${_scopeId}><span class="en"${_scopeId}>Show all 150 lines</span><span class="fr"${_scopeId}>Afficher les 150 lignes</span></button></div>`);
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " template"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " my-agent"),
						createVNode("span", { style: { "color": "#79B8FF" } }, " --json")
					])])])
				])]),
				createVNode("div", {
					class: "alta-code is-output fold-d fold-m",
					"data-lines": "150"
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"alta.template/1\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "  \"chart\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"my-agent\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "  \"version\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"0.1.0\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "  \"host\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"local\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"values\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {},")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"bindings\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "    \"mind\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"claude\"")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  },")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"installable\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "    \"ok\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#79B8FF" } }, "true")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  },")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "  \"repairPolicy\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"auto\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"repairs\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    {")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "      \"id\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"need-claude-again\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "      \"kind\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"signin.again\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "      \"title\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "        \"en\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Sign in to Claude again\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "        \"fr\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Se reconnecter à Claude\"")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      },")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "      \"class\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"person\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "      \"alone\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#79B8FF" } }, "false"),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "      \"asked\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"person\"")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    }")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  ],")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"runtime\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"required\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      {")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "        \"cap\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"agent.persistent\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "        \"optional\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#79B8FF" } }, "false"),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "        \"sources\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "          {")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "            \"at\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"agents[0]\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "            \"optional\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#79B8FF" } }, "false")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "          }")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "        ]")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      },")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      {")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "        \"cap\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"agent.files\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "        \"optional\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#79B8FF" } }, "false"),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "        \"sources\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "          {")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "            \"at\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"agents[0].files\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "            \"optional\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#79B8FF" } }, "false")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "          }")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "        ]")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      },")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      {")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "        \"cap\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"permissions.tools\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "        \"optional\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#79B8FF" } }, "false"),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "        \"sources\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "          {")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "            \"at\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"agents[0]\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "            \"optional\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#79B8FF" } }, "false")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "          }")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "        ]")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      }")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    ],")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "    \"id\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"openclaw\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "    \"state\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"ok\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"leftOut\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [],")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"reasons\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": []")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  },")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"consent\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"title\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "      \"en\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"What this asks for\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "      \"fr\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Ce que ça demande\"")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    },")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"text\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "      \"en\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Asked by My Agent: 1 agent: My Agent; 1 sign-in. Each change shows its own card before it runs."),
								createVNode("span", { style: { "color": "#79B8FF" } }, "\\n\\n"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "- Thinking with the Claude subscription, a strong model · change"),
								createVNode("span", { style: { "color": "#79B8FF" } }, "\\n\\n"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "Risk: medium. The reasons are below."),
								createVNode("span", { style: { "color": "#79B8FF" } }, "\\n"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "- It installs programs on this machine."),
								createVNode("span", { style: { "color": "#79B8FF" } }, "\\n"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "- It needs a sign-in (Claude)."),
								createVNode("span", { style: { "color": "#79B8FF" } }, "\\n"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "- An agent may reach the network where it chooses (channel.send)."),
								createVNode("span", { style: { "color": "#79B8FF" } }, "\\n"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "- It talks to online services while it runs (Claude)."),
								createVNode("span", { style: { "color": "#79B8FF" } }, "\\n\\n"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "Needs online services to work."),
								createVNode("span", { style: { "color": "#79B8FF" } }, "\\n"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "- Claude: It thinks with the Claude subscription: what it is asked goes to Claude. A paid account is needed. What leaves this machine: what it is asked."),
								createVNode("span", { style: { "color": "#79B8FF" } }, "\\n\\n"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "Always asked:"),
								createVNode("span", { style: { "color": "#79B8FF" } }, "\\n"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "- Sign in to Claude again: a person must act.\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "      \"fr\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Demandé par « My Agent » : 1 agent : My Agent ; 1 connexion. Chaque changement montre sa propre carte avant de tourner."),
								createVNode("span", { style: { "color": "#79B8FF" } }, "\\n\\n"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "- Réflexion avec l'abonnement Claude, un modèle fort · changer"),
								createVNode("span", { style: { "color": "#79B8FF" } }, "\\n\\n"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "Risque : moyen. Les raisons sont ci-dessous."),
								createVNode("span", { style: { "color": "#79B8FF" } }, "\\n"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "- Il installe des programmes sur cette machine."),
								createVNode("span", { style: { "color": "#79B8FF" } }, "\\n"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "- Il demande une connexion (Claude)."),
								createVNode("span", { style: { "color": "#79B8FF" } }, "\\n"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "- Un agent peut aller sur le réseau où il veut (channel.send)."),
								createVNode("span", { style: { "color": "#79B8FF" } }, "\\n"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "- Il parle à des services en ligne quand il tourne (Claude)."),
								createVNode("span", { style: { "color": "#79B8FF" } }, "\\n\\n"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "A besoin de services en ligne pour marcher."),
								createVNode("span", { style: { "color": "#79B8FF" } }, "\\n"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "- Claude : Il pense avec l'abonnement Claude : ce qu'on lui demande part chez Claude. Il faut un compte payant. Ce qui sort de cette machine : ce qu'on lui demande."),
								createVNode("span", { style: { "color": "#79B8FF" } }, "\\n\\n"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "Toujours demandé :"),
								createVNode("span", { style: { "color": "#79B8FF" } }, "\\n"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "- Se reconnecter à Claude : quelqu'un doit agir.\"")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    },")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"risk\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "      \"level\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"medium\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "      \"reasons\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "        {")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "          \"rule\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"risk.install\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "          \"level\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"medium\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "          \"en\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"It installs programs on this machine.\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "          \"fr\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Il installe des programmes sur cette machine.\"")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "        },")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "        {")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "          \"rule\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"risk.signin\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "          \"level\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"medium\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "          \"en\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"It needs a sign-in (Claude).\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "          \"fr\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Il demande une connexion (Claude).\"")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "        },")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "        {")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "          \"rule\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"risk.net-tool\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "          \"level\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"medium\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "          \"en\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"An agent may reach the network where it chooses (channel.send).\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "          \"fr\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Un agent peut aller sur le réseau où il veut (channel.send).\"")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "        },")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "        {")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "          \"rule\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"risk.run-service\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "          \"level\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"medium\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "          \"en\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"It talks to online services while it runs (Claude).\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "          \"fr\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Il parle à des services en ligne quand il tourne (Claude).\"")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "        }")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      ]")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    },")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"needs\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      {")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "        \"need\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"mind\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "        \"kind\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"mind\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "        \"status\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"choose\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "        \"provider\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "\"claude\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "        \"candidates\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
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
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#79B8FF" } }, "        \"optional\""),
								createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
								createVNode("span", { style: { "color": "#79B8FF" } }, "false")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      }")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    ],")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"asks\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "      \"en\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "        \"1 agent: My Agent\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ",")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "        \"1 sign-in\"")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      ],")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "      \"fr\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "        \"1 agent : My Agent\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ",")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "        \"1 connexion\"")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      ]")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    },")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"online\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "      \"en\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "        \"Needs online services to work.\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ",")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "        \"- Claude: It thinks with the Claude subscription: what it is asked goes to Claude. A paid account is needed. What leaves this machine: what it is asked.\"")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      ],")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "      \"fr\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "        \"A besoin de services en ligne pour marcher.\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ",")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "        \"- Claude : Il pense avec l'abonnement Claude : ce qu'on lui demande part chez Claude. Il faut un compte payant. Ce qui sort de cette machine : ce qu'on lui demande.\"")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      ]")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    },")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"repairs\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "      \"en\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "        \"Always asked:\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ",")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "        \"- Sign in to Claude again: a person must act.\"")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      ],")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "      \"fr\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "        \"Toujours demandé :\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ",")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "        \"- Se reconnecter à Claude : quelqu'un doit agir.\"")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      ]")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    }")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  }")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "}")])
						])])
					]),
					createVNode("button", {
						class: "alta-code-unfold",
						type: "button",
						"aria-expanded": "false",
						onclick: "this.parentElement.classList.remove('fold-d','fold-m');this.setAttribute('aria-expanded','true')"
					}, [createVNode("span", { class: "en" }, "Show all 150 lines"), createVNode("span", { class: "fr" }, "Afficher les 150 lignes")])
				])
			];
		}),
		_: 1
	}, _parent));
	_push(`</div></div><h2 id="see-also" tabindex="-1">See also <a class="header-anchor" href="#see-also" aria-label="Permalink to “See also”">​</a></h2><ul><li><a href="/reference/cli/install">alta install</a></li><li><a href="/reference/cli/lint">alta lint</a></li></ul></div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("reference/cli/template.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var template_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, template_default as default };
