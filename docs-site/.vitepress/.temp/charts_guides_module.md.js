import { createTextVNode, createVNode, resolveComponent, useSSRContext, withCtx } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/charts/guides/module.md
var __pageData = JSON.parse("{\"title\":\"Package a module\",\"description\":\"Create a module chart made of data only, a schedule and its message, check it and read its plan. Then see what only Alta's own modules may add: scripts.\",\"frontmatter\":{\"title\":\"Package a module\",\"type\":\"guide\",\"description\":\"Create a module chart made of data only, a schedule and its message, check it and read its plan. Then see what only Alta's own modules may add: scripts.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/charts/guides/module.md\"}]]},\"headers\":[],\"relativePath\":\"charts/guides/module.md\",\"filePath\":\"charts/guides/module.md\"}");
var _sfc_main = { name: "charts/guides/module.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_Prereqs = resolveComponent("Prereqs");
	const _component_Steps = resolveComponent("Steps");
	const _component_Step = resolveComponent("Step");
	const _component_ErrorRef = resolveComponent("ErrorRef");
	const _component_NextSteps = resolveComponent("NextSteps");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="package-a-module" tabindex="-1">Package a module <a class="header-anchor" href="#package-a-module" aria-label="Permalink to “Package a module”">​</a></h1><p>By the end of this page, a module chart of your own passes <code>alta lint</code>, and <code>alta template</code> prints its install plan. A module adds a capability around the agents: scheduled jobs, skills, files. It has no agent of its own.</p>`);
	_push(ssrRenderComponent(_component_Prereqs, { time: "5 minutes" }, {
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
					title: "Create the module",
					id: "new"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> chart</span><span style="color:#9ECBFF;"${_scopeId}> new</span><span style="color:#9ECBFF;"${_scopeId}> my-module</span><span style="color:#79B8FF;"${_scopeId}> --kind</span><span style="color:#9ECBFF;"${_scopeId}> module</span></span></code></pre></div></div><p${_scopeId}>The command writes <code${_scopeId}>my-module/chart.json</code>, a README and <code${_scopeId}>automations/my-module.daily.message.md</code>. The module is data only: one automation that sends that message to the machine&#39;s main agent every day, and one part that turns it on. The owner chooses the hour, the value <code${_scopeId}>hour</code> (<code${_scopeId}>08:00</code> by default).</p>`);
						else return [createVNode("div", {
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, " my-module"),
								createVNode("span", { style: { "color": "#79B8FF" } }, " --kind"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " module")
							])])])
						])]), createVNode("p", null, [
							createTextVNode("The command writes "),
							createVNode("code", null, "my-module/chart.json"),
							createTextVNode(", a README and "),
							createVNode("code", null, "automations/my-module.daily.message.md"),
							createTextVNode(". The module is data only: one automation that sends that message to the machine's main agent every day, and one part that turns it on. The owner chooses the hour, the value "),
							createVNode("code", null, "hour"),
							createTextVNode(" ("),
							createVNode("code", null, "08:00"),
							createTextVNode(" by default).")
						])];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Check it",
					id: "lint"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> lint</span><span style="color:#9ECBFF;"${_scopeId}> my-module</span></span></code></pre></div></div><p${_scopeId}>The first line starts with <code${_scopeId}>ok</code> and the last one reads <code${_scopeId}>1 checked, 0 errors, 1 warning</code>. The warning is the placeholder <code${_scopeId}>source</code>, filled when you <a href="/marketplace/publish"${_scopeId}>publish</a>.</p>`);
						else return [createVNode("div", {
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, " my-module")
							])])])
						])]), createVNode("p", null, [
							createTextVNode("The first line starts with "),
							createVNode("code", null, "ok"),
							createTextVNode(" and the last one reads "),
							createVNode("code", null, "1 checked, 0 errors, 1 warning"),
							createTextVNode(". The warning is the placeholder "),
							createVNode("code", null, "source"),
							createTextVNode(", filled when you "),
							createVNode("a", { href: "/marketplace/publish" }, "publish"),
							createTextVNode(".")
						])];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Read its plan",
					id: "template"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<div class="alta-code is-terminal" data-lines="1"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> template</span><span style="color:#9ECBFF;"${_scopeId}> my-module</span></span></code></pre></div></div><p${_scopeId}>The plan has one part, <code${_scopeId}>schedule</code>, run by <code${_scopeId}>automation.enable</code> and undone by <code${_scopeId}>automation.disable</code>, and one proof, <code${_scopeId}>automation my-module.daily</code>. Nothing is installed.</p>`);
						else return [createVNode("div", {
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, " my-module")
							])])])
						])]), createVNode("p", null, [
							createTextVNode("The plan has one part, "),
							createVNode("code", null, "schedule"),
							createTextVNode(", run by "),
							createVNode("code", null, "automation.enable"),
							createTextVNode(" and undone by "),
							createVNode("code", null, "automation.disable"),
							createTextVNode(", and one proof, "),
							createVNode("code", null, "automation my-module.daily"),
							createTextVNode(". Nothing is installed.")
						])];
					}),
					_: 1
				}, _parent, _scopeId));
			} else return [
				createVNode(_component_Step, {
					title: "Create the module",
					id: "new"
				}, {
					default: withCtx(() => [createVNode("div", {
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
							createVNode("span", { style: { "color": "#9ECBFF" } }, " my-module"),
							createVNode("span", { style: { "color": "#79B8FF" } }, " --kind"),
							createVNode("span", { style: { "color": "#9ECBFF" } }, " module")
						])])])
					])]), createVNode("p", null, [
						createTextVNode("The command writes "),
						createVNode("code", null, "my-module/chart.json"),
						createTextVNode(", a README and "),
						createVNode("code", null, "automations/my-module.daily.message.md"),
						createTextVNode(". The module is data only: one automation that sends that message to the machine's main agent every day, and one part that turns it on. The owner chooses the hour, the value "),
						createVNode("code", null, "hour"),
						createTextVNode(" ("),
						createVNode("code", null, "08:00"),
						createTextVNode(" by default).")
					])]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Check it",
					id: "lint"
				}, {
					default: withCtx(() => [createVNode("div", {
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
							createVNode("span", { style: { "color": "#9ECBFF" } }, " my-module")
						])])])
					])]), createVNode("p", null, [
						createTextVNode("The first line starts with "),
						createVNode("code", null, "ok"),
						createTextVNode(" and the last one reads "),
						createVNode("code", null, "1 checked, 0 errors, 1 warning"),
						createTextVNode(". The warning is the placeholder "),
						createVNode("code", null, "source"),
						createTextVNode(", filled when you "),
						createVNode("a", { href: "/marketplace/publish" }, "publish"),
						createTextVNode(".")
					])]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Read its plan",
					id: "template"
				}, {
					default: withCtx(() => [createVNode("div", {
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
							createVNode("span", { style: { "color": "#9ECBFF" } }, " my-module")
						])])])
					])]), createVNode("p", null, [
						createTextVNode("The plan has one part, "),
						createVNode("code", null, "schedule"),
						createTextVNode(", run by "),
						createVNode("code", null, "automation.enable"),
						createTextVNode(" and undone by "),
						createVNode("code", null, "automation.disable"),
						createTextVNode(", and one proof, "),
						createVNode("code", null, "automation my-module.daily"),
						createTextVNode(". Nothing is installed.")
					])]),
					_: 1
				})
			];
		}),
		_: 1
	}, _parent));
	_push(`<h2 id="what-a-community-module-cannot-ship" tabindex="-1">What a community module cannot ship <a class="header-anchor" href="#what-a-community-module-cannot-ship" aria-label="Permalink to “What a community module cannot ship”">​</a></h2><p>A community chart never ships a script that is run (`);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.scripts-alta" }, null, _parent));
	_push(`). Everything it does goes through an executor of the <a href="/reference/standards/executors">closed list</a>, over its own data: skills, automations, files.</p><h2 id="alta-s-own-modules" tabindex="-1">Alta&#39;s own modules <a class="header-anchor" href="#alta-s-own-modules" aria-label="Permalink to “Alta&#39;s own modules”">​</a></h2><p>Alta&#39;s modules ship with Alta OS, and only they may carry scripts. This is the external drive import module, which imports photos, video and audio from a mounted drive into the owner&#39;s library:</p><div class="alta-code is-file fold-d fold-m" data-lines="110"><div class="alta-code-head"><span class="alta-code-label">modules/external-drive-ingest/chart.json</span></div><div class="language-json" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#E1E4E8;">{</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;schema&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;alta.chart/0.1&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;external-drive-ingest&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;version&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;0.2.5&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;kind&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;module&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;connects&quot;</span><span style="color:#E1E4E8;">: { </span><span style="color:#79B8FF;">&quot;kind&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;source&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#79B8FF;">&quot;directions&quot;</span><span style="color:#E1E4E8;">: [</span><span style="color:#9ECBFF;">&quot;read&quot;</span><span style="color:#E1E4E8;">] },</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;title&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;en&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;External drive import&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;fr&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Import depuis un disque externe&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">  },</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;summary&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;en&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Import photos, video and audio from mounted external drives into the owner&#39;s library.&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;fr&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Importe photos, vidéos et sons des disques externes branchés dans la bibliothèque du propriétaire.&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">  },</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;why&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;en&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Photos, videos and sounds of a plugged drive land in one library, without copying them by hand.&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;fr&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Les photos, vidéos et sons d&#39;un disque branché arrivent dans une seule bibliothèque, sans les copier à la main.&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">  },</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;author&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Alta&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;license&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;FSL-1.1-ALv2&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;price&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;free&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;origin&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;alta&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;categories&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#9ECBFF;">    &quot;media&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#9ECBFF;">    &quot;home&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">  ],</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;icon&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;icon.png&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;locality&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;local&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;support&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;platforms&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#E1E4E8;">      {</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;os&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;macos&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">      }</span></span>
<span class="line"><span style="color:#E1E4E8;">    ],</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;needs&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#9ECBFF;">      &quot;local-device&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">    ],</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;notes&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;macos&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;en&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Uses diskutil, tmutil and a launchd StartOnMount job: macOS only by design.&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;fr&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Utilise diskutil, tmutil et une tâche launchd StartOnMount : macOS seulement, par conception.&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">      }</span></span>
<span class="line"><span style="color:#E1E4E8;">    }</span></span>
<span class="line"><span style="color:#E1E4E8;">  },</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;requires&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;charts&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#E1E4E8;">      {</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;alta-os&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;version&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;&gt;=0.5.0&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">      }</span></span>
<span class="line"><span style="color:#E1E4E8;">    ]</span></span>
<span class="line"><span style="color:#E1E4E8;">  },</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;capabilities&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#9ECBFF;">    &quot;install&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">  ],</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;package&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;type&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;alta-module&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;scripts&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;macos&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;install&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;scripts/install.sh&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;check&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;scripts/check.sh&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;selftest&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;tests/selftest.sh&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">      }</span></span>
<span class="line"><span style="color:#E1E4E8;">    },</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;module&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;packages&quot;</span><span style="color:#E1E4E8;">: {},</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;workflows&quot;</span><span style="color:#E1E4E8;">: {},</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;requires&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;bins&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#E1E4E8;">          {</span></span>
<span class="line"><span style="color:#79B8FF;">            &quot;name&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;python3&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">            &quot;how&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Install Python 3&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">          }</span></span>
<span class="line"><span style="color:#E1E4E8;">        ],</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;paths&quot;</span><span style="color:#E1E4E8;">: [],</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;devices&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#E1E4E8;">          {</span></span>
<span class="line"><span style="color:#79B8FF;">            &quot;name&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;External storage&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">            &quot;how&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Mount a USB drive or SD card&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">          }</span></span>
<span class="line"><span style="color:#E1E4E8;">        ],</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;accounts&quot;</span><span style="color:#E1E4E8;">: []</span></span>
<span class="line"><span style="color:#E1E4E8;">      }</span></span>
<span class="line"><span style="color:#E1E4E8;">    }</span></span>
<span class="line"><span style="color:#E1E4E8;">  },</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;parts&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#E1E4E8;">    {</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;install&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;do&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;workflow.install&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;args&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;external-drive-ingest&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">      },</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;undo&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;command&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;proof&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#E1E4E8;">        {</span></span>
<span class="line"><span style="color:#79B8FF;">          &quot;type&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;module&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">          &quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;external-drive-ingest&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">        }</span></span>
<span class="line"><span style="color:#E1E4E8;">      ]</span></span>
<span class="line"><span style="color:#E1E4E8;">    }</span></span>
<span class="line"><span style="color:#E1E4E8;">  ],</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;proofs&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;ready&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#E1E4E8;">      {</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;type&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;module&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;external-drive-ingest&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">      }</span></span>
<span class="line"><span style="color:#E1E4E8;">    ]</span></span>
<span class="line"><span style="color:#E1E4E8;">  }</span></span>
<span class="line"><span style="color:#E1E4E8;">}</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"><span class="en">Show all 110 lines</span><span class="fr">Afficher les 110 lignes</span></button></div><ul><li><strong><code>package.type: &quot;alta-module&quot;</code></strong> with <code>scripts</code> per system: the install script, the check script and the self-test. Install can run twice and archives instead of deleting; check is read only and offline.</li><li><strong>One part</strong> names <code>workflow.install</code>; its undo is a command the plan card shows.</li><li><strong><code>requires.charts</code></strong> starts with <code>alta-os</code>, the base system, then the modules it builds on.</li><li><strong><code>support</code></strong> lists the systems the module runs on, here macOS only, and says why in <code>notes</code>, in English and French.</li></ul>`);
	_push(ssrRenderComponent(_component_NextSteps, { items: [
		{
			title: "Make a connector chart",
			text: "A module that connects the machine to a channel, a source or an account.",
			link: "/charts/guides/connector",
			kind: "guide"
		},
		{
			title: "Dependencies",
			text: "Ranges, one version at a time, one owner per service.",
			link: "/charts/concepts/dependencies",
			kind: "concept"
		},
		{
			title: "Parts",
			text: "Plan, apply, check; and undo.",
			link: "/charts/concepts/parts",
			kind: "concept"
		}
	] }, null, _parent));
	_push(`</div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("charts/guides/module.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var module_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, module_default as default };
