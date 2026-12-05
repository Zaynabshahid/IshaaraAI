@echo off
cd /d "%~dp0.."
echo Starting the Ishaara AI demo server... (close this window to stop it)
start "" "http://localhost:8000/prototype/web/index.html"
python prototype\serve.py 8000
pause
