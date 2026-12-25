// The words of an agent, read as markdown into a small tree the page draws element by element (Markdown.tsx). Safe by
// construction: the tree holds text and a closed set of kinds, never markup. HTML written in the text stays text; a
// link keeps its address only when it is http, https or mailto, else it is drawn as its words. What is not closed yet
// (a fence still open while the answer streams, a `**` alone) is shown as it is.
export type Inline =
  | string
  | { t: "code"; text: string }
  | { t: "b"; c: Inline[] }
  | { t: "i"; c: Inline[] }
  | { t: "a"; href: string; c: Inline[] };
export type Block =
  | { t: "p"; c: Inline[] }
  | { t: "h"; level: 1 | 2 | 3 | 4 | 5 | 6; c: Inline[] }
  | { t: "code"; lang?: string; text: string }
  | { t: "ul"; items: Inline[][] }
  | { t: "ol"; start: number; items: Inline[][] }
  | { t: "quote"; c: Block[] }
  | { t: "hr" };

/** The address of a link, when the page may follow it: http, https or mailto, nothing else. */
export function safeHref(raw: string): string | undefined {
  const href = raw.trim();
  // A control character or a space hides a scheme from a reader: refused.
  if (/[\u0000-\u0020\u007f]/.test(href)) return undefined;
  return /^(https?:\/\/|mailto:)[^\s]+$/i.test(href) ? href : undefined;
}

const push = (out: Inline[], x: Inline) => {
  if (typeof x === "string" && typeof out.at(-1) === "string") out[out.length - 1] = (out.at(-1) as string) + x;
  else if (x !== "") out.push(x);
};

