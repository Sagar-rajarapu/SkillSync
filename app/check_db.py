from models.database import SessionLocal, engine
from sqlalchemy import inspect
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def check_connection():
    """Test database connection and print schema information"""
    try:
        # Connect to the database
        inspector = inspect(engine)
        db = SessionLocal()
        
        # Check connection
        result = db.execute("SELECT 1").scalar()
        logger.info(f"Connection test result: {result}")
        logger.info("Database connection successful!")
        
        # Print all tables
        tables = inspector.get_table_names()
        logger.info(f"Database tables: {tables}")
        
        # Print detailed schema for each table
        for table in tables:
            logger.info(f"\nTable: {table}")
            logger.info("Columns:")
            for column in inspector.get_columns(table):
                logger.info(f"  {column['name']} ({column['type']}) {'PRIMARY KEY' if column.get('primary_key') else ''}")
            
            # Print foreign keys
            logger.info("Foreign Keys:")
            for fk in inspector.get_foreign_keys(table):
                logger.info(f"  {fk['constrained_columns']} -> {fk['referred_table']}.{fk['referred_columns']}")
            
            # Print indexes
            logger.info("Indexes:")
            for index in inspector.get_indexes(table):
                logger.info(f"  {index['name']}: {index['column_names']}")
        
        # Close the connection
        db.close()
        
    except Exception as e:
        logger.error(f"Database check failed: {str(e)}")
        raise

if __name__ == "__main__":
    check_connection() 