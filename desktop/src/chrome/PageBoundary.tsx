// The guard around the page shown: an error a page meets while it renders stops that page only. The left bar stays,
// and in the page's place a notice says which page stopped, the error as it was met, a way to try again and a way back
// to System. A new address (another page, or the same page again) clears it.
//
// Props: lang, page (the page's name, already in words), at (the address it guards: a change clears the error),
// children (the page).
import { Component, type ReactNode } from "react";
import { tr, type Lang } from "../i18n/strings";

export interface PageBoundaryProps { lang: Lang; page: string; at: string; children: ReactNode }
interface State { error?: unknown; at: string }

/** What the notice says of an error: its message, one line, 300 characters at most. */
export const errorLine = (e: unknown): string => String(e instanceof Error ? e.message : e).replace(/\s+/g, " ").trim().slice(0, 300);

/** The notice in the page's place. */
export function PageStopped({ lang, page, error, retry }: { lang: Lang; page: string; error: unknown; retry?: () => void }) {
  return (
    <main className="main" id="page-stopped" data-part="page-stopped">
      <div className="page">
        <div className="notice" role="alert">
          <p><strong>{tr(lang, "boundary.title", { page })}</strong></p>
          <p>{tr(lang, "boundary.lead")}</p>
          <p><code data-part="error">{errorLine(error)}</code></p>
          <p>
            <button type="button" className="aui-button" onClick={retry}>{tr(lang, "boundary.retry")}</button>{" "}
            <a href="#system" data-part="back">{tr(lang, "boundary.back", { page: tr(lang, "nav.settings") })}</a>
          </p>
        </div>
      </div>
    </main>
  );
}

export class PageBoundary extends Component<PageBoundaryProps, State> {
  state: State = { at: this.props.at };
  static getDerivedStateFromError(error: unknown): Partial<State> { return { error: error ?? new Error("unknown error") }; }
  static getDerivedStateFromProps(p: PageBoundaryProps, s: State): Partial<State> | null {
    return p.at !== s.at ? { at: p.at, error: undefined } : null;
  }
  componentDidCatch(error: unknown) { console.error(`page ${this.props.page}: ${errorLine(error)}`); }
  render() {
    if (this.state.error === undefined) return this.props.children;
    return <PageStopped lang={this.props.lang} page={this.props.page} error={this.state.error} retry={() => this.setState({ error: undefined })} />;
  }
}
