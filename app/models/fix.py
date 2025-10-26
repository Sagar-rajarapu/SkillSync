"""
This is a test script to manually test database connectivity and model definitions
"""
import sqlalchemy
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker
import os
import uuid
from datetime import datetime
import sys
import logging

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# Get database URL from environment or use SQLite default
DATABASE_URL = os.environ.get("DATABASE_URL", "sqlite:///./ats.db")
logger.info(f"Using database URL: {DATABASE_URL}")

def test_db_connection():
    """Test basic database connectivity"""
    try:
        # Create engine with minimal settings for testing
        engine = create_engine(DATABASE_URL)
        
        # Test connection with simple query
        with engine.connect() as conn:
            result = conn.execute(text("SELECT 1"))
            value = result.scalar()
            logger.info(f"Database connection successful, test query result: {value}")
        
        # Create session and test a simple user creation
        SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
        db = SessionLocal()
        
        # Import models here to avoid circular imports
        from app.models.user import UserModel
        from app.models.database import Base
        
        # Create tables if they don't exist
        Base.metadata.create_all(bind=engine)
        
        # Add a test user
        test_user = UserModel(
            id=str(uuid.uuid4()),
            email=f"test_{datetime.now().timestamp()}@example.com",
            name="Test User",
            role="candidate",
            hashed_password="$2b$12$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW"  # "password"
        )
        
        db.add(test_user)
        db.commit()
        
        logger.info(f"Successfully added test user with ID: {test_user.id}")
        
        # Test retrieving the user
        retrieved_user = db.query(UserModel).filter_by(id=test_user.id).first()
        logger.info(f"Retrieved test user: {retrieved_user.name} ({retrieved_user.email})")
        
        # Clean up - delete test user
        db.delete(retrieved_user)
        db.commit()
        logger.info("Test user deleted successfully")
        
        return True
    except Exception as e:
        logger.error(f"Database connection test failed: {str(e)}")
        return False

if __name__ == "__main__":
    success = test_db_connection()
    if success:
        logger.info("Database connection test completed successfully!")
        sys.exit(0)
    else:
        logger.error("Database connection test failed.")
        sys.exit(1) 