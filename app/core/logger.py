import logging
import sys
from pathlib import Path
from logging.handlers import RotatingFileHandler
from fastapi.logger import logger as fastapi_logger

# Create a base logger for the application
logger = logging.getLogger("app")

def setup_logging(log_level: str = "INFO"):
    """Configure logging for the application"""
    # Create logs directory if it doesn't exist
    log_dir = Path("logs")
    log_dir.mkdir(exist_ok=True)
    
    # Set numeric log level
    numeric_level = getattr(logging, log_level.upper(), logging.INFO)
    
    # Configure logging format
    log_format = logging.Formatter(
        "%(asctime)s - %(name)s - %(levelname)s - %(message)s"
    )
    
    # Configure file handler with rotation
    file_handler = RotatingFileHandler(
        "logs/ats.log",
        maxBytes=10485760,  # 10MB
        backupCount=5,
        encoding="utf-8"
    )
    file_handler.setFormatter(log_format)
    
    # Configure console handler
    console_handler = logging.StreamHandler(sys.stdout)
    console_handler.setFormatter(log_format)
      # Set up root logger
    root_logger = logging.getLogger()
    root_logger.setLevel(numeric_level)
    
    # Remove existing handlers
    for handler in root_logger.handlers[:]:
        root_logger.removeHandler(handler)
        
    # Add our handlers
    root_logger.addHandler(file_handler)
    root_logger.addHandler(console_handler)
    
    # Set uvicorn access logger level
    logging.getLogger("uvicorn.access").setLevel(logging.WARNING)
    # Set asyncio logger level
    logging.getLogger("asyncio").setLevel(logging.WARNING)
    
    # Ensure FastAPI logger uses the same configuration
    fastapi_logger.handlers = root_logger.handlers
    
    # Configure the app logger
    logger.setLevel(numeric_level)
    logger.handlers = root_logger.handlers
    
    return root_logger

def get_logger(name: str) -> logging.Logger:
    """Get a logger instance with the specified name"""
    return logging.getLogger(name)

__all__ = ['logger', 'setup_logging', 'get_logger']
