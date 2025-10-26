from setuptools import setup, find_packages

setup(
    name="ats",
    version="0.1.0",
    packages=find_packages(),
    install_requires=[
        'fastapi',
        'sqlalchemy',
        'alembic',
        'psycopg2-binary',
        'python-jose[cryptography]',
        'passlib[bcrypt]',
        'python-multipart',
        'asyncpg',
    ],
    python_requires='>=3.8',
)

import subprocess
import sys
import os
from pathlib import Path

def setup_environment():
    """Set up the development environment"""
    print("Setting up ATS development environment...")
    
    # Create virtual environment if it doesn't exist
    if not Path('.venv').exists():
        subprocess.run([sys.executable, '-m', 'venv', '.venv'], check=True)
    
    # Install package in development mode
    subprocess.run([sys.executable, '-m', 'pip', 'install', '-e', '.'], check=True)
    
    # Install dependencies
    subprocess.run([
        sys.executable, 
        '-m', 
        'pip', 
        'install', 
        '-r', 
        'requirements.txt',
        '--no-cache-dir'
    ], check=True)

if __name__ == "__main__":
    setup_environment()
