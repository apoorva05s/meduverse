# PowerShell script to start both servers
$ErrorActionPreference = "Continue"

Write-Host "=== Starting MedEd Pro Servers ===" -ForegroundColor Cyan

# Activate virtual environment
Write-Host "`n[1/3] Activating virtual environment..." -ForegroundColor Yellow
& ".\venv\Scripts\Activate.ps1"

# Start backend server
Write-Host "`n[2/3] Starting backend server on port 8000..." -ForegroundColor Yellow
$env:PYTHONIOENCODING = "utf-8"
$env:DATABASE_URL = "sqlite:///./app.db"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PWD'; .\venv\Scripts\Activate.ps1; `$env:PYTHONIOENCODING='utf-8'; `$env:DATABASE_URL='sqlite:///./app.db'; python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload" -WindowStyle Normal

# Wait a bit for backend to start
Start-Sleep -Seconds 3

# Start frontend server
Write-Host "`n[3/3] Starting frontend server on port 3000..." -ForegroundColor Yellow
$frontendPath = Join-Path $PWD "..\UI_UX"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$frontendPath'; npm run dev" -WindowStyle Normal

Write-Host "`n=== Servers Starting ===" -ForegroundColor Green
Write-Host "Backend: http://localhost:8000" -ForegroundColor Cyan
Write-Host "Frontend: http://localhost:3000" -ForegroundColor Cyan
Write-Host "API Docs: http://localhost:8000/docs" -ForegroundColor Cyan
Write-Host "`nServers are starting in separate windows. Check those windows for any errors." -ForegroundColor Yellow

