import { createTextVNode, createVNode, resolveComponent, useSSRContext, withCtx } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/reference/cli/chart.md
var __pageData = JSON.parse("{\"title\":\"alta chart\",\"description\":\"alta chart: creates a chart from a skeleton (kinds: agent, team, module, skill, content), reads one without installing it, plans its install on a runtime.\",\"frontmatter\":{\"title\":\"alta chart\",\"type\":\"reference\",\"split\":true,\"aside\":false,\"outline\":[2,2],\"description\":\"alta chart: creates a chart from a skeleton (kinds: agent, team, module, skill, content), reads one without installing it, plans its install on a runtime.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/reference/cli/chart.md\"}]]},\"headers\":[],\"relativePath\":\"reference/cli/chart.md\",\"filePath\":\"reference/cli/chart.md\"}");
var _sfc_main = { name: "reference/cli/chart.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_ToolTabs = resolveComponent("ToolTabs");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="alta-chart" tabindex="-1"><code>alta chart</code> <a class="header-anchor" href="#alta-chart" aria-label="Permalink to “alta chart”">​</a></h1><p>Creates a chart from a skeleton (kinds: agent, team, module, skill, content), reads one without installing it, plans its install on a runtime, pins a release at its version, or puts away the copy of a folder installed.</p><div class="alta-api"><div class="alta-api-text"><h2 id="usage" tabindex="-1">Usage <a class="header-anchor" href="#usage" aria-label="Permalink to “Usage”">​</a></h2><div class="alta-usage"><div class="language-text" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span>alta chart new &lt;dir&gt; [--kind &lt;kind&gt;] [--id &lt;id&gt;] [--force] | inspect &lt;id|dir&gt; [--files] [--file &lt;path&gt;] [--versions] [--json] | plan &lt;dir&gt; [--runtime &lt;id&gt;] [the options of alta template] | pin &lt;chart&gt; --reason &lt;text&gt; | unpin &lt;chart&gt; | drop &lt;id&gt;</span></span></code></pre></div></div><h2 id="arguments" tabindex="-1">Arguments <a class="header-anchor" href="#arguments" aria-label="Permalink to “Arguments”">​</a></h2><div class="alta-params"><table tabindex="0"><thead><tr><th>Name</th><th></th><th>Description</th></tr></thead><tbody><tr><td>\`new</td><td>inspect</td><td>plan</td></tr><tr><td>\`dir</td><td>id</td><td>chart\`</td></tr></tbody></table></div><h2 id="options" tabindex="-1">Options <a class="header-anchor" href="#options" aria-label="Permalink to “Options”">​</a></h2><div class="alta-params"><table tabindex="0"><thead><tr><th>Name</th><th>Type</th><th>Default</th><th>Description</th></tr></thead><tbody><tr><td><code>--kind</code></td><td><em>string</em></td><td><em>Default: agent</em></td><td>new: the chart&#39;s kind, one of agent, team, module, skill, content.</td></tr><tr><td><code>--id</code></td><td><em>string</em></td><td><em>Default: the folder&#39;s name</em></td><td>new: the chart&#39;s id: lower-case letters, digits and dashes, 2 to 32 characters, starting with a letter.</td></tr><tr><td><code>--force</code></td><td><em>flag</em></td><td></td><td>new: overwrite files that already exist.</td></tr><tr><td><code>--files</code></td><td><em>flag</em></td><td></td><td>inspect: list every file with its size and sha256, and the tree digest.</td></tr><tr><td><code>--file</code></td><td><em>string</em></td><td></td><td>inspect: print one text file of the chart (a path inside it).</td></tr><tr><td><code>--versions</code></td><td><em>flag</em></td><td></td><td>inspect: the versions in the cached indexes, the ones kept here for a rollback, and the installed one.</td></tr><tr><td><code>--reason</code></td><td><em>string</em></td><td></td><td>pin: why this version stays, one line; shown each time an upgrade is skipped.</td></tr><tr><td><code>--runtime</code></td><td><em>string</em></td><td></td><td>plan: the runtime to plan on, one of openclaw, hermes (alta runtime list). Absent: the one the rules choose.</td></tr><tr><td><code>--values</code></td><td><em>string</em></td><td></td><td>plan: a JSON file with the values the owner chooses.</td></tr><tr><td><code>--bind</code></td><td><em>string</em></td><td></td><td>plan: the provider of each need, need=provider, comma separated.</td></tr><tr><td><code>--local-only</code></td><td><em>flag</em></td><td></td><td>plan: only providers that keep everything on the machine.</td></tr><tr><td><code>--host</code></td><td><em>string</em></td><td><em>Default: local</em></td><td>plan: the machine, one of local, hosted-free, hosted-paid.</td></tr><tr><td><code>--json</code></td><td><em>flag</em></td><td></td><td>Print the result (alta.inspect/1; plan: alta.template/1) as JSON.</td></tr><tr><td><code>--server</code></td><td><em>string</em></td><td></td><td>The machine&#39;s server. By default the one this Mac runs, found by itself; for another, its token comes from the ALTA_TOKEN environment variable, never from an argument.</td></tr></tbody></table></div><h2 id="exit-codes" tabindex="-1">Exit codes <a class="header-anchor" href="#exit-codes" aria-label="Permalink to “Exit codes”">​</a></h2><div class="alta-params is-compact"><table tabindex="0"><thead><tr><th>Name</th><th>Description</th></tr></thead><tbody><tr><td><code>0</code></td><td>ok</td></tr><tr><td><code>1</code></td><td>problems found</td></tr><tr><td><code>2</code></td><td>bad usage</td></tr><tr><td><code>3</code></td><td>not in this version</td></tr></tbody></table></div></div><div class="alta-api-code"><h2 id="examples" tabindex="-1">Examples <a class="header-anchor" href="#examples" aria-label="Permalink to “Examples”">​</a></h2>`);
	_push(ssrRenderComponent(_component_ToolTabs, null, {
		cli: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<p class="alta-api-caption"${_scopeId}>An agent: its files, its sign-in, its proof</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> chart</span><span style="color:#9ECBFF;"${_scopeId}> new</span><span style="color:#9ECBFF;"${_scopeId}> my-agent</span></span></code></pre></div></div><div class="alta-code is-output" data-lines="2"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>created my-agent/chart.json, my-agent/README.md, my-agent/agents/my-agent/SOUL.md, my-agent/agents/my-agent/AGENTS.md (chart, id my-agent)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>next: edit the texts, then \`alta lint ./my-agent\`, then \`alta install ./my-agent\`</span></span></code></pre></div></div><p class="alta-api-caption"${_scopeId}>A team of agents</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> chart</span><span style="color:#9ECBFF;"${_scopeId}> new</span><span style="color:#9ECBFF;"${_scopeId}> my-team</span><span style="color:#79B8FF;"${_scopeId}> --kind</span><span style="color:#9ECBFF;"${_scopeId}> team</span></span></code></pre></div></div><div class="alta-code is-output" data-lines="2"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>created my-team/chart.json, my-team/README.md, my-team/agents/writer/SOUL.md, my-team/agents/writer/AGENTS.md, my-team/agents/editor/SOUL.md, my-team/agents/editor/AGENTS.md (chart, id my-team)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>next: edit the texts, then \`alta lint ./my-team\`, then \`alta install ./my-team\`</span></span></code></pre></div></div><p class="alta-api-caption"${_scopeId}>Read a chart before installing it</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> chart</span><span style="color:#9ECBFF;"${_scopeId}> inspect</span><span style="color:#9ECBFF;"${_scopeId}> my-agent</span></span></code></pre></div></div><div class="alta-code is-output fold-m" data-lines="20"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>my-agent 0.1.0 (agent)  My Agent</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  A new agent chart: its author has not described it yet.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>read from:    this folder</span></span>
<span class="line"${_scopeId}><span${_scopeId}>publisher:    you</span></span>
<span class="line"${_scopeId}><span${_scopeId}>license:      MIT</span></span>
<span class="line"${_scopeId}><span${_scopeId}>price:        free</span></span>
<span class="line"${_scopeId}><span${_scopeId}>privacy:      personal</span></span>
<span class="line"${_scopeId}><span${_scopeId}>locality:     local-first</span></span>
<span class="line"${_scopeId}><span${_scopeId}>risk:         medium</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - It installs programs on this machine.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - It needs a sign-in (Claude, ChatGPT, Gemini API, Google Antigravity).</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - An agent may reach the network where it chooses (channel.send).</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - It talks to online services while it runs (Claude).</span></span>
<span class="line"${_scopeId}><span${_scopeId}>capabilities: install</span></span>
<span class="line"${_scopeId}><span${_scopeId}>agent:        my-agent (My Agent): files SOUL.md, AGENTS.md; tools fs.read, channel.send, never fs.write, fs.edit, shell.run, web.browse</span></span>
<span class="line"${_scopeId}><span${_scopeId}>requires:     alta-os &gt;=0.1.0 &lt;1.0.0</span></span>
<span class="line"${_scopeId}><span${_scopeId}>parts:        agent (agent.create)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ready when:   agent my-agent</span></span>
<span class="line"${_scopeId}><span${_scopeId}></span></span>
<span class="line"${_scopeId}><span${_scopeId}>more: --files, --file &lt;path&gt;, --versions, --json</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"${_scopeId}><span class="en"${_scopeId}>Show all 20 lines</span><span class="fr"${_scopeId}>Afficher les 20 lignes</span></button></div><p class="alta-api-caption"${_scopeId}>Its files and their digests</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> chart</span><span style="color:#9ECBFF;"${_scopeId}> inspect</span><span style="color:#9ECBFF;"${_scopeId}> my-agent</span><span style="color:#79B8FF;"${_scopeId}> --files</span></span></code></pre></div></div><div class="alta-code is-output fold-m" data-lines="24"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>my-agent 0.1.0 (agent)  My Agent</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  A new agent chart: its author has not described it yet.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>read from:    this folder</span></span>
<span class="line"${_scopeId}><span${_scopeId}>publisher:    you</span></span>
<span class="line"${_scopeId}><span${_scopeId}>license:      MIT</span></span>
<span class="line"${_scopeId}><span${_scopeId}>price:        free</span></span>
<span class="line"${_scopeId}><span${_scopeId}>privacy:      personal</span></span>
<span class="line"${_scopeId}><span${_scopeId}>locality:     local-first</span></span>
<span class="line"${_scopeId}><span${_scopeId}>risk:         medium</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - It installs programs on this machine.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - It needs a sign-in (Claude, ChatGPT, Gemini API, Google Antigravity).</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - An agent may reach the network where it chooses (channel.send).</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  - It talks to online services while it runs (Claude).</span></span>
<span class="line"${_scopeId}><span${_scopeId}>capabilities: install</span></span>
<span class="line"${_scopeId}><span${_scopeId}>agent:        my-agent (My Agent): files SOUL.md, AGENTS.md; tools fs.read, channel.send, never fs.write, fs.edit, shell.run, web.browse</span></span>
<span class="line"${_scopeId}><span${_scopeId}>requires:     alta-os &gt;=0.1.0 &lt;1.0.0</span></span>
<span class="line"${_scopeId}><span${_scopeId}>parts:        agent (agent.create)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>ready when:   agent my-agent</span></span>
<span class="line"${_scopeId}><span${_scopeId}></span></span>
<span class="line"${_scopeId}><span${_scopeId}>files (4, tree digest 5af8c0443e0762e28c793ff63e3905b3b9475c7b77ba5cd89a562b21e4bec1df):</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  README.md                                    184  310cd55acbf3</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  agents/my-agent/AGENTS.md                     96  fd3bd50964a0</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  agents/my-agent/SOUL.md                      134  9dec2143f833</span></span>
<span class="line"${_scopeId}><span${_scopeId}>  chart.json                                  2074  63cc1b684db2</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"${_scopeId}><span class="en"${_scopeId}>Show all 24 lines</span><span class="fr"${_scopeId}>Afficher les 24 lignes</span></button></div><p class="alta-api-caption"${_scopeId}>Plan its install on a runtime</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> chart</span><span style="color:#9ECBFF;"${_scopeId}> plan</span><span style="color:#9ECBFF;"${_scopeId}> my-agent</span><span style="color:#79B8FF;"${_scopeId}> --runtime</span><span style="color:#9ECBFF;"${_scopeId}> openclaw</span></span></code></pre></div></div><div class="alta-code is-output fold-m" data-lines="28"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>my-agent 0.1.0 (agent) on local: installable</span></span>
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
<span class="line"${_scopeId}><span${_scopeId}>  - Sign in to Claude again: a person must act.</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"${_scopeId}><span class="en"${_scopeId}>Show all 28 lines</span><span class="fr"${_scopeId}>Afficher les 28 lignes</span></button></div><p class="alta-api-caption"${_scopeId}>Go back to Alta&#39;s chart after working on it from a folder</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> chart</span><span style="color:#9ECBFF;"${_scopeId}> drop</span><span style="color:#9ECBFF;"${_scopeId}> morning-brief</span></span></code></pre></div></div><div class="alta-code is-file" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output · exit 1</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>no copy of morning-brief made by alta install &lt;folder&gt; here</span></span></code></pre></div></div><p class="alta-api-caption"${_scopeId}>Keep a release at its version</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> chart</span><span style="color:#9ECBFF;"${_scopeId}> pin</span><span style="color:#9ECBFF;"${_scopeId}> morning-brief</span><span style="color:#79B8FF;"${_scopeId}> --reason</span><span style="color:#9ECBFF;"${_scopeId}> &quot;waiting for my review of 1.2&quot;</span></span></code></pre></div></div><p class="alta-api-caption is-note"${_scopeId}>Talks to the machine&#39;s server (ALTA_TOKEN set): it prints the plan, then each change and the proofs.</p>`);
			else return [
				createVNode("p", { class: "alta-api-caption" }, "An agent: its files, its sign-in, its proof"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " chart"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " new"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " my-agent")
					])])])
				])]),
				createVNode("div", {
					class: "alta-code is-output",
					"data-lines": "2"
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
						createVNode("span", { class: "line" }, [createVNode("span", null, "created my-agent/chart.json, my-agent/README.md, my-agent/agents/my-agent/SOUL.md, my-agent/agents/my-agent/AGENTS.md (chart, id my-agent)")]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [createVNode("span", null, "next: edit the texts, then `alta lint ./my-agent`, then `alta install ./my-agent`")])
					])])
				])]),
				createVNode("p", { class: "alta-api-caption" }, "A team of agents"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " chart"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " new"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " my-team"),
						createVNode("span", { style: { "color": "#79B8FF" } }, " --kind"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " team")
					])])])
				])]),
				createVNode("div", {
					class: "alta-code is-output",
					"data-lines": "2"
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
						createVNode("span", { class: "line" }, [createVNode("span", null, "created my-team/chart.json, my-team/README.md, my-team/agents/writer/SOUL.md, my-team/agents/writer/AGENTS.md, my-team/agents/editor/SOUL.md, my-team/agents/editor/AGENTS.md (chart, id my-team)")]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [createVNode("span", null, "next: edit the texts, then `alta lint ./my-team`, then `alta install ./my-team`")])
					])])
				])]),
				createVNode("p", { class: "alta-api-caption" }, "Read a chart before installing it"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " chart"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " inspect"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " my-agent")
					])])])
				])]),
				createVNode("div", {
					class: "alta-code is-output fold-m",
					"data-lines": "20"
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
							createVNode("span", { class: "line" }, [createVNode("span", null, "my-agent 0.1.0 (agent)  My Agent")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  A new agent chart: its author has not described it yet.")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "read from:    this folder")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "publisher:    you")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "license:      MIT")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "price:        free")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "privacy:      personal")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "locality:     local-first")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "risk:         medium")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  - It installs programs on this machine.")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  - It needs a sign-in (Claude, ChatGPT, Gemini API, Google Antigravity).")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  - An agent may reach the network where it chooses (channel.send).")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  - It talks to online services while it runs (Claude).")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "capabilities: install")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "agent:        my-agent (My Agent): files SOUL.md, AGENTS.md; tools fs.read, channel.send, never fs.write, fs.edit, shell.run, web.browse")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "requires:     alta-os >=0.1.0 <1.0.0")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "parts:        agent (agent.create)")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "ready when:   agent my-agent")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "more: --files, --file <path>, --versions, --json")])
						])])
					]),
					createVNode("button", {
						class: "alta-code-unfold",
						type: "button",
						"aria-expanded": "false",
						onclick: "this.parentElement.classList.remove('fold-d','fold-m');this.setAttribute('aria-expanded','true')"
					}, [createVNode("span", { class: "en" }, "Show all 20 lines"), createVNode("span", { class: "fr" }, "Afficher les 20 lignes")])
				]),
				createVNode("p", { class: "alta-api-caption" }, "Its files and their digests"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " chart"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " inspect"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " my-agent"),
						createVNode("span", { style: { "color": "#79B8FF" } }, " --files")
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
							createVNode("span", { class: "line" }, [createVNode("span", null, "my-agent 0.1.0 (agent)  My Agent")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  A new agent chart: its author has not described it yet.")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "read from:    this folder")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "publisher:    you")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "license:      MIT")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "price:        free")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "privacy:      personal")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "locality:     local-first")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "risk:         medium")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  - It installs programs on this machine.")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  - It needs a sign-in (Claude, ChatGPT, Gemini API, Google Antigravity).")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  - An agent may reach the network where it chooses (channel.send).")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  - It talks to online services while it runs (Claude).")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "capabilities: install")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "agent:        my-agent (My Agent): files SOUL.md, AGENTS.md; tools fs.read, channel.send, never fs.write, fs.edit, shell.run, web.browse")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "requires:     alta-os >=0.1.0 <1.0.0")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "parts:        agent (agent.create)")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "ready when:   agent my-agent")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "files (4, tree digest 5af8c0443e0762e28c793ff63e3905b3b9475c7b77ba5cd89a562b21e4bec1df):")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  README.md                                    184  310cd55acbf3")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  agents/my-agent/AGENTS.md                     96  fd3bd50964a0")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  agents/my-agent/SOUL.md                      134  9dec2143f833")]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [createVNode("span", null, "  chart.json                                  2074  63cc1b684db2")])
						])])
					]),
					createVNode("button", {
						class: "alta-code-unfold",
						type: "button",
						"aria-expanded": "false",
						onclick: "this.parentElement.classList.remove('fold-d','fold-m');this.setAttribute('aria-expanded','true')"
					}, [createVNode("span", { class: "en" }, "Show all 24 lines"), createVNode("span", { class: "fr" }, "Afficher les 24 lignes")])
				]),
				createVNode("p", { class: "alta-api-caption" }, "Plan its install on a runtime"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " chart"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " plan"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " my-agent"),
						createVNode("span", { style: { "color": "#79B8FF" } }, " --runtime"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " openclaw")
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
				createVNode("p", { class: "alta-api-caption" }, "Go back to Alta's chart after working on it from a folder"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " chart"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " drop"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief")
					])])])
				])]),
				createVNode("div", {
					class: "alta-code is-file",
					"data-lines": "1"
				}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "Output · exit 1")]), createVNode("div", {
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
					}, [createVNode("code", null, [createVNode("span", { class: "line" }, [createVNode("span", null, "no copy of morning-brief made by alta install <folder> here")])])])
				])]),
				createVNode("p", { class: "alta-api-caption" }, "Keep a release at its version"),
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
						createVNode("span", { style: { "color": "#9ECBFF" } }, " chart"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " pin"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " morning-brief"),
						createVNode("span", { style: { "color": "#79B8FF" } }, " --reason"),
						createVNode("span", { style: { "color": "#9ECBFF" } }, " \"waiting for my review of 1.2\"")
					])])])
				])]),
				createVNode("p", { class: "alta-api-caption is-note" }, "Talks to the machine's server (ALTA_TOKEN set): it prints the plan, then each change and the proofs.")
			];
		}),
		sdk: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<p class="alta-api-caption"${_scopeId}>The same from TypeScript, with <code${_scopeId}>scaffold</code> from <code${_scopeId}>@altasystem/sdk</code>; run it with <code${_scopeId}>node example.mjs</code>.</p><div class="alta-code is-file" data-lines="9"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>example.mjs</span></div><div class="language-js" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>js</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#818e99;"${_scopeId}>// The files \`alta chart new\` writes, without writing them: a valid start for each kind of chart.</span></span>
