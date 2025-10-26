# PostgreSQL Setup Script for ATS Application on Windows
# This script helps set up PostgreSQL for the ATS application

function Write-Title {
    param($Message)
    Write-Host "`n==== $Message ====`n" -ForegroundColor Cyan
}

function Write-Step {
    param($Message)
    Write-Host "`n> $Message" -ForegroundColor Yellow
}

function Write-Success {
    param($Message)
    Write-Host $Message -ForegroundColor Green
}

function Write-Error {
    param($Message)
    Write-Host $Message -ForegroundColor Red
}

function Test-Command {
    param($Command)
    
    $oldPreference = $ErrorActionPreference
    $ErrorActionPreference = 'stop'
    
    try {
        if (Get-Command $Command -ErrorAction SilentlyContinue) {
            return $true
        }
    }
    catch {
        return $false
    }
    finally {
        $ErrorActionPreference = $oldPreference
    }
    
    return $false
}

function Test-PostgreSQLConnection {
    param(
        $Host = "localhost",
        $Port = "5432",
        $User = "postgres",
        $Password = "postgres"
    )
    
    Write-Step "Testing PostgreSQL connection to $Host`:$Port"
    
    try {
        $env:PGPASSWORD = $Password
        
        $result = (& psql -h $Host -p $Port -U $User -c "\conninfo" postgres) 2>&1
        
        if ($LASTEXITCODE -eq 0) {
            Write-Success "✓ PostgreSQL connection successful!"
            return $true
        }
        else {
            Write-Error "✗ PostgreSQL connection failed: $result"
            return $false
        }
    }
    catch {
        Write-Error "✗ PostgreSQL connection error: $_"
        return $false
    }
}

function Find-PostgreSQLPath {
    # Find PostgreSQL installation in common locations
    $possiblePaths = @(
        "C:\Program Files\PostgreSQL\16\bin",
        "C:\Program Files\PostgreSQL\15\bin",
        "C:\Program Files\PostgreSQL\14\bin",
        "C:\Program Files\PostgreSQL\13\bin",
        "C:\Program Files\PostgreSQL\12\bin"
    )
    
    foreach ($path in $possiblePaths) {
        if (Test-Path "$path\psql.exe") {
            return $path
        }
    }
    
    return $null
}

function Add-EnvPath {
    param(
        [Parameter(Mandatory=$true)]
        [string] $Path
    )

    if (Test-Path $Path) {
        $currentPath = [Environment]::GetEnvironmentVariable("PATH", "Process")
        if ($currentPath -notlike "*$Path*") {
            [Environment]::SetEnvironmentVariable("PATH", "$currentPath;$Path", "Process")
            Write-Success "Added $Path to PATH environment variable for this session"
        }
    }
}

function Install-PostgreSQLIfNeeded {
    if (Test-Command "psql") {
        Write-Success "PostgreSQL client (psql) is already installed and in the PATH."
        return $true
    }
    
    # Look for PostgreSQL in common installation locations
    $pgPath = Find-PostgreSQLPath
    
    if ($pgPath) {
        Write-Step "Found PostgreSQL at: $pgPath"
        Add-EnvPath $pgPath
        
        if (Test-Command "psql") {
            Write-Success "PostgreSQL client (psql) is now in the PATH."
            return $true
        }
    }
    
    # PostgreSQL is not installed or not found
    Write-Error "PostgreSQL client (psql) not found. You need to install PostgreSQL:"
    Write-Host @"

⚠️ PostgreSQL is not installed or not in your PATH. You have two options:

1. Install PostgreSQL:
   - Download from https://www.postgresql.org/download/windows/
   - Run the installer and follow the instructions
   - Use the default port 5432
   - Set password as 'postgres' for development (use a stronger password for production)
   - After installation, run this script again

2. If PostgreSQL is already installed but not in PATH:
   - Locate your PostgreSQL installation
   - Add its 'bin' directory to your PATH environment variable
   - Run this script again

"@
    
    $installChoice = Read-Host "Would you like to open the PostgreSQL download page? (y/n)"
    
    if ($installChoice -eq "y") {
        Start-Process "https://www.postgresql.org/download/windows/"
    }
    
    return $false
}

