# PowerShell script to run the frontend
Write-Host "Starting ATS frontend server..."

# Change to the frontend directory
Set-Location -Path "$PSScriptRoot\frontend"
npm run dev 