<span class="line"${_scopeId}><span style="color:#F97583;"${_scopeId}>import</span><span style="color:#E1E4E8;"${_scopeId}> { CHART_SCAFFOLD_KINDS, chartScaffold, validate } </span><span style="color:#F97583;"${_scopeId}>from</span><span style="color:#9ECBFF;"${_scopeId}> &quot;@altasystem/sdk&quot;</span><span style="color:#E1E4E8;"${_scopeId}>;</span></span>
<span class="line"${_scopeId}></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>console.</span><span style="color:#B392F0;"${_scopeId}>log</span><span style="color:#E1E4E8;"${_scopeId}>(</span><span style="color:#79B8FF;"${_scopeId}>CHART_SCAFFOLD_KINDS</span><span style="color:#E1E4E8;"${_scopeId}>.</span><span style="color:#B392F0;"${_scopeId}>join</span><span style="color:#E1E4E8;"${_scopeId}>(</span><span style="color:#9ECBFF;"${_scopeId}>&quot;, &quot;</span><span style="color:#E1E4E8;"${_scopeId}>));</span></span>
<span class="line"${_scopeId}><span style="color:#F97583;"${_scopeId}>for</span><span style="color:#E1E4E8;"${_scopeId}> (</span><span style="color:#F97583;"${_scopeId}>const</span><span style="color:#79B8FF;"${_scopeId}> f</span><span style="color:#F97583;"${_scopeId}> of</span><span style="color:#B392F0;"${_scopeId}> chartScaffold</span><span style="color:#E1E4E8;"${_scopeId}>(</span><span style="color:#9ECBFF;"${_scopeId}>&quot;my-agent&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#9ECBFF;"${_scopeId}>&quot;agent&quot;</span><span style="color:#E1E4E8;"${_scopeId}>)) {</span></span>
<span class="line"${_scopeId}><span style="color:#F97583;"${_scopeId}>  if</span><span style="color:#E1E4E8;"${_scopeId}> (</span><span style="color:#F97583;"${_scopeId}>!</span><span style="color:#E1E4E8;"${_scopeId}>f.path.</span><span style="color:#B392F0;"${_scopeId}>endsWith</span><span style="color:#E1E4E8;"${_scopeId}>(</span><span style="color:#9ECBFF;"${_scopeId}>&quot;.json&quot;</span><span style="color:#E1E4E8;"${_scopeId}>)) { console.</span><span style="color:#B392F0;"${_scopeId}>log</span><span style="color:#E1E4E8;"${_scopeId}>(f.path); </span><span style="color:#F97583;"${_scopeId}>continue</span><span style="color:#E1E4E8;"${_scopeId}>; }</span></span>
<span class="line"${_scopeId}><span style="color:#F97583;"${_scopeId}>  const</span><span style="color:#79B8FF;"${_scopeId}> doc</span><span style="color:#F97583;"${_scopeId}> =</span><span style="color:#79B8FF;"${_scopeId}> JSON</span><span style="color:#E1E4E8;"${_scopeId}>.</span><span style="color:#B392F0;"${_scopeId}>parse</span><span style="color:#E1E4E8;"${_scopeId}>(f.content);</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  console.</span><span style="color:#B392F0;"${_scopeId}>log</span><span style="color:#E1E4E8;"${_scopeId}>(f.path, doc.schema, </span><span style="color:#B392F0;"${_scopeId}>validate</span><span style="color:#E1E4E8;"${_scopeId}>(doc).ok);</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>}</span></span></code></pre></div></div><p class="example-source"${_scopeId}><a href="https://github.com/altasystem-ai/alta/blob/main/examples/sdk/scaffold.mjs"${_scopeId}>examples/sdk/scaffold.mjs</a></p><div class="alta-code is-output" data-lines="5"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>agent, team, module, skill, content</span></span>
<span class="line"${_scopeId}><span${_scopeId}>chart.json alta.chart/0.1 true</span></span>
<span class="line"${_scopeId}><span${_scopeId}>README.md</span></span>
<span class="line"${_scopeId}><span${_scopeId}>agents/my-agent/SOUL.md</span></span>
<span class="line"${_scopeId}><span${_scopeId}>agents/my-agent/AGENTS.md</span></span></code></pre></div></div>`);
			else return [
				createVNode("p", { class: "alta-api-caption" }, [
					createTextVNode("The same from TypeScript, with "),
					createVNode("code", null, "scaffold"),
					createTextVNode(" from "),
					createVNode("code", null, "@altasystem/sdk"),
					createTextVNode("; run it with "),
					createVNode("code", null, "node example.mjs"),
					createTextVNode(".")
				]),
				createVNode("div", {
					class: "alta-code is-file",
					"data-lines": "9"
				}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "example.mjs")]), createVNode("div", {
					class: "language-js",
					dir: "ltr"
				}, [
					createVNode("button", {
						title: "Copy code",
						"data-copied": "Copied",
						class: "copy"
					}),
					createVNode("span", { class: "lang" }, "js"),
					createVNode("pre", {
						class: "shiki github-dark",
						style: {
							"background-color": "#24292e",
							"color": "#e1e4e8"
						},
						tabindex: "0",
						dir: "ltr"
					}, [createVNode("code", null, [
						createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#818e99" } }, "// The files `alta chart new` writes, without writing them: a valid start for each kind of chart.")]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [
							createVNode("span", { style: { "color": "#F97583" } }, "import"),
							createVNode("span", { style: { "color": "#E1E4E8" } }, " { CHART_SCAFFOLD_KINDS, chartScaffold, validate } "),
							createVNode("span", { style: { "color": "#F97583" } }, "from"),
							createVNode("span", { style: { "color": "#9ECBFF" } }, " \"@altasystem/sdk\""),
							createVNode("span", { style: { "color": "#E1E4E8" } }, ";")
						]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [
							createVNode("span", { style: { "color": "#E1E4E8" } }, "console."),
							createVNode("span", { style: { "color": "#B392F0" } }, "log"),
							createVNode("span", { style: { "color": "#E1E4E8" } }, "("),
							createVNode("span", { style: { "color": "#79B8FF" } }, "CHART_SCAFFOLD_KINDS"),
							createVNode("span", { style: { "color": "#E1E4E8" } }, "."),
							createVNode("span", { style: { "color": "#B392F0" } }, "join"),
							createVNode("span", { style: { "color": "#E1E4E8" } }, "("),
							createVNode("span", { style: { "color": "#9ECBFF" } }, "\", \""),
							createVNode("span", { style: { "color": "#E1E4E8" } }, "));")
						]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [
							createVNode("span", { style: { "color": "#F97583" } }, "for"),
							createVNode("span", { style: { "color": "#E1E4E8" } }, " ("),
							createVNode("span", { style: { "color": "#F97583" } }, "const"),
							createVNode("span", { style: { "color": "#79B8FF" } }, " f"),
							createVNode("span", { style: { "color": "#F97583" } }, " of"),
							createVNode("span", { style: { "color": "#B392F0" } }, " chartScaffold"),
							createVNode("span", { style: { "color": "#E1E4E8" } }, "("),
							createVNode("span", { style: { "color": "#9ECBFF" } }, "\"my-agent\""),
							createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
							createVNode("span", { style: { "color": "#9ECBFF" } }, "\"agent\""),
							createVNode("span", { style: { "color": "#E1E4E8" } }, ")) {")
						]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [
							createVNode("span", { style: { "color": "#F97583" } }, "  if"),
							createVNode("span", { style: { "color": "#E1E4E8" } }, " ("),
							createVNode("span", { style: { "color": "#F97583" } }, "!"),
							createVNode("span", { style: { "color": "#E1E4E8" } }, "f.path."),
							createVNode("span", { style: { "color": "#B392F0" } }, "endsWith"),
							createVNode("span", { style: { "color": "#E1E4E8" } }, "("),
							createVNode("span", { style: { "color": "#9ECBFF" } }, "\".json\""),
							createVNode("span", { style: { "color": "#E1E4E8" } }, ")) { console."),
							createVNode("span", { style: { "color": "#B392F0" } }, "log"),
							createVNode("span", { style: { "color": "#E1E4E8" } }, "(f.path); "),
							createVNode("span", { style: { "color": "#F97583" } }, "continue"),
							createVNode("span", { style: { "color": "#E1E4E8" } }, "; }")
						]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [
							createVNode("span", { style: { "color": "#F97583" } }, "  const"),
							createVNode("span", { style: { "color": "#79B8FF" } }, " doc"),
							createVNode("span", { style: { "color": "#F97583" } }, " ="),
							createVNode("span", { style: { "color": "#79B8FF" } }, " JSON"),
							createVNode("span", { style: { "color": "#E1E4E8" } }, "."),
							createVNode("span", { style: { "color": "#B392F0" } }, "parse"),
							createVNode("span", { style: { "color": "#E1E4E8" } }, "(f.content);")
						]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [
							createVNode("span", { style: { "color": "#E1E4E8" } }, "  console."),
							createVNode("span", { style: { "color": "#B392F0" } }, "log"),
							createVNode("span", { style: { "color": "#E1E4E8" } }, "(f.path, doc.schema, "),
							createVNode("span", { style: { "color": "#B392F0" } }, "validate"),
							createVNode("span", { style: { "color": "#E1E4E8" } }, "(doc).ok);")
						]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "}")])
					])])
				])]),
				createVNode("p", { class: "example-source" }, [createVNode("a", { href: "https://github.com/altasystem-ai/alta/blob/main/examples/sdk/scaffold.mjs" }, "examples/sdk/scaffold.mjs")]),
				createVNode("div", {
					class: "alta-code is-output",
					"data-lines": "5"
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
						createVNode("span", { class: "line" }, [createVNode("span", null, "agent, team, module, skill, content")]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [createVNode("span", null, "chart.json alta.chart/0.1 true")]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [createVNode("span", null, "README.md")]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [createVNode("span", null, "agents/my-agent/SOUL.md")]),
						createTextVNode("\n"),
						createVNode("span", { class: "line" }, [createVNode("span", null, "agents/my-agent/AGENTS.md")])
					])])
				])])
			];
		}),
		_: 1
	}, _parent));
	_push(`</div></div><h2 id="see-also" tabindex="-1">See also <a class="header-anchor" href="#see-also" aria-label="Permalink to “See also”">​</a></h2><ul><li><a href="/reference/cli/lint">alta lint</a></li><li><a href="/reference/cli/template">alta template</a></li><li><a href="/reference/sdk/scaffold"><code>scaffold</code> (SDK)</a></li></ul></div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("reference/cli/chart.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var chart_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, chart_default as default };
