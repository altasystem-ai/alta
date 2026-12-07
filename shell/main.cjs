'use strict';
// The Mac app: one window on the game, served by the game's own server (server/server.mjs) on 127.0.0.1.
// Ported from Alta's onboarding app (apps/onboarding/main.cjs) with the same rules:
// - the server is our child: a free port (--port 0), its address comes back over IPC, never from its output;
// - the session is in memory, every permission is refused but the microphone for the game's own page, every request
//   outside the game's origin is cancelled, navigation is locked, a link opens in the player's browser (https only);
// - sandbox, context isolation, no Node in the page;
// - quitting stops the server and everything it started (its process group): no process is left behind;
// - while macOS's password dialog of an install is open, the window steps aside so the dialog is in front.
//
//   npm run app                    the game from this checkout (buttons that write stay off: see capabilities.cjs)
//   npm run app -- --demo          the demo state
//   npm run app -- --actions       with the "Do it" buttons on (careful: they act on this Mac)
//
// Environment (tests): WORLD_HOME, WORLD_SANDBOX, WORLD_BIN_PATH, WORLD_FAKES_DIR... go to the server as they are.
// WORLD_SHELL_HIDDEN=1 keeps the window hidden (automated runs); WORLD_SHELL_QUIT_AFTER_MS quits by itself.

const { app, BrowserWindow, Menu, dialog, session, shell } = require('electron');
const { fork } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { capabilityFlags } = require('./capabilities.cjs');

const ROOT = path.join(__dirname, '..');
const SERVER = path.join(ROOT, 'server', 'server.mjs');
const NAME = 'Alta World';
app.setName(NAME);
app.commandLine.appendSwitch('disable-background-networking');

// Our own arguments: after the app path when run from a checkout (electron main.cjs --demo), after the binary when built.
const argv = process.argv.slice(app.isPackaged ? 1 : 2).filter(a => a.startsWith('--'));
const HOME = process.env.WORLD_HOME || os.homedir();
const LOG_DIR = path.join(HOME, 'Library', 'Logs', NAME);

let win = null, server = null, origin = null, quitting = false, logFile = null;

function openLog() {
  try {
    fs.mkdirSync(LOG_DIR, { recursive: true, mode: 0o700 });
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    logFile = fs.openSync(path.join(LOG_DIR, `server-${stamp}.log`), 'a', 0o600);
  } catch { logFile = null; }
}
const writeLog = chunk => { if (logFile !== null) try { fs.writeSync(logFile, chunk); } catch {} };

function checkUrl(u) {
  const url = new URL(u);
  if (url.protocol !== 'http:' || url.hostname !== '127.0.0.1' || !url.port || url.username || url.password ||
      url.pathname !== '/' || !url.searchParams.get('t')) throw Error('invalid local address');
  return url;
}

/** Starts the server, resolves with its address. Its own process group, so quitting stops what it started too. */
function startServer() {
  const args = ['--port', '0',...capabilityFlags({ packaged: app.isPackaged, argv })];
  if (app.isPackaged || argv.includes('--packaged')) args.push('--packaged');
  if (argv.includes('--demo')) args.push('--demo');
  openLog();
  writeLog(`${new Date().toISOString()} ${NAME} ${app.getVersion()} starts the server: ${args.join(' ')}\n`);
  return new Promise((resolve, reject) => {
    server = fork(SERVER, args, {
      cwd: ROOT, execPath: process.execPath, detached: true, stdio: ['ignore', 'pipe', 'pipe', 'ipc'],
      env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' },
    });
    writeLog(`${new Date().toISOString()} server pid ${server.pid}\n`);
    server.stdout.on('data', writeLog);
    server.stderr.on('data', writeLog);
    const t = setTimeout(() => reject(Error('the server did not start')), 20000);
    server.on('message', m => {
      if (m && m.type === 'world-ready') { clearTimeout(t); try { resolve(checkUrl(m.url)); } catch (e) { reject(e); } }
      else if (m && m.type === 'system-dialog') systemDialog(!!m.waiting);
      else if (m && m.type === 'system-dialog-show') showSystemDialog();
    });
    server.once('exit', code => {
      clearTimeout(t);
      writeLog(`${new Date().toISOString()} server exited (${code})\n`);
      server = null;
      reject(Error(`the server stopped (${code})`));
      if (!quitting) failed(`The game's server stopped (code ${code}).`);
    });
  });
}

/** Stops the server and its process group; resolves once it is gone (SIGKILL after 4 s). */
function stopServer() {
  return new Promise(resolve => {
    const s = server;
    if (!s || s.exitCode !== null) return resolve();
    const kill = sig => { try { process.kill(-s.pid, sig); } catch { try { s.kill(sig); } catch {} } };
    const hard = setTimeout(() => kill('SIGKILL'), 4000);
    s.once('exit', () => { clearTimeout(hard); resolve(); });
    kill('SIGTERM');
  });
}

// macOS's password dialog of a background install (the server says when it opens and closes: server/lib/sysdialog.mjs).
// macOS does not let the dialog's program take the front by itself (cooperative activation): the front app has to give
// it up. So the app steps aside: it leaves full screen (the dialog cannot be shown in another app's full-screen space)
// and hides, and macOS hands the front to the window now on top, the dialog. When the dialog closes, the app comes
// back as it was. It steps aside once per dialog by itself; "Show me" in the page asks again. What is typed in the
// dialog never comes here.
let dialogOpen = false, aside = null, asideTimer = null;
const MAC = process.platform === 'darwin';

