'use strict';
// The Mac app of Alta OS: one window on Alta OS's page, served by Alta OS's own server (server/server.mjs) on
// 127.0.0.1. The page is desktop/ui-dist (the server's `/`); each app for Alta OS (Alta World, Alta Company…) is a page
// of its own the server serves under /apps/<app id>/, shown in a frame of Alta OS's page (rfcs/0017). The rules:
// - the server is our child: on the port this Mac keeps from launch to launch (--port kept, server/lib/port.mjs: the
//   agents' runtime holds Alta's tools at that port), its address comes back over IPC, never from its output; when
//   that port is taken, the server says so over IPC and the app shows those words;
// - the app holds no install logic: every action is a step the server plans, shows, runs after the person agrees, and
//   proves;
// - the session is in memory, every permission is refused but the microphone and notifications for the page's own origin (an app's frame
//   included: same origin), every request outside the page's origin is cancelled (but in a frame of the page, the
//   engine's own interface on this Mac: an http page on 127.0.0.1 / localhost, the Flows screen's "Details in
//   <engine>"), navigation is locked, a link opens in the person's browser (https, or http on this Mac: an engine's
//   interface);
// - sandbox, context isolation, no Node in the page;
// - quitting stops the server and everything it started (its process group): no process is left behind;
// - while the first setup goes on, closing the window or quitting asks first: the install stops with the app, and goes
//   on by itself when it is opened again;
// - while macOS's password dialog of an install is open, the window steps aside so the dialog is in front;
// - an update of the app is the server's (server/lib/update.mjs): once the person asked for it and the new version is
//   downloaded and checked, the server asks the app to quit ({ type: "update-quit" }); a program of its own then puts
//   the new app in place and opens it.
//
//   npm run app                    from this checkout (buttons that write stay off: see capabilities.cjs)
//   npm run app -- --demo          the demo state (reads nothing of this Mac)
//   npm run app -- --actions       with the install buttons on (careful: they act on this Mac)
//   npm run app -- --app=<folder>  with an app for Alta OS from that folder too (repeatable, from where npm ran; the built app ignores it)
//
// Environment (tests): ALTA_USER_HOME, ALTA_SANDBOX, ALTA_BIN_PATH, ALTA_FAKES_DIR... go to the server as they are.
// ALTA_SHELL_HIDDEN=1 keeps the window hidden (automated runs), ALTA_SHELL_QUIT_AFTER_MS quits by itself,
// ALTA_SHELL_CAPTURE=<absolute .png> writes a picture of the window once the page has settled (checks by eye).

const { app, BrowserWindow, Menu, dialog, nativeTheme, powerMonitor, screen, session, shell } = require('electron');
const { fork } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { capabilityFlags } = require('./capabilities.cjs');

const ROOT = path.join(__dirname, '..', '..');
const SERVER = path.join(ROOT, 'server', 'server.mjs');
const NAME = 'Alta OS';
app.setName(NAME);
app.commandLine.appendSwitch('disable-background-networking');

// Our own arguments: after the app path when run from a checkout (electron main.cjs --demo), after the binary when built.
const argv = process.argv.slice(app.isPackaged ? 1 : 2).filter(a => a.startsWith('--'));
const HOME = process.env.ALTA_USER_HOME || os.homedir();
const LOG_DIR = path.join(HOME, 'Library', 'Logs', NAME);

let win = null, server = null, origin = null, quitting = false, logFile = null, serverWords = null;
let setupGoing = false, leave = false; // the server says when the first setup goes on; `leave`: quitting was confirmed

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
  const args = ['--port', 'kept', ...capabilityFlags({ packaged: app.isPackaged, argv })];
  if (app.isPackaged || argv.includes('--packaged')) args.push('--packaged');
  if (argv.includes('--demo')) args.push('--demo');
  if (!app.isPackaged) for (const a of argv) if (a.startsWith('--app=') && a.length > 6) args.push('--app', path.resolve(process.env.INIT_CWD || process.cwd(), a.slice(6)));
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
      if (m && m.type === 'server-ready') { clearTimeout(t); try { resolve(checkUrl(m.url)); } catch (e) { reject(e); } }
      else if (m && m.type === 'system-dialog') systemDialog(!!m.waiting);
      else if (m && m.type === 'system-dialog-show') showSystemDialog();
      else if (m && m.type === 'pick-folder') pickFolder(m.ask);
      else if (m && m.type === 'login-item') loginItem(m);
      else if (m && m.type === 'server-error' && m.text && typeof m.text.en === 'string' && typeof m.text.fr === 'string') serverWords = `${m.text.en}\n\n${m.text.fr}`.slice(0, 2000);
      else if (m && m.type === 'setup-going') setupGoing = !!m.on;
      else if (m && m.type === 'update-quit') { leave = true; writeLog(`${new Date().toISOString()} quits for the update\n`); app.quit(); }
    });
    server.once('exit', code => {
      clearTimeout(t);
      writeLog(`${new Date().toISOString()} server exited (${code})\n`);
      server = null;
      reject(Error(`the server stopped (${code})`));
      if (!quitting) failed(serverWords || `Alta OS's server stopped (code ${code}).`);
    });
  });
}

