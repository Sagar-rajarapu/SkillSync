@echo off
echo Starting ATS Full Stack Application...

:: Start backend in a new terminal
start "Backend Server" cmd /c "start_backend.bat"

:: Wait a moment for backend to start
echo Waiting for backend to initialize...
timeout /t 3 /nobreak > nul

:: Start frontend in a new terminal
start "Frontend Server" cmd /c "cd frontend && npm run dev"

:: Open browser to the app
echo Opening browser...
timeout /t 2 /nobreak > nul
start http://localhost:3000/api-connect

echo.
echo ==============================================
echo System started. Use the tabs that opened:
echo * Backend: http://localhost:8000
echo * Frontend: http://localhost:3000
echo * API Docs: http://localhost:8000/docs
echo ==============================================
echo. 