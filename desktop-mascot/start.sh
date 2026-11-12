#!/bin/bash
# Linux launcher
cd "$(dirname "$0")" || exit 1
command -v node >/dev/null 2>&1 || { echo "Install Node.js first: https://nodejs.org"; exit 1; }
[ -d node_modules ] || npm install || exit 1
nohup npm start >/dev/null 2>&1 &
echo "The mascot is on your desktop."
