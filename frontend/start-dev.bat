@echo off
echo Starting SkillSync development servers...

:: Start the backend server
start cmd /k "cd ..\app && python -m uvicorn main:app --reload"

:: Wait a moment to ensure backend starts first
timeout /t 2 /nobreak > nul

:: Start the frontend server
start cmd /k "cd %~dp0 && npm run dev"

echo Both servers started. Close the command windows to stop the servers.
echo Frontend: http://localhost:3000
echo Backend: http://localhost:8000 