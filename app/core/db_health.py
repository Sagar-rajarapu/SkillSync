"""Database health check and monitoring utilities."""

from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from typing import Dict, Any
import logging
from .db import engine, get_db_session
from .config import settings

logger = logging.getLogger(__name__)

def check_database_connection() -> Dict[str, Any]:
    """
    Check database connection and return status information.
    Returns a dictionary with connection status and details.
    """
    status = {
        "connected": False,
        "pool_size": engine.pool.size(),
        "overflow": engine.pool._overflow,
        "checked_out": engine.pool.checkedout(),
        "database_url": settings.DATABASE_URL.replace(
            settings.DATABASE_URL.split("@")[0], "***"
        ) if "@" in settings.DATABASE_URL else settings.DATABASE_URL,
    }

    try:
        with get_db_session() as session:
            if settings.DATABASE_URL.startswith("sqlite"):
                result = session.execute(text("SELECT 1")).scalar()
            else:
                # For PostgreSQL, get more detailed information
                version = session.execute(text("SELECT version()")).scalar()
                pg_settings = session.execute(text("""
                    SELECT name, setting 
                    FROM pg_settings 
                    WHERE name IN (
                        'max_connections',
                        'effective_cache_size',
                        'work_mem',
                        'maintenance_work_mem'
                    )
                """)).fetchall()
                
                status.update({
                    "version": version,
                    "settings": {name: value for name, value in pg_settings}
                })
            
            status["connected"] = True
            logger.info("Database connection check successful")
            
    except SQLAlchemyError as e:
        logger.error(f"Database connection check failed: {str(e)}")
        status["error"] = str(e)
    
    return status

def monitor_connection_pool() -> Dict[str, Any]:
    """
    Monitor the database connection pool status.
    Returns statistics about the current pool usage.
    """
    return {
        "total_size": engine.pool.size() + engine.pool._overflow,
        "available": engine.pool.size() - engine.pool.checkedout(),
        "used": engine.pool.checkedout(),
        "overflow": engine.pool._overflow,
        "timeout": engine.pool._timeout,
        "recycle": engine.pool._recycle
    }
