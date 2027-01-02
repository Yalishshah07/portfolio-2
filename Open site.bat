@echo off
cd /d "%~dp0"
where python >nul 2>nul && (python serve.py --open) || (py serve.py --open)
pause
