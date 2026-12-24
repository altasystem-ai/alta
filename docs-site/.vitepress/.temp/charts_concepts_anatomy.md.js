import { resolveComponent, useSSRContext } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { t as _plugin_vue_export_helper_default } from "./plugin-vue_export-helper.DjkACiAr.js";
// docs-site/charts/concepts/anatomy.md
var __pageData = JSON.parse("{\"title\":\"Anatomy of a chart\",\"description\":\"A chart is a folder: chart.json and the files it names. What each section of chart.json is for, and what each kind must and must not hold.\",\"frontmatter\":{\"title\":\"Anatomy of a chart\",\"type\":\"concept\",\"description\":\"A chart is a folder: chart.json and the files it names. What each section of chart.json is for, and what each kind must and must not hold.\",\"head\":[[\"link\",{\"rel\":\"alternate\",\"type\":\"text/markdown\",\"href\":\"/charts/concepts/anatomy.md\"}]]},\"headers\":[],\"relativePath\":\"charts/concepts/anatomy.md\",\"filePath\":\"charts/concepts/anatomy.md\"}");
var _sfc_main = { name: "charts/concepts/anatomy.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
	const _component_ErrorRef = resolveComponent("ErrorRef");
	const _component_NextSteps = resolveComponent("NextSteps");
	_push(`<div${ssrRenderAttrs(_attrs)}><h1 id="anatomy-of-a-chart" tabindex="-1">Anatomy of a chart <a class="header-anchor" href="#anatomy-of-a-chart" aria-label="Permalink to “Anatomy of a chart”">​</a></h1><p>A chart is a folder named after its <code>id</code>: <code>chart.json</code> and the files it names (an agent&#39;s <code>SOUL.md</code>, an automation&#39;s message, a skill&#39;s <code>SKILL.md</code>). <code>chart.json</code> is the file the engine reads first. The others are text given to an agent, the files of a flow, or data for an app. Installing a chart from the community runs none of them. What a chart brings that runs afterwards is on the plan the owner agrees to: the scripts of a flow it ships, listed file by file with their digests, and the MCP servers it names, pinned packages the runtime starts.</p><p>This is a full agent chart: a morning brief that writes to its owner on the channel the owner chose.</p><div class="alta-code is-file fold-d fold-m" data-lines="164"><div class="alta-code-head"><span class="alta-code-label">morning-brief/chart.json</span></div><div class="language-json" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#E1E4E8;">{</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;schema&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;alta.chart/0.1&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;morning-brief&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;version&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;0.4.0&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;kind&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;agent&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;title&quot;</span><span style="color:#E1E4E8;">: { </span><span style="color:#79B8FF;">&quot;en&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Morning brief&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#79B8FF;">&quot;fr&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Point du matin&quot;</span><span style="color:#E1E4E8;"> },</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;summary&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;en&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;An agent that writes every morning.&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;fr&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Un agent qui écrit chaque matin.&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">  },</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;changes&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;en&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;It can read the inbox in its own browser, once signed in to mail.google.com.&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;fr&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Il peut lire la boîte mail dans son propre navigateur, une fois connecté à mail.google.com.&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">  },</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;author&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;someone&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;license&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;MIT&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;publisher&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;example-author&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;name&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Example Author&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;url&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;https://example.com&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">  },</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;homepage&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;https://example.com/morning-brief&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;keywords&quot;</span><span style="color:#E1E4E8;">: [</span><span style="color:#9ECBFF;">&quot;morning&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#9ECBFF;">&quot;brief&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#9ECBFF;">&quot;telegram&quot;</span><span style="color:#E1E4E8;">],</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;categories&quot;</span><span style="color:#E1E4E8;">: [</span><span style="color:#9ECBFF;">&quot;assistant&quot;</span><span style="color:#E1E4E8;">],</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;price&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;free&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;origin&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;community&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;source&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;git&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;https://git.example.org/someone/morning-brief&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;commit&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;0123456789abcdef0123456789abcdef01234567&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;sha256&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">  },</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;locality&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;cloud&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;support&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;platforms&quot;</span><span style="color:#E1E4E8;">: [{ </span><span style="color:#79B8FF;">&quot;os&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;macos&quot;</span><span style="color:#E1E4E8;"> }, { </span><span style="color:#79B8FF;">&quot;os&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;linux&quot;</span><span style="color:#E1E4E8;"> }],</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;hosted&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;ok&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">  },</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;resources&quot;</span><span style="color:#E1E4E8;">: { </span><span style="color:#79B8FF;">&quot;cpu&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#79B8FF;">1</span><span style="color:#E1E4E8;">, </span><span style="color:#79B8FF;">&quot;memory&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;2Gi&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#79B8FF;">&quot;disk&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;1Gi&quot;</span><span style="color:#E1E4E8;"> },</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;requires&quot;</span><span style="color:#E1E4E8;">: { </span><span style="color:#79B8FF;">&quot;charts&quot;</span><span style="color:#E1E4E8;">: [{ </span><span style="color:#79B8FF;">&quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;alta-os&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#79B8FF;">&quot;version&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;&gt;=0.1.0 &lt;1.0.0&quot;</span><span style="color:#E1E4E8;"> }] },</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;capabilities&quot;</span><span style="color:#E1E4E8;">: [</span><span style="color:#9ECBFF;">&quot;ask&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#9ECBFF;">&quot;install&quot;</span><span style="color:#E1E4E8;">],</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;needs&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;mind&quot;</span><span style="color:#E1E4E8;">: {},</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;channel&quot;</span><span style="color:#E1E4E8;">: { </span><span style="color:#79B8FF;">&quot;features&quot;</span><span style="color:#E1E4E8;">: [</span><span style="color:#9ECBFF;">&quot;push&quot;</span><span style="color:#E1E4E8;">] },</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;browser&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;why&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;en&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;To read the inbox before it writes the brief.&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;fr&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Pour lire la boîte mail avant d&#39;écrire le point.&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">      },</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;sites&quot;</span><span style="color:#E1E4E8;">: [</span><span style="color:#9ECBFF;">&quot;mail.google.com&quot;</span><span style="color:#E1E4E8;">],</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;optional&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#79B8FF;">true</span></span>
<span class="line"><span style="color:#E1E4E8;">    }</span></span>
<span class="line"><span style="color:#E1E4E8;">  },</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;values&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;hour&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;kind&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;text&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;label&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;en&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;At what time?&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;fr&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;À quelle heure ?&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">      },</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;default&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;07:30&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;pattern&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;^([01][0-9]|2[0-3]):[0-5][0-9]\$&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">    }</span></span>
<span class="line"><span style="color:#E1E4E8;">  },</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;agents&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#E1E4E8;">    {</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;brief&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;name&quot;</span><span style="color:#E1E4E8;">: { </span><span style="color:#79B8FF;">&quot;en&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Brief&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#79B8FF;">&quot;fr&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Brief&quot;</span><span style="color:#E1E4E8;"> },</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;summary&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;en&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;A short brief every morning, on the chosen channel.&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;fr&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Un court point chaque matin, sur le canal choisi.&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">      },</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;files&quot;</span><span style="color:#E1E4E8;">: [</span><span style="color:#9ECBFF;">&quot;SOUL.md&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#9ECBFF;">&quot;IDENTITY.md&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#9ECBFF;">&quot;AGENTS.md&quot;</span><span style="color:#E1E4E8;">],</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;model&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;need:mind&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;channel&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;need:channel&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;permissions&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;tools&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">          &quot;allow&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#9ECBFF;">            &quot;channel.send&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#9ECBFF;">            &quot;mcp.gbrain.recall&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#9ECBFF;">            &quot;web.browse&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">          ],</span></span>
<span class="line"><span style="color:#79B8FF;">          &quot;deny&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#9ECBFF;">            &quot;fs.write&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#9ECBFF;">            &quot;fs.edit&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#9ECBFF;">            &quot;shell.run&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">          ]</span></span>
<span class="line"><span style="color:#E1E4E8;">        },</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;channels&quot;</span><span style="color:#E1E4E8;">: [</span><span style="color:#9ECBFF;">&quot;need:channel&quot;</span><span style="color:#E1E4E8;">]</span></span>
<span class="line"><span style="color:#E1E4E8;">      },</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;wake&quot;</span><span style="color:#E1E4E8;">: [</span><span style="color:#9ECBFF;">&quot;morning-brief&quot;</span><span style="color:#E1E4E8;">]</span></span>
<span class="line"><span style="color:#E1E4E8;">    }</span></span>
<span class="line"><span style="color:#E1E4E8;">  ],</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;automations&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#E1E4E8;">    {</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;key&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;morning-brief&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;title&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;en&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Morning brief&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;fr&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Point du matin&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">      },</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;agent&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;brief&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;schedule&quot;</span><span style="color:#E1E4E8;">: { </span><span style="color:#79B8FF;">&quot;daily&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;\$hour&quot;</span><span style="color:#E1E4E8;"> },</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;message&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;automations/morning-brief.message.md&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;spends&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;model&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">    }</span></span>
<span class="line"><span style="color:#E1E4E8;">  ],</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;parts&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#E1E4E8;">    {</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;agent&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;do&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;agent.create&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;args&quot;</span><span style="color:#E1E4E8;">: { </span><span style="color:#79B8FF;">&quot;agent&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;brief&quot;</span><span style="color:#E1E4E8;"> },</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;requires&quot;</span><span style="color:#E1E4E8;">: [</span><span style="color:#9ECBFF;">&quot;need:mind&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#9ECBFF;">&quot;need:channel&quot;</span><span style="color:#E1E4E8;">],</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;undo&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;archive&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;proof&quot;</span><span style="color:#E1E4E8;">: [{ </span><span style="color:#79B8FF;">&quot;type&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;agent&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#79B8FF;">&quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;brief&quot;</span><span style="color:#E1E4E8;"> }]</span></span>
<span class="line"><span style="color:#E1E4E8;">    },</span></span>
<span class="line"><span style="color:#E1E4E8;">    {</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;schedule&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;do&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;automation.enable&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;args&quot;</span><span style="color:#E1E4E8;">: { </span><span style="color:#79B8FF;">&quot;key&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;morning-brief&quot;</span><span style="color:#E1E4E8;"> },</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;requires&quot;</span><span style="color:#E1E4E8;">: [</span><span style="color:#9ECBFF;">&quot;agent&quot;</span><span style="color:#E1E4E8;">],</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;undo&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;auto&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;proof&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#E1E4E8;">        {</span></span>
<span class="line"><span style="color:#79B8FF;">          &quot;type&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;automation&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">          &quot;key&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;morning-brief&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">          &quot;enabled&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#79B8FF;">true</span></span>
<span class="line"><span style="color:#E1E4E8;">        }</span></span>
<span class="line"><span style="color:#E1E4E8;">      ]</span></span>
<span class="line"><span style="color:#E1E4E8;">    }</span></span>
<span class="line"><span style="color:#E1E4E8;">  ],</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;proofs&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;installed&quot;</span><span style="color:#E1E4E8;">: [{ </span><span style="color:#79B8FF;">&quot;type&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;agent&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#79B8FF;">&quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;brief&quot;</span><span style="color:#E1E4E8;"> }],</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;ready&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#E1E4E8;">      { </span><span style="color:#79B8FF;">&quot;type&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;need&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#79B8FF;">&quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;channel&quot;</span><span style="color:#E1E4E8;"> },</span></span>
<span class="line"><span style="color:#E1E4E8;">      {</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;type&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;automation&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;key&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;morning-brief&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;enabled&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#79B8FF;">true</span></span>
<span class="line"><span style="color:#E1E4E8;">      }</span></span>
<span class="line"><span style="color:#E1E4E8;">    ],</span></span>
<span class="line"><span style="color:#79B8FF;">    &quot;alive&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#E1E4E8;">      {</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;ran&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;title&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">          &quot;en&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;The morning brief went out&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">          &quot;fr&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;Le point du matin est parti&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">        },</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;check&quot;</span><span style="color:#E1E4E8;">: {</span></span>
<span class="line"><span style="color:#79B8FF;">          &quot;type&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;automation&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">          &quot;key&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;morning-brief&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">          &quot;ranWithinHours&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#79B8FF;">26</span></span>
<span class="line"><span style="color:#E1E4E8;">        },</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;every&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;1h&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;repair&quot;</span><span style="color:#E1E4E8;">: [</span><span style="color:#9ECBFF;">&quot;rerun&quot;</span><span style="color:#E1E4E8;">],</span></span>
<span class="line"><span style="color:#79B8FF;">        &quot;part&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;schedule&quot;</span></span>
<span class="line"><span style="color:#E1E4E8;">      }</span></span>
<span class="line"><span style="color:#E1E4E8;">    ]</span></span>
<span class="line"><span style="color:#E1E4E8;">  },</span></span>
<span class="line"><span style="color:#79B8FF;">  &quot;repairs&quot;</span><span style="color:#E1E4E8;">: [</span></span>
<span class="line"><span style="color:#E1E4E8;">    {</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;id&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;rerun&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;kind&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;automation.rerun&quot;</span><span style="color:#E1E4E8;">,</span></span>
<span class="line"><span style="color:#79B8FF;">      &quot;args&quot;</span><span style="color:#E1E4E8;">: { </span><span style="color:#79B8FF;">&quot;key&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;morning-brief&quot;</span><span style="color:#E1E4E8;"> }</span></span>
<span class="line"><span style="color:#E1E4E8;">    }</span></span>
<span class="line"><span style="color:#E1E4E8;">  ]</span></span>
<span class="line"><span style="color:#E1E4E8;">}</span></span></code></pre></div><button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove(&#39;fold-d&#39;,&#39;fold-m&#39;);this.setAttribute(&#39;aria-expanded&#39;,&#39;true&#39;)"><span class="en">Show all 164 lines</span><span class="fr">Afficher les 164 lignes</span></button></div><p class="example-source"><a href="https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/morning-brief/chart.json">examples/chart-agent/morning-brief/chart.json</a></p><h2 id="the-sections" tabindex="-1">The sections <a class="header-anchor" href="#the-sections" aria-label="Permalink to “The sections”">​</a></h2><table tabindex="0"><thead><tr><th>Section</th><th>What it says</th><th>Page</th></tr></thead><tbody><tr><td><code>schema</code>, <code>id</code>, <code>version</code>, <code>kind</code></td><td>Which standard, which chart, which version (semver), which kind</td><td><a href="#kinds">below</a></td></tr><tr><td><code>title</code>, <code>summary</code>, <code>author</code>, <code>license</code>, <code>price</code></td><td>What the owner reads before anything else, in English and French</td><td><a href="/charts/concepts/trust">trust</a></td></tr><tr><td><code>origin</code>, <code>source</code></td><td>Who made it, and the commit and digest it is pinned to</td><td><a href="/charts/concepts/trust">trust</a></td></tr><tr><td><code>publisher</code>, <code>homepage</code>, <code>keywords</code>, <code>categories</code>, <code>changes</code></td><td>What helps a person find the chart in a catalog; all optional</td><td><a href="/reference/standards/chart">field reference</a></td></tr><tr><td><code>locality</code>, <code>external</code></td><td>How much it needs the network once installed, and the online services it talks to</td><td><a href="/charts/concepts/locality">locality</a></td></tr><tr><td><code>support</code>, <code>resources</code></td><td>The systems it runs on, and the smallest machine it needs</td><td><a href="#support-and-resources">below</a></td></tr><tr><td><code>requires</code></td><td>The charts it builds on, with version ranges</td><td><a href="/charts/concepts/dependencies">dependencies</a></td></tr><tr><td><code>capabilities</code></td><td>What the owner&#39;s server must allow (<code>install</code>, <code>setup</code>, <code>ask</code>)</td><td><a href="/charts/concepts/trust">trust</a></td></tr><tr><td><code>needs</code></td><td>A mind, a channel, a browser: named by kind, bound to a provider by the owner</td><td><a href="/charts/concepts/needs">needs</a></td></tr><tr><td><code>values</code></td><td>What the owner chooses</td><td><a href="/charts/concepts/values">values</a></td></tr><tr><td><code>signins</code></td><td>The accounts that are the chart&#39;s own</td><td><a href="/charts/concepts/sign-ins">sign-ins</a></td></tr><tr><td><code>agents</code>, <code>skills</code>, <code>automations</code>, <code>events</code>, <code>flows</code>, <code>mcp</code>, <code>services</code>, <code>hooks</code></td><td>What the chart adds</td><td><a href="/charts/concepts/overview">how it fits together</a></td></tr><tr><td><code>parts</code></td><td>The changes, in order, each with its undo and its proof</td><td><a href="/charts/concepts/parts">parts</a></td></tr><tr><td><code>proofs</code></td><td>How the machine shows it is installed, ready and still alive</td><td><a href="/charts/concepts/proofs">proofs</a></td></tr><tr><td><code>repairs</code></td><td>The fixes the chart may offer when a proof fails</td><td><a href="/charts/concepts/repairs">repairs</a></td></tr><tr><td><code>extensions</code></td><td>Data for an app, under the app&#39;s id; checked by the app, never run</td><td><a href="#kinds">below</a></td></tr></tbody></table><h2 id="kinds" tabindex="-1">Kinds <a class="header-anchor" href="#kinds" aria-label="Permalink to “Kinds”">​</a></h2><p><code>kind</code> is a closed list of nine values (`);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.kind" }, null, _parent));
	_push(`). Each kind has sections it must hold and sections it must not.</p><table tabindex="0"><thead><tr><th><code>kind</code></th><th>What it installs</th><th>Must have</th><th>Must not have</th></tr></thead><tbody><tr><td><code>agent</code></td><td>one agent</td><td><code>agents</code> with exactly one entry, <code>proofs.ready</code></td><td></td></tr><tr><td><code>team</code></td><td>several agents that work together</td><td><code>agents</code> with two entries or more, <code>proofs.ready</code></td><td></td></tr><tr><td><code>module</code></td><td>a capability around the agents: skills, commands, automations</td><td><code>parts</code>, <code>proofs.ready</code></td><td></td></tr><tr><td><code>package</code></td><td>a standalone tool a module uses: a command or an MCP server</td><td><code>package</code>, <code>proofs.installed</code></td><td><code>agents</code>, <code>automations</code></td></tr><tr><td><code>skill</code></td><td>one skill or a few</td><td><code>skills</code></td><td><code>agents</code>, <code>services</code></td></tr><tr><td><code>system</code></td><td>a layer of Alta OS itself</td><td>origin <code>alta</code></td><td></td></tr><tr><td><code>runtime</code></td><td>the runtime agents run on, and its adapter</td><td>origin <code>alta</code>, <code>runtime</code>, a part <code>runtime.install</code></td><td><code>agents</code>, <code>automations</code>, <code>skills</code></td></tr><tr><td><code>content</code></td><td>data for one app or several, and nothing else</td><td>one extension at least</td><td>anything that acts on the machine</td></tr><tr><td><code>bundle</code></td><td>several published charts, each as its own instance, after one consent</td><td><code>requires.charts</code> with 2 to 12 entries</td><td>anything of its own: agents, parts, values, needs, capabilities (`);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.bundle" }, null, _parent));
	_push(`)</td></tr></tbody></table><p>A <code>content</code> chart carries everything in <code>extensions[&quot;&lt;app id&gt;&quot;]</code>, which the app documents and checks. Its <code>parts</code> are <code>[]</code>, its <code>capabilities</code> are <code>[]</code>, and it has no agents, needs, sign-ins, automations or repairs (`);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.data-only" }, null, _parent));
	_push(`). An app that does not read an extension leaves it out and says so.</p><p>A <code>bundle</code> carries only the list of its members, and what it asks for is what they ask for: <a href="/charts/guides/bundle">Bundle a whole service</a>.</p><h2 id="the-rules-of-the-folder" tabindex="-1">The rules of the folder <a class="header-anchor" href="#the-rules-of-the-folder" aria-label="Permalink to “The rules of the folder”">​</a></h2><ul><li><strong>The folder name equals <code>id</code>.</strong> Paths inside the chart are relative and never leave the folder (`);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.path" }, null, _parent));
	_push(`).</li><li><strong>JSON, no comments.</strong> Any object may carry a <code>&quot;\$comment&quot;</code> string, which is ignored. A key the standard does not know is refused (`);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.unknown-key" }, null, _parent));
	_push(`).</li><li><strong>Every text exists in English and in French</strong> (`);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.texts" }, null, _parent));
	_push(`).</li><li><strong>Size limits</strong>: <code>chart.json</code> 256 KB, a text file 256 KB, the whole chart 20 MB (`);
	_push(ssrRenderComponent(_component_ErrorRef, { id: "chart.size" }, null, _parent));
	_push(`).</li></ul><h2 id="support-and-resources" tabindex="-1">Support and resources <a class="header-anchor" href="#support-and-resources" aria-label="Permalink to “Support and resources”">​</a></h2><p><code>support.platforms</code> lists the systems the chart runs on (<code>macos</code>, <code>linux</code>, <code>windows</code>), at least one. <code>resources</code> asks for cores, memory, disk or a GPU. These are requests, not limits: the engine does not isolate processes.</p><p>The owner&#39;s machine is measured, never guessed. A chart or a choice too big for it is shown greyed, with the reason; a resource that could not be measured is never refused.</p><div class="alta-code is-file" data-lines="1"><div class="alta-code-head"><span class="alta-code-label">chart.json: resources</span></div><div class="language-json" dir="ltr"><button title="Copy code" data-copied="Copied" class="copy"></button><span class="lang">json</span><pre class="shiki github-dark" style="background-color:#24292e;color:#e1e4e8;" tabindex="0" dir="ltr"><code><span class="line"><span style="color:#E1E4E8;">{ </span><span style="color:#79B8FF;">&quot;cpu&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#79B8FF;">1</span><span style="color:#E1E4E8;">, </span><span style="color:#79B8FF;">&quot;memory&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;2Gi&quot;</span><span style="color:#E1E4E8;">, </span><span style="color:#79B8FF;">&quot;disk&quot;</span><span style="color:#E1E4E8;">: </span><span style="color:#9ECBFF;">&quot;1Gi&quot;</span><span style="color:#E1E4E8;"> }</span></span></code></pre></div></div><p class="example-source"><a href="https://github.com/altasystem-ai/alta/blob/main/examples/chart-agent/morning-brief/chart.json">examples/chart-agent/morning-brief/chart.json#/resources</a></p>`);
	_push(ssrRenderComponent(_component_NextSteps, { items: [
		{
			title: "Values",
			text: "What the owner chooses, and how a chart refers to it.",
			link: "/charts/concepts/values",
			kind: "concept"
		},
		{
			title: "Package an agent",
			text: "Write these sections for one agent, from an empty folder.",
			link: "/charts/guides/agent",
			kind: "guide"
		},
		{
			title: "Every field of chart.json",
			text: "The generated field reference.",
			link: "/reference/standards/chart",
			kind: "reference"
		}
	] }, null, _parent));
	_push(`</div>`);
}
var _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
	const ssrContext = useSSRContext();
	(ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("charts/concepts/anatomy.md");
	return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
var anatomy_default = /*#__PURE__*/ _plugin_vue_export_helper_default(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export { __pageData, anatomy_default as default };
