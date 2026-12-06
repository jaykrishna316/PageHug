// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: 2026 Jayakrishna Ichapurapu
// origin-id: 0649f356-823ae267
/* =========================================================================
   School Mascot — Electron main process
   · one small frameless, transparent, always-on-top window
   · click-through everywhere except the mascot and its bubble
   · a tray / menu-bar icon to show, hide, snooze, pause and quit
   · a scheduler that fires reminders; config.json is the source of truth
   ========================================================================= */
'use strict';

const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');
const {
  app, BrowserWindow, Tray, Menu, nativeImage, ipcMain, screen, Notification, shell
} = require('electron');

const core = require('./renderer/mascot-core.js');
const { createScheduler } = require('./scheduler.js');

const CONFIG_PATH = path.join(__dirname, 'config.json');
const ASSET_DIR = __dirname;
let STATE_PATH = null;

let win = null;
let tray = null;
let config = core.normalizeConfig(core.DEFAULT_CONFIG);
let state = { pos: null, hidden: false };
let scheduler = null;
let showing = false;
let queue = [];
let tickTimer = null;

if (!app.requestSingleInstanceLock()) {
  app.quit();
}
app.on('second-instance', () => { if (win) showMascot(); });

/* ---------- config + state ------------------------------------------- */

function loadConfig() {
  try {
    const raw = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
    config = core.normalizeConfig(raw);
  } catch (e) {
    config = core.normalizeConfig(core.DEFAULT_CONFIG);
  }
}

function loadState() {
  try { state = Object.assign({ pos: null, hidden: false }, JSON.parse(fs.readFileSync(STATE_PATH, 'utf8'))); }
  catch (e) { state = { pos: null, hidden: false }; }
}

function saveState() {
  try { fs.writeFileSync(STATE_PATH, JSON.stringify(state)); } catch (e) { /* not fatal */ }
}

/* a relative path in config.json (assets/x.png) becomes a file:// URL */
function mediaUrl(src) {
  if (!src) return '';
  if (/^(https?:|data:|file:)/i.test(src)) return src;
  const abs = path.resolve(ASSET_DIR, src);
  if (!abs.startsWith(ASSET_DIR)) return '';
  return pathToFileURL(abs).href;
}

function rendererConfig() {
  const c = JSON.parse(JSON.stringify(config));
  c.mascot.imageSrc = mediaUrl(c.mascot.imageSrc);
  return c;
}

/* ---------- window --------------------------------------------------- */

function windowSize() {
  return { width: 400, height: 380 + config.mascot.size };
}

function cornerPosition() {
  const wa = screen.getPrimaryDisplay().workArea;
  const { width, height } = windowSize();
  const left = config.behavior.corner === 'bottom-left';
  return {
    x: left ? wa.x + 6 : wa.x + wa.width - width - 6,
    y: wa.y + wa.height - height - 4
  };
}

function clampToScreen(pos) {
  const { width, height } = windowSize();
  const d = screen.getDisplayNearestPoint({ x: pos.x + width / 2, y: pos.y + height / 2 });
  const wa = d.workArea;
  /* the mascot sits in the bottom of the window, so let the empty top hang off-screen */
  return {
    x: Math.min(Math.max(pos.x, wa.x - width + 140), wa.x + wa.width - 140),
    y: Math.min(Math.max(pos.y, wa.y - (height - config.mascot.size - 40)), wa.y + wa.height - config.mascot.size - 50)
  };
}

function createWindow() {
  const size = windowSize();
  const pos = state.pos ? clampToScreen(state.pos) : cornerPosition();
  win = new BrowserWindow({
    ...size,
    x: pos.x,
    y: pos.y,
    frame: false,
    transparent: true,
    resizable: false,
    movable: true,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    hasShadow: false,
    alwaysOnTop: true,
    focusable: true,
    show: false,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  win.setAlwaysOnTop(true, 'screen-saver');
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  win.setIgnoreMouseEvents(true, { forward: true });
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e) => e.preventDefault());

  win.once('ready-to-show', () => {
    if (!state.hidden) win.showInactive();
  });
  win.on('closed', () => { win = null; });
}

function showMascot() {
  if (!win) return;
  state.hidden = false;
  saveState();
  win.showInactive();
  win.setAlwaysOnTop(true, 'screen-saver');
  updateTrayMenu();
}

function hideMascot() {
  if (!win) return;
  state.hidden = true;
  saveState();
  win.hide();
  updateTrayMenu();
}

/* ---------- reminders ------------------------------------------------- */

function fire(reminder) {
  const payload = {
    reminder: {
      id: reminder.id,
      title: reminder.title,
      text: reminder.text,
      gif: mediaUrl(reminder.gif),
      image: mediaUrl(reminder.image)
    },
    seconds: config.behavior.bubbleSeconds
  };
  if (state.hidden || !win) {
    /* the mascot is tucked away: use a normal desktop notification instead */
    try {
      if (Notification.isSupported()) new Notification({ title: reminder.title, body: reminder.text || '' }).show();
    } catch (e) { /* ignore */ }
    return;
  }
  showing = true;
  win.webContents.send('reminder', payload);
}

function startScheduler() {
  scheduler = createScheduler({
    state: state.schedule || (state.schedule = {}),
    getConfig: () => config,
    canFire: () => !showing,
    onFire: fire,
    save: () => saveState()
  });
  scheduler.sync();
  if (tickTimer) clearInterval(tickTimer);
  tickTimer = setInterval(() => scheduler.tick(), 5000);
}

