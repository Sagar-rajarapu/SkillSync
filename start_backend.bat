@echo off
echo Starting SkillSync ATS Backend...
echo.

REM Activate virtual environment
call app\.venv\Scripts\activate

REM Set PYTHONPATH to include project root
set PYTHONPATH=%CD%

REM Start the server using the startup script
python run_backend.py

pause
