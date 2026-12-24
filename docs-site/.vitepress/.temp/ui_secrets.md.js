import { resolveComponent, useSSRContext } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/ui/secrets.md
var __pageData = JSON.parse("{\"title\":\"Secrets\",\"description\":\"What the secret field guarantees, how a secret reaches the owner's server, and what it cannot do.\",\"frontmatter\":{\"title\":\"Secrets\",\"type\":\"concept\",\"description\":\"What the secret field guarantees, how a secret reaches the owner's server, and what it cannot do.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/ui/secrets.md\"}]]},\"headers\":[],\"relativePath\":\"ui/secrets.md\",\"filePath\":\"ui/secrets.md\"}");
var _sfc_main = { name: "ui/secrets.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_NextSteps = resolveComponent("NextSteps");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="secrets" tabindex="-1">Secrets <a class="header-anchor" href="#secrets" aria-label="Permalink to “Secrets”">​</a></h1><p>By the end of this page, you know what <code>&lt;alta-secret-field&gt;</code> guarantees for a secret typed in a page, how the secret reaches the owner&#39;s server, and what the field cannot protect against.</p><p>A step may need a key, a token or a sign-in code. It is typed in <code>&lt;alta-secret-field&gt;</code>, and only there: no other element of the library makes a password field, and a test of the repository checks it.</p><h2 id="what-the-field-guarantees" tabindex="-1">What the field guarantees <a class="header-anchor" href="#what-the-field-guarantees" aria-label="Permalink to “What the field guarantees”">​</a></h2><table tabindex="0"><thead><tr><th>Guarantee</th><th>How</th></tr></thead><tbody><tr><td>A password field, not remembered</td><td>The element makes the input itself: <code>type=&quot;password&quot;</code>, <code>autocomplete=&quot;off&quot;</code>, no <code>name</code>, ignored by password managers&#39; autofill; never in a <code>&lt;form&gt;</code> with an action</td></tr><tr><td>The page cannot read it</td><td>A closed shadow root; the element has no <code>value</code>; its events say only <code>{ filled, lengthOk }</code></td></tr><tr><td>It goes only to the owner&#39;s server</td><td>The client takes the field, not a string: <code>agree(planId, { secretsFrom: { key: field } })</code>. The value is read and the field cleared in the same tick, then put in the JSON body of that one request</td></tr><tr><td>Same origin, safe transport</td><td>The client refuses to send it to another origin, or over plain HTTP off <code>localhost</code>: error <code>secret-origin</code>, nothing sent</td></tr><tr><td>Never in a URL, a log, a save</td><td>Not in a header, not in the plan request; the flows&#39; states and errors have no place that can hold it</td></tr><tr><td>Cleared</td><td>After it is sent, on cancel, when the element leaves the page, and after 10 minutes untouched</td></tr></tbody></table><p>On the server, the value goes to the program on its standard input, or to the program&#39;s own secret store, never in its arguments. It is never written to the run&#39;s journal, never echoed back to the page.</p><h2 id="using-it" tabindex="-1">Using it <a class="header-anchor" href="#using-it" aria-label="Permalink to “Using it”">​</a></h2><p>The forms of the library compose the field: <code>&lt;alta-values-form&gt;</code> for an executor&#39;s secret argument, <code>&lt;alta-signin&gt;</code> for the <code>secret</code> sign-in and the code of a link sign-in. Their agreement sends the field. On your own markup:</p><div class="language-html" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">html</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#E1E4E8;">&lt;</span><span style="color:#85E89D;">alta-secret-field</span><span style="color:#B392F0;"> label</span><span style="color:#E1E4E8;">=</span><span style="color:#9ECBFF;">&quot;Bot token&quot;</span><span style="color:#E1E4E8;">&gt;&lt;/</span><span style="color:#85E89D;">alta-secret-field</span><span style="color:#E1E4E8;">&gt;</span></span></code></pre></div><div class="language-js" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">js</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#F97583;">const</span><span style="color:#79B8FF;"> field</span><span style="color:#F97583;"> =</span><span style="color:#E1E4E8;"> document.</span><span style="color:#B392F0;">querySelector</span><span style="color:#E1E4E8;">(</span><span style="color:#9ECBFF;">&quot;alta-secret-field&quot;</span><span style="color:#E1E4E8;">);</span></span>
<span class="line"><span style="color:#F97583;">await</span><span style="color:#E1E4E8;"> client.</span><span style="color:#B392F0;">agree</span><span style="color:#E1E4E8;">(plan.planId, { executor: plan.executor, secretsFrom: { telegram_token: field } });</span></span></code></pre></div><h2 id="what-it-cannot-do" tabindex="-1">What it cannot do <a class="header-anchor" href="#what-it-cannot-do" aria-label="Permalink to “What it cannot do”">​</a></h2><ul><li>It does not protect against a hostile script running in the same page. The page is the owner&#39;s own, served by their server under a content policy of <code>script-src &#39;self&#39;</code>.</li><li>A <code>fetch</code> given to <code>createAltaClient</code> (the seam tests use) sees the body. That is why it is an argument, never a global.</li><li>A tool&#39;s own sign-in (its Terminal window, its browser page) stays offered next to the field.</li></ul>`);
	_push(ssrRenderComponent(_component_NextSteps, { items: [
		{
			title: "alta-secret-field",
			text: "Its attributes, states, parts and events.",
			link: "/ui/components/secret-field",
			kind: "reference"
		},
		{
			title: "Sign-ins",
			text: "How a chart asks for an account, and what the page never sees.",
			link: "/charts/concepts/sign-ins",
			kind: "concept"
		},
		{
			title: "Report a vulnerability",
			text: "When a secret shows up where it should not.",
			link: "/contribute/security",
			kind: "guide"
		}
	] }, null, _parent));
	_push(`</div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("ui/secrets.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var secrets_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, secrets_default as default };
