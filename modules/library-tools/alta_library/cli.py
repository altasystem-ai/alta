"""alta-library <command> ...   Books for agents. `alta-library <command> --help` for details.

  get "<title> <author>"|<isbn>|<candidate-id> --topic T [--slug S]   pick a source, fetch, split into chapters
  extract <file> --slug S [--chapters A-B] [--min-words N] [--dry-run] [--force]
  listen <https url> --slug S                  a public video or podcast episode, transcribed on this machine
  page <https url> --slug S                    the words of a public web page, kept for notes
  init                                         create the library's folders (idempotent)
  root                                         print the library's folder
  doctor                                       offline checks: the fetch layer, the library's folders
  version
Env: ALTA_LIBRARY_ROOT (default ~/alta_system/library), and the fetch layer's variables (README).
Every command takes -h/--help, which prints help and has no side effects.
Markers: CAND NEW SKIP CHOSEN NEEDS_PURCHASE BORROW INSTALL UPDATE LISTEN REASON OK WARN FAIL ALERT NEXT END."""
import os, subprocess, sys

sys.dont_write_bytecode = True

FOLDERS = ("inbox", "_sources", "books", "topics", "skills")


def init(root):
    for d in FOLDERS:
        p = os.path.join(root, d)
        if os.path.isdir(p):
            print(f"SKIP {d}/ exists")
        else:
            os.makedirs(p)
            print(f"NEW {d}/")
    print(f"OK library at {root}")
    print("END")
    return 0


def doctor(root):
    fails = 0
    from alta_library.paths import fetch_argv
    r = subprocess.run(fetch_argv("check"), capture_output=True, text=True)
    print((r.stdout.strip().splitlines() or ["FAIL library-fetch check: no output"])[-1])
    if r.returncode:
        print(r.stdout); fails += 1
    missing = [d for d in FOLDERS if not os.path.isdir(os.path.join(root, d))]
    if missing:
        print(f"WARN {root}: no {', '.join(missing)} yet (alta-library init creates them)")
    else:
        print(f"OK library at {root}")
    print("END")
    return 1 if fails else 0


def main(argv=None):
    argv = sys.argv[1:] if argv is None else argv
    if not argv or argv[0] in ("-h", "--help"):
        print(__doc__); return 0
    cmd, rest = argv[0], argv[1:]
    from alta_library.paths import LIBRARY
    if cmd in ("init", "root", "doctor", "version") and ("-h" in rest or "--help" in rest):
        print(__doc__); return 0
    if cmd == "get":
        from alta_library import get
        return get.main(rest)
    if cmd == "listen":
        from alta_library import listen
        return listen.main(rest)
    if cmd == "page":
        from alta_library import page
        return page.main(rest)
    if cmd == "extract":
        from alta_library import extract
        return extract.main(rest)
    if cmd == "init":
        return init(LIBRARY)
    if cmd == "root":
        print(LIBRARY); return 0
    if cmd == "doctor":
        return doctor(LIBRARY)
    if cmd == "version":
        from alta_library import __version__
        print(f"OK alta-library {__version__}"); return 0
    print(f"FAIL unknown command {cmd}\n"); print(__doc__); return 1


if __name__ == "__main__":
    sys.exit(main())
