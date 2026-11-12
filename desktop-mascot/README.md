# School Mascot

A tiny mascot (a chicken in a graduation cap, or an owl, or your own picture) that lives on
top of your desktop and pops up reminders with **text, a GIF and a picture**. It takes about
120 × 120 px of screen, floats above your other windows, and everything around it is
click-through.

## Run it

You need [Node.js](https://nodejs.org) once (any current LTS).

| System  | How |
|---------|-----|
| macOS   | Double-click **Start Mascot.command**. (If macOS refuses because it was downloaded: right-click it → Open → Open.) |
| Windows | Double-click **start.bat** |
| Linux   | `./start.sh` |
| Any     | In this folder: `npm install` then `npm start` |

The first run downloads the app runtime (Electron, about 100 MB). After that it starts in a second.

## Using it

* **Drag** the mascot anywhere. It remembers where you left it.
* **Hover** over it for three little buttons: remind me now · snooze 1 hour · hide.
* **Tray / menu-bar icon**: show or hide, remind now, snooze 30 min / 2 h, pause everything,
  launch at login, reload config, quit.
* When a reminder fires, a bubble pops up with the title, your message, the GIF and the
  picture. **Got it** closes it, **Snooze 10 min** brings it back later. It also closes by
  itself after the time you chose (or never, if you set 0).
* If the mascot is hidden, reminders arrive as normal desktop notifications instead.

## Changing it

Design everything on the web page (the *Desktop mascot* button) and download a fresh zip, or edit
`config.json` by hand and choose **Reload config.json** from the tray menu.

```jsonc
{
  "mascot":   { "kind": "chicken", "name": "Professor Cluck", "size": 120, "cap": "#2b2f45", "scarf": "#d93a45", "imageSrc": "" },
  "behavior": { "activeHours": { "enabled": false, "from": "08:00", "to": "20:00" },
                "bubbleSeconds": 25, "launchAtLogin": false, "corner": "bottom-right" },
  "reminders": [
    { "id": "r1", "enabled": true, "title": "Drink some water", "text": "Quick sip.",
      "everyMinutes": 60, "firstDelayMinutes": 1,
      "gif": "https://…/your.gif",   // a link to a GIF, or "assets/yours.gif"
      "image": "assets/water.png" }  // optional small picture
  ]
}
```

`kind` is `chicken`, `owl` or `image` (then set `imageSrc`, a PNG or GIF, to a link or a file in `assets/`).

## Notes

* Reminder timing survives restarts; if the app was closed while something was due it will not
  fire a pile-up, it shows one after a short pause.
* Run the scheduler's own tests with `npm test`.
* To quit completely use the tray icon → **Quit School Mascot**.
