import { NextApiRequest, NextApiResponse } from 'next';
import { supabase } from '../../../lib/supabase';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  // Get the auth token from the Authorization header
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or invalid authorization token' });
  }

  const token = authHeader.split(' ')[1];
  
  // Verify the token with Supabase
  const { data: { user }, error: authError } = await supabase.auth.getUser(token);
  
  if (authError || !user) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }

  // Handle different HTTP methods
  switch (req.method) {
    case 'GET':
      return getJobs(req, res, user);
    case 'POST':
      return createJob(req, res, user);
    default:
      return res.status(405).json({ error: 'Method not allowed' });
  }
}

// Get jobs with filtering
async function getJobs(req: NextApiRequest, res: NextApiResponse, user: any) {
  try {
    const {
      title,
      location,
      job_type,
      remote,
      skills,
      page = 1,
      limit = 10,
    } = req.query;

    // Start with a base query
    let query = supabase.from('jobs').select('*', { count: 'exact' }).eq('is_active', true);

    // Apply filters if provided
    if (title) query = query.ilike('title', `%${title}%`);
    if (location) query = query.ilike('location', `%${location}%`);
    if (job_type) query = query.eq('job_type', job_type);
    if (remote) query = query.eq('remote', remote === 'true');
    if (skills) {
      const skillsList = (skills as string).split(',');
      // This is a simplified approach - in a real app, you'd need a more sophisticated query
      skillsList.forEach(skill => {
        query = query.contains('skills', [skill.trim()]);
      });
    }

    // Apply pagination
    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);
    const startIndex = (pageNum - 1) * limitNum;
    
    query = query.range(startIndex, startIndex + limitNum - 1).order('created_at', { ascending: false });

    // Execute the query
    const { data: jobs, error, count } = await query;

    if (error) {
      console.error('Error fetching jobs:', error);
      return res.status(500).json({ error: 'Failed to fetch jobs' });
    }

    return res.status(200).json({
      jobs,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total: count || 0,
        pages: count ? Math.ceil(count / limitNum) : 0,
      }
    });
  } catch (error) {
    console.error('Error in getJobs:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// Create a new job
async function createJob(req: NextApiRequest, res: NextApiResponse, user: any) {
  try {
    // Check if user is a recruiter or admin
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single();

    if (userError) {
      console.error('Error fetching user role:', userError);
      return res.status(500).json({ error: 'Failed to verify user role' });
    }

    if (!userData || (userData.role !== 'recruiter' && userData.role !== 'admin')) {
      return res.status(403).json({ error: 'Only recruiters and admins can create jobs' });
    }

    // Extract job data from request body
    const {
      title,
      company,
      location,
      description,
      requirements,
      responsibilities,
      salary_range,
      experience_level,
      job_type,
      remote,
      skills,
      recruiter_id,
    } = req.body;

    // Validate required fields
    if (!title || !company || !description || !requirements || !location || !job_type) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Create the job in the database
    const { data: job, error } = await supabase
      .from('jobs')
      .insert({
        title,
        company_name: company,
        location,
        description,
        requirements,
        responsibilities,
        salary_range,
        experience_level,
        job_type,
        remote: !!remote,
        skills: Array.isArray(skills) ? skills : [],
        recruiter_id: recruiter_id || user.id,
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .select();

    if (error) {
      console.error('Error creating job:', error);
      return res.status(500).json({ error: 'Failed to create job' });
    }

    return res.status(201).json(job[0]);
  } catch (error) {
    console.error('Error in createJob:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

