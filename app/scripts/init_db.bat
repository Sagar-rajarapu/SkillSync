@echo off
echo Initializing ATS database...
echo.

REM Change to project root directory
cd /d "%~dp0..\..\"

REM Check Python
python --version >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo Error: Python not found!
    exit /b 1
)

REM Check PostgreSQL service
echo Checking PostgreSQL service...
sc query postgresql >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo Error: PostgreSQL service not found!
    exit /b 1
)

REM Start PostgreSQL if not running
sc query postgresql | find "RUNNING" >nul
if %ERRORLEVEL% NEQ 0 (
    echo Starting PostgreSQL service...
    net start postgresql
    timeout /t 5 /nobreak >nul
)

REM Run Python initialization script
echo.
echo Running database initialization...
python app\scripts\init_db.py
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo Database initialization failed!
    exit /b 1
)

echo.
echo Database initialization completed successfully!
pause
