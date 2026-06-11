$ErrorActionPreference = "Stop"

$ProjectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$BundledNode = "C:\Users\34577\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"

if (Test-Path $BundledNode) {
  $Node = $BundledNode
} else {
  $NodeCommand = Get-Command node -ErrorAction SilentlyContinue
  if (-not $NodeCommand) {
    Write-Host "Node.js was not found. Install Node.js or use the bundled Codex runtime." -ForegroundColor Red
    exit 1
  }
  $Node = $NodeCommand.Source
}

Set-Location $ProjectRoot
Write-Host "Starting voice flow lab server..." -ForegroundColor Cyan
Write-Host "Open http://localhost:8123/ in your browser." -ForegroundColor Green
& $Node server.js
