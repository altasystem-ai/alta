import { createTextVNode, createVNode, resolveComponent, useSSRContext, withCtx } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/charts/guides/skill.md
var __pageData = JSON.parse("{\"title\":\"Package a skill\",\"description\":\"Ship a skill with an agent: write its SKILL.md in the chart, give it to the agent that uses it, check it, then change it in a new version.\",\"frontmatter\":{\"title\":\"Package a skill\",\"type\":\"guide\",\"description\":\"Ship a skill with an agent: write its SKILL.md in the chart, give it to the agent that uses it, check it, then change it in a new version.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/charts/guides/skill.md\"}]]},\"headers\":[],\"relativePath\":\"charts/guides/skill.md\",\"filePath\":\"charts/guides/skill.md\"}");
var _sfc_main = { name: "charts/guides/skill.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_Prereqs = resolveComponent("Prereqs");
	const _component_Steps = resolveComponent("Steps");
	const _component_Step = resolveComponent("Step");
	const _component_ErrorRef = resolveComponent("ErrorRef");
	const _component_NextSteps = resolveComponent("NextSteps");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="package-a-skill" tabindex="-1">Package a skill <a class="header-anchor" href="#package-a-skill" aria-label="Permalink to “Package a skill”">​</a></h1><p>By the end of this page, an agent chart carries a skill of its own, <code>alta lint</code> passes it, and you know how a new version of the skill reaches the agent. A skill is know-how in text: a <code>SKILL.md</code> the agent opens when a task calls for it.</p>`);
	_push(ssrRenderComponent(_component_Prereqs, { time: "10 minutes" }, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<ul${_scopeId}><li${_scopeId}>The <a href="/start/quickstart"${_scopeId}>Quickstart</a>: <code${_scopeId}>alta chart new</code>, <code${_scopeId}>alta lint</code> and <code${_scopeId}>alta template</code>.</li></ul>`);
			else return [createVNode("ul", null, [createVNode("li", null, [
				createTextVNode("The "),
				createVNode("a", { href: "/start/quickstart" }, "Quickstart"),
				createTextVNode(": "),
				createVNode("code", null, "alta chart new"),
				createTextVNode(", "),
				createVNode("code", null, "alta lint"),
				createTextVNode(" and "),
				createVNode("code", null, "alta template"),
				createTextVNode(".")
			])])];
		}),
		_: 1
	}, _parent));
	_push(ssrRenderComponent(_component_Steps, null, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) {
				_push(ssrRenderComponent(_component_Step, {
					title: "Create the agent",
					id: "new"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<div class="alta-code is-terminal" data-lines="2"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> chart</span><span style="color:#9ECBFF;"${_scopeId}> new</span><span style="color:#9ECBFF;"${_scopeId}> note-writer</span><span style="color:#79B8FF;"${_scopeId}> --kind</span><span style="color:#9ECBFF;"${_scopeId}> agent</span></span>
<span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>mkdir</span><span style="color:#79B8FF;"${_scopeId}> -p</span><span style="color:#9ECBFF;"${_scopeId}> note-writer/skills/meeting-notes</span></span></code></pre></div></div><p${_scopeId}>A skill the chart ships is one folder, <code${_scopeId}>skills/&lt;slug&gt;/</code>, with a <code${_scopeId}>SKILL.md</code> in it. The slug is the name the chart uses for it.</p>`);
						else return [createVNode("div", {
							class: "alta-code is-terminal",
							"data-lines": "2"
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
							}, [createVNode("code", null, [
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#B392F0" } }, "alta"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " chart"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " new"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " note-writer"),
									createVNode("span", { style: { "color": "#79B8FF" } }, " --kind"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " agent")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#B392F0" } }, "mkdir"),
									createVNode("span", { style: { "color": "#79B8FF" } }, " -p"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " note-writer/skills/meeting-notes")
								])
							])])
						])]), createVNode("p", null, [
							createTextVNode("A skill the chart ships is one folder, "),
							createVNode("code", null, "skills/<slug>/"),
							createTextVNode(", with a "),
							createVNode("code", null, "SKILL.md"),
							createTextVNode(" in it. The slug is the name the chart uses for it.")
						])];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Write the skill",
					id: "write"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) {
							_push(`<p${_scopeId}>Create <code${_scopeId}>note-writer/skills/meeting-notes/SKILL.md</code>:</p><div class="alta-code is-file fold-m" data-lines="13"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>skills/meeting-notes/SKILL.md</span></div><div class="language-md" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>md</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>---</span></span>
<span class="line"${_scopeId}><span style="color:#85E89D;"${_scopeId}>name</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>meeting-notes</span></span>
<span class="line"${_scopeId}><span style="color:#85E89D;"${_scopeId}>description</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Turn the raw notes of a meeting into a short report: decisions, tasks with an owner, open questions. Use when the user pastes notes or asks for a meeting report.&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>---</span></span>
<span class="line"${_scopeId}></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;font-weight:bold;"${_scopeId}># Meeting notes</span></span>
<span class="line"${_scopeId}></span>
<span class="line"${_scopeId}><span style="color:#FFAB70;"${_scopeId}>1.</span><span style="color:#E1E4E8;"${_scopeId}> Read the notes to the end before writing.</span></span>
<span class="line"${_scopeId}><span style="color:#FFAB70;"${_scopeId}>2.</span><span style="color:#E1E4E8;"${_scopeId}> List the decisions, one line each.</span></span>
<span class="line"${_scopeId}><span style="color:#FFAB70;"${_scopeId}>3.</span><span style="color:#E1E4E8;"${_scopeId}> List the tasks: who, what, for when. Write &quot;no owner&quot; when the notes name nobody.</span></span>
<span class="line"${_scopeId}><span style="color:#FFAB70;"${_scopeId}>4.</span><span style="color:#E1E4E8;"${_scopeId}> End with the questions left open.</span></span>
<span class="line"${_scopeId}></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>Never add a decision or a date the notes do not hold.</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"${_scopeId}><span class="en"${_scopeId}>Show all 13 lines</span><span class="fr"${_scopeId}>Afficher les 13 lignes</span></button></div><p class="example-source"${_scopeId}><a href="https://github.com/altasystem-ai/alta/blob/main/examples/recipes/skill/meeting-notes/SKILL.md"${_scopeId}>examples/recipes/skill/meeting-notes/SKILL.md</a></p><ul${_scopeId}><li${_scopeId}><strong${_scopeId}><code${_scopeId}>name</code></strong> is the slug.</li><li${_scopeId}><strong${_scopeId}><code${_scopeId}>description</code></strong> is what the agent reads to choose the skill: say what it does, then when to use it.</li><li${_scopeId}><strong${_scopeId}>The body</strong> is read only once the skill is chosen. Write steps, and what must never be done.</li></ul><p${_scopeId}>A skill is copied as it is. The marks an agent&#39;s own files may hold, such as <code${_scopeId}>{{owner_display}}</code>, are not replaced in it: <code${_scopeId}>alta lint</code> warns about one (`);
							_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.render-skill" }, null, _parent, _scopeId));
							_push(`).</p>`);
						} else return [
							createVNode("p", null, [
								createTextVNode("Create "),
								createVNode("code", null, "note-writer/skills/meeting-notes/SKILL.md"),
								createTextVNode(":")
							]),
							createVNode("div", {
								class: "alta-code is-file fold-m",
								"data-lines": "13"
							}, [
								createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "skills/meeting-notes/SKILL.md")]),
								createVNode("div", {
									class: "language-md",
									dir: "ltr"
								}, [
									createVNode("button", {
										title: "Copy code",
										"data-copied": "Copied",
										class: "copy"
									}),
									createVNode("span", { class: "lang" }, "md"),
									createVNode("pre", {
										class: "shiki github-dark",
										style: {
											"background-color": "#24292e",
											"color": "#e1e4e8"
										},
										tabindex: "0",
										dir: "ltr"
									}, [createVNode("code", null, [
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "---")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#85E89D" } }, "name"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "meeting-notes")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [
											createVNode("span", { style: { "color": "#85E89D" } }, "description"),
											createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
											createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Turn the raw notes of a meeting into a short report: decisions, tasks with an owner, open questions. Use when the user pastes notes or asks for a meeting report.\"")
										]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "---")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: {
											"color": "#79B8FF",
											"font-weight": "bold"
										} }, "# Meeting notes")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#FFAB70" } }, "1."), createVNode("span", { style: { "color": "#E1E4E8" } }, " Read the notes to the end before writing.")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#FFAB70" } }, "2."), createVNode("span", { style: { "color": "#E1E4E8" } }, " List the decisions, one line each.")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#FFAB70" } }, "3."), createVNode("span", { style: { "color": "#E1E4E8" } }, " List the tasks: who, what, for when. Write \"no owner\" when the notes name nobody.")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#FFAB70" } }, "4."), createVNode("span", { style: { "color": "#E1E4E8" } }, " End with the questions left open.")]),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }),
										createTextVNode("\n"),
										createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "Never add a decision or a date the notes do not hold.")])
									])])
								]),
								createVNode("button", {
									class: "alta-code-unfold",
									type: "button",
									"aria-expanded": "false",
									onclick: "this.parentElement.classList.remove('fold-d','fold-m');this.setAttribute('aria-expanded','true')"
								}, [createVNode("span", { class: "en" }, "Show all 13 lines"), createVNode("span", { class: "fr" }, "Afficher les 13 lignes")])
							]),
							createVNode("p", { class: "example-source" }, [createVNode("a", { href: "https://github.com/altasystem-ai/alta/blob/main/examples/recipes/skill/meeting-notes/SKILL.md" }, "examples/recipes/skill/meeting-notes/SKILL.md")]),
							createVNode("ul", null, [
								createVNode("li", null, [createVNode("strong", null, [createVNode("code", null, "name")]), createTextVNode(" is the slug.")]),
								createVNode("li", null, [createVNode("strong", null, [createVNode("code", null, "description")]), createTextVNode(" is what the agent reads to choose the skill: say what it does, then when to use it.")]),
								createVNode("li", null, [createVNode("strong", null, "The body"), createTextVNode(" is read only once the skill is chosen. Write steps, and what must never be done.")])
							]),
							createVNode("p", null, [
								createTextVNode("A skill is copied as it is. The marks an agent's own files may hold, such as "),
								createVNode("code", null, "{{owner_display}}"),
								createTextVNode(", are not replaced in it: "),
								createVNode("code", null, "alta lint"),
								createTextVNode(" warns about one ("),
								createVNode(_component_ErrorRef, { id: "chart.render-skill" }),
								createTextVNode(").")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Declare it",
					id: "declare"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>Add <code${_scopeId}>skills</code> to <code${_scopeId}>chart.json</code>:</p><div class="alta-code is-file" data-lines="7"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>chart.json: skills</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>[</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;slug&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;meeting-notes&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;path&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;skills/meeting-notes&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;title&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Meeting notes&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Comptes rendus de réunion&quot;</span><span style="color:#E1E4E8;"${_scopeId}> }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>]</span></span></code></pre></div></div><p${_scopeId}><code${_scopeId}>title</code> is the name a person reads, in English and French. Then check the chart:</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> lint</span><span style="color:#9ECBFF;"${_scopeId}> note-writer</span></span></code></pre></div></div><div class="alta-code is-output" data-lines="10"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>FAIL note-writer (chart)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])</span></span>
