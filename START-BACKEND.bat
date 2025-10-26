@echo off
echo ========================================
echo Starting SkillSync ATS Backend
echo ========================================
echo.

cd /d "%~dp0"

REM Check if virtual environment exists
if not exist "app\.venv\Scripts\activate.bat" (
    echo ERROR: Virtual environment not found!
    echo Please create it first with:
    echo   cd app
    echo   python -m venv .venv
    echo   .venv\Scripts\activate
    echo   pip install -r ..\requirements.txt
    echo.
    pause
    exit /b 1
)

echo Activating virtual environment...
call app\.venv\Scripts\activate.bat

echo.
echo Running backend...
echo Backend will be available at: http://localhost:8000
echo API Documentation: http://localhost:8000/docs
echo.
echo Press CTRL+C to stop the server
echo.

python run_backend.py

pause



