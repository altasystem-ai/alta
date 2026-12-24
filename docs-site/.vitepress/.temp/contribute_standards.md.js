import { createTextVNode, createVNode, resolveComponent, useSSRContext, withCtx } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/contribute/standards.md
var __pageData = JSON.parse("{\"title\":\"Propose a change to a standard\",\"description\":\"Take an idea for a new field, kind or lint rule from an issue to an accepted RFC, with its implementation, examples and docs.\",\"frontmatter\":{\"title\":\"Propose a change to a standard\",\"type\":\"guide\",\"description\":\"Take an idea for a new field, kind or lint rule from an issue to an accepted RFC, with its implementation, examples and docs.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/contribute/standards.md\"}]]},\"headers\":[],\"relativePath\":\"contribute/standards.md\",\"filePath\":\"contribute/standards.md\"}");
var _sfc_main = { name: "contribute/standards.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_Steps = resolveComponent("Steps");
	const _component_Step = resolveComponent("Step");
	const _component_NextSteps = resolveComponent("NextSteps");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="propose-a-change-to-a-standard" tabindex="-1">Propose a change to a standard <a class="header-anchor" href="#propose-a-change-to-a-standard" aria-label="Permalink to “Propose a change to a standard”">​</a></h1><p>By the end of this page, you know how to turn &quot;the format cannot say this&quot; into an accepted change: an issue with a real example, an RFC that people can comment on, and the implementation that lands with it.</p><p>The standards (<code>alta.chart</code>, <code>alta.runtime</code>, the index, ...) are a contract with every author and every program that reads their files, so they change more slowly than code, and in the open.</p><h2 id="when-you-need-an-rfc" tabindex="-1">When you need an RFC <a class="header-anchor" href="#when-you-need-an-rfc" aria-label="Permalink to “When you need an RFC”">​</a></h2><ul><li>a new field, kind, value or rule in a standard;</li><li>a new entry in a closed list: an executor, a check type, a route, an action;</li><li>a new schema string, or a change of what a version means;</li><li>anything that makes a file valid today invalid tomorrow.</li></ul><p>You do not need one for a bug fix that makes the code match its standard page, for a clearer error message, or for the docs: open a <a href="/contribute/pull-request">pull request</a>.</p>`);
	_push(ssrRenderComponent(_component_Steps, null, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) {
				_push(ssrRenderComponent(_component_Step, {
					title: "Open an issue",
					id: "issue"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>Use the <a href="https://github.com/altasystem-ai/alta/issues/new?template=standard-change.yml" target="_blank" rel="noreferrer"${_scopeId}>Standard change form</a>. It asks which standard, what cannot be expressed today, and the change you have in mind. The most useful thing you can give is a real example: the chart or the file you wanted to write, and why the existing fields are not enough.</p>`);
						else return [createVNode("p", null, [
							createTextVNode("Use the "),
							createVNode("a", {
								href: "https://github.com/altasystem-ai/alta/issues/new?template=standard-change.yml",
								target: "_blank",
								rel: "noreferrer"
							}, "Standard change form"),
							createTextVNode(". It asks which standard, what cannot be expressed today, and the change you have in mind. The most useful thing you can give is a real example: the chart or the file you wanted to write, and why the existing fields are not enough.")
						])];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Write the RFC",
					id: "write"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>Once a maintainer agrees it is worth writing up, copy the template to a new file and open a pull request with it. Keep the number <code${_scopeId}>0000</code>: a maintainer gives the RFC its number when it is accepted for comment.</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>cp</span><span style="color:#9ECBFF;"${_scopeId}> rfcs/0000-template.md</span><span style="color:#9ECBFF;"${_scopeId}> rfcs/0000-my-change.md</span></span></code></pre></div></div><p${_scopeId}>The template asks for the problem (with the file you wanted to write), the proposal as it would appear on the standard&#39;s page, each new <code${_scopeId}>alta lint</code> rule with its id, level and fix, compatibility, security and privacy, how the consent step and the docs show it in English and French, and the alternatives you did not choose.</p>`);
						else return [
							createVNode("p", null, [
								createTextVNode("Once a maintainer agrees it is worth writing up, copy the template to a new file and open a pull request with it. Keep the number "),
								createVNode("code", null, "0000"),
								createTextVNode(": a maintainer gives the RFC its number when it is accepted for comment.")
							]),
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
									createVNode("span", { style: { "color": "#B392F0" } }, "cp"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " rfcs/0000-template.md"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " rfcs/0000-my-change.md")
								])])])
							])]),
							createVNode("p", null, [
								createTextVNode("The template asks for the problem (with the file you wanted to write), the proposal as it would appear on the standard's page, each new "),
								createVNode("code", null, "alta lint"),
								createTextVNode(" rule with its id, level and fix, compatibility, security and privacy, how the consent step and the docs show it in English and French, and the alternatives you did not choose.")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Discuss it",
					id: "comment"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>The comment period lasts at least two weeks from the moment a maintainer labels the RFC ready for comment. Change the text as the discussion goes, and say what changed at the bottom. The state is the first line of the RFC&#39;s header: <code${_scopeId}>draft</code>, <code${_scopeId}>comment</code>, <code${_scopeId}>accepted</code>, <code${_scopeId}>implemented</code>, <code${_scopeId}>declined</code> or <code${_scopeId}>withdrawn</code>.</p>`);
						else return [createVNode("p", null, [
							createTextVNode("The comment period lasts at least two weeks from the moment a maintainer labels the RFC ready for comment. Change the text as the discussion goes, and say what changed at the bottom. The state is the first line of the RFC's header: "),
							createVNode("code", null, "draft"),
							createTextVNode(", "),
							createVNode("code", null, "comment"),
							createTextVNode(", "),
							createVNode("code", null, "accepted"),
							createTextVNode(", "),
							createVNode("code", null, "implemented"),
							createTextVNode(", "),
							createVNode("code", null, "declined"),
							createTextVNode(" or "),
							createVNode("code", null, "withdrawn"),
							createTextVNode(".")
						])];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Land it with its implementation",
					id: "implement"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>Before an RFC is merged as accepted, everything a reader of the standard relies on exists:</p><ol${_scopeId}><li${_scopeId}>the standard&#39;s page, updated;</li><li${_scopeId}>the validator, and the rule in the SDK with its fix and its anchor on the <a href="/reference/errors"${_scopeId}>errors page</a>;</li><li${_scopeId}>the JSON schema (<code${_scopeId}>npm run alta -- schemas</code>) and the generated reference (<code${_scopeId}>npm run docs:gen</code>);</li><li${_scopeId}>examples under <code${_scopeId}>examples/</code>, including forms that must be refused where it helps;</li><li${_scopeId}>the versioning rule respected: a new optional field is additive and fits a minor version; anything that can break a reader waits for the next major version of that standard.</li></ol><p${_scopeId}>The implementation can be in the same pull request or in a linked one.</p>`);
						else return [
							createVNode("p", null, "Before an RFC is merged as accepted, everything a reader of the standard relies on exists:"),
							createVNode("ol", null, [
								createVNode("li", null, "the standard's page, updated;"),
								createVNode("li", null, [
									createTextVNode("the validator, and the rule in the SDK with its fix and its anchor on the "),
									createVNode("a", { href: "/reference/errors" }, "errors page"),
									createTextVNode(";")
								]),
								createVNode("li", null, [
									createTextVNode("the JSON schema ("),
									createVNode("code", null, "npm run alta -- schemas"),
									createTextVNode(") and the generated reference ("),
									createVNode("code", null, "npm run docs:gen"),
									createTextVNode(");")
								]),
								createVNode("li", null, [
									createTextVNode("examples under "),
									createVNode("code", null, "examples/"),
									createTextVNode(", including forms that must be refused where it helps;")
								]),
								createVNode("li", null, "the versioning rule respected: a new optional field is additive and fits a minor version; anything that can break a reader waits for the next major version of that standard.")
							]),
							createVNode("p", null, "The implementation can be in the same pull request or in a linked one.")
						];
					}),
					_: 1
				}, _parent, _scopeId));
			} else return [
				createVNode(_component_Step, {
					title: "Open an issue",
					id: "issue"
				}, {
					default: withCtx(() => [createVNode("p", null, [
						createTextVNode("Use the "),
						createVNode("a", {
							href: "https://github.com/altasystem-ai/alta/issues/new?template=standard-change.yml",
							target: "_blank",
							rel: "noreferrer"
						}, "Standard change form"),
						createTextVNode(". It asks which standard, what cannot be expressed today, and the change you have in mind. The most useful thing you can give is a real example: the chart or the file you wanted to write, and why the existing fields are not enough.")
					])]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Write the RFC",
					id: "write"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("Once a maintainer agrees it is worth writing up, copy the template to a new file and open a pull request with it. Keep the number "),
							createVNode("code", null, "0000"),
							createTextVNode(": a maintainer gives the RFC its number when it is accepted for comment.")
						]),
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
								createVNode("span", { style: { "color": "#B392F0" } }, "cp"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " rfcs/0000-template.md"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " rfcs/0000-my-change.md")
							])])])
						])]),
						createVNode("p", null, [
							createTextVNode("The template asks for the problem (with the file you wanted to write), the proposal as it would appear on the standard's page, each new "),
							createVNode("code", null, "alta lint"),
							createTextVNode(" rule with its id, level and fix, compatibility, security and privacy, how the consent step and the docs show it in English and French, and the alternatives you did not choose.")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Discuss it",
					id: "comment"
				}, {
					default: withCtx(() => [createVNode("p", null, [
						createTextVNode("The comment period lasts at least two weeks from the moment a maintainer labels the RFC ready for comment. Change the text as the discussion goes, and say what changed at the bottom. The state is the first line of the RFC's header: "),
						createVNode("code", null, "draft"),
						createTextVNode(", "),
						createVNode("code", null, "comment"),
						createTextVNode(", "),
						createVNode("code", null, "accepted"),
						createTextVNode(", "),
						createVNode("code", null, "implemented"),
						createTextVNode(", "),
						createVNode("code", null, "declined"),
						createTextVNode(" or "),
						createVNode("code", null, "withdrawn"),
						createTextVNode(".")
					])]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Land it with its implementation",
					id: "implement"
				}, {
					default: withCtx(() => [
						createVNode("p", null, "Before an RFC is merged as accepted, everything a reader of the standard relies on exists:"),
						createVNode("ol", null, [
							createVNode("li", null, "the standard's page, updated;"),
							createVNode("li", null, [
								createTextVNode("the validator, and the rule in the SDK with its fix and its anchor on the "),
								createVNode("a", { href: "/reference/errors" }, "errors page"),
								createTextVNode(";")
							]),
							createVNode("li", null, [
								createTextVNode("the JSON schema ("),
								createVNode("code", null, "npm run alta -- schemas"),
								createTextVNode(") and the generated reference ("),
								createVNode("code", null, "npm run docs:gen"),
								createTextVNode(");")
							]),
							createVNode("li", null, [
								createTextVNode("examples under "),
								createVNode("code", null, "examples/"),
								createTextVNode(", including forms that must be refused where it helps;")
							]),
							createVNode("li", null, "the versioning rule respected: a new optional field is additive and fits a minor version; anything that can break a reader waits for the next major version of that standard.")
						]),
						createVNode("p", null, "The implementation can be in the same pull request or in a linked one.")
					]),
					_: 1
				})
			];
		}),
		_: 1
	}, _parent));
	_push(`<h2 id="how-it-is-decided" tabindex="-1">How it is decided <a class="header-anchor" href="#how-it-is-decided" aria-label="Permalink to “How it is decided”">​</a></h2><p>The maintainers of the standard decide by lazy consensus: if nobody objects after the comment period, it goes ahead; an objection must say what would make it go away. For now, the project&#39;s owner breaks ties and writes down why (see <a href="/contribute/governance">How decisions are made</a>). A declined RFC is merged too, with its reason, so the idea is not lost.</p><p>Closed lists grow only this way, in reviewed code. A downloaded file never adds an executor, a check type, a route or an action.</p><p>The process in full, and the list of every RFC with its state: <a href="https://github.com/altasystem-ai/alta/blob/main/rfcs/README.md" target="_blank" rel="noreferrer">rfcs/README.md</a>. An example of an RFC in comment: <a href="https://github.com/altasystem-ai/alta/blob/main/rfcs/0001-locality-and-external-services.md" target="_blank" rel="noreferrer">locality and external services</a>.</p>`);
	_push(ssrRenderComponent(_component_NextSteps, { items: [
		{
			title: "Which file for what",
			text: "Each standard, its file and the command that creates it.",
			link: "/reference/standards/",
			kind: "reference"
		},
		{
			title: "How decisions are made",
			text: "Lazy consensus and who breaks ties.",
			link: "/contribute/governance",
			kind: "concept"
		},
		{
			title: "Open a first pull request",
			text: "The checks the implementation must pass.",
			link: "/contribute/pull-request",
			kind: "guide"
		}
	] }, null, _parent));
	_push(`</div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("contribute/standards.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var standards_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, standards_default as default };
