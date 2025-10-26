"""
Verify database connection and configuration for ATS application.
"""
import os
import sys
import logging
from sqlalchemy import text, create_engine
from sqlalchemy.exc import OperationalError, SQLAlchemyError
from sqlalchemy.orm import sessionmaker
from datetime import datetime
from dotenv import load_dotenv

# Add the parent directory to Python path so we can import app modules
current_dir = os.path.dirname(os.path.abspath(__file__))
parent_dir = os.path.dirname(os.path.dirname(current_dir))
sys.path.append(parent_dir)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Load environment variables
load_dotenv()

def get_database_url():
    """Get database URL from environment or use default"""
    db_url = os.getenv("DATABASE_URL")
    if not db_url:
        logger.warning("DATABASE_URL not found in environment, using default SQLite database")
        db_url = "sqlite:///./ats.db"
    return db_url

def verify_connection():
    """Verify database connection and settings"""
    try:
        logger.info("Starting database connection verification...")
        
        # Get database URL
        database_url = get_database_url()
        logger.info(f"Using database URL: {database_url.split('@')[-1] if '@' in database_url else database_url}")
        
        # Create engine with basic settings
        logger.info("Creating database engine...")
        engine = create_engine(
            database_url,
            pool_pre_ping=True,
            pool_size=5,
            max_overflow=10,
            pool_timeout=30
        )
        
        # Create session
        logger.info("Creating database session...")
        SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
        
        # Test basic connection
        logger.info("Testing database connection...")
        with SessionLocal() as session:
            result = session.execute(text("SELECT 1")).scalar()
            if result == 1:
                logger.info("✅ Basic connection test passed")
            
            # For PostgreSQL, check additional settings
            if database_url.startswith('postgresql'):
                logger.info("\nChecking PostgreSQL settings:")
                # Check PostgreSQL version
                version = session.execute(text("SHOW server_version")).scalar()
                logger.info(f"PostgreSQL version: {version}")
                
                # Check connection settings
                settings = {
                    "standard_conforming_strings": "Text encoding",
                    "client_encoding": "Client encoding",
                    "DateStyle": "Date style",
                    "TimeZone": "Time zone"
                }
                
                for setting, description in settings.items():
                    try:
                        value = session.execute(text(f"SHOW {setting}")).scalar()
                        logger.info(f"{description}: {value}")
                    except Exception as e:
                        logger.warning(f"Could not check {setting}: {str(e)}")
            
        logger.info("\n✅ All database checks completed successfully!")
        return True
            
    except OperationalError as e:
        logger.error(f"❌ Database connection error: {str(e)}")
        return False
    except SQLAlchemyError as e:
        logger.error(f"❌ Database error: {str(e)}")
        return False
    except Exception as e:
        logger.error(f"❌ Unexpected error: {str(e)}")
        return False

if __name__ == "__main__":
    try:
        if verify_connection():
            sys.exit(0)
        else:
            sys.exit(1)
    except KeyboardInterrupt:
        logger.info("\nVerification interrupted by user")
        sys.exit(1)
    except Exception as e:
        logger.error(f"\n❌ Failed to run verification: {str(e)}")
        sys.exit(1)
