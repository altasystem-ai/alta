# lib.sh: shared settings of the module remarkable-channel (sourced by scripts/install.sh and scripts/check.sh).
RC_VENV=$HOME/.local/share/rmc-venv
RC_PACKAGES=(pymupdf==2.3 rmscene==0.6.1 rmc==0.3.0)
RC_AGENT=ai.altasystem.remarkable-channel
RC_PLIST=$HOME/Library/LaunchAgents/$RC_AGENT.plist
RC_LOG=$HOME/Library/Logs/alta-remarkable-channel.log
RC_UV=${ALTA_UV:-$(command -v uv || print /opt/homebrew/bin/uv)}
RC_LAUNCHCTL=${ALTA_LAUNCHCTL:-/bin/launchctl}
rc_python_ok() { [[ -x $RC_VENV/bin/rmc ]] && $RC_VENV/bin/python -I -c 'import pymupdf, rmscene' >/dev/null 2>&1; }
