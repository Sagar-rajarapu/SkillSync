"""Set up Supabase database schema and RLS policies for the ATS application."""

import os
import sys
from supabase import create_client, Client

def setup_database(supabase: Client):
    """Create database schema and set up RLS policies"""
    # Database schema SQL
    schema_sql = """
    -- Enable UUID extension
    CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

    -- Users Table (Job Seekers, Recruiters, Admins)
    CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        role TEXT CHECK (role IN ('job_seeker', 'recruiter', 'admin')),
        email TEXT UNIQUE NOT NULL,
        name TEXT,
        created_at TIMESTAMP DEFAULT NOW()
    );

    -- Jobs Table
    CREATE TABLE IF NOT EXISTS jobs (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        recruiter_id UUID REFERENCES users(id),
        title TEXT NOT NULL,
        description TEXT,
        skills TEXT[],
        location TEXT,
        created_at TIMESTAMP DEFAULT NOW()
    );

    -- Applications Table
    CREATE TABLE IF NOT EXISTS applications (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        job_id UUID REFERENCES jobs(id),
        applicant_id UUID REFERENCES users(id),
        status TEXT CHECK (status IN ('pending', 'reviewed', 'interview_scheduled', 'rejected', 'hired')),
        created_at TIMESTAMP DEFAULT NOW()
    );

    -- Messages Table (Real-time Chat)
    CREATE TABLE IF NOT EXISTS messages (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        sender_id UUID REFERENCES users(id),
        receiver_id UUID REFERENCES users(id),
        content TEXT,
        created_at TIMESTAMP DEFAULT NOW()
    );

    -- Enable Row Level Security
    ALTER TABLE users ENABLE ROW LEVEL SECURITY;
    ALTER TABLE jobs ENABLE ROW LEVEL SECURITY;
    ALTER TABLE applications ENABLE ROW LEVEL SECURITY;
    ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
    """

    # RLS policies SQL
    rls_sql = """
    -- Users Policies
    CREATE POLICY "Public profiles are viewable by everyone" 
    ON users FOR SELECT USING (true);

    CREATE POLICY "Users can update own profile" 
    ON users FOR UPDATE USING (auth.uid() = id);

    -- Jobs Policies
    CREATE POLICY "Anyone can view jobs" 
    ON jobs FOR SELECT USING (true);

    CREATE POLICY "Recruiters can create jobs" 
    ON jobs FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM users
            WHERE id = auth.uid() AND role = 'recruiter'
        )
    );

    -- Applications Policies
    CREATE POLICY "Job Seekers can only see their applications"
    ON applications FOR SELECT USING (
        auth.uid() = applicant_id
    );

    CREATE POLICY "Recruiters can see applications for their jobs"
    ON applications FOR SELECT USING (
        auth.uid() = (SELECT recruiter_id FROM jobs WHERE jobs.id = applications.job_id)
    );

    -- Messages Policies
    CREATE POLICY "Users can only see their own messages"
    ON messages FOR SELECT USING (
        auth.uid() = sender_id OR auth.uid() = receiver_id
    );

    CREATE POLICY "Users can send messages"
    ON messages FOR INSERT WITH CHECK (
        auth.uid() = sender_id
    );
    """
    
    print("\nSetting up database schema...")
    try:
        # Create tables
        for statement in schema_sql.split(";"):
            if statement.strip():
                try:
                    result = supabase.table("_").rpc("exec_sql", {"query": statement})
                    print("✅ Executed SQL:", statement[:50] + "..." if len(statement) > 50 else statement)
                except Exception as e:
                    if "already exists" in str(e):
                        print("ℹ️  Table/extension already exists")
                    else:
                        raise e

        # Create RLS policies
        for statement in rls_sql.split(";"):
            if statement.strip():
                try:
                    result = supabase.table("_").rpc("exec_sql", {"query": statement})
                    print("✅ Created policy:", statement[:50] + "..." if len(statement) > 50 else statement)
                except Exception as e:
                    if "already exists" in str(e):
                        print("ℹ️  Policy already exists")
                    else:
                        raise e
                        
        print("✅ Database schema and policies created successfully")
    except Exception as e:
        print(f"❌ Error setting up database: {str(e)}")

def main():
    """Main entry point"""
    print("Supabase Database Setup")
    print("======================")
    
    # Try to load config from env_local.py
    try:
        sys.path.append('./app/core')
        from env_local import SUPABASE_CONFIG
        supabase_url = SUPABASE_CONFIG.get("url")
        supabase_key = SUPABASE_CONFIG.get("service_role_key")
        print("Using local Python configuration")
    except ImportError:
        # Fall back to environment variables
        supabase_url = os.environ.get("SUPABASE_URL")
        supabase_key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY")
        if not supabase_url or not supabase_key:
            print("Error: Missing Supabase configuration.")
            print("Please set up your environment variables or create app/core/env_local.py file.")
            sys.exit(1)
    
    try:
        # Create Supabase client
        print(f"\nConnecting to Supabase at {supabase_url}...")
        supabase = create_client(supabase_url, supabase_key)
        
        # Set up database schema and policies
        setup_database(supabase)
        
        print("\n✅ Database setup completed successfully!")
        
    except Exception as e:
        print(f"\n❌ Error: {str(e)}")
        sys.exit(1)

if __name__ == "__main__":
    main()
