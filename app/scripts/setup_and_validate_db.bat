@echo off
echo Setting up and validating PostgreSQL database for ATS...

REM Run PostgreSQL setup
powershell -ExecutionPolicy Bypass -File "%~dp0\setup_postgres.ps1"
if errorlevel 1 (
    echo Failed to set up PostgreSQL
    exit /b 1
)

REM Wait a moment for settings to take effect
timeout /t 5 /nobreak

REM Run verification script
echo Running database verification...
cd ..
python scripts/verify_db.py
if errorlevel 1 (
    echo Database verification failed
    exit /b 1
)

echo Database setup and verification completed successfully!
