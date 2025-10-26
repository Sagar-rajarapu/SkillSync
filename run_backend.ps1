# PowerShell script to run the backend
Write-Host "Starting ATS backend server..."

# Change to the app directory
Set-Location -Path "$PSScriptRoot"
python -m uvicorn app.main:app --reload 