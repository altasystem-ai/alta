// "How to add one", shared by the Apps page and the Flows page when it has no flow: a titled section, a line, numbered
// steps (each a sentence, then a folder drawn as a tree or a command), and links to the docs (they open in the browser).
export interface HowStep { text: string; tree?: string; command?: string }
export interface HowLink { href: string; words: string; strong?: boolean }

export function Command({ text }: { text: string }) {
  return <pre className="how-cmd"><span className="how-cmd-prompt" aria-hidden="true">$</span><code>{text}</code></pre>;
}

export function HowTo({ id, title, lead, steps, links }: { id: string; title: string; lead: string; steps: HowStep[]; links: HowLink[] }) {
  return (
    <section className="section how" aria-labelledby={id}>
      <h2 id={id} className="section-h2">{title}</h2>
      <p className="how-lead">{lead}</p>
      <ol className="how-steps">
        {steps.map((s, i) => (
          <li key={i}>
            <span className="how-step-n" aria-hidden="true">{i + 1}</span>
            <div>
              <p>{s.text}</p>
              {s.tree && <pre className="how-tree" aria-hidden="true">{s.tree}</pre>}
              {s.command && <Command text={s.command} />}
            </div>
          </li>
        ))}
      </ol>
      <p className="how-links">
        {links.map(l => (
          <a key={l.href} className={l.strong ? "link link-strong" : "link"} href={l.href} target="_blank" rel="noreferrer">{l.words} ↗</a>
        ))}
      </p>
    </section>
  );
}
