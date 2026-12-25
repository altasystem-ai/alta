"""inbox: books the user supplies (owned copies) dropped into library/inbox/. Matches title/author/ISBN
from the file name and the EPUB/PDF metadata. fetch copies (never moves) the file into _sources/."""
import os, re

from .base import BaseChannel, cand, copy_in, is_isbn, score

EXTS = (".epub", ".pdf", ".docx", ".txt")


def epub_metadata(path):
    """(title, author, identifiers) from the EPUB's package file (a zip: META-INF/container.xml names it)."""
    import zipfile
    import xml.etree.ElementTree as ET
    local = lambda tag: tag.rsplit("}", 1)[-1]
    title, author, ids = [], [], []
    with zipfile.ZipFile(path) as z:
        container = ET.fromstring(z.read("META-INF/container.xml"))
        opf = next(e.get("full-path") for e in container.iter() if local(e.tag) == "rootfile" and e.get("full-path"))
        for e in ET.fromstring(z.read(opf)).iter():
            t = (e.text or "").strip()
            if not t:
                continue
            if local(e.tag) == "title": title.append(t)
            elif local(e.tag) == "creator": author.append(t)
            elif local(e.tag) == "identifier": ids.append(t)
    return " ".join(title), " ".join(author), ids


def file_meta(path):
    title = author = ""
    isbns = set()
    try:
        if path.endswith(".epub"):
            title, author, ids = epub_metadata(path)
            for i in ids:
                d = re.sub(r"[^\dXx]", "", i or "")
                if len(d) in (10, 13):
                    isbns.add(d)
        elif path.endswith(".pdf"):
            from pypdf import PdfReader
            m = PdfReader(path).metadata or {}
            title, author = str(m.get("/Title") or ""), str(m.get("/Author") or "")
    except Exception:
        pass
    return title, author, isbns


class Channel(BaseChannel):
    name = "inbox"
    legal_note = "Files the user owns or has the right to use, dropped by the user. Nothing is downloaded."
    network = False
    subdir = ""

    def folder(self):
        return os.path.join(self.library, "inbox", self.subdir)

    def available(self):
        return (True, f"folder {self.folder()}") if os.path.isdir(self.folder()) else (False, f"missing folder {self.folder()}")

    def files(self):
        out = []
        for dp, _dn, fns in os.walk(self.folder()):
            if self.subdir == "" and os.path.basename(dp) == "kindle":
                continue
            for f in fns:
                if f.lower().endswith(EXTS):
                    out.append(os.path.join(dp, f))
        return sorted(out)

    def search(self, query):
        isbn, digits = is_isbn(query)
        res = []
        for p in self.files():
            title, author, isbns = file_meta(p)
            base = os.path.basename(p)
            conf = 1.0 if isbn and (digits in isbns or digits in base) else (0.0 if isbn else score(query, base, title, author))
            if conf >= 0.5:
                res.append(self.described(p, title, author, conf))
        return res

    def described(self, p, title, author, confidence):
        return cand(self.name, os.path.relpath(p, self.folder()), title or os.path.basename(p), author,
                    fmt=os.path.splitext(p)[1][1:].lower(), licence="user-supplied copy",
                    url=p, confidence=confidence, downloadable=True)

    def from_id(self, ref):
        """The file an id names, read from the folder itself: no search has to come first."""
        p = next((p for p in self.files() if os.path.relpath(p, self.folder()) == ref.split(":", 1)[1]), None)
        if not p:
            return None
        title, author, _isbns = file_meta(p)
        return self.described(p, title, author, 1.0)

    def fetch(self, c, dest):
        p = os.path.realpath(os.path.join(self.folder(), c["id"].split(":", 1)[1]))
        if not p.startswith(os.path.realpath(self.folder()) + os.sep) or not os.path.isfile(p):
            raise RuntimeError("candidate is not a file inside the inbox")
        return copy_in(p, dest)
