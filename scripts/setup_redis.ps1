# Install and configure Memurai (Redis for Windows)
Write-Host "Setting up Memurai (Redis for Windows)..." -ForegroundColor Green

# Check if Memurai is already installed
$memuraiService = Get-Service -Name "Memurai" -ErrorAction SilentlyContinue
if ($memuraiService) {
    Write-Host "Memurai is already installed" -ForegroundColor Yellow
    
    # Check if service is running
    if ($memuraiService.Status -eq "Running") {
        Write-Host "Memurai service is already running" -ForegroundColor Green
    } else {
        Write-Host "Starting Memurai service..." -ForegroundColor Yellow
        Start-Service -Name "Memurai"
        Write-Host "Memurai service started" -ForegroundColor Green
    }
} else {
    Write-Host "Memurai is not installed. Installing..." -ForegroundColor Yellow
    
    # Download Memurai
    $downloadUrl = "https://dist.memurai.com/releases/Memurai-Developer/2.0.3/Memurai-Developer-v2.0.3.msi"
    $installerPath = "$env:TEMP\Memurai-Developer.msi"
    
    Write-Host "Downloading Memurai..." -ForegroundColor Yellow
    Invoke-WebRequest -Uri $downloadUrl -OutFile $installerPath
    
    # Install Memurai
    Write-Host "Installing Memurai..." -ForegroundColor Yellow
    Start-Process msiexec.exe -ArgumentList "/i `"$installerPath`" /quiet" -Wait
    
    # Start Memurai service
    Write-Host "Starting Memurai service..." -ForegroundColor Yellow
    Start-Service -Name "Memurai"
    
    # Clean up installer
    Remove-Item $installerPath
}

# Create .env file if it doesn't exist
$envPath = ".env"
if (-not (Test-Path $envPath)) {
    Write-Host "Creating .env file..." -ForegroundColor Yellow
    @"
# Redis Configuration
REDIS_ENABLED=true
REDIS_URL=redis://localhost:6379/0
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_DB=0
RATE_LIMIT_DEFAULT_RATE=60
RATE_LIMIT_DEFAULT_BURST=30
RATE_LIMIT_WHITELIST=127.0.0.1,localhost
"@ | Out-File -FilePath $envPath -Encoding UTF8
    Write-Host "Created .env file with Redis configuration" -ForegroundColor Green
} else {
    Write-Host ".env file already exists" -ForegroundColor Yellow
}

Write-Host "`nMemurai (Redis) setup complete!" -ForegroundColor Green
Write-Host "You can verify Redis is working by running 'redis-cli ping' in a new terminal window" -ForegroundColor Green
