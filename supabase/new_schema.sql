-- Create schema for ATS system

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users Table (Job Seekers, Recruiters, Admins)
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    role TEXT CHECK (role IN (''job_seeker'', ''recruiter'', ''admin'')),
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
    status TEXT CHECK (status IN (''pending'', ''reviewed'', ''interview_scheduled'', ''rejected'', ''hired'')),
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

-- RLS Policies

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
        WHERE id = auth.uid() AND role = ''recruiter''
    )
);

-- Applications Policies
CREATE POLICY "Job Seekers can only see their applications"
ON applications FOR SELECT USING (
    auth.uid() = applicant_id
);

CREATE POLICY "Recruiters can only see applicants for their jobs"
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
