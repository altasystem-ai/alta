import { resolveComponent, useSSRContext } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/reference/advanced/core-api/sessions-goal.md
var __pageData = JSON.parse("{\"title\":\"core/sessions/goal.ts\",\"description\":\"A conversation the engine opens with an agent, for a purpose: the agent speaks first, learns what it is told to learn, and has the result saved by a command of the engine, which checks it: what an agent says it did…\",\"frontmatter\":{\"title\":\"core/sessions/goal.ts\",\"type\":\"reference\",\"outline\":[2,3],\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/reference/advanced/core-api/sessions-goal.md\"}]],\"description\":\"A conversation the engine opens with an agent, for a purpose: the agent speaks first, learns what it is told to learn, and has the result saved by a command of the engine, which checks it: what an agent says it did…\"},\"headers\":[],\"relativePath\":\"reference/advanced/core-api/sessions-goal.md\",\"filePath\":\"reference/advanced/core-api/sessions-goal.md\"}");
var _sfc_main = { name: "reference/advanced/core-api/sessions-goal.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_Badge = resolveComponent("Badge");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="core-sessions-goal-ts" tabindex="-1"><code>core/sessions/goal.ts</code> <a class="header-anchor" href="#core-sessions-goal-ts" aria-label="Permalink to “core/sessions/goal.ts”">​</a></h1><p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/sessions/goal.ts"><code>core/sessions/goal.ts</code></a> · <code>npm run docs:gen</code></p><p>A conversation the engine opens with an agent, for a purpose: the agent speaks first, learns what it is told to learn, and has the result saved by a command of the engine, which checks it: what an agent says it did is no proof. Two things use it: the personalisation of an installed chart (its result is the chart&#39;s preferences, core/charts/personalize.ts), and whatever else is settled by talking instead of by a form. The server opens it (<code>begin</code>, server/sessions/store.mjs) with the context written here. Pure: the words only.</p><p><strong>Standards that cite this file</strong>: <a href="/reference/advanced/specs/alta-agent-draft-0.1">alta.agent-draft/0.1: an agent made by talking</a></p><h2 id="exports" tabindex="-1">Exports <a class="header-anchor" href="#exports" aria-label="Permalink to “Exports”">​</a></h2><h3 id="goal" tabindex="-1"><code>Goal</code> `);
	_push(ssrRenderComponent(_component_Badge, {
		type: "info",
		text: "interface"
	}, null, _parent));
	_push(` <a class="header-anchor" href="#goal" aria-label="Permalink to “Goal”">​</a></h3><div class="language-ts" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">ts</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#F97583;">interface</span><span style="color:#B392F0;"> Goal</span><span style="color:#E1E4E8;"> {</span></span>
<span class="line"><span style="color:#818e99;">  /** What the conversation is for, in one or two sentences. */</span></span>
<span class="line"><span style="color:#FFAB70;">  purpose</span><span style="color:#F97583;">:</span><span style="color:#79B8FF;"> string</span><span style="color:#E1E4E8;">;</span></span>
<span class="line"><span style="color:#818e99;">  /** What the agent should learn, and what it may offer: text written for it, no fixed question. */</span></span>
<span class="line"><span style="color:#FFAB70;">  about</span><span style="color:#F97583;">:</span><span style="color:#79B8FF;"> string</span><span style="color:#E1E4E8;">;</span></span>
<span class="line"><span style="color:#818e99;">  /** What the first message says before it asks. */</span></span>
<span class="line"><span style="color:#FFAB70;">  first</span><span style="color:#F97583;">:</span><span style="color:#79B8FF;"> string</span><span style="color:#E1E4E8;">;</span></span>
<span class="line"><span style="color:#818e99;">  /** How it asks after that; absent: two or three short questions at most. */</span></span>
<span class="line"><span style="color:#FFAB70;">  asks</span><span style="color:#F97583;">?:</span><span style="color:#79B8FF;"> string</span><span style="color:#E1E4E8;">;</span></span>
<span class="line"><span style="color:#818e99;">  /** What happens without an answer. */</span></span>
<span class="line"><span style="color:#FFAB70;">  unanswered</span><span style="color:#F97583;">:</span><span style="color:#79B8FF;"> string</span><span style="color:#E1E4E8;">;</span></span>
<span class="line"><span style="color:#FFAB70;">  result</span><span style="color:#F97583;">:</span><span style="color:#E1E4E8;"> {</span></span>
<span class="line"><span style="color:#818e99;">    /** The command that says what may be settled, where the draft is written and how. */</span></span>
<span class="line"><span style="color:#FFAB70;">    show</span><span style="color:#F97583;">:</span><span style="color:#79B8FF;"> string</span><span style="color:#E1E4E8;">;</span></span>
<span class="line"><span style="color:#818e99;">    /** The command that checks the draft and keeps it, or says what is wrong. It prints SAVED when it is kept. */</span></span>
<span class="line"><span style="color:#FFAB70;">    save</span><span style="color:#F97583;">:</span><span style="color:#79B8FF;"> string</span><span style="color:#E1E4E8;">;</span></span>
<span class="line"><span style="color:#818e99;">    /** What follows once it is saved. */</span></span>
<span class="line"><span style="color:#FFAB70;">    then</span><span style="color:#F97583;">:</span><span style="color:#79B8FF;"> string</span><span style="color:#E1E4E8;">;</span></span>
<span class="line"><span style="color:#818e99;">    /** What is kept now, in words. */</span></span>
<span class="line"><span style="color:#FFAB70;">    now</span><span style="color:#F97583;">:</span><span style="color:#79B8FF;"> string</span><span style="color:#E1E4E8;">;</span></span>
<span class="line"><span style="color:#E1E4E8;">  };</span></span>
<span class="line"><span style="color:#818e99;">  /** The language&#39;s name the owner reads. */</span></span>
<span class="line"><span style="color:#FFAB70;">  language</span><span style="color:#F97583;">?:</span><span style="color:#79B8FF;"> string</span><span style="color:#E1E4E8;">;</span></span>
<span class="line"><span style="color:#E1E4E8;">}</span></span></code></pre></div><h3 id="opening-text" tabindex="-1"><code>OPENING_TEXT</code> `);
	_push(ssrRenderComponent(_component_Badge, {
		type: "info",
		text: "const"
	}, null, _parent));
	_push(` <a class="header-anchor" href="#opening-text" aria-label="Permalink to “OPENING_TEXT”">​</a></h3><p>The text that opens such a conversation. A runtime takes no turn without one; it is the engine&#39;s, so a page never shows it as words of the owner. One fixed text, so that a history read back from the runtime is recognised.</p><div class="language-ts" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">ts</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#F97583;">const</span><span style="color:#79B8FF;"> OPENING_TEXT</span><span style="color:#F97583;"> =</span><span style="color:#9ECBFF;"> &quot;[The owner has just opened this conversation. Write your first message to them now.]&quot;</span></span></code></pre></div><h3 id="goalcontext" tabindex="-1"><code>goalContext</code> `);
	_push(ssrRenderComponent(_component_Badge, {
		type: "info",
		text: "function"
	}, null, _parent));
	_push(` <a class="header-anchor" href="#goalcontext" aria-label="Permalink to “goalContext”">​</a></h3><p>The context the agent is given with the opening text.</p><div class="language-ts" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">ts</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#F97583;">function</span><span style="color:#B392F0;"> goalContext</span><span style="color:#E1E4E8;">(</span><span style="color:#FFAB70;">g</span><span style="color:#F97583;">:</span><span style="color:#B392F0;"> Goal</span><span style="color:#E1E4E8;">)</span><span style="color:#F97583;">:</span><span style="color:#79B8FF;"> string</span></span></code></pre></div><h3 id="goalreminder" tabindex="-1"><code>goalReminder</code> `);
	_push(ssrRenderComponent(_component_Badge, {
		type: "info",
		text: "const"
	}, null, _parent));
	_push(` <a class="header-anchor" href="#goalreminder" aria-label="Permalink to “goalReminder”">​</a></h3><p>The reminder given with each later text of the owner in such a conversation: what is kept is read on the disk, not remembered.</p><div class="language-ts" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">ts</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#F97583;">const</span><span style="color:#B392F0;"> goalReminder</span><span style="color:#F97583;"> =</span><span style="color:#E1E4E8;"> (</span><span style="color:#FFAB70;">g</span><span style="color:#F97583;">:</span><span style="color:#E1E4E8;"> { </span><span style="color:#FFAB70;">show</span><span style="color:#F97583;">:</span><span style="color:#79B8FF;"> string</span><span style="color:#E1E4E8;">; </span><span style="color:#FFAB70;">save</span><span style="color:#F97583;">:</span><span style="color:#79B8FF;"> string</span><span style="color:#E1E4E8;">; </span><span style="color:#FFAB70;">now</span><span style="color:#F97583;">:</span><span style="color:#79B8FF;"> string</span><span style="color:#E1E4E8;"> })</span><span style="color:#F97583;">:</span><span style="color:#79B8FF;"> string</span><span style="color:#F97583;"> =&gt;</span><span style="color:#E1E4E8;"> …</span></span></code></pre></div></div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("reference/advanced/core-api/sessions-goal.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var sessions_goal_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, sessions_goal_default as default };
