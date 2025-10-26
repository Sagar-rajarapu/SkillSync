import { NextApiRequest, NextApiResponse } from 'next';
import { supabase } from '../../../../lib/supabase';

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

  // Get the job ID from the URL
  const { id } = req.query;
  
  if (!id || typeof id !== 'string') {
    return res.status(400).json({ error: 'Invalid job ID' });
  }

  // Handle different HTTP methods
  switch (req.method) {
    case 'GET':
      return getJob(req, res, id);
    case 'PUT':
      return updateJob(req, res, id, user);
    case 'DELETE':
      return deleteJob(req, res, id, user);
    default:
      return res.status(405).json({ error: 'Method not allowed' });
  }
}

// Get a specific job by ID
async function getJob(req: NextApiRequest, res: NextApiResponse, jobId: string) {
  try {
    // Fetch the job from Supabase
    const { data: job, error } = await supabase
      .from('jobs')
      .select('*')
      .eq('id', jobId)
      .single();

    if (error) {
      console.error('Error fetching job:', error);
      return res.status(500).json({ error: 'Failed to fetch job' });
    }

    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }

    // Increment view count
    const { error: updateError } = await supabase
      .from('jobs')
      .update({ view_count: (job.view_count || 0) + 1 })
      .eq('id', jobId);

    if (updateError) {
      console.error('Error updating view count:', updateError);
      // Continue anyway, this is not critical
    }

    return res.status(200).json(job);
  } catch (error) {
    console.error('Error in getJob:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// Update a job
async function updateJob(req: NextApiRequest, res: NextApiResponse, jobId: string, user: any) {
  try {
    // First, check if the job exists and if the user has permission to update it
    const { data: job, error: fetchError } = await supabase
      .from('jobs')
      .select('recruiter_id')
      .eq('id', jobId)
      .single();

    if (fetchError || !job) {
      return res.status(404).json({ error: 'Job not found' });
    }

    // Check if user is the recruiter who created the job or an admin
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single();

    if (userError) {
      console.error('Error fetching user role:', userError);
      return res.status(500).json({ error: 'Failed to verify user role' });
    }

    // Only allow the original recruiter or an admin to update the job
    if (job.recruiter_id !== user.id && userData?.role !== 'admin') {
      return res.status(403).json({ error: 'You do not have permission to update this job' });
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
      is_active
    } = req.body;

    // Build update object with only provided fields
    const updateData: any = {};
    if (title !== undefined) updateData.title = title;
    if (company !== undefined) updateData.company_name = company;
    if (location !== undefined) updateData.location = location;
    if (description !== undefined) updateData.description = description;
    if (requirements !== undefined) updateData.requirements = requirements;
    if (responsibilities !== undefined) updateData.responsibilities = responsibilities;
    if (salary_range !== undefined) updateData.salary_range = salary_range;
    if (experience_level !== undefined) updateData.experience_level = experience_level;
    if (job_type !== undefined) updateData.job_type = job_type;
    if (remote !== undefined) updateData.remote = remote;
    if (skills !== undefined) updateData.skills = Array.isArray(skills) ? skills : [];
    if (is_active !== undefined) updateData.is_active = is_active;
    
    // Always update the updated_at timestamp
    updateData.updated_at = new Date().toISOString();

    // Update the job
    const { data: updatedJob, error } = await supabase
      .from('jobs')
      .update(updateData)
      .eq('id', jobId)
      .select()
      .single();

    if (error) {
      console.error('Error updating job:', error);
      return res.status(500).json({ error: 'Failed to update job' });
    }

    return res.status(200).json(updatedJob);
  } catch (error) {
    console.error('Error in updateJob:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// Delete a job (soft delete by setting is_active to false)
async function deleteJob(req: NextApiRequest, res: NextApiResponse, jobId: string, user: any) {
  try {
    // First, check if the job exists and if the user has permission to delete it
    const { data: job, error: fetchError } = await supabase
      .from('jobs')
      .select('recruiter_id')
      .eq('id', jobId)
      .single();

    if (fetchError || !job) {
      return res.status(404).json({ error: 'Job not found' });
    }

    // Check if user is the recruiter who created the job or an admin
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single();

    if (userError) {
      console.error('Error fetching user role:', userError);
      return res.status(500).json({ error: 'Failed to verify user role' });
    }

    // Only allow the original recruiter or an admin to delete the job
    if (job.recruiter_id !== user.id && userData?.role !== 'admin') {
      return res.status(403).json({ error: 'You do not have permission to delete this job' });
    }

    // Soft delete by setting is_active to false
    const { error } = await supabase
      .from('jobs')
      .update({
        is_active: false,
        updated_at: new Date().toISOString()
      })
      .eq('id', jobId);

    if (error) {
      console.error('Error deleting job:', error);
      return res.status(500).json({ error: 'Failed to delete job' });
    }

    return res.status(200).json({ message: 'Job successfully deleted' });
  } catch (error) {
    console.error('Error in deleteJob:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
} 