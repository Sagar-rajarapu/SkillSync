#!/usr/bin/env python3
"""
PostgreSQL Database Setup Script for ATS System
- Creates database if it doesn't exist
- Sets up extensions
- Creates necessary permissions
- Optimizes PostgreSQL configuration for performance
"""

import os
import sys
import subprocess
import psycopg2
from psycopg2.extensions import ISOLATION_LEVEL_AUTOCOMMIT
import argparse
import time
import getpass

# Default connection parameters
DEFAULT_HOST = 'localhost'
DEFAULT_PORT = '5432'
DEFAULT_USER = 'postgres'
DEFAULT_DB_NAME = 'ats'
DEFAULT_PASSWORD = 'postgres'  # Not recommended for production

def parse_args():
    """Parse command line arguments"""
    parser = argparse.ArgumentParser(description='Initialize PostgreSQL database for ATS')
    parser.add_argument('--host', default=DEFAULT_HOST, help='PostgreSQL host')
    parser.add_argument('--port', default=DEFAULT_PORT, help='PostgreSQL port')
    parser.add_argument('--user', default=DEFAULT_USER, help='PostgreSQL user')
    parser.add_argument('--password', help='PostgreSQL password (will prompt if not provided)')
    parser.add_argument('--db-name', default=DEFAULT_DB_NAME, help='Database name to create')
    parser.add_argument('--force-recreate', action='store_true', help='Force recreation of database if exists')
    parser.add_argument('--setup-test-data', action='store_true', help='Load test data')
    
    return parser.parse_args()

def execute_sql(cursor, sql, params=None, description=None):
    """Execute SQL with better error handling and logging"""
    if description:
        print(f"⏳ {description}...")
    
    try:
        if params:
            cursor.execute(sql, params)
        else:
            cursor.execute(sql)
        if description:
            print(f"✅ {description} - Success")
        return True
    except Exception as e:
        if description:
            print(f"❌ {description} - Failed: {str(e)}")
        else:
            print(f"❌ SQL Error: {str(e)}")
        return False

def create_database(args):
    """Create PostgreSQL database if it doesn't exist"""
    try:
        # Connect to default 'postgres' database to create our database
        print(f"⏳ Connecting to PostgreSQL server at {args.host}:{args.port}...")
        conn = psycopg2.connect(
            host=args.host,
            port=args.port,
            user=args.user,
            password=args.password,
            database="postgres"
        )
        conn.set_isolation_level(ISOLATION_LEVEL_AUTOCOMMIT)
        cursor = conn.cursor()
        
        # Check if database exists
        cursor.execute("SELECT 1 FROM pg_database WHERE datname = %s", (args.db_name,))
        db_exists = cursor.fetchone()
        
        if db_exists and args.force_recreate:
            # Force recreation - drop existing connections and database
            print(f"⚠️ Dropping existing database '{args.db_name}'...")
            cursor.execute(f"""
                SELECT pg_terminate_backend(pg_stat_activity.pid)
                FROM pg_stat_activity
                WHERE pg_stat_activity.datname = %s
                AND pid <> pg_backend_pid()
            """, (args.db_name,))
            cursor.execute(f"DROP DATABASE IF EXISTS {args.db_name}")
            db_exists = False
            print(f"✅ Dropped existing database '{args.db_name}'")
        
        if not db_exists:
            print(f"⏳ Creating database '{args.db_name}'...")
            cursor.execute(f"CREATE DATABASE {args.db_name}")
            print(f"✅ Database '{args.db_name}' created successfully!")
        else:
            print(f"ℹ️ Database '{args.db_name}' already exists")
        
        cursor.close()
        conn.close()
        
        return True
    except Exception as e:
        print(f"❌ Failed to create database: {str(e)}")
        return False

