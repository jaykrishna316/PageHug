'use strict';
// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: 2026 Jayakrishna Ichapurapu
// origin-id: 0649f356-91c052aa
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('mascot', {
  onConfig: (cb) => ipcRenderer.on('config', (_e, cfg) => cb(cfg)),
  onReminder: (cb) => ipcRenderer.on('reminder', (_e, payload) => cb(payload)),
  onState: (cb) => ipcRenderer.on('state', (_e, s) => cb(s)),
  ready: () => ipcRenderer.send('renderer-ready'),
  setIgnore: (v) => ipcRenderer.send('set-ignore', !!v),
  getPos: () => ipcRenderer.sendSync('get-pos'),
  moveTo: (x, y) => ipcRenderer.send('move-to', x, y),
  dragEnd: () => ipcRenderer.send('drag-end'),
  bubbleClosed: (p) => ipcRenderer.send('bubble-closed', p),
  hide: () => ipcRenderer.send('hide'),
  snooze: (ms) => ipcRenderer.send('snooze', ms),
  remindNow: () => ipcRenderer.send('remind-now')
});
