"""
Initialize SQLite database with correct schema
Run this to create/update local SQLite tables
"""

import sys
import os

# Add parent directory to path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '../..')))

from app.models.database import engine, Base
from app.models.models import Resume, Job, JobApplication
from app.models.user import UserModel
from sqlalchemy import inspect

def init_database():
    """Create all tables in the database"""
    print("Creating/updating database tables...")
    
    # Create all tables
    Base.metadata.create_all(bind=engine)
    
    # Verify tables were created
    inspector = inspect(engine)
    tables = inspector.get_table_names()
    
    print(f"\n✓ Database initialized successfully!")
    print(f"✓ Created {len(tables)} tables:")
    for table in sorted(tables):
        columns = [col['name'] for col in inspector.get_columns(table)]
        print(f"  - {table} ({len(columns)} columns)")
    
    print("\nDatabase is ready to use!")

if __name__ == "__main__":
    init_database()



