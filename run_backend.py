#!/usr/bin/env python
"""
Backend startup script with proper PYTHONPATH configuration
"""
import sys
from pathlib import Path

# Get the project root directory
project_root = Path(__file__).parent.resolve()

# Add project root to Python path
if str(project_root) not in sys.path:
    sys.path.insert(0, str(project_root))

# Now import and run uvicorn
if __name__ == "__main__":
    import uvicorn
    from app.main import app
    
    print("Starting SkillSync ATS Backend...")
    print(f"Project root: {project_root}")
    print(f"Python path: {sys.path[0]}")
    print("\nBackend will be available at: http://localhost:8000")
    print("API Documentation: http://localhost:8000/docs\n")
    
    uvicorn.run(
        "app.main:app",
        host="127.0.0.1",
        port=8000,
        reload=True,
        log_level="info"
    )

