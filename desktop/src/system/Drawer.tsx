// The drawer of System's pages (accounts, sources): over the right edge, the page dimmed behind it. Escape, the close
// link and a click on the dimmed page close it; its title takes the focus when it opens. Its contents are the page's.
import { useEffect, useRef } from "react";

export function Drawer({ label, crumb, title, lead, onClose, foot, children, name }: {
  label: string; crumb: string; title: string; lead?: React.ReactNode; onClose(): void; foot?: React.ReactNode; children: React.ReactNode; name: string;
}) {
  const head = useRef<HTMLHeadingElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  // Once, when it opens: the page behind is drawn again each time it reads the machine (a new `onClose` each time), and
  // the focus never leaves a field being typed in.
  useEffect(() => {
    head.current?.focus();
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); close.current(); } };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, []);
  return (
    <div className="sys-drawer-wrap" data-drawer={name}>
      <div className="sys-drawer-scrim" onClick={onClose} aria-hidden="true" />
      <aside className="sys-drawer" role="dialog" aria-modal="true" aria-label={label}>
        <div className="sys-drawer-body">
          <p className="sys-drawer-crumb">{crumb}</p>
          <h2 className="sys-drawer-title" ref={head} tabIndex={-1}>{title}</h2>
          {lead && <p className="sys-drawer-lead">{lead}</p>}
          {children}
        </div>
        {foot && <div className="sys-drawer-foot">{foot}</div>}
      </aside>
    </div>
  );
}
