#!/bin/bash
# Mac version of Start_Demo.bat: double click in Finder to start the demo server.
cd "$(dirname "$0")/.."
echo "Starting the Ishaara AI demo server... (close this window to stop it)"
PY=python3
[ -x .venv/bin/python ] && PY=.venv/bin/python
(sleep 1; open "http://localhost:8000/prototype/web/index.html") &
"$PY" prototype/serve.py 8000
