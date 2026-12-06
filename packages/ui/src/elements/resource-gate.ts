// <alta-resource-gate>: what a choice or a step needs of the machine, against what the server measured
// (docs/ui/COMPONENTS.md §9). "Needs 16 GB of memory (this machine: 8 GB)." A resource that was not measured is
// never refused.
import { parseBytes, parseCpu, type Resources } from "../../../../core/platform/resources";
import { gate, textOf, type StringKey } from "../../../ui-core/src/index";
import { AltaElement } from "../base";

const GB = 2 ** 30;
const gbText = (b: number, fr: boolean) => `${Math.round(b / GB)} ${fr ? "Go" : "GB"}`;

export class AltaResourceGate extends AltaElement {
  static component = "resource-gate";
  static get observedAttributes() { return ["lang", "as"]; }
  resources?: Resources;

  protected render() {
    const g = gate(this.resources, this.hostOf);
    this.setState(g.state);
    const as = this.getAttribute("as") === "chips" ? "chips" : "sentence";
    this.data("as", as);
    const lang = this.langOf, fr = lang === "fr";
    if (as === "sentence") {
      const s = this.node("sentence", "p");
      this.text(s, g.state === "short" ? textOf(g.why, lang) : this.t(g.state === "ok" ? "gate.ok" : "gate.unmeasured"));
      this.attr(this, "role", g.state === "short" ? "note" : null);
      this.root([s]);
      return;
    }
    const r = this.resources ?? {};
    const shortKeys = new Set(g.short.map(x => x.key));
    const chips: HTMLElement[] = [];
    const add = (key: string, value: string) => {
      const c = this.node(`chip-${key}`, "span", "chip", { "data-key": key });
      this.data("short", shortKeys.has(key as never) ? true : null, c);
      this.text(c, `${this.t(`gate.key.${key}` as StringKey)} ${value}`);
      chips.push(c);
    };
    if (r.cpu !== undefined) add("cpu", String(parseCpu(r.cpu) ?? r.cpu));
    if (r.memory !== undefined) add("memory", gbText(parseBytes(r.memory) ?? 0, fr));
    if (r.disk !== undefined) add("disk", gbText(parseBytes(r.disk) ?? 0, fr));
    if (r.gpu) add("gpu", "");
    if (r.arch?.length) add("arch", r.arch.join(" / "));
    this.root(chips);
  }
}