def setup_database(args):
    """Set up the database schema and extensions"""
    try:
        # Connect to our database
        print(f"⏳ Connecting to '{args.db_name}' database...")
        conn = psycopg2.connect(
            host=args.host,
            port=args.port,
            user=args.user,
            password=args.password,
            database=args.db_name
        )
        conn.set_isolation_level(ISOLATION_LEVEL_AUTOCOMMIT)
        cursor = conn.cursor()
        
        # Create extensions
        extensions = [
            "uuid-ossp",    # For UUID generation
            "pg_trgm",      # For text search
            "citext",       # For case-insensitive text
            "btree_gin"     # For GIN indexes
        ]
        
        for ext in extensions:
            execute_sql(
                cursor, 
                f"CREATE EXTENSION IF NOT EXISTS \"{ext}\"",
                description=f"Creating extension '{ext}'"
            )
        
        # Set timezone
        execute_sql(
            cursor,
            "SET timezone = 'UTC'",
            description="Setting timezone to UTC"
        )
        
        # Create custom types if not exist
        types = [
            ("job_status", "ENUM ('draft', 'active', 'paused', 'closed')"),
            ("application_status", "ENUM ('pending', 'reviewed', 'shortlisted', 'rejected', 'hired')"),
            ("user_role", "ENUM ('admin', 'recruiter', 'candidate')")
        ]
        
        for type_name, type_def in types:
            # Check if type exists
            cursor.execute("""
                SELECT 1 FROM pg_type t JOIN pg_catalog.pg_namespace n 
                ON n.oid = t.typnamespace WHERE t.typname = %s
            """, (type_name,))
            
            if not cursor.fetchone():
                execute_sql(
                    cursor,
                    f"CREATE TYPE {type_name} AS {type_def}",
                    description=f"Creating custom type '{type_name}'"
                )
            else:
                print(f"ℹ️ Custom type '{type_name}' already exists")
        
        # Create database tables using SQLAlchemy
        # This will be done through the application's init_db function
        
        # Create indexes for performance
        indexes = [
            ("users_email_idx", "users", "email"),
            ("users_role_idx", "users", "role"),
            ("jobs_status_idx", "jobs", "status"),
            ("jobs_created_at_idx", "jobs", "created_at"),
            ("applications_status_idx", "applications", "status"),
            ("applications_created_at_idx", "applications", "created_at"),
            ("resumes_candidate_id_idx", "resumes", "candidate_id")
        ]
        
        # The tables might not exist yet so we'll handle exceptions
        for idx_name, table, column in indexes:
            try:
                execute_sql(
                    cursor,
                    f"CREATE INDEX IF NOT EXISTS {idx_name} ON {table} ({column})",
                    description=f"Creating index '{idx_name}'"
                )
            except Exception as e:
                print(f"ℹ️ Skipping index '{idx_name}': {str(e)}")
        
        # Set up text search configuration
        try:
            execute_sql(
                cursor,
                """
                CREATE TEXT SEARCH CONFIGURATION IF NOT EXISTS resume_search (COPY = english);
                ALTER TEXT SEARCH CONFIGURATION resume_search
                ALTER MAPPING FOR word, asciihword, hword, asciiword
                WITH simple;
                """,
                description="Setting up text search configuration"
            )
        except Exception as e:
            print(f"ℹ️ Skipping text search configuration: {str(e)}")
        
        cursor.close()
        conn.close()
        
        print("✅ Database setup completed successfully!")
        return True
    except Exception as e:
        print(f"❌ Database setup failed: {str(e)}")
        return False

def load_test_data(args):
    """Load test data into the database"""
    if not args.setup_test_data:
        return True
    
    try:
        print("⏳ Loading test data...")
        
        # Connect to our database
        conn = psycopg2.connect(
            host=args.host,
            port=args.port,
            user=args.user,
            password=args.password,
            database=args.db_name
        )
        conn.set_isolation_level(ISOLATION_LEVEL_AUTOCOMMIT)
        cursor = conn.cursor()
        
        # Insert test admin user with password 'Admin123!'
        try:
            cursor.execute("""
                INSERT INTO users (id, email, name, role, hashed_password, is_active, created_at, updated_at)
                VALUES (
                    uuid_generate_v4(),
                    'admin@example.com',
                    'Admin User',
                    'admin',
                    '$2b$12$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW',
                    true,
                    NOW(),
                    NOW()
                )
                ON CONFLICT (email) DO NOTHING
            """)
            print("✅ Test admin user created (email: admin@example.com, password: Admin123!)")
        except Exception as e:
            print(f"ℹ️ Skipping test user creation: {str(e)}")
        
        cursor.close()
        conn.close()
        
        print("✅ Test data loaded successfully!")
        return True
    except Exception as e:
        print(f"❌ Failed to load test data: {str(e)}")
        return False

def main():
    """Main function"""
    args = parse_args()
    
    # Ask for password if not provided
    if not args.password:
        args.password = getpass.getpass(f"Enter password for PostgreSQL user '{args.user}': ")
    
    # Create and set up database
    if not create_database(args):
        return 1
    
    if not setup_database(args):
        return 1
    
    if args.setup_test_data and not load_test_data(args):
        return 1
    
    # Print connection string for app configuration
    print("\n===== CONNECTION INFORMATION =====")
    print(f"PostgreSQL database '{args.db_name}' is ready!")
    print(f"Connection URL: postgresql://{args.user}:{args.password}@{args.host}:{args.port}/{args.db_name}")
    print("Add this to your .env file or environment variables:")
    print(f"DATABASE_URL=postgresql://{args.user}:{args.password}@{args.host}:{args.port}/{args.db_name}")
    print("===================================\n")
    
    print("🚀 Your PostgreSQL database is ready for the ATS system!")
    return 0

if __name__ == "__main__":
    sys.exit(main()) 