/** One line of words: code, bold, italic, links; everything else is text. */
export function inline(src: string, depth = 0): Inline[] {
  const out: Inline[] = [];
  /** Per mark, up to where nothing closes it: read once, so that a text of marks left open is still one pass. */
  const open: Record<string, number> = {};
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (ch === "\\" && i + 1 < src.length && /[\\`*_[\]()#>~-]/.test(src[i + 1])) { push(out, src[i + 1]); i += 2; continue; }
    if (ch === "`") {
      const run = /^`+/.exec(src.slice(i))![0];
      const end = src.indexOf(run, i + run.length);
      if (end > 0) { push(out, { t: "code", text: src.slice(i + run.length, end).replace(/^ (.+) $/, "$1") }); i = end + run.length; continue; }
      push(out, run); i += run.length; continue;
    }
    if (depth < 6 && (ch === "*" || ch === "_")) {
      const two = src[i + 1] === ch;
      const mark = two ? ch + ch : ch;
      // `_` inside a word is a letter of it (snake_case).
      const inWord = ch === "_" && i > 0 && /[\p{L}\p{N}]/u.test(src[i - 1]);
      const end = inWord || /\s/.test(src[i + mark.length] ?? " ") || i + mark.length <= (open[mark] ?? -1) ? -1 : closing(src, mark, i + mark.length, open);
      if (end > 0) { { const c = inline(src.slice(i + mark.length, end), depth + 1); push(out, two ? { t: "b", c } : { t: "i", c }); } i = end + mark.length; continue; }
      push(out, mark); i += mark.length; continue;
    }
    if (depth < 6 && ch === "[") {
      const m = /^\[((?:[^\[\]\\]|\\.)*)\]\(([^()\s]*)\)/.exec(src.slice(i));
      if (m) {
        const href = safeHref(m[2]), words = inline(m[1], depth + 1);
        if (href) push(out, { t: "a", href, c: words }); else for (const w of words) push(out, w);
        i += m[0].length; continue;
      }
    }
    push(out, ch); i++;
  }
  return out;
}

/** Where `mark` closes after `from`: after a word, not inside code; -1 when it does not, `open` then says up to where. */
function closing(src: string, mark: string, from: number, open: Record<string, number>): number {
  const none = (at: number) => { open[mark] = at; return -1; };
  for (let i = from; i < src.length; i++) {
    if (src[i] === "`") { const e = src.indexOf("`", i + 1); if (e < 0) return none(i); i = e; continue; }
    if (!src.startsWith(mark, i)) continue;
    // A single mark meets a double one: bold inside italic, passed over whole.
    if (mark.length === 1 && src[i + 1] === mark) { const e = src.indexOf(mark + mark, i + 2); if (e < 0) return none(i); i = e + 1; continue; }
    if (i === from || /\s/.test(src[i - 1])) continue;
    if (mark === "_" && /[\p{L}\p{N}]/u.test(src[i + 1] ?? "")) continue;
    return i;
  }
  return none(src.length);
}

const FENCE = /^ {0,3}(`{3,}|~{3,})\s*([\w+#.-]*)\s*$/;
const HEAD = /^ {0,3}(#{1,6})\s(.*)$/;
/** The words of a heading, without the signs that may close it (`# Title ##`). */
const headWords = (raw: string) => {
  const s = raw.trim();
  let e = s.length;
  while (e > 0 && s[e - 1] === "#") e--;
  return e === 0 || /\s/.test(s[e - 1]) ? s.slice(0, e).trimEnd() : s;
};
const UL = /^ {0,3}[-*+]\s+(.*)$/;
const OL = /^ {0,3}(\d{1,9})[.)]\s+(.*)$/;
const HR = /^ {0,3}([-*_])(?:\s*\1){2,}\s*$/;
const QUOTE = /^ {0,3}>\s?(.*)$/;

/** The words of an agent as blocks. Never throws; a text of any length is read in one pass. */
export function markdown(src: string, depth = 0): Block[] {
  const lines = src.replace(/\r\n?/g, "\n").split("\n");
  const out: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    const fence = FENCE.exec(line);
    if (fence) {
      const body: string[] = [];
      for (i++; i < lines.length && !new RegExp(`^ {0,3}${fence[1][0]}{${fence[1].length},}\\s*$`).test(lines[i]); i++) body.push(lines[i]);
      i++;
      out.push({ t: "code", ...(fence[2] ? { lang: fence[2] } : {}), text: body.join("\n") });
      continue;
    }
    const head = HEAD.exec(line);
    if (head) { out.push({ t: "h", level: head[1].length as 1, c: inline(headWords(head[2])) }); i++; continue; }
    if (HR.test(line)) { out.push({ t: "hr" }); i++; continue; }
    if (QUOTE.test(line) && depth < 4) {
      const body: string[] = [];
      for (; i < lines.length && QUOTE.test(lines[i]); i++) body.push(QUOTE.exec(lines[i])![1]);
      out.push({ t: "quote", c: markdown(body.join("\n"), depth + 1) });
      continue;
    }
    const list = UL.test(line) ? UL : OL.test(line) ? OL : undefined;
    if (list) {
      const items: string[] = [];
      const start = list === OL ? Number(OL.exec(line)![1]) : 1;
      for (; i < lines.length; i++) {
        const m = list.exec(lines[i]);
        if (m) items.push(m[list === OL ? 2 : 1]);
        // A line set back under an item goes on with it.
        else if (lines[i].trim() && /^\s{2,}/.test(lines[i]) && !FENCE.test(lines[i])) items[items.length - 1] += `\n${lines[i].trim()}`;
        else break;
      }
      out.push(list === OL ? { t: "ol", start, items: items.map(x => inline(x)) } : { t: "ul", items: items.map(x => inline(x)) });
      continue;
    }
    const para: string[] = [];
    for (; i < lines.length && lines[i].trim() && !FENCE.test(lines[i]) && !HEAD.test(lines[i]) && !HR.test(lines[i]) && !(depth < 4 && QUOTE.test(lines[i])) && !(para.length && (UL.test(lines[i]) || OL.test(lines[i]))); i++) para.push(lines[i].trim());
    out.push({ t: "p", c: inline(para.join("\n")) });
  }
  return out;
}
