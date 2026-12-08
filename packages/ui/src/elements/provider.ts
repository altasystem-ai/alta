// <alta-provider>: gives its descendants a client, a language, the machine (`host`), word overrides and classes, the
// style of the words (`register="impersonal"`: addresses nobody; `words="neutral"`: no quest, world or game), and sets
// the theme, the scheme and motion for everything inside it. No look, no state: `display: contents`.
import type { AltaClient } from "../../../ui-core/src/client";
import type { StringTables } from "../../../ui-core/src/index";
import type { Host } from "../../../../core/platform/platform";
import type { ClassMap } from "../config";

export const THEMES = ["galaxy", "alta"] as const;
export const SCHEMES = ["light", "dark", "auto"] as const;

export class AltaProvider extends HTMLElement {
  static get observedAttributes() { return ["theme", "scheme", "motion", "register", "words"]; }
  client?: AltaClient;
  host?: Host;
  strings?: StringTables;
  classes?: ClassMap;

  connectedCallback() {
    this.dataset.aui = "provider";
    this.style.display = "contents";
    this.paint();
  }
  attributeChangedCallback() { this.paint(); }

  /** theme → data-aui-theme, scheme → data-aui-scheme ("auto": follows the system), motion "off" → data-motion. */
  private paint() {
    const theme = this.getAttribute("theme");
    if (theme) this.dataset.auiTheme = theme; else delete this.dataset.auiTheme;
    const scheme = this.getAttribute("scheme");
    if (scheme && scheme !== "auto") this.dataset.auiScheme = scheme; else delete this.dataset.auiScheme;
    if (this.getAttribute("motion") === "off") this.dataset.motion = "off"; else delete this.dataset.motion;
    // Descendants read the provider at render: tell them something changed.
    for (const el of this.querySelectorAll<HTMLElement & { requestRender?: () => void }>("[data-aui]")) el.requestRender?.();
  }
}
