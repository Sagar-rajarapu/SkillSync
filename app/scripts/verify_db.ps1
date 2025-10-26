# Database verification script
Write-Host "Starting database verification..."

# Change to project directory
Set-Location -Path "C:\Users\sunil\Desktop\ATS"

# Verify environment variables
Write-Host "`nChecking environment variables..."
if (Test-Path .env) {
    Get-Content .env | ForEach-Object {
        if ($_ -match '^DATABASE_URL=(.*)$') {
            $env:DATABASE_URL = $matches[1]
            Write-Host "Found DATABASE_URL: $($matches[1].Split('@')[1])"  # Don't show credentials
        }
    }
} else {
    Write-Host "Warning: .env file not found" -ForegroundColor Yellow
}

# Test database connection using Python script
Write-Host "`nTesting database connection..."
try {
    $result = python -c "
import os
import psycopg2
from dotenv import load_dotenv

load_dotenv()

def test_connection():
    try:
        db_url = os.getenv('DATABASE_URL', 'postgresql://postgres:postgres@localhost:5432/ats')
        if '://' in db_url:
            db_url = db_url.split('://')[-1]
            auth, host_db = db_url.split('@')
            user, password = auth.split(':')
            host_port, dbname = host_db.split('/')
            if ':' in host_port:
                host, port = host_port.split(':')
            else:
                host, port = host_port, '5432'
        
            print(f'Connecting to PostgreSQL at {host}:{port}...')
            conn = psycopg2.connect(
                dbname=dbname,
                user=user,
                password=password,
                host=host,
                port=port
            )
            cur = conn.cursor()
            cur.execute('SELECT version();')
            version = cur.fetchone()[0]
            print(f'PostgreSQL version: {version}')
            
            cur.execute('SELECT count(*) FROM pg_stat_activity WHERE datname = current_database();')
            connections = cur.fetchone()[0]
            print(f'Active connections: {connections}')
            
            cur.close()
            conn.close()
            return True
    except Exception as e:
        print(f'Error: {str(e)}')
        return False

test_connection()
"

    if ($LASTEXITCODE -eq 0) {
        Write-Host "`n✅ Database connection test successful!" -ForegroundColor Green
    } else {
        Write-Host "`n❌ Database connection test failed!" -ForegroundColor Red
        exit 1
    }
} catch {
    Write-Host "`n❌ Error running database test: $_" -ForegroundColor Red
    exit 1
}
