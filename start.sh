#!/bin/sh
# Serves the app locally. ES modules don't load from file://, so a tiny server is needed.
cd "$(dirname "$0")"
PORT="${1:-5173}"
echo "VueLearn running at http://localhost:$PORT  (Ctrl+C to stop)"
python3 -m http.server "$PORT"
