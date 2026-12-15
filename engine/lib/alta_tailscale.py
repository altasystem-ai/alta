"""Where the Tailscale CLI is: the one resolver shared by scripts/run/pulse.py and agents/operator/operator-act.

On macOS the Tailscale app ships its CLI inside the bundle (/Applications/Tailscale.app/Contents/MacOS/Tailscale) and
puts no `tailscale` on the PATH unless the owner installed the command-line link; a Homebrew or Linux install puts
`tailscale` on the PATH. resolve() checks the PATH first, then the app bundle, and returns None when neither exists
(the caller reports the probe as unavailable, never as a down tailnet). Stdlib only, no side effects.
"""
import os
import shutil

APP_CLI = "/Applications/Tailscale.app/Contents/MacOS/Tailscale"


def resolve(path=None, app_cli=APP_CLI):
    """Absolute path of the Tailscale CLI, or None. path: the PATH string to search (None = the process PATH);
    app_cli: the macOS app bundle CLI (a parameter so tests can point it elsewhere)."""
    found = shutil.which("tailscale", path=path)
    if found:
        return found
    if app_cli and os.path.isfile(app_cli) and os.access(app_cli, os.X_OK):
        return app_cli
    return None
