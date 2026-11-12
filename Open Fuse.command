#!/bin/bash
# Double-click to run Fuse on this Mac.
cd "$(dirname "$0")" || exit 1
PORT=4180
open_url() { sleep 1; open "http://localhost:$PORT/index.html"; }
if command -v python3 >/dev/null 2>&1 && python3 -c "pass" 2>/dev/null; then
  echo "Fuse is running at http://localhost:$PORT  (close this window to stop it)"
  open_url &
  exec python3 -m http.server $PORT
elif command -v npx >/dev/null 2>&1; then
  open_url &
  exec npx --yes serve -l $PORT .
else
  echo "No local server tools found, opening the page directly."
  open "index.html"
fi
