"""Database configuration and initialization module."""

from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker, Session
from sqlalchemy.pool import QueuePool
from sqlalchemy.exc import DBAPIError, SQLAlchemyError
from contextlib import contextmanager, asynccontextmanager
from typing import Generator, AsyncGenerator, Dict, Any
from app.core.config import settings
import logging
import time
import tenacity
import contextlib

logger = logging.getLogger(__name__)

def get_connection_args() -> Dict[str, Any]:
    """Get database connection arguments based on configuration."""
    if settings.DATABASE_URL.startswith("sqlite"):
        return {"check_same_thread": False}
    
    args = {
        "connect_timeout": settings.DB_CONNECT_TIMEOUT,
        "options": f'-c statement_timeout={settings.DB_COMMAND_TIMEOUT*1000}'  # Convert to ms
    }
    
    # Add SSL configuration if specified
    if settings.DB_SSL_MODE:
        args["sslmode"] = settings.DB_SSL_MODE
    
    return args

def create_db_engine():
    """Create SQLAlchemy engine with retries and optimized settings."""
    @tenacity.retry(
        stop=tenacity.stop_after_attempt(3),
        wait=tenacity.wait_exponential(multiplier=1, min=4, max=10),
        retry=tenacity.retry_if_exception_type(DBAPIError),
        before=tenacity.before_log(logger, logging.INFO),
        after=tenacity.after_log(logger, logging.WARNING),
    )
    def init_engine():
        return create_engine(
            settings.DATABASE_URL,
            poolclass=QueuePool,
            pool_size=settings.DB_POOL_SIZE,
            max_overflow=settings.DB_MAX_OVERFLOW,
            pool_timeout=settings.DB_POOL_TIMEOUT,
            pool_recycle=settings.DB_POOL_RECYCLE,
            pool_pre_ping=settings.DB_POOL_PRE_PING,
            echo=settings.DB_ECHO,
            connect_args=get_connection_args(),
        )
    
    return init_engine()

# Create engine with optimized settings
engine = create_db_engine()

# Set up event listeners for connection pool events
@event.listens_for(engine, "connect")
def on_connect(dbapi_connection, connection_record):
    """Handle new database connections."""
    logger.info("New database connection established")
    if not settings.DATABASE_URL.startswith("sqlite"):
        # Set session parameters for PostgreSQL
        cursor = dbapi_connection.cursor()
        cursor.execute("SET timezone TO 'UTC';")
        cursor.close()

@event.listens_for(engine, "checkout")
def on_checkout(dbapi_connection, connection_record, connection_proxy):
    """Handle connection checkout from pool."""
    logger.debug("Database connection checked out from pool")
    connection_record.info['checkout_time'] = time.time()

@event.listens_for(engine, "checkin")
def on_checkin(dbapi_connection, connection_record):
    """Handle connection check-in to pool."""
    logger.debug("Database connection returned to pool")
    checkout_time = connection_record.info.get('checkout_time')
    if checkout_time is not None:
        connection_time = time.time() - checkout_time
        logger.debug(f"Connection was checked out for {connection_time:.2f} seconds")

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

@contextmanager
def get_db_session() -> Generator[Session, None, None]:
    """Get database session with automatic closing and retry logic."""
    db = SessionLocal()
    try:
        yield db
    except SQLAlchemyError as e:
        logger.error(f"Database session error: {str(e)}")
        db.rollback()
        raise
    except Exception as e:
        logger.error(f"Unexpected error in database session: {str(e)}")
        db.rollback()
        raise
    finally:
        db.close()

def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency for database sessions."""
    with get_db_session() as session:
        yield session

# For async routes, use this dependency
@asynccontextmanager
async def get_async_session() -> AsyncGenerator[Session, None]:
    """Get async database session."""
    with get_db_session() as session:
        yield session

async def get_async_db() -> AsyncGenerator[Session, None]:
    """FastAPI dependency for async database sessions."""
    async with get_async_session() as session:
        yield session
