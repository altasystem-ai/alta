<script setup lang="ts">
// The landing's terminal: the chart quickstart's three commands and what `alta` really prints, read from the generated
// outputs (docs-site/.generated/chart-quickstart, replayed with the real CLI and a sandboxed server by
// gen-chart-quickstart.mjs). `alta lint` and `alta install` are shown with their first and last lines. Decorative for
// assistive tech (the quickstart says the same in text). Lines appear one by one only without prefers-reduced-motion.
import newOut from "../../../.generated/chart-quickstart/new.txt?raw";
import lintOut from "../../../.generated/chart-quickstart/lint.txt?raw";
import installOut from "../../../.generated/chart-quickstart/install.txt?raw";

type Line = { kind: "cmd" | "out" | "ok" | "link" | "gap"; text: string };
const out = (s: string, kind: Line["kind"] = "out"): Line[] => s.trim().split("\n").map(text => ({ kind: /^ok\s/.test(text) ? "ok" : kind, text }));
const ends = (s: string): Line[] => { const l = out(s); return l.length > 2 ? [l[0], l[l.length - 1]] : l; };
const lines: Line[] = [
  { kind: "cmd", text: "alta chart new morning-brief --kind agent" }, ...out(newOut), { kind: "gap", text: "" },
  { kind: "cmd", text: "alta lint morning-brief" }, ...ends(lintOut), { kind: "gap", text: "" },
  { kind: "cmd", text: "alta install morning-brief" }, ...ends(installOut),
];
</script>

<template>
  <div class="alta-term" aria-hidden="true">
    <div class="alta-term-bar"><span class="alta-term-dots"><i /><i /><i /></span><span class="alta-term-title">my-project — zsh</span></div>
    <pre class="alta-term-body"><code><span v-for="(l, i) in lines" :key="i" class="alta-term-line" :class="`is-${l.kind}`" :style="{ '--i': i }"><template v-if="l.kind === 'cmd'"><span class="alta-term-prompt">$ </span>{{ l.text }}</template><template v-else-if="l.kind === 'ok'"><span class="alta-term-ok">ok</span>{{ l.text.slice(2) }}</template><template v-else>{{ l.text }}</template>
</span><span class="alta-term-line is-cmd" :style="{ '--i': lines.length }"><span class="alta-term-prompt">$ </span><span class="alta-term-cursor" /></span></code></pre>
  </div>
</template>
