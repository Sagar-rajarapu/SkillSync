-- Enable Row Level Security (RLS) for all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE interviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_matching ENABLE ROW LEVEL SECURITY;

-- PROFILES TABLE POLICIES
-- User can read their own profile
CREATE POLICY "Users can view own profile" 
ON profiles FOR SELECT 
USING (auth.uid() = id);

-- User can update their own profile
CREATE POLICY "Users can update own profile" 
ON profiles FOR UPDATE 
USING (auth.uid() = id);

-- Admin users can view all profiles
CREATE POLICY "Admins can view all profiles" 
ON profiles FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
);

-- COMPANIES TABLE POLICIES
-- Everyone can view companies
CREATE POLICY "Anyone can view companies" 
ON companies FOR SELECT 
USING (true);

-- Only recruiters and admins can create companies
CREATE POLICY "Recruiters and admins can create companies" 
ON companies FOR INSERT 
WITH CHECK (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND (role = 'recruiter' OR role = 'admin')
  )
);

-- Company owners and admins can update companies
CREATE POLICY "Company owners and admins can update companies" 
ON companies FOR UPDATE 
USING (
  created_by = auth.uid() OR
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
);

-- JOBS TABLE POLICIES
-- Everyone can view active jobs
CREATE POLICY "Anyone can view active jobs" 
ON jobs FOR SELECT 
USING (is_active = true);

-- Recruiters and admins can view all jobs including inactive ones
CREATE POLICY "Recruiters and admins can view all jobs" 
ON jobs FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND (role = 'recruiter' OR role = 'admin')
  )
);

-- Only recruiters and admins can create jobs
CREATE POLICY "Recruiters and admins can create jobs" 
ON jobs FOR INSERT 
WITH CHECK (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND (role = 'recruiter' OR role = 'admin')
  )
);

-- Job posters and admins can update jobs
CREATE POLICY "Job posters and admins can update jobs" 
ON jobs FOR UPDATE 
USING (
  posted_by = auth.uid() OR
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
);

-- CANDIDATES TABLE POLICIES
-- Candidates can view and update their own data
CREATE POLICY "Candidates can view own data" 
ON candidates FOR SELECT 
USING (id = auth.uid());

CREATE POLICY "Candidates can update own data" 
ON candidates FOR UPDATE 
USING (id = auth.uid());

-- Recruiters and admins can view all candidates
CREATE POLICY "Recruiters and admins can view all candidates" 
ON candidates FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND (role = 'recruiter' OR role = 'admin')
  )
);

-- APPLICATIONS TABLE POLICIES
-- Candidates can see their own applications
CREATE POLICY "Candidates can view own applications" 
ON applications FOR SELECT 
USING (candidate_id = auth.uid());

-- Candidates can create applications
CREATE POLICY "Candidates can create applications" 
ON applications FOR INSERT 
WITH CHECK (candidate_id = auth.uid());

-- Candidates can update their own applications
CREATE POLICY "Candidates can update own applications" 
ON applications FOR UPDATE 
USING (candidate_id = auth.uid());

-- Recruiters and admins can view all applications
CREATE POLICY "Recruiters and admins can view all applications" 
ON applications FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND (role = 'recruiter' OR role = 'admin')
  )
);

-- Recruiters and admins can update applications
CREATE POLICY "Recruiters and admins can update applications" 
ON applications FOR UPDATE 
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND (role = 'recruiter' OR role = 'admin')
  )
);

-- INTERVIEWS TABLE POLICIES
-- Candidates can see their own interviews
CREATE POLICY "Candidates can view own interviews" 
ON interviews FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM applications
    WHERE applications.id = interviews.application_id AND applications.candidate_id = auth.uid()
  )
);

-- Interviewers can see assigned interviews
CREATE POLICY "Interviewers can view assigned interviews" 
ON interviews FOR SELECT 
USING (interviewer_id = auth.uid());

-- Recruiters and admins can create and manage interviews
CREATE POLICY "Recruiters and admins can view all interviews" 
ON interviews FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND (role = 'recruiter' OR role = 'admin')
  )
);

CREATE POLICY "Recruiters and admins can create interviews" 
ON interviews FOR INSERT 
WITH CHECK (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND (role = 'recruiter' OR role = 'admin')
  )
);

CREATE POLICY "Recruiters and admins can update interviews" 
ON interviews FOR UPDATE 
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND (role = 'recruiter' OR role = 'admin')
  )
);

-- AI_MATCHING TABLE POLICIES
-- Candidates can see their own matches
CREATE POLICY "Candidates can view own matches" 
ON ai_matching FOR SELECT 
USING (candidate_id = auth.uid());

-- Recruiters and admins can see all matches
CREATE POLICY "Recruiters and admins can view all matches" 
ON ai_matching FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND (role = 'recruiter' OR role = 'admin')
  )
);

-- Only system can create/update matches (will be done via serverless functions or backend)
CREATE POLICY "System can manage matches" 
ON ai_matching FOR ALL 
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
); 
