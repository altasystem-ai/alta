import { resolveComponent, useSSRContext } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/charts/concepts/locality.md
var __pageData = JSON.parse("{\"title\":\"Locality and online services\",\"description\":\"One word says how much a chart needs the network once installed, and a list says which online services, why, and what leaves the machine.\",\"frontmatter\":{\"title\":\"Locality and online services\",\"type\":\"concept\",\"description\":\"One word says how much a chart needs the network once installed, and a list says which online services, why, and what leaves the machine.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/charts/concepts/locality.md\"}]]},\"headers\":[],\"relativePath\":\"charts/concepts/locality.md\",\"filePath\":\"charts/concepts/locality.md\"}");
var _sfc_main = { name: "charts/concepts/locality.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_ErrorRef = resolveComponent("ErrorRef");
	const _component_NextSteps = resolveComponent("NextSteps");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="locality-and-online-services" tabindex="-1">Locality and online services <a class="header-anchor" href="#locality-and-online-services" aria-label="Permalink to “Locality and online services”">​</a></h1><p>A chart says how much it needs the network once installed, in one word, <code>locality</code>, and lists the online services behind that word in <code>external.services</code>: who, why, whether an account is needed, and what leaves the machine. People filter on the word, and read the list before they agree to install.</p><h2 id="the-three-levels" tabindex="-1">The three levels <a class="header-anchor" href="#the-three-levels" aria-label="Permalink to “The three levels”">​</a></h2><table tabindex="0"><thead><tr><th><code>locality</code></th><th>Promise</th><th>In the list of services</th></tr></thead><tbody><tr><td><code>local</code></td><td>once installed, it works with the network off, and never needs it</td><td>no service used at run time</td></tr><tr><td><code>local-first</code></td><td>everything it must do works offline; some extras use the network</td><td>every run-time service is optional (<code>&quot;required&quot;: false</code>)</td></tr><tr><td><code>cloud</code></td><td>it does not work without the services it lists</td><td>at least one required run-time service: the list <strong>is</strong> what it needs</td></tr></tbody></table><p>The levels describe <strong>run time</strong>. Installing may still download something: that is a service with <code>&quot;phase&quot;: [&quot;install&quot;]</code>, and it does not make a chart <code>cloud</code>.</p><p>A chart that does not say is &quot;not declared&quot;: it is shown that way, and it never matches a locality filter. Leaving <code>locality</code> out is an error on a community chart or a shareable one, and a warning otherwise (`);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.locality-required" }, null, _parent));
	_push(`). A content chart holds data only: it is local by construction and says neither key (`);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.locality" }, null, _parent));
	_push(`).</p><h2 id="a-service" tabindex="-1">A service <a class="header-anchor" href="#a-service" aria-label="Permalink to “A service”">​</a></h2><div class="language-json" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#E1E4E8;">{</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;telegram&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;name&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Telegram&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;purpose&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;en&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;The agent writes on Telegram.&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;fr&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;L&#39;agent écrit sur Telegram.&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">  },</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;hosts&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#9ECBFF;">    &quot;api.telegram.org&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">  ],</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;phase&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#9ECBFF;">    &quot;run&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">  ],</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;account&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;free&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;data&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#9ECBFF;">    &quot;messages&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">  ]</span></span>
<span class="line"><span style="color:#E1E4E8;">}</span></span></code></pre></div><table tabindex="0"><thead><tr><th>Field</th><th>Says</th></tr></thead><tbody><tr><td><code>id</code>, <code>name</code></td><td>the service, and its brand name (60 characters at most)</td></tr><tr><td><code>purpose</code></td><td>why the chart talks to it, one sentence, in English and French: the owner reads it</td></tr><tr><td><code>homepage</code></td><td>optional: its https address</td></tr><tr><td><code>hosts</code></td><td>the host names it reaches (<code>api.telegram.org</code>), 1 to 16; one leading <code>*.</code> allowed, no address, no port, no path</td></tr><tr><td><code>phase</code></td><td><code>run</code>, <code>install</code>, or both</td></tr><tr><td><code>required</code></td><td><code>false</code> for an optional extra; default <code>true</code></td></tr><tr><td><code>account</code></td><td><code>none</code>, <code>free</code> or <code>paid</code>: does the owner need an account there</td></tr><tr><td><code>signin</code></td><td>the chart&#39;s own sign-in that connects that account</td></tr><tr><td><code>data</code></td><td>what leaves the machine at run time: <code>prompts</code>, <code>files</code>, <code>messages</code>, <code>contacts</code>, <code>calendar</code>, <code>audio</code>, <code>images</code>, <code>location</code>, <code>identifiers</code>, <code>usage</code>, <code>browsing</code>, or <code>none</code></td></tr><tr><td><code>when</code></td><td>only when a value is one of a list (or a need is bound to one of a list of providers)</td></tr></tbody></table><p>A chart lists 24 services at most. A key or a password never appears here: the list names an account, and a credential reaches the machine through a <a href="/charts/concepts/sign-ins">sign-in</a>.</p><h2 id="a-mind-and-a-channel-are-needs" tabindex="-1">A mind and a channel are needs <a class="header-anchor" href="#a-mind-and-a-channel-are-needs" aria-label="Permalink to “A mind and a channel are needs”">​</a></h2><p>You never write Claude, ChatGPT or Telegram in <code>external</code>: a mind and a channel are <a href="/charts/concepts/needs">needs</a>, and the service comes from the provider the owner binds. The <code>locality</code> you write covers your fixed services; the level of one install adds the providers bound. Before anyone binds, the store lists the worst case among the providers each need may take, and says &quot;can run 100% local&quot; when every need has a local one.</p><h2 id="it-depends-on-the-owner-s-choices" tabindex="-1">It depends on the owner&#39;s choices <a class="header-anchor" href="#it-depends-on-the-owner-s-choices" aria-label="Permalink to “It depends on the owner&#39;s choices”">​</a></h2><p>A service with a <code>when</code> counts only when its value holds. The <code>locality</code> you write holds for the default values; the level of one install comes from the values its owner chose and the providers bound to its needs.</p><h2 id="what-lint-can-prove" tabindex="-1">What lint can prove <a class="header-anchor" href="#what-lint-can-prove" aria-label="Permalink to “What lint can prove”">​</a></h2><p>Lint cannot read everything: a skill&#39;s text may tell an agent to open any web page. It computes a <strong>floor</strong> from what the chart names in the closed lists, and refuses a chart that says it is more local than that floor, with the reason for each field:</p><table tabindex="0"><thead><tr><th>What the chart names</th><th>Effect</th></tr></thead><tbody><tr><td>a part or a repair whose action reaches the network</td><td><code>cloud</code> for a part, <code>local-first</code> for a repair; a service must cover its hosts</td></tr><tr><td>a sign-in whose tool reaches the network</td><td><code>cloud</code> if required, <code>local-first</code> if optional; a service must cover it</td></tr><tr><td>an agent&#39;s model from a provider that is not local</td><td><code>cloud</code> (<code>local-first</code> for a fallback model); a service must cover it</td></tr><tr><td>a need whose providers are all online</td><td><code>cloud</code>; an optional need counts for nothing until it is bound; its service is generated</td></tr><tr><td>the <code>sites</code> of a browser need</td><td><code>cloud</code> (<code>local-first</code> if the need is optional); a service per site is generated</td></tr><tr><td>an agent&#39;s channel (Telegram, Slack…)</td><td><code>cloud</code>; a service must cover its hosts</td></tr><tr><td>a tool that reaches the network wherever the agent chooses (<code>web.browse</code>, <code>web.search</code>, <code>web.fetch</code>, <code>channel.send</code>, <code>media.make</code>)</td><td>at least <code>local-first</code>: the chart cannot be <code>local</code></td></tr></tbody></table><p>Every network use lint can see must be covered by a service with the same phase and the same hosts (`);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "external.undeclared" }, null, _parent));
	_push(`), and a chart cannot say it is more local than the floor (`);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.locality-floor" }, null, _parent));
	_push(`).</p><h2 id="what-is-not-checked" tabindex="-1">What is not checked <a class="header-anchor" href="#what-is-not-checked" aria-label="Permalink to “What is not checked”">​</a></h2><p>Nothing enforces <code>locality</code> while the chart runs. It is a declaration checked against what the chart names, not a firewall: what an agent reaches at run time is bounded by its permissions and by the sandbox of the <a href="/runtimes/">runtime</a> it runs on. A repository may test more: a chart that says <code>local</code> can be installed against fake programs with the network off, and its proofs must hold (<a href="/marketplace/review">How charts are reviewed</a>).</p><h2 id="where-people-see-it" tabindex="-1">Where people see it <a class="header-anchor" href="#where-people-see-it" aria-label="Permalink to “Where people see it”">​</a></h2><ul><li>In search: <code>alta search --locality local</code> lists what works offline (<a href="/marketplace/find-and-install">Find and install a chart</a>).</li><li>At the consent step, the first step of every install, before anything changes. For the chart of <a href="/charts/guides/declare-services">the guide</a>, it reads:</li></ul><div class="alta-code is-file fold-m" data-lines="20"><div class="alta-code-head"><span class="alta-code-label">The consent step</span></div><div class="language-text" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span>Asked by Morning Brief: 1 agent: Morning Brief; 3 sign-ins. Each change shows its own card before it runs.</span></span>
<span class="line"><span></span></span>
<span class="line"><span>- Thinking with the Claude subscription, a strong model · change</span></span>
<span class="line"><span>- Messages sent on Telegram · change</span></span>
<span class="line"><span></span></span>
<span class="line"><span>Risk: medium. The reasons are below.</span></span>
<span class="line"><span>- It installs programs on this machine.</span></span>
<span class="line"><span>- It needs a sign-in (Claude, Telegram).</span></span>
<span class="line"><span>- An agent writes on a messaging channel (Telegram).</span></span>
<span class="line"><span>- An agent may reach the network where it chooses (channel.send).</span></span>
<span class="line"><span>- It talks to online services while it runs (Claude, Telegram).</span></span>
<span class="line"><span></span></span>
<span class="line"><span>Needs online services to work.</span></span>
<span class="line"><span>- Claude: It thinks with the Claude subscription: what it is asked goes to Claude. A paid account is needed. What leaves this machine: what it is asked.</span></span>
<span class="line"><span>- Telegram: It sends its messages on Telegram. An account is needed. What leaves this machine: messages.</span></span>
<span class="line"><span></span></span>
<span class="line"><span>Always asked:</span></span>
<span class="line"><span>- Sign in to Claude again: a person must act.</span></span>
<span class="line"><span>- Reconnect Telegram: a person must act.</span></span>
<span class="line"><span>- Pair Telegram again: a person must act.</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"><span class="en">Show all 20 lines</span><span class="fr">Afficher les 20 lignes</span></button></div><p>A new version that adds a service, a host, a kind of data, makes a service required, or moves towards <code>cloud</code> asks the owner again. A repair or a background update never widens it.</p>`);
	_push(ssrRenderComponent(_component_NextSteps, { items: [
		{
			title: "Needs",
			text: "A mind, a channel: what the owner binds.",
			link: "/charts/concepts/needs",
			kind: "concept"
		},
		{
			title: "Declare online services",
			text: "Declare a service, step by step, with lint telling you what is missing.",
			link: "/charts/guides/declare-services",
			kind: "guide"
		},
		{
			title: "Every field of chart.json",
			text: "locality, external and their rules.",
			link: "/reference/standards/chart#online-services",
			kind: "reference"
		}
	] }, null, _parent));
	_push(`</div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("charts/concepts/locality.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var locality_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, locality_default as default };
