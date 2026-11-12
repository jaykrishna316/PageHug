#!/bin/bash
# Double-click me (macOS). The first run downloads the app runtime (~100 MB).
cd "$(dirname "$0")" || exit 1
if ! command -v node >/dev/null 2>&1; then
  osascript -e 'display dialog "School Mascot needs Node.js. Install it from nodejs.org, then double-click this again." buttons {"OK"} default button 1' >/dev/null 2>&1
  echo "Install Node.js from https://nodejs.org and run this again."
  exit 1
fi
if [ ! -d node_modules ]; then
  echo "First run: downloading the app runtime..."
  npm install || exit 1
fi
nohup npm start >/dev/null 2>&1 &
echo "The mascot is on your desktop. You can close this window."
sleep 2
osascript -e 'tell application "Terminal" to close front window' >/dev/null 2>&1 || true
