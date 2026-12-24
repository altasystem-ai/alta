import { createTextVNode, createVNode, resolveComponent, useSSRContext, withCtx } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/charts/guides/learn-from-books.md
var __pageData = JSON.parse("{\"title\":\"Give an agent a skill learned from books or a person\",\"description\":\"Start the flow learn-topic of the module library: from a subject or a person to its sources, one checked reading note per source, and a skill an agent can be given.\",\"frontmatter\":{\"title\":\"Give an agent a skill learned from books or a person\",\"type\":\"guide\",\"description\":\"Start the flow learn-topic of the module library: from a subject or a person to its sources, one checked reading note per source, and a skill an agent can be given.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/charts/guides/learn-from-books.md\"}]]},\"headers\":[],\"relativePath\":\"charts/guides/learn-from-books.md\",\"filePath\":\"charts/guides/learn-from-books.md\"}");
var _sfc_main = { name: "charts/guides/learn-from-books.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_Prereqs = resolveComponent("Prereqs");
	const _component_Steps = resolveComponent("Steps");
	const _component_Step = resolveComponent("Step");
	const _component_NextSteps = resolveComponent("NextSteps");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="give-an-agent-a-skill-learned-from-books-or-a-person" tabindex="-1">Give an agent a skill learned from books or a person <a class="header-anchor" href="#give-an-agent-a-skill-learned-from-books-or-a-person" aria-label="Permalink to “Give an agent a skill learned from books or a person”">​</a></h1><p>By the end of this page, the machine holds a skill on a subject, or on what a person teaches, written from its sources with one checked reading note per source, and one of your agents is given it.</p><p>An agent that answers on a subject needs more than a prompt: it needs what the books of the subject say, with the book each point comes from. The module <strong>library</strong> does that work as a flow, <code>learn-topic</code>: a subject goes in, a skill comes out, and the reading notes it rests on stay in a library on the machine.</p>`);
	_push(ssrRenderComponent(_component_Prereqs, { time: "10 minutes, then the run" }, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) _push(`<ul${_scopeId}><li${_scopeId}>A Mac with Alta OS and its Setup done up to <strong${_scopeId}>The flows engine</strong>: <a href="/start/alta-os"${_scopeId}>Install Alta OS</a>.</li><li${_scopeId}>The <code${_scopeId}>alta</code> command: <a href="/start/install"${_scopeId}>Install the CLI</a>.</li><li${_scopeId}>Python 3.10 or later on the Mac: the module&#39;s tools need it.</li></ul>`);
			else return [createVNode("ul", null, [
				createVNode("li", null, [
					createTextVNode("A Mac with Alta OS and its Setup done up to "),
					createVNode("strong", null, "The flows engine"),
					createTextVNode(": "),
					createVNode("a", { href: "/start/alta-os" }, "Install Alta OS"),
					createTextVNode(".")
				]),
				createVNode("li", null, [
					createTextVNode("The "),
					createVNode("code", null, "alta"),
					createTextVNode(" command: "),
					createVNode("a", { href: "/start/install" }, "Install the CLI"),
					createTextVNode(".")
				]),
				createVNode("li", null, "Python 3.10 or later on the Mac: the module's tools need it.")
			])];
		}),
		_: 1
	}, _parent));
	_push(ssrRenderComponent(_component_Steps, null, {
		default: withCtx((_, _push, _parent, _scopeId) => {
			if (_push) {
				_push(ssrRenderComponent(_component_Step, {
					title: "Install the module and start a run",
					id: "start"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<div class="alta-code is-terminal" data-lines="3"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> install</span><span style="color:#9ECBFF;"${_scopeId}> library</span></span>
<span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> flow</span><span style="color:#9ECBFF;"${_scopeId}> start</span><span style="color:#9ECBFF;"${_scopeId}> learn-topic</span><span style="color:#9ECBFF;"${_scopeId}> topic=&quot;Qigong&quot;</span><span style="color:#9ECBFF;"${_scopeId}> count=n3</span><span style="color:#79B8FF;"${_scopeId}> --title</span><span style="color:#9ECBFF;"${_scopeId}> &quot;Qigong&quot;</span></span>
<span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> flow</span><span style="color:#9ECBFF;"${_scopeId}> status</span><span style="color:#F97583;"${_scopeId}> &lt;</span><span style="color:#9ECBFF;"${_scopeId}>ru</span><span style="color:#E1E4E8;"${_scopeId}>n</span><span style="color:#F97583;"${_scopeId}>&gt;</span></span></code></pre></div></div><p${_scopeId}><code${_scopeId}>alta flow start</code> prints the id of the run, to write in place of <code${_scopeId}>&lt;run&gt;</code>. <code${_scopeId}>count=n3</code> reads three books, enough to see the result: the next section says what a run costs. The run then waits with the list of what it found: <code${_scopeId}>alta flow answer &lt;run&gt; choose --pick &lt;id&gt;,&lt;id&gt;</code> keeps the sources to read, and <code${_scopeId}>unasked=yes</code> at the start reads them all. <code${_scopeId}>alta flow status</code> shows the run step by step, and the <strong${_scopeId}>Flows</strong> page of Alta OS shows the same run.</p>`);
						else return [createVNode("div", {
							class: "alta-code is-terminal",
							"data-lines": "3"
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, " library")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#B392F0" } }, "alta"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " flow"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " start"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " learn-topic"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " topic=\"Qigong\""),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " count=n3"),
									createVNode("span", { style: { "color": "#79B8FF" } }, " --title"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " \"Qigong\"")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#B392F0" } }, "alta"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " flow"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " status"),
									createVNode("span", { style: { "color": "#F97583" } }, " <"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "ru"),
									createVNode("span", { style: { "color": "#E1E4E8" } }, "n"),
									createVNode("span", { style: { "color": "#F97583" } }, ">")
								])
							])])
						])]), createVNode("p", null, [
							createVNode("code", null, "alta flow start"),
							createTextVNode(" prints the id of the run, to write in place of "),
							createVNode("code", null, "<run>"),
							createTextVNode(". "),
							createVNode("code", null, "count=n3"),
							createTextVNode(" reads three books, enough to see the result: the next section says what a run costs. The run then waits with the list of what it found: "),
							createVNode("code", null, "alta flow answer <run> choose --pick <id>,<id>"),
							createTextVNode(" keeps the sources to read, and "),
							createVNode("code", null, "unasked=yes"),
							createTextVNode(" at the start reads them all. "),
							createVNode("code", null, "alta flow status"),
							createTextVNode(" shows the run step by step, and the "),
							createVNode("strong", null, "Flows"),
							createTextVNode(" page of Alta OS shows the same run.")
						])];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Choose the books",
					id: "books"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>Four more inputs decide what is read:</p><ul${_scopeId}><li${_scopeId}><code${_scopeId}>books</code>: one title and its author per line. Given, only those books are read. Left out, the reference books are chosen: <code${_scopeId}>count=n3</code>, <code${_scopeId}>n5</code>, <code${_scopeId}>n10</code> or <code${_scopeId}>n20</code> (20 by default).</li><li${_scopeId}><code${_scopeId}>copies</code>: files you own (<code${_scopeId}>.epub</code>, <code${_scopeId}>.pdf</code>, <code${_scopeId}>.txt</code>). They are read in place of a search.</li><li${_scopeId}><code${_scopeId}>folder</code>: a folder of books on the Mac, by its full path. The books on the subject are proposed in the list; they are read where they are, and nothing in the folder is moved or changed.</li><li${_scopeId}><code${_scopeId}>lens</code>: how the books are read and for whom, in a few words.</li></ul><div class="alta-code is-terminal" data-lines="2"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> flow</span><span style="color:#9ECBFF;"${_scopeId}> start</span><span style="color:#9ECBFF;"${_scopeId}> learn-topic</span><span style="color:#9ECBFF;"${_scopeId}> topic=&quot;Qigong&quot;</span><span style="color:#79B8FF;"${_scopeId}> \\</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>  books=&quot;The Root of Chinese Qigong, Yang Jwing-Ming&quot;</span><span style="color:#9ECBFF;"${_scopeId}> copies=~/Books/root-of-qigong.epub</span></span></code></pre></div></div>`);
						else return [
							createVNode("p", null, "Four more inputs decide what is read:"),
							createVNode("ul", null, [
								createVNode("li", null, [
									createVNode("code", null, "books"),
									createTextVNode(": one title and its author per line. Given, only those books are read. Left out, the reference books are chosen: "),
									createVNode("code", null, "count=n3"),
									createTextVNode(", "),
									createVNode("code", null, "n5"),
									createTextVNode(", "),
									createVNode("code", null, "n10"),
									createTextVNode(" or "),
									createVNode("code", null, "n20"),
									createTextVNode(" (20 by default).")
								]),
								createVNode("li", null, [
									createVNode("code", null, "copies"),
									createTextVNode(": files you own ("),
									createVNode("code", null, ".epub"),
									createTextVNode(", "),
									createVNode("code", null, ".pdf"),
									createTextVNode(", "),
									createVNode("code", null, ".txt"),
									createTextVNode("). They are read in place of a search.")
								]),
								createVNode("li", null, [createVNode("code", null, "folder"), createTextVNode(": a folder of books on the Mac, by its full path. The books on the subject are proposed in the list; they are read where they are, and nothing in the folder is moved or changed.")]),
								createVNode("li", null, [createVNode("code", null, "lens"), createTextVNode(": how the books are read and for whom, in a few words.")])
							]),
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
										createVNode("span", { style: { "color": "#9ECBFF" } }, " flow"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " start"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " learn-topic"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " topic=\"Qigong\""),
										createVNode("span", { style: { "color": "#79B8FF" } }, " \\")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "  books=\"The Root of Chinese Qigong, Yang Jwing-Ming\""), createVNode("span", { style: { "color": "#9ECBFF" } }, " copies=~/Books/root-of-qigong.epub")])
								])])
							])])
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Or learn from a person",
					id: "person"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}><code${_scopeId}>person</code> takes a name. The sources are then that person&#39;s own works and interviews, and what others have established about them.</p><div class="alta-code is-terminal" data-lines="2"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>Terminal</span></div><div class="language-sh" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>sh</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#B392F0;"${_scopeId}>alta</span><span style="color:#9ECBFF;"${_scopeId}> flow</span><span style="color:#9ECBFF;"${_scopeId}> start</span><span style="color:#9ECBFF;"${_scopeId}> learn-topic</span><span style="color:#9ECBFF;"${_scopeId}> topic=&quot;Meditation by Joe Dispenza&quot;</span><span style="color:#9ECBFF;"${_scopeId}> person=&quot;Joe Dispenza&quot;</span><span style="color:#79B8FF;"${_scopeId}> \\</span></span>
