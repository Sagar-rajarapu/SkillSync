from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Float, JSON, create_engine, Boolean, text
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import relationship, sessionmaker
from datetime import datetime
from app.core.config import settings
import logging
import os
import time
import uuid
from sqlalchemy.exc import OperationalError, DatabaseError
from sqlalchemy.types import TypeDecorator, VARCHAR
from dotenv import load_dotenv

# Load .env file
load_dotenv()

logger = logging.getLogger(__name__)

# FORCE SUPABASE POSTGRESQL - NO SQLITE FALLBACK
# Use Supabase PostgreSQL exclusively as per user requirement
import os
supabase_url = os.getenv('SUPABASE_URL', '')
supabase_db_password = os.getenv('SUPABASE_DB_PASSWORD', '')

if supabase_url and supabase_db_password:
    # Convert Supabase URL to PostgreSQL connection string
    clean_url = supabase_url.replace('https://', '').replace('http://', '')
    project_ref = clean_url.split('.')[0]
    SQLALCHEMY_DATABASE_URL = f"postgresql://postgres:{supabase_db_password}@db.{project_ref}.supabase.co:5432/postgres"
    logger.info(f"Using Supabase PostgreSQL database (REQUIRED)")
    logger.info(f"Database: postgresql://postgres:***@db.{project_ref}.supabase.co:5432/postgres")
elif settings.DATABASE_URL and not settings.DATABASE_URL.startswith('sqlite'):
    SQLALCHEMY_DATABASE_URL = settings.DATABASE_URL
    logger.info(f"Using PostgreSQL database from DATABASE_URL")
else:
    # NO FALLBACK - SUPABASE IS REQUIRED
    logger.error("="*60)
    logger.error("SUPABASE IS REQUIRED - SQLite fallback disabled")
    logger.error("Please set SUPABASE_URL and SUPABASE_DB_PASSWORD in .env file")
    logger.error("="*60)
    raise ValueError(
        "Supabase configuration is required. "
        "Please set SUPABASE_URL and SUPABASE_DB_PASSWORD in your .env file. "
        "SQLite fallback is disabled."
    )

logger.info(f"Database URL configured (first 50 chars): {SQLALCHEMY_DATABASE_URL[:50]}...")

# Create a custom UUID type that works with SQLite
class GUID(TypeDecorator):
    """Platform-independent GUID type.
    Uses VARCHAR in SQLite, native UUID type in PostgreSQL.
    """
    impl = VARCHAR
    cache_ok = True

    def process_bind_param(self, value, dialect):
        if value is None:
            return value
        elif dialect.name == 'postgresql':
            return str(value)
        else:
            if not isinstance(value, uuid.UUID):
                return str(uuid.UUID(value))
            else:
                return str(value)

    def process_result_value(self, value, dialect):
        if value is None:
            return value
        else:
            if not isinstance(value, uuid.UUID):
                value = uuid.UUID(value)
            return value

# PostgreSQL/Supabase configuration (ONLY - no SQLite)
engine_args = {
    "pool_pre_ping": True,
    "pool_size": settings.DB_POOL_SIZE,
    "max_overflow": settings.DB_MAX_OVERFLOW,
    "pool_recycle": settings.DB_POOL_RECYCLE,
    "pool_timeout": settings.DB_POOL_TIMEOUT,
    "echo": settings.DB_ECHO
}

# Create directory for SQLite database if it doesn't exist
if SQLALCHEMY_DATABASE_URL.startswith('sqlite:///'):
    db_path = SQLALCHEMY_DATABASE_URL.replace('sqlite:///', '')
    db_dir = os.path.dirname(db_path)
    if db_dir and not os.path.exists(db_dir):
        os.makedirs(db_dir)
        logger.info(f"Created directory for SQLite database: {db_dir}")

# Use a retry wrapper for database engine creation
def create_engine_with_retry(url, max_retries=3, **kwargs):
    """Create database engine with retry logic"""
    retry_count = 0
    last_error = None
    
    while retry_count < max_retries:
        try:
            return create_engine(url, **kwargs)
        except Exception as e:
            retry_count += 1
            last_error = e
            logger.warning(f"Engine creation failed (attempt {retry_count}/{max_retries}): {str(e)}")
            if retry_count < max_retries:
                time.sleep(1)
    
    logger.error(f"Failed to create database engine after {max_retries} attempts")
    if last_error:
        raise last_error
    raise Exception("Unknown error creating database engine")

