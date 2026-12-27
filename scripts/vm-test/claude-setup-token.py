# Runs `claude setup-token` in a terminal of its own and prints the token it makes on standard output, for
# claude-test-token.sh only (it refuses to print on a screen). What Claude Code says goes to standard error, up to the
# token, never past it: the address to open shows there, and the code page's answer can be typed on standard input.
# The terminal is 500 columns wide, so the token never wraps, and works without a real one (an agent's shell).
# usage: python3 -I claude-setup-token.py [program, default claude] | <reader>
import fcntl, os, pty, re, select, signal, struct, sys, termios, time

MARK, LIMIT_S = b"sk-ant-", 15 * 60
if os.isatty(1): sys.exit("the token is not shown: run claude-test-token.sh")

pid, fd = pty.fork()
if pid == 0:
    fcntl.ioctl(0, termios.TIOCSWINSZ, struct.pack("HHHH", 50, 500, 0, 0))
    program = sys.argv[1] if len(sys.argv) > 1 else "claude"
    try: os.execvp(program, [program, "setup-token"])
    except OSError: os._exit(127)

raw, shown, until = b"", 0, time.monotonic() + LIMIT_S
sources = [fd, 0]
while time.monotonic() < until:
    ready = select.select(sources, [], [], 1)[0]
    if 0 in ready:
        typed = os.read(0, 4096)
        if typed: os.write(fd, typed)
        else: sources.remove(0)
    if fd in ready:
        try: got = os.read(fd, 65536)
        except OSError: break
        if not got: break
        raw += got
        # Shown up to the token; an end that may be its first letters waits for the next piece.
        end = raw.find(MARK)
        if end < 0: end = len(raw) - next((n for n in range(len(MARK) - 1, 0, -1) if raw.endswith(MARK[:n])), 0)
        if end > shown:
            os.write(2, raw[shown:end]); shown = end
else:
    os.kill(pid, signal.SIGTERM)
    sys.exit("\nNobody finished the sign-in in 15 minutes.")

text = re.sub(rb"\x1b\[[0-9;?]*[ -/]*[@-~]|\x1b\][^\x07]*\x07|\r", b"", raw)
token = re.search(rb"sk-ant-[A-Za-z0-9_-]{20,}", text)
if not token: sys.exit("\nClaude Code printed no token.")
os.write(1, token.group(0) + b"\n")
