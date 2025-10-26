@echo off
echo Starting ATS with Supabase Integration...

:: Check if Node.js is installed
where node >nul 2>nul
if %ERRORLEVEL% neq 0 (
    echo Node.js is not installed or not in PATH
    echo Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
)

:: Check if Python is installed
where python >nul 2>nul
if %ERRORLEVEL% neq 0 (
    echo Python is not installed or not in PATH
    echo Please install Python from https://python.org/
    pause
    exit /b 1
)

:: Check if environment files exist
if not exist frontend\.env.local (
    echo Supabase environment variables not set up.
    echo Running setup script...
    call setup-supabase-env.bat
)

echo Installing dependencies...
call npm install --legacy-peer-deps
cd frontend
call npm install --legacy-peer-deps
cd ..

echo Starting application...
start cmd /k "echo Starting frontend... && cd frontend && npm run dev"
start cmd /k "echo Starting backend... && python -m uvicorn app.main:app --reload"

echo.
echo ==============================================
echo ATS system with Supabase integration started!
echo.
echo * Frontend: http://localhost:3000
echo * Backend API: http://localhost:8000
echo * API Docs: http://localhost:8000/docs
echo ==============================================
echo. 