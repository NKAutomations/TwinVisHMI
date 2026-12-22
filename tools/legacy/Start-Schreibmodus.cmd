@echo off
cd /d "%~dp0..\.."
.runtime\python.exe -X utf8 server.py --write --open
if errorlevel 1 pause
