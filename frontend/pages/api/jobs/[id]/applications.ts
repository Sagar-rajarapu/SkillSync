import { NextApiRequest, NextApiResponse } from 'next';
import { supabase } from '../../../../lib/supabaseClient';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { method } = req;
  const { id: jobId } = req.query;

  if (method !== 'GET') {
    res.setHeader('Allow', ['GET']);
    return res.status(405).end(`Method ${method} Not Allowed`);
  }

  try {
    // Fetch applications with candidate information
    const { data: applications, error } = await supabase
      .from('applications')
      .select('id, status, created_at, match_score, candidates(id, name, email, avatar_url, skills, experience_years)')
      .eq('job_id', jobId)
      .order('match_score', { ascending: false });

    if (error) throw error;

    // Transform the data to match the frontend requirements
    const transformedApplications = applications.map(app => ({
      id: app.id,
      status: app.status,
      matchScore: app.match_score,
      appliedDate: app.created_at,
      candidate: {
        id: app.candidates.id,
        name: app.candidates.name,
        email: app.candidates.email,
        avatar: app.candidates.avatar_url,
      },
      experience: app.candidates.experience_years,
      skills: app.candidates.skills || [],
    }));

    res.status(200).json(transformedApplications);
  } catch (error) {
    console.error('Error fetching job applications:', error);
    res.status(500).json({ error: 'Error fetching job applications' });
  }
}
