# PowerShell script to run both frontend and backend servers

# Start the backend server
Start-Process -FilePath "powershell" -ArgumentList "-NoExit", "-Command", "cd $PSScriptRoot\..\app; python -m uvicorn main:app --reload"

# Wait a moment to ensure backend starts first
Start-Sleep -Seconds 2

# Start the frontend server
Start-Process -FilePath "powershell" -ArgumentList "-NoExit", "-Command", "cd $PSScriptRoot; npm run dev"

Write-Host "Both servers started. Press Ctrl+C to exit." 