// A link as a QR code, to open it on a phone (a sign-in from a machine where copying a link is awkward: a VM, a
// screen shared, a TV). Drawn as SVG nodes, never as markup built from the link; one path, the dark modules.
import qrcode from "./vendor/qrcode.mjs";

const SVG = "http://www.w3.org/2000/svg";

/** An <svg> of the QR code of `text` (error correction M, a 4-module quiet zone), sized by CSS. */
export function qrSvg(text: string, label: string): SVGSVGElement {
  const q = qrcode(0, "M");
  q.addData(text, "Byte");
  q.make();
  const n = q.getModuleCount(), pad = 4, size = n + pad * 2;
  let d = "";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + pad} ${r + pad}h1v1h-1z`;
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("viewBox", `0 0 ${size} ${size}`);
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", label);
  svg.setAttribute("shape-rendering", "crispEdges");
  const bg = document.createElementNS(SVG, "rect");
  bg.setAttribute("width", String(size)); bg.setAttribute("height", String(size)); bg.setAttribute("fill", "#fff");
  const path = document.createElementNS(SVG, "path");
  path.setAttribute("d", d); path.setAttribute("fill", "#000");
  svg.append(bg, path);
  return svg;
}
