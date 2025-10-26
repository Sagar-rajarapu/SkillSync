Write-Host "Initializing ATS database..." -ForegroundColor Cyan

# Get the script directory
$scriptPath = Split-Path -Parent $MyInvocation.MyCommand.Path
$projectRoot = Split-Path -Parent (Split-Path -Parent $scriptPath)
$initScript = Join-Path $scriptPath "init_db.py"

# Ensure we're in the project root
Set-Location $projectRoot

Write-Host "`nChecking Python environment..." -ForegroundColor Yellow
$pythonCmd = Get-Command python -ErrorAction SilentlyContinue
if (-not $pythonCmd) {
    Write-Error "Python not found in PATH!"
    exit 1
}

# Check if PostgreSQL is running
Write-Host "`nChecking PostgreSQL service..." -ForegroundColor Yellow
$pgService = Get-Service postgresql* -ErrorAction SilentlyContinue
if (-not $pgService) {
    Write-Error "PostgreSQL service not found. Please install PostgreSQL first."
    exit 1
}

if ($pgService.Status -ne 'Running') {
    Write-Host "Starting PostgreSQL service..." -ForegroundColor Yellow
    Start-Service postgresql*
    Start-Sleep -Seconds 5
}

# Run the Python initialization script
Write-Host "`nRunning database initialization..." -ForegroundColor Yellow
try {
    & python $initScript
    if ($LASTEXITCODE -eq 0) {
        Write-Host "`n✅ Database initialization completed successfully!" -ForegroundColor Green
    } else {
        Write-Error "`n❌ Database initialization failed!"
        exit 1
    }
} catch {
    Write-Error "Error running initialization script: $_"
    exit 1
}
