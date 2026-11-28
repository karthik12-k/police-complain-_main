$rootDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$backendDir = Join-Path $rootDir "Police-Complaint-main"

if (-not (Test-Path (Join-Path $backendDir "node_modules"))) {
    Write-Host "Installing web application dependencies..."
    npm install --prefix $backendDir
}

Write-Host "Starting Police Complaint Web Application on http://localhost:5000 ..."
Start-Process "http://localhost:5000"
node (Join-Path $backendDir "index.js")