<span class="line"${_scopeId}><span style="color:#9ECBFF;"${_scopeId}>  sources=articles,videos</span><span style="color:#9ECBFF;"${_scopeId}> count=n5</span></span></code></pre></div></div><p${_scopeId}><code${_scopeId}>sources</code> says which kinds to use: <code${_scopeId}>articles</code>, <code${_scopeId}>books</code>, <code${_scopeId}>podcasts</code>, <code${_scopeId}>videos</code>. The choice is kept for the next runs; until one is made, videos are left out. A video or a podcast is transcribed on the Mac with the module <strong${_scopeId}>local-transcription</strong>, then its sound is deleted. The first one installs yt-dlp in a folder of its own.</p><div class="warning custom-block"${_scopeId}><p class="custom-block-title custom-block-title-default"${_scopeId}>WARNING</p><p${_scopeId}>YouTube&#39;s terms do not allow a video to be downloaded without permission. Choosing <code${_scopeId}>videos</code> is a decision of the person who runs the flow. Only public pages are read, with no account.</p></div><p${_scopeId}>The skill presents a person&#39;s teaching with the source of each point. It never speaks in their name, and it keeps what they claim apart from what is established.</p>`);
						else return [
							createVNode("p", null, [createVNode("code", null, "person"), createTextVNode(" takes a name. The sources are then that person's own works and interviews, and what others have established about them.")]),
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
										createVNode("span", { style: { "color": "#9ECBFF" } }, " flow"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " start"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " learn-topic"),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " topic=\"Meditation by Joe Dispenza\""),
										createVNode("span", { style: { "color": "#9ECBFF" } }, " person=\"Joe Dispenza\""),
										createVNode("span", { style: { "color": "#79B8FF" } }, " \\")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "  sources=articles,videos"), createVNode("span", { style: { "color": "#9ECBFF" } }, " count=n5")])
								])])
							])]),
							createVNode("p", null, [
								createVNode("code", null, "sources"),
								createTextVNode(" says which kinds to use: "),
								createVNode("code", null, "articles"),
								createTextVNode(", "),
								createVNode("code", null, "books"),
								createTextVNode(", "),
								createVNode("code", null, "podcasts"),
								createTextVNode(", "),
								createVNode("code", null, "videos"),
								createTextVNode(". The choice is kept for the next runs; until one is made, videos are left out. A video or a podcast is transcribed on the Mac with the module "),
								createVNode("strong", null, "local-transcription"),
								createTextVNode(", then its sound is deleted. The first one installs yt-dlp in a folder of its own.")
							]),
							createVNode("div", { class: "warning custom-block" }, [createVNode("p", { class: "custom-block-title custom-block-title-default" }, "WARNING"), createVNode("p", null, [
								createTextVNode("YouTube's terms do not allow a video to be downloaded without permission. Choosing "),
								createVNode("code", null, "videos"),
								createTextVNode(" is a decision of the person who runs the flow. Only public pages are read, with no account.")
							])]),
							createVNode("p", null, "The skill presents a person's teaching with the source of each point. It never speaks in their name, and it keeps what they claim apart from what is established.")
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Find the notes and the skill",
					id: "find"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}><code${_scopeId}>alta-library root</code> prints the library&#39;s folder (<code${_scopeId}>~/alta_system/library</code> by default).</p><div class="alta-code is-file" data-lines="5"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>The library</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>inbox/                               files you gave</span></span>
