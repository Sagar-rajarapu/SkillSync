import { supabase } from './supabase';

/**
 * Fetch jobs with filtering options
 * @param options Filter options
 * @returns Array of jobs or empty array if error
 */
export const fetchJobs = async ({
  limit = 10,
  offset = 0,
  active = true,
  companyId = null,
  searchTerm = null,
} = {}) => {
  try {
    let query = supabase
      .from('jobs')
      .select(`
        *,
        companies (id, name, logo_url)
      `)
      .eq('is_active', active)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    // Apply optional filters
    if (companyId) {
      query = query.eq('company_id', companyId);
    }
    
    if (searchTerm) {
      query = query.or(`title.ilike.%${searchTerm}%,description.ilike.%${searchTerm}%`);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching jobs:', error);
      return [];
    }

    return data || [];
  } catch (error) {
    console.error('Error in fetchJobs:', error);
    return [];
  }
};

/**
 * Fetch a specific job by ID
 * @param jobId The job ID
 * @returns Job object or null if not found
 */
export const fetchJobById = async (jobId) => {
  try {
    const { data, error } = await supabase
      .from('jobs')
      .select(`
        *,
        companies (id, name, logo_url, description, website)
      `)
      .eq('id', jobId)
      .single();

    if (error) {
      console.error('Error fetching job:', error);
      return null;
    }

    return data;
  } catch (error) {
    console.error('Error in fetchJobById:', error);
    return null;
  }
};

/**
 * Fetch applications for a candidate
 * @param candidateId The candidate ID
 * @returns Array of applications with job info
 */
export const fetchCandidateApplications = async (candidateId) => {
  try {
    const { data, error } = await supabase
      .from('applications')
      .select(`
        *,
        jobs (id, title, company_id),
        jobs.companies (id, name, logo_url)
      `)
      .eq('candidate_id', candidateId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching applications:', error);
      return [];
    }

    return data || [];
  } catch (error) {
    console.error('Error in fetchCandidateApplications:', error);
    return [];
  }
};

/**
 * Fetch applications for a job
 * @param jobId The job ID
 * @returns Array of applications with candidate info
 */
export const fetchJobApplications = async (jobId) => {
  try {
    const { data, error } = await supabase
      .from('applications')
      .select(`
        *,
        candidates (id, resume_url, skills, experience, education),
        candidates.profiles (id, name, email, location)
      `)
      .eq('job_id', jobId)
      .order('ai_match_score', { ascending: false });

    if (error) {
      console.error('Error fetching job applications:', error);
      return [];
    }

    return data || [];
  } catch (error) {
    console.error('Error in fetchJobApplications:', error);
    return [];
  }
};

/**
 * Create or update a candidate profile
 * @param candidateData The candidate data
 * @returns The created/updated candidate or null if error
 */
export const upsertCandidate = async (candidateData) => {
  try {
    const { data, error } = await supabase
      .from('candidates')
      .upsert(candidateData, { onConflict: 'id' })
      .select()
      .single();

    if (error) {
      console.error('Error upserting candidate:', error);
      return null;
    }

    return data;
  } catch (error) {
    console.error('Error in upsertCandidate:', error);
    return null;
  }
};

/**
 * Create a job application
 * @param applicationData The application data
 * @returns The created application or null if error
 */
export const createApplication = async (applicationData) => {
  try {
    const { data, error } = await supabase
      .from('applications')
      .insert(applicationData)
      .select()
      .single();

    if (error) {
      console.error('Error creating application:', error);
      return null;
    }

    return data;
  } catch (error) {
    console.error('Error in createApplication:', error);
    return null;
  }
};

/**
 * Update an application status
 * @param applicationId The application ID
 * @param status The new status
 * @param notes Optional notes to add
 * @returns Boolean indicating success
 */
export const updateApplicationStatus = async (applicationId, status, notes = null) => {
  try {
    const updates = { status, updated_at: new Date().toISOString() };
    
    if (notes) {
      updates.notes = notes;
    }

    const { error } = await supabase
      .from('applications')
      .update(updates)
      .eq('id', applicationId);

    if (error) {
      console.error('Error updating application status:', error);
      return false;
    }

    return true;
  } catch (error) {
    console.error('Error in updateApplicationStatus:', error);
    return false;
  }
}; 