<span class="line"${_scopeId}><span${_scopeId}>     error: skills[0]: A skill the chart ships (skills[] { slug, path }) is given to no agent: no agent lists it in its skills and no part workflow.install installs it, so nothing puts it on the runtime and the release would never be as wanted. [chart.skill-unlisted]</span></span>
<span class="line"${_scopeId}><span${_scopeId}>       detail: skills[0]: meeting-notes is given to no agent: list it in the skills of the agent that uses it (agents[].skills), such as &quot;skills&quot;: [&quot;meeting-notes&quot;] in note-writer (chart.skill-unlisted)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>       fix: List the skill in the skills of the agent that uses it: &quot;agents&quot;: [{ &quot;id&quot;: &quot;writer&quot;, &quot;skills&quot;: [&quot;tone&quot;], … }], or remove it from skills.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>       docs: https://docs.altasystem.ai/reference/errors#chart-skill-unlisted</span></span>
<span class="line"${_scopeId}><span${_scopeId}>     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]</span></span>
<span class="line"${_scopeId}><span${_scopeId}>       fix: Replace them with the commit git prints and the digest alta package prints.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder</span></span>
<span class="line"${_scopeId}><span${_scopeId}>1 checked, 1 error, 1 warning</span></span></code></pre></div></div><p${_scopeId}>The error is expected: the chart ships a skill, and no agent gets it.</p>`);
						else return [
							createVNode("p", null, [
								createTextVNode("Add "),
								createVNode("code", null, "skills"),
								createTextVNode(" to "),
								createVNode("code", null, "chart.json"),
								createTextVNode(":")
							]),
							createVNode("div", {
								class: "alta-code is-file",
								"data-lines": "7"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json: skills")]), createVNode("div", {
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
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "[")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"slug\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"meeting-notes\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"path\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"skills/meeting-notes\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "    \"title\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"en\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Meeting notes\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"fr\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Comptes rendus de réunion\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " }")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  }")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "]")])
								])])
							])]),
							createVNode("p", null, [createVNode("code", null, "title"), createTextVNode(" is the name a person reads, in English and French. Then check the chart:")]),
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, " lint"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " note-writer")
								])])])
							])]),
							createVNode("div", {
								class: "alta-code is-output",
								"data-lines": "10"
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
									createVNode("span", { class: "line" }, [createVNode("span", null, "FAIL note-writer (chart)")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "     error: skills[0]: A skill the chart ships (skills[] { slug, path }) is given to no agent: no agent lists it in its skills and no part workflow.install installs it, so nothing puts it on the runtime and the release would never be as wanted. [chart.skill-unlisted]")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "       detail: skills[0]: meeting-notes is given to no agent: list it in the skills of the agent that uses it (agents[].skills), such as \"skills\": [\"meeting-notes\"] in note-writer (chart.skill-unlisted)")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "       fix: List the skill in the skills of the agent that uses it: \"agents\": [{ \"id\": \"writer\", \"skills\": [\"tone\"], … }], or remove it from skills.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "       docs: https://docs.altasystem.ai/reference/errors#chart-skill-unlisted")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "       fix: Replace them with the commit git prints and the digest alta package prints.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "1 checked, 1 error, 1 warning")])
								])])
							])]),
							createVNode("p", null, "The error is expected: the chart ships a skill, and no agent gets it.")
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Give it to the agent",
					id: "give"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>In the agent&#39;s entry, list the slug:</p><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>{</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;id&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;note-writer&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;name&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;en&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Note Writer&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;fr&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;Note Writer&quot;</span><span style="color:#E1E4E8;"${_scopeId}> },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;files&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span><span style="color:#9ECBFF;"${_scopeId}>&quot;SOUL.md&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#9ECBFF;"${_scopeId}>&quot;AGENTS.md&quot;</span><span style="color:#E1E4E8;"${_scopeId}>],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;model&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;need:mind&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;permissions&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>    &quot;tools&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: {</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;allow&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span><span style="color:#9ECBFF;"${_scopeId}>&quot;fs.read&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#9ECBFF;"${_scopeId}>&quot;channel.send&quot;</span><span style="color:#E1E4E8;"${_scopeId}>],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>      &quot;deny&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>        &quot;fs.write&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>        &quot;fs.edit&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>        &quot;shell.run&quot;</span><span style="color:#E1E4E8;"${_scopeId}>,</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>        &quot;web.browse&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>      ]</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>    }</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>  },</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;skills&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span><span style="color:#9ECBFF;"${_scopeId}>&quot;meeting-notes&quot;</span><span style="color:#E1E4E8;"${_scopeId}>]</span></span>
<span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>}</span></span></code></pre></div><p${_scopeId}>Run <code${_scopeId}>alta lint note-writer</code> again:</p><div class="alta-code is-output" data-lines="6"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Output</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>ok   note-writer (chart)</span></span>
<span class="line"${_scopeId}><span${_scopeId}>     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])</span></span>
<span class="line"${_scopeId}><span${_scopeId}>     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]</span></span>
<span class="line"${_scopeId}><span${_scopeId}>       fix: Replace them with the commit git prints and the digest alta package prints.</span></span>
<span class="line"${_scopeId}><span${_scopeId}>       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder</span></span>
<span class="line"${_scopeId}><span${_scopeId}>1 checked, 0 errors, 1 warning</span></span></code></pre></div></div><p${_scopeId}>In a team, each agent lists its own: a skill goes only to the agents that name it. No part is needed for it: the part <code${_scopeId}>agent.create</code> that creates the agent copies its skills into its workspace, and is done only when the agent has each one.</p>`);
						else return [
							createVNode("p", null, "In the agent's entry, list the slug:"),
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
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"id\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"note-writer\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"name\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"en\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Note Writer\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"fr\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Note Writer\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"files\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"SOUL.md\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"AGENTS.md\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "],")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"model\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"need:mind\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"permissions\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"tools\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "      \"allow\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"fs.read\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"channel.send\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "],")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "      \"deny\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "        \"fs.write\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ",")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "        \"fs.edit\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ",")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "        \"shell.run\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ",")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "        \"web.browse\"")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      ]")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    }")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  },")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"skills\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"meeting-notes\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "]")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "}")])
								])])
							]),
							createVNode("p", null, [
								createTextVNode("Run "),
								createVNode("code", null, "alta lint note-writer"),
								createTextVNode(" again:")
							]),
							createVNode("div", {
								class: "alta-code is-output",
								"data-lines": "6"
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
									createVNode("span", { class: "line" }, [createVNode("span", null, "ok   note-writer (chart)")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "       fix: Replace them with the commit git prints and the digest alta package prints.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "1 checked, 0 errors, 1 warning")])
								])])
							])]),
							createVNode("p", null, [
								createTextVNode("In a team, each agent lists its own: a skill goes only to the agents that name it. No part is needed for it: the part "),
								createVNode("code", null, "agent.create"),
								createTextVNode(" that creates the agent copies its skills into its workspace, and is done only when the agent has each one.")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Install it",
					id: "install"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>On a machine that runs Alta OS:</p><div class="alta-code is-terminal" data-lines="2"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> install</span><span style="color:#9ECBFF;"${_scopeId}> ./note-writer</span><span style="color:#79B8FF;"${_scopeId}> --yes</span></span>
<span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> status</span><span style="color:#9ECBFF;"${_scopeId}> note-writer</span></span></code></pre></div></div><p${_scopeId}><code${_scopeId}>alta status</code> has a line of kind <code${_scopeId}>skill</code>, <code${_scopeId}>Meeting notes</code>, next to the agent&#39;s. <code${_scopeId}>As wanted</code> says that the agent has it.</p>`);
						else return [
							createVNode("p", null, "On a machine that runs Alta OS:"),
							createVNode("div", {
								class: "alta-code is-terminal",
								"data-lines": "2"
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
								}, [createVNode("code", null, [
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#B392F0" } }, "alta"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " install"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " ./note-writer"),
										createVNode("span", { style: { "color": "#79B8FF" } }, " --yes")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#B392F0" } }, "alta"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " status"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " note-writer")
									])
								])])
							])]),
							createVNode("p", null, [
								createVNode("code", null, "alta status"),
								createTextVNode(" has a line of kind "),
								createVNode("code", null, "skill"),
								createTextVNode(", "),
								createVNode("code", null, "Meeting notes"),
								createTextVNode(", next to the agent's. "),
								createVNode("code", null, "As wanted"),
								createTextVNode(" says that the agent has it.")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Change it",
					id: "change"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>Edit <code${_scopeId}>SKILL.md</code>, raise <code${_scopeId}>version</code> in <code${_scopeId}>chart.json</code>, then:</p><div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> upgrade</span><span style="color:#9ECBFF;"${_scopeId}> ./note-writer</span><span style="color:#79B8FF;"${_scopeId}> --yes</span></span></code></pre></div></div><p${_scopeId}>The agent is written again with the new text. <code${_scopeId}>alta rollback note-writer --yes</code> goes back to the version before.</p>`);
						else return [
							createVNode("p", null, [
								createTextVNode("Edit "),
								createVNode("code", null, "SKILL.md"),
								createTextVNode(", raise "),
								createVNode("code", null, "version"),
								createTextVNode(" in "),
								createVNode("code", null, "chart.json"),
								createTextVNode(", then:")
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
									createVNode("span", { style: { "color": "#B392F0" } }, "alta"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " upgrade"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " ./note-writer"),
									createVNode("span", { style: { "color": "#79B8FF" } }, " --yes")
								])])])
							])]),
							createVNode("p", null, [
								createTextVNode("The agent is written again with the new text. "),
								createVNode("code", null, "alta rollback note-writer --yes"),
								createTextVNode(" goes back to the version before.")
							])
						];
					}),
					_: 1
				}, _parent, _scopeId));
			} else return [
				createVNode(_component_Step, {
					title: "Create the agent",
					id: "new"
				}, {
					default: withCtx(() => [createVNode("div", {
						class: "alta-code is-terminal",
						"data-lines": "2"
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
						}, [createVNode("code", null, [
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#B392F0" } }, "alta"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " chart"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " new"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " note-writer"),
								createVNode("span", { style: { "color": "#79B8FF" } }, " --kind"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " agent")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#B392F0" } }, "mkdir"),
								createVNode("span", { style: { "color": "#79B8FF" } }, " -p"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " note-writer/skills/meeting-notes")
							])
						])])
					])]), createVNode("p", null, [
						createTextVNode("A skill the chart ships is one folder, "),
						createVNode("code", null, "skills/<slug>/"),
						createTextVNode(", with a "),
						createVNode("code", null, "SKILL.md"),
						createTextVNode(" in it. The slug is the name the chart uses for it.")
					])]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Write the skill",
					id: "write"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("Create "),
							createVNode("code", null, "note-writer/skills/meeting-notes/SKILL.md"),
							createTextVNode(":")
						]),
						createVNode("div", {
							class: "alta-code is-file fold-m",
							"data-lines": "13"
						}, [
							createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "skills/meeting-notes/SKILL.md")]),
							createVNode("div", {
								class: "language-md",
								dir: "ltr"
							}, [
								createVNode("button", {
									title: "Copy code",
									"data-copied": "Copied",
									class: "copy"
								}),
								createVNode("span", { class: "lang" }, "md"),
								createVNode("pre", {
									class: "shiki github-dark",
									style: {
										"background-color": "#24292e",
										"color": "#e1e4e8"
									},
									tabindex: "0",
									dir: "ltr"
								}, [createVNode("code", null, [
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "---")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#85E89D" } }, "name"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "meeting-notes")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#85E89D" } }, "description"),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Turn the raw notes of a meeting into a short report: decisions, tasks with an owner, open questions. Use when the user pastes notes or asks for a meeting report.\"")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "---")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: {
										"color": "#79B8FF",
										"font-weight": "bold"
									} }, "# Meeting notes")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#FFAB70" } }, "1."), createVNode("span", { style: { "color": "#E1E4E8" } }, " Read the notes to the end before writing.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#FFAB70" } }, "2."), createVNode("span", { style: { "color": "#E1E4E8" } }, " List the decisions, one line each.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#FFAB70" } }, "3."), createVNode("span", { style: { "color": "#E1E4E8" } }, " List the tasks: who, what, for when. Write \"no owner\" when the notes name nobody.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#FFAB70" } }, "4."), createVNode("span", { style: { "color": "#E1E4E8" } }, " End with the questions left open.")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "Never add a decision or a date the notes do not hold.")])
								])])
							]),
							createVNode("button", {
								class: "alta-code-unfold",
								type: "button",
								"aria-expanded": "false",
								onclick: "this.parentElement.classList.remove('fold-d','fold-m');this.setAttribute('aria-expanded','true')"
							}, [createVNode("span", { class: "en" }, "Show all 13 lines"), createVNode("span", { class: "fr" }, "Afficher les 13 lignes")])
						]),
						createVNode("p", { class: "example-source" }, [createVNode("a", { href: "https://github.com/altasystem-ai/alta/blob/main/examples/recipes/skill/meeting-notes/SKILL.md" }, "examples/recipes/skill/meeting-notes/SKILL.md")]),
						createVNode("ul", null, [
							createVNode("li", null, [createVNode("strong", null, [createVNode("code", null, "name")]), createTextVNode(" is the slug.")]),
							createVNode("li", null, [createVNode("strong", null, [createVNode("code", null, "description")]), createTextVNode(" is what the agent reads to choose the skill: say what it does, then when to use it.")]),
							createVNode("li", null, [createVNode("strong", null, "The body"), createTextVNode(" is read only once the skill is chosen. Write steps, and what must never be done.")])
						]),
						createVNode("p", null, [
							createTextVNode("A skill is copied as it is. The marks an agent's own files may hold, such as "),
							createVNode("code", null, "{{owner_display}}"),
							createTextVNode(", are not replaced in it: "),
							createVNode("code", null, "alta lint"),
							createTextVNode(" warns about one ("),
							createVNode(_component_ErrorRef, { id: "chart.render-skill" }),
							createTextVNode(").")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Declare it",
					id: "declare"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("Add "),
							createVNode("code", null, "skills"),
							createTextVNode(" to "),
							createVNode("code", null, "chart.json"),
							createTextVNode(":")
						]),
						createVNode("div", {
							class: "alta-code is-file",
							"data-lines": "7"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json: skills")]), createVNode("div", {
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
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "[")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  {")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "    \"slug\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"meeting-notes\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "    \"path\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"skills/meeting-notes\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "    \"title\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"en\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Meeting notes\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"fr\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Comptes rendus de réunion\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " }")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  }")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "]")])
							])])
						])]),
						createVNode("p", null, [createVNode("code", null, "title"), createTextVNode(" is the name a person reads, in English and French. Then check the chart:")]),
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, " lint"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " note-writer")
							])])])
						])]),
						createVNode("div", {
							class: "alta-code is-output",
							"data-lines": "10"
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
								createVNode("span", { class: "line" }, [createVNode("span", null, "FAIL note-writer (chart)")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "     error: skills[0]: A skill the chart ships (skills[] { slug, path }) is given to no agent: no agent lists it in its skills and no part workflow.install installs it, so nothing puts it on the runtime and the release would never be as wanted. [chart.skill-unlisted]")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "       detail: skills[0]: meeting-notes is given to no agent: list it in the skills of the agent that uses it (agents[].skills), such as \"skills\": [\"meeting-notes\"] in note-writer (chart.skill-unlisted)")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "       fix: List the skill in the skills of the agent that uses it: \"agents\": [{ \"id\": \"writer\", \"skills\": [\"tone\"], … }], or remove it from skills.")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "       docs: https://docs.altasystem.ai/reference/errors#chart-skill-unlisted")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "       fix: Replace them with the commit git prints and the digest alta package prints.")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "1 checked, 1 error, 1 warning")])
							])])
						])]),
						createVNode("p", null, "The error is expected: the chart ships a skill, and no agent gets it.")
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Give it to the agent",
					id: "give"
				}, {
					default: withCtx(() => [
						createVNode("p", null, "In the agent's entry, list the slug:"),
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
									createVNode("span", { style: { "color": "#79B8FF" } }, "  \"id\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"note-writer\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "  \"name\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"en\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Note Writer\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"fr\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"Note Writer\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " },")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "  \"files\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"SOUL.md\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"AGENTS.md\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, "],")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "  \"model\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"need:mind\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ",")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "  \"permissions\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "    \"tools\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": {")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "      \"allow\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"fs.read\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"channel.send\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, "],")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#79B8FF" } }, "      \"deny\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ": [")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "        \"fs.write\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ",")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "        \"fs.edit\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ",")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "        \"shell.run\""), createVNode("span", { style: { "color": "#E1E4E8" } }, ",")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "        \"web.browse\"")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "      ]")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "    }")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "  },")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "  \"skills\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"meeting-notes\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, "]")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#E1E4E8" } }, "}")])
							])])
						]),
						createVNode("p", null, [
							createTextVNode("Run "),
							createVNode("code", null, "alta lint note-writer"),
							createTextVNode(" again:")
						]),
						createVNode("div", {
							class: "alta-code is-output",
							"data-lines": "6"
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
								createVNode("span", { class: "line" }, [createVNode("span", null, "ok   note-writer (chart)")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "       fix: Replace them with the commit git prints and the digest alta package prints.")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "1 checked, 0 errors, 1 warning")])
							])])
						])]),
						createVNode("p", null, [
							createTextVNode("In a team, each agent lists its own: a skill goes only to the agents that name it. No part is needed for it: the part "),
							createVNode("code", null, "agent.create"),
							createTextVNode(" that creates the agent copies its skills into its workspace, and is done only when the agent has each one.")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Install it",
					id: "install"
				}, {
					default: withCtx(() => [
						createVNode("p", null, "On a machine that runs Alta OS:"),
						createVNode("div", {
							class: "alta-code is-terminal",
							"data-lines": "2"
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
							}, [createVNode("code", null, [
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#B392F0" } }, "alta"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " install"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " ./note-writer"),
									createVNode("span", { style: { "color": "#79B8FF" } }, " --yes")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#B392F0" } }, "alta"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " status"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " note-writer")
								])
							])])
						])]),
						createVNode("p", null, [
							createVNode("code", null, "alta status"),
							createTextVNode(" has a line of kind "),
							createVNode("code", null, "skill"),
							createTextVNode(", "),
							createVNode("code", null, "Meeting notes"),
							createTextVNode(", next to the agent's. "),
							createVNode("code", null, "As wanted"),
							createTextVNode(" says that the agent has it.")
						])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Change it",
					id: "change"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("Edit "),
							createVNode("code", null, "SKILL.md"),
							createTextVNode(", raise "),
							createVNode("code", null, "version"),
							createTextVNode(" in "),
							createVNode("code", null, "chart.json"),
							createTextVNode(", then:")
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
								createVNode("span", { style: { "color": "#B392F0" } }, "alta"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " upgrade"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " ./note-writer"),
								createVNode("span", { style: { "color": "#79B8FF" } }, " --yes")
							])])])
						])]),
						createVNode("p", null, [
							createTextVNode("The agent is written again with the new text. "),
							createVNode("code", null, "alta rollback note-writer --yes"),
							createTextVNode(" goes back to the version before.")
						])
					]),
					_: 1
				})
			];
		}),
		_: 1
	}, _parent));
	_push(`<h2 id="when" tabindex="-1">Give a skill only when it is wanted <a class="header-anchor" href="#when" aria-label="Permalink to “Give a skill only when it is wanted”">​</a></h2><p>A skill of the chart may carry a <code>when</code>: it is given only while a <a href="/charts/concepts/values">value</a> holds. A skill whose value is off is neither given nor reported as missing, and changing the value adds it or takes it away.</p><div class="alta-code is-file" data-lines="3"><div class="alta-code-head"><span class="alta-code-label">chart.json</span></div><div class="language-json" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#9ECBFF;">&quot;skills&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#E1E4E8;">  { </span><span style="color:#79B8FF;">&quot;slug&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;meeting-notes&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#79B8FF;">&quot;path&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;skills/meeting-notes&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#79B8FF;">&quot;when&quot;</span><span style="color:#E1E4E8;">: { </span><span style="color:#79B8FF;">&quot;value&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;reports&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#79B8FF;">&quot;is&quot;</span><span style="color:#E1E4E8;">: [</span><span style="color:#79B8FF;">true</span><span style="color:#E1E4E8;">] } }</span></span>
<span class="line"><span style="color:#E1E4E8;">]</span></span></code></pre></div></div><h2 id="pinned" tabindex="-1">Point at a skill that is already published <a class="header-anchor" href="#pinned" aria-label="Permalink to “Point at a skill that is already published”">​</a></h2><p>A chart of kind <code>skill</code> holds no <code>SKILL.md</code>: it points at a skill of a public hub, at one version and one digest, and a part <code>skill.install</code> installs it for the machine&#39;s main agent.</p><div class="alta-code is-terminal" data-lines="1"><div class="alta-code-head"><span class="alta-code-label">Terminal</span></div><div class="language-sh" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#B392F0;">alta</span><span style="color:#9ECBFF;"> chart</span><span style="color:#9ECBFF;"> new</span><span style="color:#9ECBFF;"> meeting-notes</span><span style="color:#79B8FF;"> --kind</span><span style="color:#9ECBFF;"> skill</span></span></code></pre></div></div><p>In the new <code>chart.json</code>, replace <code>ref</code>, <code>version</code> and <code>sha256</code> with those of the published skill. For a skill you write yourself, ship it with its agent, as above.</p>`);
	_push(ssrRenderComponent(_component_NextSteps, { items: [
		{
			title: "Package an agent",
			text: "A sign-in, a schedule, a proof and a repair.",
			link: "/charts/guides/agent",
			kind: "guide"
		},
		{
			title: "A skill learned from books",
			text: "Reading notes turned into a skill, revision by revision.",
			link: "/charts/guides/learn-from-books",
			kind: "guide"
		},
		{
			title: "Skill fields",
			text: "Every field of skills, and its rules.",
			link: "/reference/standards/chart",
			kind: "reference"
		}
	] }, null, _parent));
	_push(`</div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("charts/guides/skill.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var skill_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, skill_default as default };
