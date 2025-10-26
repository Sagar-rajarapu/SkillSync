"""
Database initialization script.
This creates a new SQLite database and adds initial data.
"""
import os
import sys
import uuid
from datetime import datetime

# Add parent directory to path
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))

from sqlalchemy import create_engine, text
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

from app.core.security import get_password_hash
from app.models.models import UserModel, Base
from app.models.schemas import UserRole

# Create SQLite database engine
DB_URL = "sqlite:///./ats.db"
engine = create_engine(DB_URL, connect_args={"check_same_thread": False})

# Create tables
Base.metadata.create_all(bind=engine)

# Create session
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
db = SessionLocal()

def init_users():
    """Create initial users if they don't exist"""
    # Check if admin user exists
    admin_exists = db.query(UserModel).filter(UserModel.email == "admin@example.com").first()
    if not admin_exists:
        print("Creating admin user...")
        admin = UserModel(
            id=uuid.uuid4(),
            email="admin@example.com",
            name="Admin User",
            role=UserRole.ADMIN,
            hashed_password=get_password_hash("admin123"),
            created_at=datetime.utcnow(),
            is_active=True,
            is_verified=True
        )
        db.add(admin)
    
    # Check if recruiter user exists
    recruiter_exists = db.query(UserModel).filter(UserModel.email == "recruiter@example.com").first()
    if not recruiter_exists:
        print("Creating recruiter user...")
        recruiter = UserModel(
            id=uuid.uuid4(),
            email="recruiter@example.com",
            name="Recruiter User",
            role=UserRole.RECRUITER,
            company_name="Example Company",
            hashed_password=get_password_hash("recruiter123"),
            created_at=datetime.utcnow(),
            is_active=True,
            is_verified=True
        )
        db.add(recruiter)
    
    # Check if candidate user exists
    candidate_exists = db.query(UserModel).filter(UserModel.email == "candidate@example.com").first()
    if not candidate_exists:
        print("Creating candidate user...")
        candidate = UserModel(
            id=uuid.uuid4(),
            email="candidate@example.com",
            name="Candidate User",
            role=UserRole.CANDIDATE,
            hashed_password=get_password_hash("candidate123"),
            created_at=datetime.utcnow(),
            is_active=True,
            is_verified=True
        )
        db.add(candidate)
    
    # Commit all changes
    db.commit()
    print("User initialization complete!")

def main():
    """Main initialization function"""
    print(f"Initializing database at {DB_URL}...")
    try:
        # First check if database exists
        db.execute(text("SELECT 1"))
        print("Database connection successful!")
        
        # Initialize data
        init_users()
        
        print("Database initialization completed successfully!")
    except Exception as e:
        print(f"Error initializing database: {str(e)}")
        db.rollback()
        raise
    finally:
        db.close()

if __name__ == "__main__":
    main()
