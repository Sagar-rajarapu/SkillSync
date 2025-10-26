"""
Database connection verification and validation script for ATS application.
"""
import os
import sys
import logging
from pathlib import Path
from sqlalchemy import create_engine, text
from sqlalchemy.exc import OperationalError, SQLAlchemyError
from sqlalchemy.orm import sessionmaker
from datetime import datetime
import psycopg2
from dotenv import load_dotenv

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

def load_env_vars():
    """Load environment variables from .env file"""
    env_path = Path(__file__).parents[2] / '.env'
    if env_path.exists():
        load_dotenv(env_path)
        logger.info("Loaded environment variables from .env file")
    else:
        logger.warning(".env file not found in project root")

def verify_postgres_connection():
    """Verify PostgreSQL connection using psycopg2"""
    try:
        # Get connection parameters from environment
        db_url = os.getenv('DATABASE_URL', 'postgresql://postgres:postgres@localhost:5432/ats')
        
        # Parse connection parameters from URL
        if '://' in db_url:
            # Remove postgresql:// prefix
            db_url = db_url.split('://')[-1]
            # Split user:pass@host:port/dbname
            auth, host_db = db_url.split('@')
            user, password = auth.split(':')
            host_port, dbname = host_db.split('/')
            if ':' in host_port:
                host, port = host_port.split(':')
            else:
                host = host_port
                port = '5432'
        else:
            logger.error("Invalid DATABASE_URL format")
            return False

        logger.info(f"Attempting to connect to PostgreSQL at {host}:{port}")
        
        # Try to connect
        conn = psycopg2.connect(
            dbname=dbname,
            user=user,
            password=password,
            host=host,
            port=port
        )
        
        # Get PostgreSQL version and settings
        cur = conn.cursor()
        cur.execute('SELECT version();')
        version = cur.fetchone()[0]
        logger.info(f"PostgreSQL server version: {version}")
        
        # Check database settings
        settings_to_check = [
            'client_encoding',
            'DateStyle',
            'TimeZone',
            'standard_conforming_strings',
            'max_connections'
        ]
        
        logger.info("\nDatabase settings:")
        for setting in settings_to_check:
            cur.execute(f"SHOW {setting};")
            value = cur.fetchone()[0]
            logger.info(f"{setting}: {value}")
        
        # Check active connections
        cur.execute("""
            SELECT count(*) 
            FROM pg_stat_activity 
            WHERE datname = current_database();
        """)
        active_connections = cur.fetchone()[0]
        logger.info(f"\nActive connections to database: {active_connections}")
        
        cur.close()
        conn.close()
        logger.info("✅ PostgreSQL connection test successful")
        return True
        
    except psycopg2.OperationalError as e:
        logger.error(f"❌ PostgreSQL connection error: {str(e)}")
        return False
    except Exception as e:
        logger.error(f"❌ Unexpected error: {str(e)}")
        return False

def verify_sqlalchemy_connection():
    """Verify SQLAlchemy connection and configuration"""
    try:
        db_url = os.getenv('DATABASE_URL', 'postgresql://postgres:postgres@localhost:5432/ats')
        logger.info(f"Creating SQLAlchemy engine for: {db_url.split('@')[-1]}")
        
        engine = create_engine(
            db_url,
            pool_pre_ping=True,
            pool_size=5,
            max_overflow=10,
            pool_timeout=30
        )
        
        SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
        
        with SessionLocal() as session:
            # Test query
            result = session.execute(text("SELECT 1")).scalar()
            assert result == 1
            logger.info("✅ SQLAlchemy connection test successful")
            return True
            
    except OperationalError as e:
        logger.error(f"❌ SQLAlchemy connection error: {str(e)}")
        return False
    except Exception as e:
        logger.error(f"❌ Unexpected error during SQLAlchemy test: {str(e)}")
        return False

def main():
    """Main verification function"""
    logger.info("Starting database verification...")
    load_env_vars()
    
    postgres_ok = verify_postgres_connection()
    sqlalchemy_ok = verify_sqlalchemy_connection()
    
    if postgres_ok and sqlalchemy_ok:
        logger.info("\n✅ All database checks passed successfully!")
        return True
    else:
        logger.error("\n❌ Some database checks failed!")
        return False

if __name__ == "__main__":
    try:
        success = main()
        sys.exit(0 if success else 1)
    except KeyboardInterrupt:
        logger.info("\nVerification interrupted by user")
        sys.exit(1)
    except Exception as e:
        logger.error(f"\n❌ Failed to run verification: {str(e)}")
        sys.exit(1)
