#Requires -Version 5.1
<#
.SYNOPSIS
  Starts the Fines System locally (Express API + Vite dev server).

.DESCRIPTION
  Backend: http://localhost:4000
  Frontend: http://localhost:5173 (proxies /api to the backend)

  Run from this folder, or double-click after allowing scripts if needed:
    Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
#>
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

$root = $PSScriptRoot
Set-Location -LiteralPath $root

if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
    Write-Error 'npm was not found. Install Node.js LTS from https://nodejs.org/ and reopen your terminal.'
    exit 1
}

if (-not (Test-Path -LiteralPath (Join-Path $root 'node_modules'))) {
    Write-Host 'Installing dependencies (first run)...' -ForegroundColor Cyan
    npm install
}

Write-Host ''
Write-Host 'Starting dev servers...' -ForegroundColor Green
Write-Host '  API:      http://localhost:4000' -ForegroundColor Gray
Write-Host '  Web app:  http://localhost:5173' -ForegroundColor Gray
Write-Host '  Press Ctrl+C to stop.' -ForegroundColor Gray
Write-Host ''

npm run dev