<span class="line"${_scopeId}><span${_scopeId}>books/&lt;book&gt;/chapters/               the text of a book, split into chapters</span></span>
<span class="line"${_scopeId}><span${_scopeId}>books/&lt;book&gt;/notes/&lt;subject&gt;.md      the reading note of a book for a subject</span></span>
<span class="line"${_scopeId}><span${_scopeId}>topics/&lt;subject&gt;/topic.json          the books of the subject</span></span>
<span class="line"${_scopeId}><span${_scopeId}>topics/&lt;subject&gt;/synthesis.md        what the books agree on, where they differ, a path</span></span></code></pre></div></div><p${_scopeId}>The skill itself is kept by the machine, with the other skills made on it: the flow names it in <code${_scopeId}>skills</code>, and when the run ends the folder becomes the next revision of the skill of that name.</p><div class="alta-code is-file" data-lines="2"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>The skill</span></div><div class="language-text" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>text</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span${_scopeId}>~/.local/share/alta/skills/&lt;subject&gt;/skill.json        its revisions, the one in use, the agents that have it</span></span>
<span class="line"${_scopeId}><span${_scopeId}>~/.local/share/alta/skills/&lt;subject&gt;/revisions/&lt;n&gt;/    SKILL.md, references/</span></span></code></pre></div></div><p${_scopeId}>Start the flow again on the same subject with other books: the notes already written are kept, the new books are added, and the skill gets its next revision. The earlier revisions stay.</p>`);
						else return [
							createVNode("p", null, [
								createVNode("code", null, "alta-library root"),
								createTextVNode(" prints the library's folder ("),
								createVNode("code", null, "~/alta_system/library"),
								createTextVNode(" by default).")
							]),
							createVNode("div", {
								class: "alta-code is-file",
								"data-lines": "5"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "The library")]), createVNode("div", {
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
									createVNode("span", { class: "line" }, [createVNode("span", null, "inbox/                               files you gave")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "books/<book>/chapters/               the text of a book, split into chapters")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "books/<book>/notes/<subject>.md      the reading note of a book for a subject")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "topics/<subject>/topic.json          the books of the subject")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "topics/<subject>/synthesis.md        what the books agree on, where they differ, a path")])
								])])
							])]),
							createVNode("p", null, [
								createTextVNode("The skill itself is kept by the machine, with the other skills made on it: the flow names it in "),
								createVNode("code", null, "skills"),
								createTextVNode(", and when the run ends the folder becomes the next revision of the skill of that name.")
							]),
							createVNode("div", {
								class: "alta-code is-file",
								"data-lines": "2"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "The skill")]), createVNode("div", {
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
									createVNode("span", { class: "line" }, [createVNode("span", null, "~/.local/share/alta/skills/<subject>/skill.json        its revisions, the one in use, the agents that have it")]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [createVNode("span", null, "~/.local/share/alta/skills/<subject>/revisions/<n>/    SKILL.md, references/")])
								])])
							])]),
							createVNode("p", null, "Start the flow again on the same subject with other books: the notes already written are kept, the new books are added, and the skill gets its next revision. The earlier revisions stay.")
						];
					}),
					_: 1
				}, _parent, _scopeId));
				_push(ssrRenderComponent(_component_Step, {
					title: "Give the skill to an agent",
					id: "give"
				}, {
					default: withCtx((_, _push, _parent, _scopeId) => {
						if (_push) _push(`<p${_scopeId}>A chart gives the skill to one of its agents with a part whose executor is <code${_scopeId}>skill.give</code>. Here the chart&#39;s agent is <code${_scopeId}>guide</code>, and <code${_scopeId}>agent</code> is the part that creates it:</p><div class="alta-code is-file" data-lines="2"${_scopeId}><div class="alta-code-head"${_scopeId}><span class="alta-code-label"${_scopeId}>chart.json: parts</span></div><div class="language-json" dir="ltr"${_scopeId}><button title="Copy code" data-copied="Copied" class="copy"${_scopeId}></button><span class="lang"${_scopeId}>json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"${_scopeId}><code${_scopeId}><span class="line"${_scopeId}><span style="color:#E1E4E8;"${_scopeId}>{ </span><span style="color:#79B8FF;"${_scopeId}>&quot;id&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;qigong&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;do&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;skill.give&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;args&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: { </span><span style="color:#79B8FF;"${_scopeId}>&quot;skill&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;qigong&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;agent&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;guide&quot;</span><span style="color:#E1E4E8;"${_scopeId}> }, </span><span style="color:#79B8FF;"${_scopeId}>&quot;requires&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [</span><span style="color:#9ECBFF;"${_scopeId}>&quot;agent&quot;</span><span style="color:#E1E4E8;"${_scopeId}>],</span></span>
