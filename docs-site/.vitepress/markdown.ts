// Markdown extensions of the docs.
// 1. A code block that follows `<!-- example: <file>#<pointer> -->` prints the value read from that file at build time
//    (examples/ or docs-site/.generated/), never the text the page carries.
// 2. A code block whose info ends with `[label]` (```sh [Terminal], ```json [quests.json]) gets a visible label bar;
//    blocks longer than FOLD lines are folded, with a button to show them whole.
// 3. Inline code shows what the page wrote: `{{name}}` between backticks is a mark of a chart's file, never an
//    expression of the page. Without this, the page shows an empty code in its place and a `{{` left open stops the
//    build; the Markdown twin always had the text.
import type MarkdownIt from "markdown-it";
// @ts-ignore: plain ESM helper shared with the scripts and the tests
import { drawExamples } from "../scripts/lib.mjs";

export const FOLD = 40;
export const FOLD_MOBILE = 12;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function examplesPlugin(md: MarkdownIt) {
  md.core.ruler.before("normalize", "alta-examples", state => {
    if (!state.src.includes("<!-- example:")) return;
    const page = (state.env as { relativePath?: string })?.relativePath ?? "page";
    state.src = drawExamples(state.src, { source: `docs-site/${page}`, strict: false }).md;
  });

  const fence = md.renderer.rules.fence!;
  md.renderer.rules.fence = (tokens, idx, options, env, self) => {
    const token = tokens[idx];
    const label = /\[([^\]]+)\]\s*$/.exec(token.info)?.[1];
    const html = fence(tokens, idx, options, env, self);
    if (!label) return html;
    const lines = token.content.replace(/\n$/, "").split("\n").length;
    const kind = /^(terminal|output|sortie)$/i.test(label) ? label.toLowerCase() : "file";
    // Folded beyond FOLD lines on a desktop, beyond FOLD_MOBILE on a phone (CSS picks by width).
    const fold = `${lines > FOLD ? " fold-d" : ""}${lines > FOLD_MOBILE ? " fold-m" : ""}`;
    const folded = lines > FOLD_MOBILE;
    return `<div class="alta-code is-${kind}${fold}" data-lines="${lines}">`
      + `<div class="alta-code-head"><span class="alta-code-label">${esc(label)}</span></div>`
      + html
      + (folded ? `<button class="alta-code-unfold" type="button" aria-expanded="false" onclick="this.parentElement.classList.remove('fold-d','fold-m');this.setAttribute('aria-expanded','true')"><span class="en">Show all ${lines} lines</span><span class="fr">Afficher les ${lines} lignes</span></button>` : "")
      + `</div>`;
  };

  const code = md.renderer.rules.code_inline!;
  md.renderer.rules.code_inline = (tokens, idx, options, env, self) => code(tokens, idx, options, env, self).replace(/^<code/, "<code v-pre");
}
