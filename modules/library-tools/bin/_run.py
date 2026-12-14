"""Entry point of alta-library and library-fetch: runs a command of this folder's code, and nothing else on the path."""
import os, sys

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.realpath(__file__))))   # this package's folder only (run with -I)

name = sys.argv.pop(1)
if name == "alta-library":
    from alta_library.cli import main
elif name == "library-fetch":
    from library_fetch.cli import main
else:
    sys.exit(f"unknown command {name}")
sys.exit(main())
