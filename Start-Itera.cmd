@echo off
setlocal
cd /d "%~dp0"
if not exist "dist\index.html" (
  echo Build Itera with npm run build first.
  pause
  exit /b 1
)
where node.exe >nul 2>&1
if errorlevel 1 (
  start "" "%~dp0dist\index.html"
  exit /b 0
)
node scripts\serve.mjs --open
if errorlevel 1 pause
