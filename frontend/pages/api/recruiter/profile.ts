import { NextApiRequest, NextApiResponse } from 'next';
import { supabase } from '../../../lib/supabaseClient';

// Mock profile data for development
const mockRecruiterProfile = {
  id: '1',
  name: 'Jane Smith',
  email: 'jane@company.com',
  phone: '555-987-6543',
  company: 'Tech Recruitment Inc.',
  jobTitle: 'Senior Technical Recruiter',
  location: 'New York, NY',
  bio: 'Experienced technical recruiter specializing in software engineering roles.',
  skills: ['Technical Recruitment', 'Candidate Assessment', 'Talent Acquisition'],
  specialties: ['Software Engineering', 'DevOps', 'Data Science'],
  avatarUrl: null
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  // For development, allow CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  
  // Get token from authorization header
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.startsWith('Bearer ') 
    ? authHeader.substring(7) 
    : null;
  
  // For GET requests - fetch profile
  if (req.method === 'GET') {
    try {
      // In development, return mock data if no token or if specified
      if (process.env.NODE_ENV === 'development' && (!token || req.query.mock === 'true')) {
        console.log('Returning mock recruiter profile data');
        return res.status(200).json(mockRecruiterProfile);
      }
      
      // Verify token with Supabase
      const { data: userData, error: authError } = await supabase.auth.getUser(token as string);
      
      if (authError || !userData?.user) {
        console.error('Auth error:', authError);
        
        // In development, return mock data even with auth error
        if (process.env.NODE_ENV === 'development') {
          console.log('Development mode: Returning mock data despite auth error');
          return res.status(200).json(mockRecruiterProfile);
        }
        
        return res.status(401).json({ error: 'Unauthorized' });
      }
      
      const userId = userData.user.id;
      
      // Fetch profile from database
      const { data: profile, error: dbError } = await supabase
        .from('recruiter_profiles') // Using a different table for recruiters
        .select('*')
        .eq('user_id', userId)
        .single();
      
      if (dbError) {
        console.error('Database error:', dbError);
        
        // In development, return mock data on DB error
        if (process.env.NODE_ENV === 'development') {
          console.log('Development mode: Returning mock data due to database error');
          return res.status(200).json(mockRecruiterProfile);
        }
        
        return res.status(500).json({ error: 'Failed to fetch profile' });
      }
      
      // If no profile found, return mock data in development or 404 in production
      if (!profile) {
        if (process.env.NODE_ENV === 'development') {
          return res.status(200).json(mockRecruiterProfile);
        }
        return res.status(404).json({ error: 'Profile not found' });
      }
      
      return res.status(200).json(profile);
    } catch (error) {
      console.error('Error in profile API:', error);
      
      // In development, return mock data on any error
      if (process.env.NODE_ENV === 'development') {
        console.log('Development mode: Returning mock data due to error');
        return res.status(200).json(mockRecruiterProfile);
      }
      
      return res.status(500).json({ 
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
  
  // For PUT requests - update profile
  else if (req.method === 'PUT') {
    try {
      const profileData = req.body;
      
      // In development, just return success
      if (process.env.NODE_ENV === 'development' && (!token || req.query.mock === 'true')) {
        console.log('Development mode: Simulating successful profile update');
        return res.status(200).json({ success: true, data: profileData });
      }
      
      // Verify token with Supabase
      const { data: userData, error: authError } = await supabase.auth.getUser(token as string);
      
      if (authError || !userData?.user) {
        console.error('Auth error:', authError);
        
        // In development, return success even with auth error
        if (process.env.NODE_ENV === 'development') {
          console.log('Development mode: Simulating successful profile update despite auth error');
          return res.status(200).json({ success: true, data: profileData });
        }
        
        return res.status(401).json({ error: 'Unauthorized' });
      }
      
      const userId = userData.user.id;
      
      // Update profile in database
      const { data, error: updateError } = await supabase
        .from('recruiter_profiles') // Using a different table for recruiters
        .upsert({ 
          user_id: userId,
          ...profileData,
          updated_at: new Date().toISOString()
        })
        .select()
        .single();
      
      if (updateError) {
        console.error('Update error:', updateError);
        
        // In development, return success even with update error
        if (process.env.NODE_ENV === 'development') {
          console.log('Development mode: Simulating successful profile update despite DB error');
          return res.status(200).json({ success: true, data: profileData });
        }
        
        return res.status(500).json({ error: 'Failed to update profile' });
      }
      
      return res.status(200).json({ success: true, data });
    } catch (error) {
      console.error('Error updating profile:', error);
      
      // In development, return success even with error
      if (process.env.NODE_ENV === 'development') {
        console.log('Development mode: Simulating successful profile update despite error');
        return res.status(200).json({ success: true });
      }
      
      return res.status(500).json({ 
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
  
  // For unsupported methods
  else {
    res.setHeader('Allow', ['GET', 'PUT']);
    return res.status(405).json({ error: `Method ${req.method} Not Allowed` });
  }
} 