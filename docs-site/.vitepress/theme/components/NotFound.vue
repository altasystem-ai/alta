<script setup lang="ts">
// The 404 page of a space. The host answers 404 for an address that leads nowhere and sends the space's 404.html (one
// per space: Cloudflare Pages takes the nearest, docs-site/scripts/preview.mjs does the same); nothing here redirects,
// so the status stays 404. A reader or an agent who guessed an address gets the pages most often wanted (the space's
// `lost` list in docs-site/scripts/sites.mjs, the ones that exist: ../../shared.ts, lostPages) and llms.txt, the index
// of every page as Markdown. VitePress renders a 404 page in the browser only, so the build writes the same list into
// 404.html (shared.ts, notFoundHtml) for a reader without scripts, an agent first of all: that copy is hidden where
// scripts run, and removed once this component is there.
import { computed, onMounted } from "vue";
import { useData } from "vitepress";
import { NOT_FOUND_WORDS, notFoundLinks, type Lost } from "../not-found.ts";
import { spaceOfBase } from "../site.ts";

const { lang, site, theme } = useData();
const at = computed(() => (lang.value === "fr" ? "fr" : "en"));
const words = computed(() => NOT_FOUND_WORDS[at.value]);
const links = computed(() => notFoundLinks(spaceOfBase(site.value.base), at.value, (theme.value.lost ?? []) as Lost[]));
onMounted(() => document.getElementById("alta-404-static")?.remove());
</script>

<template>
  <div class="alta-notfound">
    <p class="alta-notfound-code">404</p>
    <h1 class="alta-notfound-title">{{ words.title }}</h1>
    <p class="alta-notfound-lead">{{ words.lead }}</p>
    <ul class="alta-notfound-list">
      <li v-for="p in links.pages" :key="p.href"><a :href="p.href">{{ p.text }}</a></li>
      <li><a :href="links.llms">llms.txt</a>{{ words.llms }}</li>
    </ul>
    <p class="alta-notfound-home"><a :href="links.home">{{ words.home }}</a></p>
  </div>
</template>

<style>
/* Not scoped: the copy of this page in 404.html (shared.ts, notFoundHtml) takes the same rules. */
.alta-notfound { margin: 0 auto; padding: 4rem 1.5rem 6rem; max-width: 34rem; }
@media (min-width: 48rem) { .alta-notfound { padding: 6rem 2rem 9rem; } }
.alta-notfound-code { line-height: 1; font-size: 4rem; font-weight: 600; color: var(--alta-ink); }
.alta-notfound-title { padding-top: 0.75rem; line-height: 1.2; font-size: 1.5rem; font-weight: 700; color: var(--alta-ink); }
.alta-notfound-lead { margin-top: 1.25rem; color: var(--alta-soft); }
.alta-notfound-list { margin: 0.75rem 0 0; padding-left: 1.25rem; list-style: disc; }
.alta-notfound-list li { padding: 0.2rem 0; color: var(--alta-soft); }
.alta-notfound a { color: var(--alta-link); font-weight: 500; text-decoration: underline; text-underline-offset: 3px; }
.alta-notfound-home { margin-top: 1.5rem; }
/* Where scripts run, the component above shows the page: its copy in the HTML stays out of sight. */
@media (scripting: enabled) { #alta-404-static { display: none; } }
</style>
