import { createTextVNode, createVNode, resolveComponent, useSSRContext, withCtx } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/contribute/security.md
var __pageData = JSON.parse("{\"title\":\"Report a vulnerability\",\"description\":\"Report a security problem in Alta OS privately, know what happens next, and see what the security model protects and what it does not.\",\"frontmatter\":{\"title\":\"Report a vulnerability\",\"type\":\"guide\",\"description\":\"Report a security problem in Alta OS privately, know what happens next, and see what the security model protects and what it does not.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/contribute/security.md\"}]]},\"headers\":[],\"relativePath\":\"contribute/security.md\",\"filePath\":\"contribute/security.md\"}");
var _sfc_main = { name: "contribute/security.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_Steps = resolveComponent("Steps");
	const _component_Step = resolveComponent("Step");
	const _component_NextSteps = resolveComponent("NextSteps");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="report-a-vulnerability" tabindex="-1">Report a vulnerability <a class="header-anchor" href="#report-a-vulnerability" aria-label="Permalink to “Report a vulnerability”">​</a></h1><p>By the end of this page, your report is with the maintainers, written so that one of them can reproduce it without a real account, and you know what to expect after. A security problem is reported privately, never in a public issue, pull request or discussion.</p><p>Below the steps, a short tour of the security model tells you what counts as a vulnerability here.</p>`);
	_push(ssrRenderComponent(_component_Steps, null, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) {
				_push(ssrRenderComponent(_component_Step, {
					title: "Open a private report",
					id: "report"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>On GitHub, open the repository&#39;s <strong${_scopeId}>Security</strong> tab and choose <strong${_scopeId}>Report a vulnerability</strong>. Only the maintainers see it. Write in English or French. The e-mail address for a report without a GitHub account is in <a href="https://github.com/altasystem-ai/alta/blob/main/SECURITY.md" target="_blank" rel="noreferrer"${_scopeId}>SECURITY.md</a>.</p>`);
						else return [createVNode("p", null, [
							createTextVNode("On GitHub, open the repository's "),
							createVNode("strong", null, "Security"),
							createTextVNode(" tab and choose "),
							createVNode("strong", null, "Report a vulnerability"),
							createTextVNode(". Only the maintainers see it. Write in English or French. The e-mail address for a report without a GitHub account is in "),
							createVNode("a", {
								href: "https://github.com/altasystem-ai/alta/blob/main/SECURITY.md",
								target: "_blank",
								rel: "noreferrer"
							}, "SECURITY.md"),
							createTextVNode(".")
						])];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Say what an attacker can do",
					id: "content"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>Include:</p><ul${_scopeId}><li${_scopeId}>what an attacker can do, and what they need first: a malicious chart, a local web page, a pull request, access to the machine;</li><li${_scopeId}>the version or commit, the operating system, and whether the server ran on the owner&#39;s machine or hosted;</li><li${_scopeId}>the steps to reproduce, ideally against the fake programs the repository&#39;s tests use rather than a real account;</li><li${_scopeId}>what you expected the code to refuse.</li></ul><p${_scopeId}>Never send a real secret (a token, a password, a key), yours or anyone&#39;s. If a secret leaks, say where it appears, not its value.</p>`);
						else return [
							createVNode("p", null, "Include:"),
							createVNode("ul", null, [
								createVNode("li", null, "what an attacker can do, and what they need first: a malicious chart, a local web page, a pull request, access to the machine;"),
								createVNode("li", null, "the version or commit, the operating system, and whether the server ran on the owner's machine or hosted;"),
								createVNode("li", null, "the steps to reproduce, ideally against the fake programs the repository's tests use rather than a real account;"),
								createVNode("li", null, "what you expected the code to refuse.")
							]),
							createVNode("p", null, "Never send a real secret (a token, a password, a key), yours or anyone's. If a secret leaks, say where it appears, not its value.")
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "What happens next",
					id: "next"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>The project is small; these are targets, not promises.</p><table tabindex="0"${_scopeId}><thead${_scopeId}><tr${_scopeId}><th${_scopeId}>Step</th><th${_scopeId}>Target</th></tr></thead><tbody${_scopeId}><tr${_scopeId}><td${_scopeId}>We acknowledge the report</td><td${_scopeId}>3 working days</td></tr><tr${_scopeId}><td${_scopeId}>First assessment: confirmed, or why not</td><td${_scopeId}>10 working days</td></tr><tr${_scopeId}><td${_scopeId}>Fix or mitigation of a confirmed high or critical issue</td><td${_scopeId}>30 days</td></tr><tr${_scopeId}><td${_scopeId}>Public advisory</td><td${_scopeId}>when a fix is out, or after 90 days, agreed with you</td></tr></tbody></table><p${_scopeId}>You are credited in the advisory unless you prefer not to be named. There is no paid bounty.</p>`);
						else return [
							createVNode("p", null, "The project is small; these are targets, not promises."),
							createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [createVNode("th", null, "Step"), createVNode("th", null, "Target")])]), createVNode("tbody", null, [
								createVNode("tr", null, [createVNode("td", null, "We acknowledge the report"), createVNode("td", null, "3 working days")]),
								createVNode("tr", null, [createVNode("td", null, "First assessment: confirmed, or why not"), createVNode("td", null, "10 working days")]),
								createVNode("tr", null, [createVNode("td", null, "Fix or mitigation of a confirmed high or critical issue"), createVNode("td", null, "30 days")]),
								createVNode("tr", null, [createVNode("td", null, "Public advisory"), createVNode("td", null, "when a fix is out, or after 90 days, agreed with you")])
							])]),
							createVNode("p", null, "You are credited in the advisory unless you prefer not to be named. There is no paid bounty.")
						];
					}),
					_: 1
				}, _parent, _scopeId));
			} else return [
				createVNode(_component_Step, {
					title: "Open a private report",
					id: "report"
				}, {
					default: withCtx(() => [createVNode("p", null, [
						createTextVNode("On GitHub, open the repository's "),
						createVNode("strong", null, "Security"),
						createTextVNode(" tab and choose "),
						createVNode("strong", null, "Report a vulnerability"),
						createTextVNode(". Only the maintainers see it. Write in English or French. The e-mail address for a report without a GitHub account is in "),
						createVNode("a", {
							href: "https://github.com/altasystem-ai/alta/blob/main/SECURITY.md",
							target: "_blank",
							rel: "noreferrer"
						}, "SECURITY.md"),
						createTextVNode(".")
					])]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Say what an attacker can do",
					id: "content"
				}, {
					default: withCtx(() => [
						createVNode("p", null, "Include:"),
						createVNode("ul", null, [
							createVNode("li", null, "what an attacker can do, and what they need first: a malicious chart, a local web page, a pull request, access to the machine;"),
							createVNode("li", null, "the version or commit, the operating system, and whether the server ran on the owner's machine or hosted;"),
							createVNode("li", null, "the steps to reproduce, ideally against the fake programs the repository's tests use rather than a real account;"),
							createVNode("li", null, "what you expected the code to refuse.")
						]),
						createVNode("p", null, "Never send a real secret (a token, a password, a key), yours or anyone's. If a secret leaks, say where it appears, not its value.")
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "What happens next",
					id: "next"
				}, {
					default: withCtx(() => [
						createVNode("p", null, "The project is small; these are targets, not promises."),
						createVNode("table", { tabindex: "0" }, [createVNode("thead", null, [createVNode("tr", null, [createVNode("th", null, "Step"), createVNode("th", null, "Target")])]), createVNode("tbody", null, [
							createVNode("tr", null, [createVNode("td", null, "We acknowledge the report"), createVNode("td", null, "3 working days")]),
							createVNode("tr", null, [createVNode("td", null, "First assessment: confirmed, or why not"), createVNode("td", null, "10 working days")]),
							createVNode("tr", null, [createVNode("td", null, "Fix or mitigation of a confirmed high or critical issue"), createVNode("td", null, "30 days")]),
							createVNode("tr", null, [createVNode("td", null, "Public advisory"), createVNode("td", null, "when a fix is out, or after 90 days, agreed with you")])
						])]),
						createVNode("p", null, "You are credited in the advisory unless you prefer not to be named. There is no paid bounty.")
					]),
					_: 1
				})
			];
		}),
		_: 1
	}, _parent));
	_push(`<h2 id="what-is-in-scope" tabindex="-1">What is in scope <a class="header-anchor" href="#what-is-in-scope" aria-label="Permalink to “What is in scope”">​</a></h2><p>The local server (its token, Host and Origin checks, routes, the files it keeps and secrets handling), the executors and the run engine, chart admission (the validator, the consent step, widenings, repairs and grants), the <code>alta</code> CLI and the author MCP server, the engine installer and hooks, the desktop app, and the repository&#39;s CI workflows.</p><p>Out of scope here: OpenClaw itself, the model providers and other services a chart talks to, and third-party charts in the store or in another charts repository. For those, use the chart&#39;s report link: see <a href="/marketplace/report">Report a chart</a>. A malicious chart is still worth telling the maintainers about, because the validator may need a new rule.</p><h2 id="the-security-model-in-short" tabindex="-1">The security model, in short <a class="header-anchor" href="#the-security-model-in-short" aria-label="Permalink to “The security model, in short”">​</a></h2><p>A chart travels a fixed path, and each step is a boundary:</p><ol><li><strong>The chart file is untrusted data.</strong> It is read, never run: no templates, no scripts, no expressions.</li><li><strong>The validator</strong> refuses anything outside the closed lists (executors, check types, routes, actions, capabilities, tools). A community chart also meets floors: no exec allow-list, no dangerous tool, no <code>verified</code> flag, a source pinned to a full commit and a digest. The same code runs in <code>alta lint</code>, on the machine and in a charts repository.</li><li><strong>Consent.</strong> Before anything runs, the owner sees what the chart asks: capabilities, each agent&#39;s permissions, sign-ins, repairs, and the online services with what leaves the machine. A new version that asks for more asks again.</li><li><strong>Executors</strong> are a closed list written in code: a plan card, the owner&#39;s agreement, a fixed argument list, and a capability the owner starts the server with. All capabilities are off by default.</li><li><strong>The runtime</strong> that runs the agent, such as OpenClaw, enforces its own sandbox and tool policy.</li></ol><p>The local server listens on 127.0.0.1 only, checks a random token on every call, the exact Host and Origin, and never writes a secret to a log, a URL, an app&#39;s file or the run journal.</p><p>What the model does not cover, said plainly: the text of a chart steers an agent, and no validator can prove what it will make the agent do; a chart&#39;s locality is declared and checked against what it names, not enforced on the network; OpenClaw&#39;s own enforcement, a compromised machine and what a model provider sees by design are outside it. The model in full: <a href="https://github.com/altasystem-ai/alta/blob/main/docs/oss/SECURITY-MODEL.md" target="_blank" rel="noreferrer">SECURITY-MODEL.md</a>, and the threats one by one: <a href="https://github.com/altasystem-ai/alta/blob/main/docs/oss/THREAT-MODEL.md" target="_blank" rel="noreferrer">THREAT-MODEL.md</a>.</p>`);
	_push(ssrRenderComponent(_component_NextSteps, { items: [
		{
			title: "Trust",
			text: "A chart is data: what it can name, and what the owner sees first.",
			link: "/charts/concepts/trust",
			kind: "concept"
		},
		{
			title: "Locality and online services",
			text: "What a chart says it needs online, and what is checked.",
			link: "/charts/concepts/locality",
			kind: "concept"
		},
		{
			title: "Report a chart",
			text: "A chart of the store that is wrong or harmful.",
			link: "/marketplace/report",
			kind: "guide"
		}
	] }, null, _parent));
	_push(`</div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("contribute/security.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var security_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, security_default as default };
