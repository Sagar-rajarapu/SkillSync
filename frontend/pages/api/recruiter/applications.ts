import { NextApiRequest, NextApiResponse } from 'next';
import { supabase } from '../../../lib/supabaseClient';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { method } = req;

  if (method !== 'GET') {
    res.setHeader('Allow', ['GET']);
    return res.status(405).end(`Method ${method} Not Allowed`);
  }

  try {
    // Get the current user's ID from the session
    const { data: { session } } = await supabase.auth.getSession();
    
    if (!session) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    // Fetch all applications for jobs posted by this recruiter
    const { data: applications, error } = await supabase
      .from('applications')
      .select('id, status, created_at, match_score, jobs(id, title, company_name), candidates(id, name, email, avatar_url)')
      .eq('jobs.recruiter_id', session.user.id)
      .order('created_at', { ascending: false });

    if (error) throw error;

    // Transform the data to match the frontend requirements
    const transformedApplications = applications.map(app => ({
      id: app.id,
      jobTitle: app.jobs.title,
      companyName: app.jobs.company_name,
      status: app.status,
      matchScore: app.match_score,
      appliedDate: app.created_at,
      candidate: {
        id: app.candidates.id,
        name: app.candidates.name,
        email: app.candidates.email,
        avatar: app.candidates.avatar_url,
      },
    }));

    res.status(200).json(transformedApplications);
  } catch (error) {
    console.error('Error fetching recruiter applications:', error);
    res.status(500).json({ error: 'Error fetching applications' });
  }
}
