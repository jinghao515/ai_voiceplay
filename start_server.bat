@echo off
setlocal
cd /d "%~dp0"

set "BUNDLED_NODE=C:\Users\34577\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"

if exist "%BUNDLED_NODE%" (
  set "NODE_EXE=%BUNDLED_NODE%"
) else (
  where node >nul 2>nul
  if errorlevel 1 (
    echo Node.js was not found. Install Node.js or use the bundled Codex runtime.
    pause
    exit /b 1
  )
  set "NODE_EXE=node"
)

echo Starting voice flow lab server...
echo Open http://localhost:8123/ in your browser.
"%NODE_EXE%" server.js
pause