function remindNow(id) {
  const list = config.reminders.filter((r) => r.enabled);
  const r = (id && list.find((x) => x.id === id)) || list[Math.floor(Math.random() * list.length)] || config.reminders[0];
  if (r) fire(r);
}

/* ---------- tray ------------------------------------------------------ */

function trayIcon() {
  const img = nativeImage.createFromPath(path.join(__dirname, 'tray-icon.png'));
  return process.platform === 'darwin' ? img.resize({ width: 18, height: 18 }) : img.resize({ width: 20, height: 20 });
}

function updateTrayMenu() {
  if (!tray) return;
  const st = scheduler ? scheduler.state : {};
  const menu = Menu.buildFromTemplate([
    { label: state.hidden ? 'Show mascot' : 'Hide mascot', click: () => (state.hidden ? showMascot() : hideMascot()) },
    { label: 'Remind me now', click: () => remindNow() },
    { type: 'separator' },
    { label: 'Snooze 30 minutes', click: () => { scheduler.snoozeAll(30 * 60000); } },
    { label: 'Snooze 2 hours', click: () => { scheduler.snoozeAll(2 * 3600000); } },
    { label: 'Clear snooze', click: () => scheduler.clearSnooze() },
    { label: 'Pause all reminders', type: 'checkbox', checked: !!st.paused, click: (i) => scheduler.pause(i.checked) },
    { type: 'separator' },
    {
      label: 'Launch at login', type: 'checkbox', checked: app.getLoginItemSettings().openAtLogin,
      click: (i) => app.setLoginItemSettings({ openAtLogin: i.checked })
    },
    { label: 'Reload config.json', click: () => reloadConfig() },
    { label: 'Show config.json in folder', click: () => shell.showItemInFolder(CONFIG_PATH) },
    { type: 'separator' },
    { label: 'Quit School Mascot', click: () => app.quit() }
  ]);
  tray.setContextMenu(menu);
  tray.setToolTip((config.mascot.name || 'School Mascot') + (state.hidden ? ' (hidden)' : ''));
}

function createTray() {
  tray = new Tray(trayIcon());
  tray.on('click', () => { if (state.hidden) showMascot(); });
  updateTrayMenu();
}

function reloadConfig() {
  loadConfig();
  if (win) {
    const size = windowSize();
    const b = win.getBounds();
    /* keep the bottom-right corner where it was when the size changes */
    win.setBounds({ x: b.x + b.width - size.width, y: b.y + b.height - size.height, ...size });
    win.webContents.send('config', rendererConfig());
  }
  if (scheduler) scheduler.sync();
  if (config.behavior.launchAtLogin !== app.getLoginItemSettings().openAtLogin) {
    app.setLoginItemSettings({ openAtLogin: config.behavior.launchAtLogin });
  }
  updateTrayMenu();
}

/* ---------- IPC ------------------------------------------------------- */

ipcMain.on('renderer-ready', () => {
  if (win) win.webContents.send('config', rendererConfig());
});
ipcMain.on('set-ignore', (_e, ignore) => {
  if (!win) return;
  if (ignore) win.setIgnoreMouseEvents(true, { forward: true });
  else win.setIgnoreMouseEvents(false);
});
ipcMain.on('get-pos', (e) => { e.returnValue = win ? win.getPosition() : [0, 0]; });
ipcMain.on('move-to', (_e, x, y) => {
  if (!win) return;
  win.setPosition(Math.round(x), Math.round(y));
});
ipcMain.on('drag-end', () => {
  if (!win) return;
  const [x, y] = win.getPosition();
  const pos = clampToScreen({ x, y });
  win.setPosition(pos.x, pos.y);
  state.pos = pos;
  saveState();
});
ipcMain.on('bubble-closed', (_e, p) => {
  showing = false;
  if (p && p.action === 'snooze' && p.id && scheduler) scheduler.snoozeOne(p.id, 10 * 60000);
});
ipcMain.on('hide', () => hideMascot());
ipcMain.on('snooze', (_e, ms) => { if (scheduler) scheduler.snoozeAll(Math.max(60000, +ms || 3600000)); });
ipcMain.on('remind-now', () => remindNow());

/* ---------- lifecycle -------------------------------------------------- */

app.whenReady().then(() => {
  STATE_PATH = path.join(app.getPath('userData'), 'mascot-state.json');
  if (process.platform === 'darwin' && app.dock) app.dock.hide();
  loadConfig();
  loadState();
  createWindow();
  startScheduler();
  createTray();
  if (config.behavior.launchAtLogin) app.setLoginItemSettings({ openAtLogin: true });
});

/* developer smoke test: MASCOT_SMOKE=/path/out.png electron .  — shows a reminder, saves a screenshot, quits */
if (process.env.MASCOT_SMOKE) {
  app.whenReady().then(() => {
    setTimeout(() => remindNow(), 2500);
    setTimeout(async () => {
      try {
        const img = await win.webContents.capturePage();
        fs.writeFileSync(process.env.MASCOT_SMOKE, img.toPNG());
        console.log('smoke: window', JSON.stringify(win.getBounds()), 'visible', win.isVisible(), 'tray', !!tray);
      } catch (e) { console.log('smoke failed', e.message); }
      app.quit();
    }, 5500);
  });
}

app.on('window-all-closed', () => { /* stay alive in the tray */ });
app.on('before-quit', () => { if (tickTimer) clearInterval(tickTimer); });
