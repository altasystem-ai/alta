"""kindle: the user's Kindle files, copied as-is (DRM is never removed).

Accepted (placed by the user in library/inbox/kindle/):
  - personal documents the user sent to Kindle themselves (their own EPUB/PDF/TXT),
  - the highlights file "My Clippings.txt" (copied from the device) -> one TXT of a book's highlights,
  - highlight exports (HTML/TXT from Kindle notebook) saved as .txt.
  - Kindle store files (.azw, .azw3, .kfx, .mobi) the user owns: copied as-is, flagged drm: true, for sending
    back to a Kindle. They stay protected: no chapters or notes can be built from them.
This channel never strips, bypasses or converts DRM.
"""
import os, re

from .base import DRM_EXTS, cand, score
from .inbox import Channel as Inbox



def clippings(path):
    """Parse My Clippings.txt -> {book title line: [highlight text, ...]}."""
    books = {}
    with open(path, encoding="utf-8-sig", errors="replace") as f:
        for block in f.read().split("=========="):
            lines = [l.strip() for l in block.strip().splitlines() if l.strip()]
            if len(lines) >= 3:
                books.setdefault(lines[0], []).append(" ".join(lines[2:]))
    return books


class Channel(Inbox):
    name = "kindle"
    legal_note = ("Personal documents, highlight exports and the user's own Kindle store files (copied as-is, "
                  "never decrypted).")
    subdir = "kindle"

    def search(self, query):
        res = super().search(query)
        res = [r for r in res if not os.path.basename(r["url"]).lower().startswith("my clippings")]
        for r in res:
            r["licence"] = "user-supplied personal document"
        for dp, _dn, fns in os.walk(self.folder()):
            for fn in fns:
                p = os.path.join(dp, fn)
                if fn.lower().startswith("my clippings") and fn.lower().endswith(".txt"):
                    for title, hl in clippings(p).items():
                        conf = score(query, title)
                        if conf >= 0.5:
                            rel = os.path.relpath(p, self.folder())
                            res.append(cand(self.name, f"{rel}#{title}", title, fmt="txt", licence="user's own highlights",
                                            url=p, confidence=conf, downloadable=True,
                                            note=f"{len(hl)} highlights only, not the book text"))
                elif fn.lower().endswith(DRM_EXTS) and score(query, fn) >= 0.5:
                    res.append(cand(self.name, os.path.relpath(p, self.folder()), fn, fmt=fn.rsplit(".", 1)[1],
                                    licence="user-owned Kindle file", url=p, confidence=score(query, fn), downloadable=True,
                                    note="DRM-protected: copied as-is for a Kindle; no chapters or notes"))
        return res

    def fetch(self, c, dest):
        nid = c["id"].split(":", 1)[1]
        if "#" in nid:
            rel, title = nid.split("#", 1)
            p = os.path.realpath(os.path.join(self.folder(), rel))
            if not p.startswith(os.path.realpath(self.folder()) + os.sep):
                raise RuntimeError("candidate outside the kindle inbox")
            hl = clippings(p).get(title) or []
            os.makedirs(dest, exist_ok=True)
            out = os.path.join(dest, "kindle-highlights.txt")
            with open(out, "w", encoding="utf-8") as f:
                f.write(f"Highlights: {title}\n\n" + "\n\n".join(hl) + "\n")
            return out
        return super().fetch(c, dest)
