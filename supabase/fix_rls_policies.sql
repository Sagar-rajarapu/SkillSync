-- First drop the problematic policies that cause recursion
DROP POLICY IF EXISTS "Admins can view all profiles" ON profiles;
DROP POLICY IF EXISTS "Job posters and admins can update jobs" ON jobs;
DROP POLICY IF EXISTS "Recruiters and admins can view all applications" ON applications;
DROP POLICY IF EXISTS "Recruiters and admins can update applications" ON applications;
DROP POLICY IF EXISTS "Recruiters and admins can view all interviews" ON interviews;

-- Create a function to check if a user is an admin
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN (SELECT role = 'admin' FROM profiles WHERE id = auth.uid());
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create a function to check if a user is a recruiter
CREATE OR REPLACE FUNCTION is_recruiter()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN (SELECT role = 'recruiter' FROM profiles WHERE id = auth.uid());
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Re-create the policies using the helper functions
-- Admin users can view all profiles
CREATE POLICY "Admins can view all profiles" 
ON profiles FOR SELECT 
USING (is_admin());

-- Job posters and admins can update jobs
CREATE POLICY "Job posters and admins can update jobs" 
ON jobs FOR UPDATE
USING (posted_by = auth.uid() OR is_admin());

-- Recruiters and admins can view all applications
CREATE POLICY "Recruiters and admins can view all applications" 
ON applications FOR SELECT
USING (is_admin() OR is_recruiter());

-- Recruiters and admins can update applications
CREATE POLICY "Recruiters and admins can update applications" 
ON applications FOR UPDATE
USING (is_admin() OR is_recruiter());

-- Recruiters and admins can view all interviews
CREATE POLICY "Recruiters and admins can view all interviews"
ON interviews FOR SELECT 
USING (is_admin() OR is_recruiter());
