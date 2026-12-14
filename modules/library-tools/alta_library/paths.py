"""Where the library is on this machine: $ALTA_LIBRARY_ROOT, else ~/alta_system/library."""
import os

LIBRARY = os.environ.get("ALTA_LIBRARY_ROOT") or os.path.expanduser("~/alta_system/library")

# This package's folder: the fetch layer is run from it and from nowhere else, whatever the current directory is.
PACKAGE = os.path.dirname(os.path.dirname(os.path.realpath(__file__)))


def fetch_argv(*args):
    """The argv that runs `library-fetch <args>` with this interpreter, isolated from the environment's Python paths."""
    import sys
    return [sys.executable, "-I", os.path.join(PACKAGE, "bin", "_run.py"), "library-fetch", *args]