logger.info(f"Creating database engine with args: {engine_args}")
engine = create_engine_with_retry(SQLALCHEMY_DATABASE_URL, max_retries=3, **engine_args)

# Create fast session factory with minimal validation
SessionLocal = sessionmaker(
    autocommit=False, 
    autoflush=False, 
    bind=engine,
    expire_on_commit=False  # Performance optimization to avoid reloading objects
)

# Create base class for declarative models
Base = declarative_base()

async def init_db(max_retries=5, retry_interval=5) -> None:
    """Initialize database by creating all tables with retry mechanism"""
    retry_count = 0
    last_exception = None
    
    while retry_count < max_retries:
        try:
            # Import all models to register them with SQLAlchemy
            # Note: Import order matters due to relationships
            import sys
            from pathlib import Path
            project_root = Path(__file__).parent.parent.parent
            if str(project_root) not in sys.path:
                sys.path.insert(0, str(project_root))
            
            from app.models import user, models  # Import local models correctly

            # Create tables
            Base.metadata.create_all(bind=engine)
            
            # Test connection with a simple query
            db = SessionLocal()
            try:
                result = db.execute(text("SELECT 1")).fetchone()
                logger.info(f"Database connection test successful: {result}")
            except Exception as conn_err:
                logger.error(f"Database connection test failed: {str(conn_err)}")
                raise
            finally:
                db.close()
                
            logger.info("Database initialized successfully")
            return
        except (OperationalError, DatabaseError) as e:
            retry_count += 1
            last_exception = e
            error_msg = str(e)
            
            if "does not exist" in error_msg and retry_count == 1:
                # Database doesn't exist - try to create it
                try:
                    logger.warning(f"Database doesn't exist. Attempting to create database...")
                    # Create a new engine without specifying the database name
                    base_url = SQLALCHEMY_DATABASE_URL.rsplit('/', 1)[0]
                    temp_engine = create_engine(f"{base_url}/postgres", **engine_args)
                    
                    # Get connection with AUTOCOMMIT option for database creation
                    conn = temp_engine.connect().execution_options(isolation_level="AUTOCOMMIT")
                    
                    # Extract database name from URL
                    db_name = SQLALCHEMY_DATABASE_URL.rsplit('/', 1)[1]
                    conn.execute(text(f"CREATE DATABASE {db_name}"))
                    conn.close()
                    logger.info(f"Created database: {db_name}")
                    
                    # Continue to next retry
                    time.sleep(1)
                    continue
                except Exception as create_err:
                    logger.error(f"Failed to create database: {str(create_err)}")
            
            logger.warning(f"Database connection failed (attempt {retry_count}/{max_retries}): {error_msg}")
            if retry_count < max_retries:
                time.sleep(retry_interval)
        except Exception as e:
            logger.error(f"Error initializing database: {str(e)}")
            raise
    
    if last_exception:
        logger.error(f"Failed to initialize database after {max_retries} attempts")
        raise last_exception

def get_db_with_retry(retries=3, backoff_factor=0.5):
    """Get database session with retry logic"""
    attempt = 0
    last_exception = None
    
    while attempt < retries:
        try:
            db = SessionLocal()
            # Test the connection
            db.execute(text("SELECT 1"))
            return db
        except (OperationalError, DatabaseError) as e:
            last_exception = e
            wait_time = (backoff_factor * (2 ** attempt))  # exponential backoff
            logger.warning(f"Database connection attempt {attempt + 1} failed. Retrying in {wait_time} seconds...")
            time.sleep(wait_time)
            attempt += 1
        except Exception as e:
            logger.error(f"Unexpected database error: {str(e)}")
            raise
    
    logger.error(f"Failed to connect to database after {retries} attempts")
    raise last_exception

async def get_db():
    """Database session dependency with auto-closing"""
    db = None
    try:
        db = get_db_with_retry()
        yield db
    except Exception as e:
        logger.error(f"Database session error: {str(e)}")
        raise
    finally:
        if db:
            try:
                db.close()
            except Exception as e:
                logger.error(f"Error closing database session: {str(e)}")

# DO NOT define models here - they should be defined in separate files
# Use imports like the ones above in init_db() function

__all__ = ['Base', 'SessionLocal', 'engine', 'get_db', 'init_db', 'GUID']