/** The system's own window to pick a folder, asked by a page (server/lib/pick-folder.mjs): the path only, nothing is opened. */
async function pickFolder(ask) {
  let picked = null;
  try { const r = await dialog.showOpenDialog(win, { properties: ['openDirectory'] }); picked = r.canceled ? null : r.filePaths[0] ?? null; } catch { /* no window: nothing picked */ }
  try { server?.send({ type: 'folder-picked', ask, path: picked }); } catch { /* the server is gone */ }
}

/** Alta OS opened at login, read or changed for the server (server/lib/login-item.mjs): the built app only, itself only. */
function loginItem({ ask, set }) {
  let state = 'absent';
  if (MAC && app.isPackaged) {
    try {
      const type = 'mainAppService';
      if (typeof set === 'boolean') app.setLoginItemSettings({ openAtLogin: set, type });
      const { status } = app.getLoginItemSettings({ type });
      state = status === 'enabled' ? 'on' : status === 'requires-approval' ? 'refused' : 'off';
    } catch (e) { state = 'unknown'; writeLog(`${new Date().toISOString()} the login item did not answer: ${e.message}\n`); }
  }
  try { server?.send({ type: 'login-item', ask, state }); } catch { /* the server is gone */ }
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
  if (!MAC || !win || process.env.ALTA_SHELL_HIDDEN === '1') return;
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
  app.focus({ steal: true }); // a request too: if macOS keeps another app in front, the Dock icon brings the app back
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
  if (process.env.ALTA_SHELL_HIDDEN === '1') { console.error(message); app.exit(1); return; }
  dialog.showMessageBoxSync({ type: 'error', title: NAME, message: `${NAME} could not start · ${NAME} n'a pas pu démarrer`,
    detail: `${message}\n\nLogs · Journaux : ${logs}` });
  app.exit(1);
}

/** An http page served on this Mac (an engine's own interface, such as Inngest's on 127.0.0.1:8288). */
const onThisMac = u => u.protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]'].includes(u.hostname) && !u.username && !u.password;
/** A request of a frame inside the page (the iframe and what it loads), never of the window's own page. */
function inFrame(details) {
  if (details.resourceType === 'subFrame') return true;
  try { return !!(details.frame && details.frame.parent); } catch { return false; }
}

/** Whether the page itself asks, not a frame inside it (a site or an app shown there). */
function ownPage(details) {
  try { return new URL(details.requestingUrl).origin === origin; } catch { return false; }
}

