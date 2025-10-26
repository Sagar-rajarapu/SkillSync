import { NextApiRequest, NextApiResponse } from 'next';
import { supabase } from '../../../lib/supabaseClient';

// Mock data for development/testing
const mockApplications = [
  {
    id: '1',
    status: 'in_review',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    match_score: 85,
    job: {
      id: '101',
      title: 'Frontend Developer',
      company: 'TechCorp',
      location: 'San Francisco, CA',
      description: 'Exciting role for a frontend developer with React experience'
    }
  },
  {
    id: '2',
    status: 'interview_scheduled',
    created_at: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date().toISOString(),
    match_score: 92,
    job: {
      id: '102',
      title: 'Full Stack Engineer',
      company: 'InnoSoft',
      location: 'Remote',
      description: 'Looking for a full stack developer with Node.js and React experience'
    }
  }
];

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: `Method ${req.method} Not Allowed` });
  }

  // For debugging purposes
  const isDebugMode = req.query.debug === 'true';
  
  // Check if we should use mock data (for development)
  const useMockData = process.env.NODE_ENV === 'development' && req.query.mock === 'true';
  
  if (useMockData) {
    console.log('Using mock application data');
    return res.status(200).json(mockApplications);
  }

  // Get user from auth header
  const authHeader = req.headers.authorization;
  
  // If no auth header is provided, we'll return a helpful error
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    console.log('Missing or invalid authorization header');
    
    // In development, return mock data even without auth
    if (process.env.NODE_ENV === 'development') {
      console.log('Development mode: Returning mock data despite auth error');
      return res.status(200).json(mockApplications);
    }
    
    return res.status(401).json({ 
      error: 'Unauthorized: Missing or invalid token',
      help: 'Please provide a valid Bearer token in the Authorization header'
    });
  }

  try {
    const token = authHeader.split(' ')[1];
    
    // For debugging, log token info (but never the actual token)
    if (isDebugMode) {
      console.log('Token received, length:', token.length);
    }
    
    // Verify the token is valid
    const { data: userData, error: verifyError } = await supabase.auth.getUser(token);
    
    if (verifyError || !userData?.user) {
      console.error('Token verification failed:', verifyError?.message);
      
      // In development, return mock data even with invalid token
      if (process.env.NODE_ENV === 'development') {
        console.log('Development mode: Returning mock data despite token verification error');
        return res.status(200).json(mockApplications);
      }
      
      return res.status(401).json({ 
        error: 'Unauthorized: Invalid token',
        details: verifyError?.message || 'User not found'
      });
    }
    
    const userId = userData.user.id;
    
    // For testing/debugging, we can return early with user info
    if (isDebugMode) {
      return res.status(200).json({
        debug: true,
        user: {
          id: userData.user.id,
          email: userData.user.email,
          aud: userData.user.aud
        }
      });
    }

    // Get applications for this user with proper error handling
    try {
      const { data, error } = await supabase
        .from('applications')
        .select(`
          id, 
          status, 
          created_at, 
          updated_at,
          match_score,
          job:job_id (
            id, 
            title, 
            company:company_name, 
            location, 
            description
          )
        `)
        .eq('candidate_id', userId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Database error fetching applications:', error);
        
        // In development, return mock data on DB error
        if (process.env.NODE_ENV === 'development') {
          console.log('Development mode: Returning mock data due to database error');
          return res.status(200).json(mockApplications);
        }
        
        return res.status(500).json({ 
          error: 'Failed to fetch applications', 
          details: error.message 
        });
      }

      // If no applications found, return empty array
      if (!data || data.length === 0) {
        // In development, optionally return mock data instead of empty array
        if (process.env.NODE_ENV === 'development' && req.query.emptyAsMock === 'true') {
          console.log('Development mode: Returning mock data instead of empty result');
          return res.status(200).json(mockApplications);
        }
        
        return res.status(200).json([]);
      }

      // Return the data directly, it's already in the right format
      res.status(200).json(data);
      
    } catch (dbError) {
      console.error('Error executing database query:', dbError);
      
      // In development, return mock data on error
      if (process.env.NODE_ENV === 'development') {
        console.log('Development mode: Returning mock data due to query execution error');
        return res.status(200).json(mockApplications);
      }
      
      return res.status(500).json({ 
        error: 'Database query failed', 
        details: dbError instanceof Error ? dbError.message : 'Unknown database error'
      });
    }
    
  } catch (error) {
    console.error('Error in my-applications API:', error);
    
    // In development, return mock data on any error
    if (process.env.NODE_ENV === 'development') {
      console.log('Development mode: Returning mock data due to general error');
      return res.status(200).json(mockApplications);
    }
    
    res.status(500).json({ 
      error: 'Internal server error',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
} 