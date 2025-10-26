"""
Database health check and auto-fix utility for ATS application.
"""
import os
import sys
import logging
from pathlib import Path
from sqlalchemy import create_engine, text
from sqlalchemy.exc import OperationalError, SQLAlchemyError
from sqlalchemy.orm import sessionmaker
import psycopg2
from psycopg2 import extensions
import time
from dotenv import load_dotenv

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s',
    handlers=[
        logging.StreamHandler(),
        logging.FileHandler(os.path.join('logs', 'database.log'))
    ]
)
logger = logging.getLogger(__name__)

def load_config():
    """Load database configuration from environment"""
    env_path = Path(__file__).parents[2] / '.env'
    if env_path.exists():
        load_dotenv(str(env_path))
        
    return {
        'user': os.getenv('POSTGRES_USER', 'postgres'),
        'password': os.getenv('POSTGRES_PASSWORD', 'postgres'),
        'dbname': os.getenv('POSTGRES_DB', 'ats'),
        'host': 'localhost',
        'port': '5432'
    }

def check_postgres_service():
    """Check if PostgreSQL service is running"""
    import psutil
    postgres_running = False
    for proc in psutil.process_iter(['name']):
        if 'postgres' in proc.info['name'].lower():
            postgres_running = True
            break
    return postgres_running

def get_connection_status(config):
    """Get detailed PostgreSQL connection status"""
    try:
        conn = psycopg2.connect(**config)
        status = conn.get_transaction_status()
        if status == extensions.TRANSACTION_STATUS_IDLE:
            return "IDLE"
        elif status == extensions.TRANSACTION_STATUS_ACTIVE:
            return "ACTIVE"
        elif status == extensions.TRANSACTION_STATUS_INERROR:
            return "ERROR"
        else:
            return "UNKNOWN"
    except Exception as e:
        return f"FAILED: {str(e)}"

def fix_common_issues(config):
    """Attempt to fix common database issues"""
    try:
        # 1. Check and fix postgres service
        if not check_postgres_service():
            logger.info("PostgreSQL service not running, attempting to start...")
            import subprocess
            subprocess.run(['net', 'start', 'postgresql'], capture_output=True)
            time.sleep(5)
        
        # 2. Check database existence
        conn = psycopg2.connect(
            dbname='postgres',
            user=config['user'],
            password=config['password'],
            host=config['host'],
            port=config['port']
        )
        conn.autocommit = True
        cur = conn.cursor()
        
        # Check if database exists
        cur.execute(f"SELECT 1 FROM pg_database WHERE datname = '{config['dbname']}'")
        if not cur.fetchone():
            logger.info(f"Creating database {config['dbname']}...")
            cur.execute(f"CREATE DATABASE {config['dbname']}")
        
        cur.close()
        conn.close()
        
        # 3. Check database connection and setup
        engine = create_engine(
            f"postgresql://{config['user']}:{config['password']}@{config['host']}:{config['port']}/{config['dbname']}",
            pool_pre_ping=True
        )
        
        with engine.connect() as connection:
            # Test connection
            result = connection.execute(text("SELECT 1")).scalar()
            if result != 1:
                raise Exception("Database connection test failed")
            
            # Get database info
            version = connection.execute(text("SHOW server_version")).scalar()
            logger.info(f"PostgreSQL version: {version}")
            
            # Configure recommended settings
            settings = {
                "statement_timeout": "30000",
                "idle_in_transaction_session_timeout": "30000",
                "tcp_keepalives_idle": "30",
                "tcp_keepalives_interval": "10",
                "tcp_keepalives_count": "3"
            }
            
            for setting, value in settings.items():
                try:
                    connection.execute(text(f"ALTER DATABASE {config['dbname']} SET {setting} = {value}"))
                except Exception as e:
                    logger.warning(f"Could not set {setting}: {str(e)}")
        
        return True
    
    except Exception as e:
        logger.error(f"Failed to fix database issues: {str(e)}")
        return False

def main():
    """Main function to check and fix database"""
    try:
        logger.info("Starting database health check...")
        
        # Load configuration
        config = load_config()
        
        # Check initial status
        status = get_connection_status(config)
        logger.info(f"Initial database status: {status}")
        
        if "FAILED" in status or status == "ERROR":
            logger.info("Attempting to fix database issues...")
            if fix_common_issues(config):
                new_status = get_connection_status(config)
                logger.info(f"Database status after fixes: {new_status}")
                if "FAILED" not in new_status and new_status != "ERROR":
                    logger.info("✅ Database issues resolved successfully!")
                    return True
                else:
                    logger.error("❌ Failed to resolve database issues!")
                    return False
            else:
                logger.error("❌ Failed to fix database issues!")
                return False
        else:
            logger.info("✅ Database is healthy!")
            return True
            
    except Exception as e:
        logger.error(f"❌ Unexpected error during database check: {str(e)}")
        return False

if __name__ == "__main__":
    try:
        success = main()
        sys.exit(0 if success else 1)
    except KeyboardInterrupt:
        logger.info("\nDatabase check interrupted by user")
        sys.exit(1)
    except Exception as e:
        logger.error(f"\n❌ Failed to run database check: {str(e)}")
        sys.exit(1)
