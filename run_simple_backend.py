"""
Simple script to run the backend API with minimal dependencies.
This script disables features that require external services.
"""
import os
import sys
import uvicorn
from pathlib import Path
from multiprocessing import freeze_support

# Create necessary directories
def setup_directories():
    Path("temp_uploads").mkdir(exist_ok=True)
    Path("data/resumes").mkdir(parents=True, exist_ok=True)
    Path("data/jobs").mkdir(parents=True, exist_ok=True)
    Path("data/local_search").mkdir(parents=True, exist_ok=True)
    Path("logs").mkdir(exist_ok=True)

# Set environment variables to disable external services
def setup_environment():
    os.environ["REDIS_ENABLED"] = "false"
    os.environ["ENVIRONMENT"] = "development"
    os.environ["DEBUG"] = "true"
    os.environ["DATABASE_URL"] = "sqlite:///./ats.db"

def main():
    setup_directories()
    setup_environment()
    
    print("Starting API server with minimal features...")
    print("ML features are disabled")
    print("Redis is disabled")
    print("Using SQLite database")
    print("\nAPI will be available at: http://127.0.0.1:8000")
    print("API documentation at: http://127.0.0.1:8000/docs")
    print("\nPress Ctrl+C to stop the server")

    # Run the app
    uvicorn.run("app.main:app", host="127.0.0.1", port=8000, reload=False)

if __name__ == "__main__":
    freeze_support()  # For Windows support
    main() 