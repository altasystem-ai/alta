"""local_folder: minimal example connector (no network). Copy it to $ALTA_LIBRARY_CHANNELS_DIR/,
rename file + `name`, and adapt. Serves PDF/EPUB/TXT files the user owns from a folder set in config:

    enabled: [..., local_folder]
    local_folder: {path: "~/Books/owned"}

Run its contract test:  library-fetch contract library_fetch/templates/connectors/local_folder.py --live --query "deep work" --fetch
"""
import os

from library_fetch.channels.base import BaseChannel, cand, copy_in, score

EXTS = (".pdf", ".epub", ".txt")


class Channel(BaseChannel):
    name = "local_folder"                       # must equal the file name
    legal_note = "Files the user owns, read from a folder they chose. Nothing is downloaded."
    network = False                             # True if search/fetch touch the network

    def folder(self):
        return os.path.expanduser(self.cfg.get("path") or "~/Books/owned")

    def available(self):                        # offline readiness only: config, folder, secrets present
        f = self.folder()
        return (True, f"folder {f}") if os.path.isdir(f) else (False, f"missing folder {f} (set local_folder.path)")

    def search(self, query):                    # free text "<title> <author>" or an ISBN
        out = []
        for fn in sorted(os.listdir(self.folder())):
            if fn.lower().endswith(EXTS):
                conf = score(query, fn)
                if conf >= 0.5:
                    out.append(cand(self.name, fn, os.path.splitext(fn)[0], fmt=fn.rsplit(".", 1)[1].lower(),
                                    licence="user-owned copy", url=os.path.join(self.folder(), fn),
                                    confidence=conf, downloadable=True))
        return out

    def fetch(self, candidate, dest):           # ONE file into dest, return its path
        fn = candidate["id"].split(":", 1)[1]
        src = os.path.realpath(os.path.join(self.folder(), fn))
        if not src.startswith(os.path.realpath(self.folder()) + os.sep):
            raise RuntimeError("candidate outside the folder")
        return copy_in(src, dest)