function Setup-PostgreSQLDatabase {
    param(
        $Host = "localhost",
        $Port = "5432",
        $User = "postgres",
        $DBName = "ats",
        $Password = $null,
        $ForceRecreate = $false
    )
    
    Write-Step "Setting up PostgreSQL database"
    
    if (-not $Password) {
        $Password = Read-Host "Enter password for PostgreSQL user '$User'" -AsSecureString
        $bstr = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($Password)
        $Password = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($bstr)
    }
    
    # Set password for environment
    $env:PGPASSWORD = $Password
    
    # Test connection
    if (-not (Test-PostgreSQLConnection -Host $Host -Port $Port -User $User -Password $Password)) {
        return $false
    }
    
    # Run the Python setup script
    Write-Step "Running database setup script..."
    
    $setupArgs = @(
        "..\scripts\setup_postgres.py",
        "--host", $Host,
        "--port", $Port,
        "--user", $User,
        "--db-name", $DBName,
        "--password", $Password
    )
    
    if ($ForceRecreate) {
        $setupArgs += "--force-recreate"
    }
    
    & python $setupArgs
    
    if ($LASTEXITCODE -ne 0) {
        Write-Error "Database setup failed!"
        return $false
    }
    
    # Update .env file with database URL
    $envFile = "..\.env"
    $dbUrl = "DATABASE_URL=postgresql://$User`:$Password@$Host`:$Port/$DBName"
    
    try {
        if (Test-Path $envFile) {
            $envContent = Get-Content $envFile -Raw
            
            if ($envContent -match "DATABASE_URL=.*") {
                $envContent = $envContent -replace "DATABASE_URL=.*", $dbUrl
            }
            else {
                $envContent += "`n$dbUrl"
            }
            
            Set-Content -Path $envFile -Value $envContent
        }
        else {
            Set-Content -Path $envFile -Value $dbUrl
        }
        
        Write-Success "Updated database URL in .env file"
    }
    catch {
        Write-Error "Failed to update .env file: $_"
        Write-Host "Please manually add the following line to your .env file:"
        Write-Host $dbUrl
    }
    
    return $true
}

# Main script execution
Write-Title "ATS PostgreSQL Setup Script"

# Check if running as administrator
$isAdmin = ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)

if (-not $isAdmin) {
    Write-Warning "You are not running this script as an administrator. Some operations might fail."
    $continue = Read-Host "Continue anyway? (y/n)"
    
    if ($continue -ne "y") {
        exit 1
    }
}

# Install PostgreSQL if needed
if (-not (Install-PostgreSQLIfNeeded)) {
    exit 1
}

# Get database connection parameters
Write-Title "Database Connection Parameters"
Write-Host "Please provide PostgreSQL connection details (press Enter for defaults):"

$host = Read-Host "Host [localhost]"
if (-not $host) { $host = "localhost" }

$port = Read-Host "Port [5432]"
if (-not $port) { $port = "5432" }

$user = Read-Host "Username [postgres]"
if (-not $user) { $user = "postgres" }

$password = Read-Host "Password" -AsSecureString
$bstr = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($password)
$password = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($bstr)
if (-not $password) { $password = "postgres" }

$dbName = Read-Host "Database name [ats]"
if (-not $dbName) { $dbName = "ats" }

$forceRecreate = Read-Host "Force recreate database if exists? (y/n) [n]"
$forceRecreate = $forceRecreate -eq "y"

# Setup database
if (Setup-PostgreSQLDatabase -Host $host -Port $port -User $user -Password $password -DBName $dbName -ForceRecreate $forceRecreate) {
    Write-Success "`n✓ PostgreSQL database setup completed successfully!"
    
    # Update connection string
    $connectionString = "postgresql://$user`:$password@$host`:$port/$dbName"
    Write-Host "`nConnection string: $connectionString"
    
    Write-Host "`nTo start the ATS application with this database, run:"
    Write-Host "cd .. && python -m uvicorn main:app --reload"
}
else {
    Write-Error "`n✗ PostgreSQL database setup failed!"
    exit 1
} 