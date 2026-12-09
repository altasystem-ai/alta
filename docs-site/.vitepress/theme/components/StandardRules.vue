<script setup lang="ts">
// The rules of `alta lint` for one standard, or several: <StandardRules standard="quests" />, standard="quests,steps".
// Each links to its section of the errors page of its space. Drawn from the SDK's rule tables
// (docs-site/.generated/fields/_rules.json, gen-fields.mjs).
import { computed } from "vue";
import { useData } from "vitepress";
import { hrefOn, spaceOfBase } from "../site.ts";
import rules from "../../../.generated/fields/_rules.json";

const props = defineProps<{ standard: string }>();
const { lang, site } = useData();
type Rule = { id: string; standard: string; space: string; summary: string; anchor: string };
const list = computed(() => props.standard.split(",").flatMap(s => (rules as Rule[]).filter(r => r.standard === s.trim())));
const href = (r: Rule) => hrefOn(spaceOfBase(site.value.base), r.space && r.space !== "protocol" ? r.space : "docs", `${lang.value === "fr" ? "/fr" : ""}/reference/errors#${r.anchor}`);
const md = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/`([^`]+)`/g, "<code>$1</code>");
</script>

<template>
  <ul class="alta-rules">
    <li v-for="r in list" :key="r.id">
      <a class="alta-errorref" :href="href(r)"><code>{{ r.id }}</code></a>
      <span v-html="md(r.summary)" />
    </li>
  </ul>
</template>
