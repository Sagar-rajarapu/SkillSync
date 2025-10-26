@echo off
echo Setting up ATS development environment...

:: Create virtual environment if it doesn't exist
if not exist .venv (
    python -m venv .venv
    if errorlevel 1 (
        echo Failed to create virtual environment
        exit /b 1
    )
)

:: Activate virtual environment
call .venv\Scripts\activate
if errorlevel 1 (
    echo Failed to activate virtual environment
    exit /b 1
)

:: Install dependencies
python -m pip install --upgrade pip
pip install -r requirements.txt --no-cache-dir
if errorlevel 1 (
    echo Failed to install dependencies
    exit /b 1
)

:: Download spaCy model
python -m spacy download en_core_web_sm
if errorlevel 1 (
    echo Failed to download spaCy model
    exit /b 1
)

echo Setup completed successfully!
pause