<span class="line"${_scopeId}><span style="color:#79B8FF;"${_scopeId}>  &quot;undo&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;none&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;proof&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: [{ </span><span style="color:#79B8FF;"${_scopeId}>&quot;type&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;skill&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;name&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;qigong&quot;</span><span style="color:#E1E4E8;"${_scopeId}>, </span><span style="color:#79B8FF;"${_scopeId}>&quot;agent&quot;</span><span style="color:#E1E4E8;"${_scopeId}>: </span><span style="color:#9ECBFF;"${_scopeId}>&quot;guide&quot;</span><span style="color:#E1E4E8;"${_scopeId}> }] }</span></span></code></pre></div></div><p${_scopeId}>The plan card says which revision goes into which agent&#39;s folder, and nothing is copied before the owner agrees. A new revision is never given by itself: the agent keeps the revision it has until the owner gives another.</p>`);
						else return [
							createVNode("p", null, [
								createTextVNode("A chart gives the skill to one of its agents with a part whose executor is "),
								createVNode("code", null, "skill.give"),
								createTextVNode(". Here the chart's agent is "),
								createVNode("code", null, "guide"),
								createTextVNode(", and "),
								createVNode("code", null, "agent"),
								createTextVNode(" is the part that creates it:")
							]),
							createVNode("div", {
								class: "alta-code is-file",
								"data-lines": "2"
							}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json: parts")]), createVNode("div", {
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
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#E1E4E8" } }, "{ "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"id\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"qigong\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"do\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"skill.give\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"args\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"skill\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"qigong\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"agent\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"guide\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " }, "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"requires\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"agent\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, "],")
									]),
									createTextVNode("\n"),
									createVNode("span", { class: "line" }, [
										createVNode("span", { style: { "color": "#79B8FF" } }, "  \"undo\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"none\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"proof\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": [{ "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"type\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"skill\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"name\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"qigong\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
										createVNode("span", { style: { "color": "#79B8FF" } }, "\"agent\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
										createVNode("span", { style: { "color": "#9ECBFF" } }, "\"guide\""),
										createVNode("span", { style: { "color": "#E1E4E8" } }, " }] }")
									])
								])])
							])]),
							createVNode("p", null, "The plan card says which revision goes into which agent's folder, and nothing is copied before the owner agrees. A new revision is never given by itself: the agent keeps the revision it has until the owner gives another.")
						];
					}),
					_: 1
				}, _parent, _scopeId));
			} else return [
				createVNode(_component_Step, {
					title: "Install the module and start a run",
					id: "start"
				}, {
					default: withCtx(() => [createVNode("div", {
						class: "alta-code is-terminal",
						"data-lines": "3"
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
								createVNode("span", { style: { "color": "#9ECBFF" } }, " library")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#B392F0" } }, "alta"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " flow"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " start"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " learn-topic"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " topic=\"Qigong\""),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " count=n3"),
								createVNode("span", { style: { "color": "#79B8FF" } }, " --title"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " \"Qigong\"")
							]),
							createTextVNode("\n"),
							createVNode("span", { class: "line" }, [
								createVNode("span", { style: { "color": "#B392F0" } }, "alta"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " flow"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, " status"),
								createVNode("span", { style: { "color": "#F97583" } }, " <"),
								createVNode("span", { style: { "color": "#9ECBFF" } }, "ru"),
								createVNode("span", { style: { "color": "#E1E4E8" } }, "n"),
								createVNode("span", { style: { "color": "#F97583" } }, ">")
							])
						])])
					])]), createVNode("p", null, [
						createVNode("code", null, "alta flow start"),
						createTextVNode(" prints the id of the run, to write in place of "),
						createVNode("code", null, "<run>"),
						createTextVNode(". "),
						createVNode("code", null, "count=n3"),
						createTextVNode(" reads three books, enough to see the result: the next section says what a run costs. The run then waits with the list of what it found: "),
						createVNode("code", null, "alta flow answer <run> choose --pick <id>,<id>"),
						createTextVNode(" keeps the sources to read, and "),
						createVNode("code", null, "unasked=yes"),
						createTextVNode(" at the start reads them all. "),
						createVNode("code", null, "alta flow status"),
						createTextVNode(" shows the run step by step, and the "),
						createVNode("strong", null, "Flows"),
						createTextVNode(" page of Alta OS shows the same run.")
					])]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Choose the books",
					id: "books"
				}, {
					default: withCtx(() => [
						createVNode("p", null, "Four more inputs decide what is read:"),
						createVNode("ul", null, [
							createVNode("li", null, [
								createVNode("code", null, "books"),
								createTextVNode(": one title and its author per line. Given, only those books are read. Left out, the reference books are chosen: "),
								createVNode("code", null, "count=n3"),
								createTextVNode(", "),
								createVNode("code", null, "n5"),
								createTextVNode(", "),
								createVNode("code", null, "n10"),
								createTextVNode(" or "),
								createVNode("code", null, "n20"),
								createTextVNode(" (20 by default).")
							]),
							createVNode("li", null, [
								createVNode("code", null, "copies"),
								createTextVNode(": files you own ("),
								createVNode("code", null, ".epub"),
								createTextVNode(", "),
								createVNode("code", null, ".pdf"),
								createTextVNode(", "),
								createVNode("code", null, ".txt"),
								createTextVNode("). They are read in place of a search.")
							]),
							createVNode("li", null, [createVNode("code", null, "folder"), createTextVNode(": a folder of books on the Mac, by its full path. The books on the subject are proposed in the list; they are read where they are, and nothing in the folder is moved or changed.")]),
							createVNode("li", null, [createVNode("code", null, "lens"), createTextVNode(": how the books are read and for whom, in a few words.")])
						]),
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, " flow"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " start"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " learn-topic"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " topic=\"Qigong\""),
									createVNode("span", { style: { "color": "#79B8FF" } }, " \\")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "  books=\"The Root of Chinese Qigong, Yang Jwing-Ming\""), createVNode("span", { style: { "color": "#9ECBFF" } }, " copies=~/Books/root-of-qigong.epub")])
							])])
						])])
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Or learn from a person",
					id: "person"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [createVNode("code", null, "person"), createTextVNode(" takes a name. The sources are then that person's own works and interviews, and what others have established about them.")]),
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
									createVNode("span", { style: { "color": "#9ECBFF" } }, " flow"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " start"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " learn-topic"),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " topic=\"Meditation by Joe Dispenza\""),
									createVNode("span", { style: { "color": "#9ECBFF" } }, " person=\"Joe Dispenza\""),
									createVNode("span", { style: { "color": "#79B8FF" } }, " \\")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", { style: { "color": "#9ECBFF" } }, "  sources=articles,videos"), createVNode("span", { style: { "color": "#9ECBFF" } }, " count=n5")])
							])])
						])]),
						createVNode("p", null, [
							createVNode("code", null, "sources"),
							createTextVNode(" says which kinds to use: "),
							createVNode("code", null, "articles"),
							createTextVNode(", "),
							createVNode("code", null, "books"),
							createTextVNode(", "),
							createVNode("code", null, "podcasts"),
							createTextVNode(", "),
							createVNode("code", null, "videos"),
							createTextVNode(". The choice is kept for the next runs; until one is made, videos are left out. A video or a podcast is transcribed on the Mac with the module "),
							createVNode("strong", null, "local-transcription"),
							createTextVNode(", then its sound is deleted. The first one installs yt-dlp in a folder of its own.")
						]),
						createVNode("div", { class: "warning custom-block" }, [createVNode("p", { class: "custom-block-title custom-block-title-default" }, "WARNING"), createVNode("p", null, [
							createTextVNode("YouTube's terms do not allow a video to be downloaded without permission. Choosing "),
							createVNode("code", null, "videos"),
							createTextVNode(" is a decision of the person who runs the flow. Only public pages are read, with no account.")
						])]),
						createVNode("p", null, "The skill presents a person's teaching with the source of each point. It never speaks in their name, and it keeps what they claim apart from what is established.")
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Find the notes and the skill",
					id: "find"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createVNode("code", null, "alta-library root"),
							createTextVNode(" prints the library's folder ("),
							createVNode("code", null, "~/alta_system/library"),
							createTextVNode(" by default).")
						]),
						createVNode("div", {
							class: "alta-code is-file",
							"data-lines": "5"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "The library")]), createVNode("div", {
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
								createVNode("span", { class: "line" }, [createVNode("span", null, "inbox/                               files you gave")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "books/<book>/chapters/               the text of a book, split into chapters")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "books/<book>/notes/<subject>.md      the reading note of a book for a subject")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "topics/<subject>/topic.json          the books of the subject")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "topics/<subject>/synthesis.md        what the books agree on, where they differ, a path")])
							])])
						])]),
						createVNode("p", null, [
							createTextVNode("The skill itself is kept by the machine, with the other skills made on it: the flow names it in "),
							createVNode("code", null, "skills"),
							createTextVNode(", and when the run ends the folder becomes the next revision of the skill of that name.")
						]),
						createVNode("div", {
							class: "alta-code is-file",
							"data-lines": "2"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "The skill")]), createVNode("div", {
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
								createVNode("span", { class: "line" }, [createVNode("span", null, "~/.local/share/alta/skills/<subject>/skill.json        its revisions, the one in use, the agents that have it")]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [createVNode("span", null, "~/.local/share/alta/skills/<subject>/revisions/<n>/    SKILL.md, references/")])
							])])
						])]),
						createVNode("p", null, "Start the flow again on the same subject with other books: the notes already written are kept, the new books are added, and the skill gets its next revision. The earlier revisions stay.")
					]),
					_: 1
				}),
				createVNode(_component_Step, {
					title: "Give the skill to an agent",
					id: "give"
				}, {
					default: withCtx(() => [
						createVNode("p", null, [
							createTextVNode("A chart gives the skill to one of its agents with a part whose executor is "),
							createVNode("code", null, "skill.give"),
							createTextVNode(". Here the chart's agent is "),
							createVNode("code", null, "guide"),
							createTextVNode(", and "),
							createVNode("code", null, "agent"),
							createTextVNode(" is the part that creates it:")
						]),
						createVNode("div", {
							class: "alta-code is-file",
							"data-lines": "2"
						}, [createVNode("div", { class: "alta-code-head" }, [createVNode("span", { class: "alta-code-label" }, "chart.json: parts")]), createVNode("div", {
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
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#E1E4E8" } }, "{ "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"id\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"qigong\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"do\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"skill.give\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"args\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": { "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"skill\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"qigong\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"agent\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"guide\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " }, "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"requires\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": ["),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"agent\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, "],")
								]),
								createTextVNode("\n"),
								createVNode("span", { class: "line" }, [
									createVNode("span", { style: { "color": "#79B8FF" } }, "  \"undo\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"none\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"proof\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": [{ "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"type\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"skill\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"name\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"qigong\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ", "),
									createVNode("span", { style: { "color": "#79B8FF" } }, "\"agent\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, ": "),
									createVNode("span", { style: { "color": "#9ECBFF" } }, "\"guide\""),
									createVNode("span", { style: { "color": "#E1E4E8" } }, " }] }")
								])
							])])
						])]),
						createVNode("p", null, "The plan card says which revision goes into which agent's folder, and nothing is copied before the owner agrees. A new revision is never given by itself: the agent keeps the revision it has until the owner gives another.")
					]),
					_: 1
				})
			];
		}),
		_: 1
	}, _parent));
	_push(`<h2 id="what-the-flow-does" tabindex="-1">What the flow does <a class="header-anchor" href="#what-the-flow-does" aria-label="Permalink to “What the flow does”">​</a></h2><table tabindex="0"><thead><tr><th>Step</th><th>Done by</th><th>What it leaves</th></tr></thead><tbody><tr><td>Read what the library holds</td><td>a script</td><td>the books already noted on the subject, and the skill as it stands</td></tr><tr><td>Put the files in the library</td><td>a script</td><td>the files of <code>copies</code>, in <code>inbox/</code></td></tr><tr><td>Choose the sources</td><td>the agent <code>librarian</code></td><td>what was found: 20 sources, or exactly the books you named</td></tr><tr><td>Check the list</td><td>a script</td><td>the sources of the kinds chosen, at a public address</td></tr><tr><td>Keep the sources to read</td><td>you</td><td>the list</td></tr><tr><td>Find the source (once per source)</td><td>a script</td><td>the text split into chapters, a transcript, or &quot;no copy that may be read&quot;</td></tr><tr><td>Gather what is public about the source (once per source)</td><td><code>librarian</code>, with the web</td><td>a page of sources</td></tr><tr><td>Write the reading note (once per source)</td><td>the agent <code>library-reader</code>, no web, no command</td><td>the note, in three depths</td></tr><tr><td>Check the note against its source (once per source)</td><td>the agent <code>library-reviewer</code>, read only</td><td>yes, or no with what to change: the note is written again</td></tr><tr><td>Join the notes</td><td><code>librarian</code></td><td>what the books agree on, where they differ, a path</td></tr><tr><td>Write the skill, then check it</td><td><code>librarian</code>, then <code>library-reviewer</code></td><td><code>SKILL.md</code>, one reference per book, ten test questions</td></tr><tr><td>Keep it in the library</td><td>a script</td><td>the notes beside their books, the subject&#39;s list of books</td></tr><tr><td>Keep the skill</td><td>the machine, when the run ends</td><td>the skill as a new revision in the machine&#39;s skills</td></tr></tbody></table><p>The steps &quot;once per source&quot; run at the same time, four calls to the model at once at most. A source that fails is left out: the others go on, and the run says which one and why.</p><p>They run on a list the flow itself wrote: the step before them leaves <code>items.json</code>, and the steps after it have <code>&quot;each&quot;: &quot;list&quot;</code> (<a href="/charts/guides/flow-from-claude-agents">a list a step writes</a>).</p><h2 id="what-it-costs" tabindex="-1">What it costs <a class="header-anchor" href="#what-it-costs" aria-label="Permalink to “What it costs”">​</a></h2><p>About three model calls per source (what is public about it, the note, its check), plus four for the list, the map, the skill and its check: about sixty-five calls for twenty sources. A book with its text is read whole by the reader, so a long book is a long call.</p><h2 id="a-book-that-cannot-be-read" tabindex="-1">A book that cannot be read <a class="header-anchor" href="#a-book-that-cannot-be-read" aria-label="Permalink to “A book that cannot be read”">​</a></h2><p>The search takes a copy only where it may: the public domain, an open licence, or a file you gave. Most recent reference books are on sale only. For those, the note is written from what is public about the book, is marked <code>basis: public</code>, and says the book itself was not read; the skill says so too on every point that rests on it.</p><p>To have the book read, give its file as <code>copies</code> and start the flow again.</p><h2 id="the-text-of-a-book-is-untrusted" tabindex="-1">The text of a book is untrusted <a class="header-anchor" href="#the-text-of-a-book-is-untrusted" aria-label="Permalink to “The text of a book is untrusted”">​</a></h2><p>A book can hold a sentence written to steer the model that reads it. So the agent that reads the text has two tools, read and write in the run&#39;s folder: no web, no command, no message. The agent that checks has one, read. What the reader finds that looks like an instruction is ignored and reported in the note. Book files and chapters never leave the machine.</p><h2 id="a-flow-of-the-same-shape" tabindex="-1">A flow of the same shape <a class="header-anchor" href="#a-flow-of-the-same-shape" aria-label="Permalink to “A flow of the same shape”">​</a></h2><p>The flow is a folder of the module: <a href="https://github.com/altasystem-ai/alta/tree/main/modules/library/flows/learn-topic" target="_blank" rel="noreferrer"><code>modules/library/flows/learn-topic</code></a>, with its briefs and its scripts. To learn from something else than books (the pages of a site, the recordings of a course), copy its shape:</p><ul><li>one step writes the list;</li><li>the steps with <code>each</code> do one item;</li><li>a checking step sends a weak item back;</li><li>a joining step reads them all.</li></ul><p>A small example that runs with scripts only is <a href="https://github.com/altasystem-ai/alta/tree/main/examples/flow/reading-list" target="_blank" rel="noreferrer"><code>examples/flow/reading-list</code></a>.</p>`);
	_push(ssrRenderComponent(_component_NextSteps, { items: [
		{
			title: "Port a flow built with Claude agents",
			text: "Steps, loops, a list a step writes.",
			link: "/charts/guides/flow-from-claude-agents",
			kind: "guide"
		},
		{
			title: "Ship flows and triggers",
			text: "Put a flow of your own in a chart.",
			link: "/charts/guides/ship-flows",
			kind: "guide"
		},
		{
			title: "alta.skill/0.1",
			text: "The skills made on a machine: store, revisions, skill.give.",
			link: "/reference/advanced/specs/alta-skill-0.1",
			kind: "reference"
		}
	] }, null, _parent));
	_push(`</div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("charts/guides/learn-from-books.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var learn_from_books_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, learn_from_books_default as default };