async function stepAside() {
  if (!MAC || !win || process.env.WORLD_SHELL_HIDDEN === '1') return;
  if (aside) { app.hide(); return; }
  aside = { fullScreen: win.isFullScreen() };
  writeLog(`${new Date().toISOString()} the password dialog of macOS is open: the window steps aside\n`);
  if (aside.fullScreen) {
    await new Promise(resolve => {
      const t = setTimeout(resolve, 2500);
      win.once('leave-full-screen', () => { clearTimeout(t); setTimeout(resolve, 300); }); // the space animation
      win.setFullScreen(false);
    });
  }
  if (dialogOpen) app.hide();
}

function comeBack() {
  if (!aside) return;
  const { fullScreen } = aside;
  aside = null;
  if (!win) return;
  writeLog(`${new Date().toISOString()} the password dialog of macOS is closed: the window comes back\n`);
  app.show();
  win.show();
  if (fullScreen) win.setFullScreen(true);
  win.focus();
  app.focus({ steal: true }); // a request too: if macOS keeps another app in front, the Dock icon brings the game back
}

function systemDialog(open) {
  dialogOpen = open;
  clearTimeout(asideTimer);
  // A short wait: the dialog's window must exist when the app hides, so that macOS gives it the front.
  if (open) asideTimer = setTimeout(() => { if (dialogOpen && win && win.isVisible() && !win.isMinimized()) stepAside(); }, 700);
  else comeBack();
}

function showSystemDialog() { if (dialogOpen) stepAside(); }

function failed(message) {
  const logs = LOG_DIR.replace(HOME, '~');
  if (process.env.WORLD_SHELL_HIDDEN === '1') { console.error(message); app.exit(1); return; }
  dialog.showMessageBoxSync({ type: 'error', title: NAME, message: `${NAME} could not start · ${NAME} n'a pas pu démarrer`,
    detail: `${message}\n\nLogs · Journaux : ${logs}` });
  app.exit(1);
}

function open(url) {
  origin = url.origin;
  const ses = session.fromPartition('world-app'); // in memory: nothing on disk; each launch has a fresh token
  // The microphone, for the game's own page only (a card that records your voice asks first); nothing else.
  ses.setPermissionRequestHandler((wc, permission, callback, details) =>
    callback(permission === 'media' && (details.mediaTypes || []).every(t => t === 'audio') && new URL(wc.getURL()).origin === origin));
  ses.setPermissionCheckHandler((_wc, permission, requestingOrigin) => permission === 'media' && requestingOrigin === origin);
  ses.webRequest.onBeforeRequest((details, callback) => {
    let allowed = false;
    try { const u = new URL(details.url); allowed = u.origin === origin || u.protocol === 'data:' || u.protocol === 'devtools:'; } catch {}
    callback({ cancel: !allowed });
  });
  win = new BrowserWindow({
    width: 1400, height: 880, minWidth: 900, minHeight: 600, title: NAME, backgroundColor: '#05060a', show: false,
    webPreferences: { session: ses, contextIsolation: true, nodeIntegration: false, sandbox: true, webSecurity: true,
      // an automated run keeps the window hidden: the game's animation frames must still run
      backgroundThrottling: process.env.WORLD_SHELL_HIDDEN !== '1' },
  });
  win.webContents.setWindowOpenHandler(({ url: u }) => { if (/^https:\/\/[^\s]+$/.test(u)) shell.openExternal(u); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (event, target) => { try { if (new URL(target).origin !== origin) event.preventDefault(); } catch { event.preventDefault(); } });
  win.webContents.on('will-attach-webview', event => event.preventDefault());
  // The window is the app's: always its name, never the title of the universe being played ("Alta Galaxy").
  win.on('page-title-updated', event => event.preventDefault());
  win.once('ready-to-show', () => { if (process.env.WORLD_SHELL_HIDDEN !== '1') win.show(); });
  win.on('closed', () => { win = null; });
  win.loadURL(url.href);
}

function menu() {
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { role: 'appMenu' },
    { role: 'editMenu' },
    { label: 'View', submenu: [{ role: 'reload' }, { role: 'togglefullscreen' }, { type: 'separator' }, { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }] },
    { label: 'Help', submenu: [{ label: 'Logs…', click: () => { fs.mkdirSync(LOG_DIR, { recursive: true, mode: 0o700 }); shell.openPath(LOG_DIR); } }] },
  ]));
}

if (!app.requestSingleInstanceLock()) app.exit(0);
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });

app.whenReady().then(async () => {
  menu();
  const url = await startServer();
  open(url);
  const after = Number(process.env.WORLD_SHELL_QUIT_AFTER_MS || 0);
  if (after > 0) setTimeout(() => app.quit(), after);
}).catch(e => failed(e.message));

app.on('window-all-closed', () => app.quit());
// Quit: stop the server (and whatever it runs) before the app goes; the app waits for it.
app.on('before-quit', event => {
  if (quitting) return;
  quitting = true;
  if (!server) return;
  event.preventDefault();
  stopServer().then(() => { writeLog(`${new Date().toISOString()} quit\n`); app.quit(); });
});