function open(url) {
  origin = url.origin;
  const ses = session.fromPartition('alta-os'); // in memory: nothing on disk; each launch has a fresh token
  // The microphone (a card that records your voice asks first), notifications and what a Copy button puts in the
  // clipboard, for the page's own origin only; nothing else. Reading the clipboard stays refused.
  ses.setPermissionRequestHandler((wc, permission, callback, details) =>
    callback((permission === 'notifications' || permission === 'clipboard-sanitized-write' || (permission === 'media' && (details.mediaTypes || []).every(t => t === 'audio'))) && new URL(wc.getURL()).origin === origin && ownPage(details)));
  ses.setPermissionCheckHandler((_wc, permission, requestingOrigin) => (permission === 'media' || permission === 'notifications') && requestingOrigin === origin);
  ses.webRequest.onBeforeRequest((details, callback) => {
    let allowed = false;
    try {
      const u = new URL(details.url);
      allowed = u.origin === origin || u.protocol === 'data:' || u.protocol === 'devtools:' || (onThisMac(u) && inFrame(details));
    } catch {}
    callback({ cancel: !allowed });
  });
  // Three columns side by side: the sidebar (248), the page and the step panel (380 to 460). Wide enough by default for
  // all three, never wider than the screen; the minimum still leaves the page a readable column next to the panel.
  const area = screen.getPrimaryDisplay().workAreaSize;
  const MIN = { width: 1180, height: 700 };
  win = new BrowserWindow({
    width: Math.max(Math.min(1560, area.width), Math.min(MIN.width, area.width)),
    height: Math.max(Math.min(960, area.height), Math.min(MIN.height, area.height)),
    minWidth: Math.min(MIN.width, area.width), minHeight: Math.min(MIN.height, area.height), title: NAME, show: false,
    // The `alta` theme's canvas, light or dark as the system is (the page follows the system too).
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#0a0a09' : '#f5f1e8',
    titleBarStyle: 'hiddenInset', trafficLightPosition: { x: 18, y: 18 },
    webPreferences: { session: ses, contextIsolation: true, nodeIntegration: false, sandbox: true, webSecurity: true,
      // an automated run keeps the window hidden: the page's animation frames must still run
      backgroundThrottling: process.env.ALTA_SHELL_HIDDEN !== '1' },
  });
  win.webContents.setWindowOpenHandler(({ url: u }) => {
    // Telegram's own "new group" screen has no https address (channel.topics' first thing to do): this one, nothing else of its scheme.
    let ok = /^https:\/\/[^\s]+$/.test(u) || /^mailto:[^\s@]+@[^\s@]+$/i.test(u) || u === 'tg://new/group';
    try { ok = ok || onThisMac(new URL(u)); } catch {}
    if (ok) shell.openExternal(u);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (event, target) => { try { if (new URL(target).origin !== origin) event.preventDefault(); } catch { event.preventDefault(); } });
  win.webContents.on('will-attach-webview', event => event.preventDefault());
  win.once('ready-to-show', () => { if (process.env.ALTA_SHELL_HIDDEN !== '1') win.show(); });
  const capture = process.env.ALTA_SHELL_CAPTURE;
  if (capture && path.isAbsolute(capture) && capture.endsWith('.png')) {
    win.webContents.once('did-finish-load', () => setTimeout(async () => {
      try { fs.writeFileSync(capture, (await win.webContents.capturePage()).toPNG()); } catch (e) { writeLog(`capture failed: ${e.message}\n`); }
    }, Number(process.env.ALTA_SHELL_CAPTURE_AFTER_MS || 2500)));
  }
  // The window is the app's: always its name, never the title of an app's page.
  win.on('page-title-updated', event => event.preventDefault());
  // A page whose process is gone (crashed, killed by macOS) leaves a black window that nothing redraws: load it again,
  // at most three times in five minutes, so a page that crashes at once does not loop. A hung page is only logged.
  const reloads = [];
  win.webContents.on('render-process-gone', (_event, details) => {
    writeLog(`${new Date().toISOString()} the page's process is gone (${details.reason}, code ${details.exitCode})\n`);
    if (quitting || !win || details.reason === 'clean-exit') return;
    const now = Date.now();
    while (reloads.length && now - reloads[0] > 5 * 60_000) reloads.shift();
    if (reloads.length >= 3) { writeLog(`${new Date().toISOString()} not loaded again: gone ${reloads.length} times in five minutes\n`); return; }
    reloads.push(now);
    win.loadURL(url.href).catch(e => writeLog(`${new Date().toISOString()} could not load the page again: ${e.message}\n`));
  });
  win.webContents.on('unresponsive', () => writeLog(`${new Date().toISOString()} the page does not answer\n`));
  win.webContents.on('responsive', () => writeLog(`${new Date().toISOString()} the page answers again\n`));
  win.on('close', event => { if (!mayLeave()) event.preventDefault(); });
  win.on('closed', () => { win = null; });
  win.loadURL(url.href);
}

/** Whether the app may go: asked while the first setup goes on, once (closing the window, then quitting). */
function mayLeave() {
  if (leave || !setupGoing || !server || !win) return true;
  const w = app.getLocale().startsWith('fr') ? LEAVE.fr : LEAVE.en;
  leave = dialog.showMessageBoxSync(win, { type: 'question', message: w.message, detail: w.detail, buttons: [w.stay, w.quit], defaultId: 0, cancelId: 0 }) === 1;
  return leave;
}
const LEAVE = {
  en: { message: 'The setup is not finished', detail: 'Quitting pauses it. It goes on by itself the next time Alta OS is opened.', stay: 'Keep installing', quit: 'Quit' },
  fr: { message: "L'installation n'est pas terminée", detail: "Quitter la met en pause. Elle reprend toute seule à la prochaine ouverture d'Alta OS.", stay: "Continuer l'installation", quit: 'Quitter' },
};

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
  const after = Number(process.env.ALTA_SHELL_QUIT_AFTER_MS || 0);
  if (after > 0) setTimeout(() => { leave = true; app.quit(); }, after);
}).catch(e => failed(e.message));

// The Mac shuts down, restarts or logs out: never held back by a question.
app.whenReady().then(() => powerMonitor.on('shutdown', () => { leave = true; }));
app.on('window-all-closed', () => app.quit());
// Quit: stop the server (and whatever it runs) before the app goes; the app waits for it.
app.on('before-quit', event => {
  if (quitting) return;
  if (!mayLeave()) { event.preventDefault(); return; }
  quitting = true;
  if (!server) return;
  event.preventDefault();
  stopServer().then(() => { writeLog(`${new Date().toISOString()} quit\n`); app.quit(); });
});
