@echo off
cd /d "%~dp0"
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0Prepare_AI.ps1"
if errorlevel 1 (echo AI setup failed. Do not upload incomplete assets.) else (echo AI setup complete. Upload the ai-assets folder to GitHub.)
pause
