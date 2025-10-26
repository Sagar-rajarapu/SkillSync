@echo off
echo Starting database verification...

cd /d "C:\Users\sunil\Desktop\ATS"

echo.
echo Testing database connection...
python -c "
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

if %ERRORLEVEL% EQU 0 (
    echo.
    echo Database connection test successful!
) else (
    echo.
    echo Database connection test failed!
    exit /b 1
)
