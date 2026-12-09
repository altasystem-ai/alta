<script setup lang="ts">
// The rules of `alta lint` for one standard: <StandardRules standard="quests" />. Each links to its section of the
// errors page. Drawn from the SDK's rule table (docs-site/.generated/fields/_rules.json, gen-fields.mjs).
import { computed } from "vue";
import { useData } from "vitepress";
import { hrefOn, type AltaSite } from "../site.ts";
import rules from "../../../.generated/fields/_rules.json";

const props = defineProps<{ standard: string }>();
const { lang, theme } = useData();
const list = computed(() => (rules as { id: string; standard: string; summary: string; anchor: string }[]).filter(r => r.standard === props.standard));
const href = (anchor: string) => hrefOn((theme.value as { altaSite?: AltaSite }).altaSite, "docs", `${lang.value === "fr" ? "/fr" : ""}/reference/errors#${anchor}`);
const md = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/`([^`]+)`/g, "<code>$1</code>");
</script>

<template>
  <ul class="alta-rules">
    <li v-for="r in list" :key="r.id">
      <a class="alta-errorref" :href="href(r.anchor)"><code>{{ r.id }}</code></a>
      <span v-html="md(r.summary)" />
    </li>
  </ul>
</template>
