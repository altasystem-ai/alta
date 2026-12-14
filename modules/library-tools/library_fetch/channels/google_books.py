"""google_books: Google Books API (metadata + free downloads only).
Downloads only when accessInfo says the volume is public domain and offers an epub/pdf downloadLink.
Everything else is metadata (ISBN, year, title) useful to other channels.
API key optional but in practice needed: the keyless quota is shared and is often 0 (HTTP 429, seen
2026-11-23). Config: google_books: {api_key_keychain: "<keychain service name>"}; the key is read
with `security find-generic-password -s <name> -w` (macOS), never stored in the config file.
Non-macOS: google_books: {api_key_env: "<ENV VAR NAME>"} reads the key from that environment variable."""
import os, subprocess

from .base import BaseChannel, cand, download, get_json, is_isbn, score

API = "https://www.googleapis.com/books/v1/volumes"


class Channel(BaseChannel):
    name = "google_books"
    legal_note = "Downloads only public-domain volumes with a downloadLink in accessInfo; otherwise metadata only."

    def key(self):
        env = self.cfg.get("api_key_env")
        if env:
            return os.environ.get(env) or None
        svc = self.cfg.get("api_key_keychain")
        if not svc:
            return None
        r = subprocess.run(["/usr/bin/security", "find-generic-password", "-s", svc, "-w"], capture_output=True, text=True)
        return r.stdout.strip() or None if r.returncode == 0 else None

    def available(self):
        env = self.cfg.get("api_key_env")
        if env:
            return (True, f"API key in env {env}") if os.environ.get(env) else (False, f"env {env} empty")
        svc = self.cfg.get("api_key_keychain")
        if not svc:
            return True, "no API key configured (keyless quota is often 0)"
        r = subprocess.run(["/usr/bin/security", "find-generic-password", "-s", svc], capture_output=True)
        return (True, f"API key in keychain '{svc}'") if r.returncode == 0 else (False, f"keychain item '{svc}' missing")

    def params(self, extra):
        k = self.key()
        return {**extra, **({"key": k} if k else {})}

    def health(self):
        try:
            get_json(API, params=self.params({"q": "isbn:9780141439518", "maxResults": 1}), timeout=20)
            return True, "googleapis OK"
        except Exception as e:
            return False, f"googleapis: {getattr(e, 'code', '')} {str(e)[:80]}"

    def search(self, query):
        isbn, d = is_isbn(query)
        data = get_json(API, params=self.params({"q": f"isbn:{d}" if isbn else query, "maxResults": 10}), timeout=30)
        res = []
        for v in data.get("items") or []:
            vi, ai = v.get("volumeInfo") or {}, v.get("accessInfo") or {}
            link = (ai.get("epub") or {}).get("downloadLink") or (ai.get("pdf") or {}).get("downloadLink") or ""
            fmt = "epub" if (ai.get("epub") or {}).get("downloadLink") else ("pdf" if link else "")
            pd = ai.get("publicDomain") is True
            author = "; ".join(vi.get("authors") or [])
            res.append(cand(self.name, v.get("id"), vi.get("title"), author, (vi.get("publishedDate") or "")[:4] or None,
                            fmt=fmt or "metadata", licence="public domain (Google Books accessInfo)" if pd else "in copyright / unknown",
                            url=link or vi.get("infoLink", ""), confidence=1.0 if isbn else score(query, vi.get("title"), author),
                            downloadable=pd and bool(link),
                            note="" if pd and link else "metadata only (ISBNs: " + ", ".join(
                                i.get("identifier", "") for i in vi.get("industryIdentifiers") or []) + ")"))
        return res

    def fetch(self, c, dest):
        return download(c["url"], dest, f"gbooks-{c['id'].split(':', 1)[1]}.{c['format']}")
