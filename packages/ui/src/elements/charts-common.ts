// What the Charts elements share: a chart's own files (its icon, its previews), read through the page's source with
// its token (an <img src> could not send it) and shown from a data address (the page's policy allows `data:` images,
// not `blob:`), kept for the page's life; and the tile of a
// chart, its icon or its first letter while the icon is read or when it has none.
import type { SystemSource } from "../../../ui-core/src/index";

const urls = new Map<string, Promise<string | undefined>>();

/** The address of a chart's file to show, read once per page. */
export function chartFileUrl(source: SystemSource | undefined, chart: string, file: string | undefined): Promise<string | undefined> {
  if (!source?.file || !file || typeof FileReader !== "function") return Promise.resolve(undefined);
  const key = `${chart}\n${file}`;
  let p = urls.get(key);
  if (!p) {
    p = source.file(chart, file).then(b => (b ? dataUrl(b) : undefined), () => undefined);
    urls.set(key, p);
  }
  return p;
}

/** Fills a tile with a chart's icon (an <img>, no text alternative: its name is beside it), else its first letter. */
export function chartTile(box: HTMLElement, source: SystemSource | undefined, chart: string, icon: string | undefined, name: string) {
  const want = `${chart}/${icon ?? ""}`;
  if (box.dataset.tile === want) return;
  box.dataset.tile = want;
  box.textContent = [...name.trim()][0]?.toUpperCase() ?? "";
  void chartFileUrl(source, chart, icon).then(url => {
    if (!url || box.dataset.tile !== want) return;
    const img = document.createElement("img");
    img.src = url; img.alt = ""; img.decoding = "async";
    box.replaceChildren(img);
  });
}

const dataUrl = (b: Blob) => new Promise<string | undefined>(ok => {
  const r = new FileReader();
  r.onload = () => ok(typeof r.result === "string" ? r.result : undefined);
  r.onerror = () => ok(undefined);
  r.readAsDataURL(b);
});
