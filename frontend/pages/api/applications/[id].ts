import { NextApiRequest, NextApiResponse } from 'next';
import { supabase } from '../../../lib/supabaseClient';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { method } = req;
  const { id } = req.query;

  switch (method) {
    case 'GET':
      try {
        const { data, error } = await supabase
          .from('applications')
          .select('*, candidates(id, name, email, phone, location, experience, education, skills, avatar_url), resumes(id, url, filename)')
          .eq('id', id)
          .single();

        if (error) throw error;
        if (!data) {
          return res.status(404).json({ error: 'Application not found' });
        }

        // Add AI analysis data
        const enrichedData = {
          ...data,
          skillsAnalysis: {
            matched: data.matched_skills || [],
            missing: data.missing_skills || [],
            additional: data.additional_skills || [],
          },
          aiInsights: data.ai_insights || [],
        };

        res.status(200).json(enrichedData);
      } catch (error) {
        console.error('Error fetching application:', error);
        res.status(500).json({ error: 'Error fetching application' });
      }
      break;

    case 'PUT':
      try {
        const { data, error } = await supabase
          .from('applications')
          .update(req.body)
          .eq('id', id)
          .single();

        if (error) throw error;
        res.status(200).json(data);
      } catch (error) {
        console.error('Error updating application:', error);
        res.status(500).json({ error: 'Error updating application' });
      }
      break;

    case 'DELETE':
      try {
        const { error } = await supabase
          .from('applications')
          .delete()
          .eq('id', id);

        if (error) throw error;
        res.status(204).end();
      } catch (error) {
        console.error('Error deleting application:', error);
        res.status(500).json({ error: 'Error deleting application' });
      }
      break;

    default:
      res.setHeader('Allow', ['GET', 'PUT', 'DELETE']);
      res.status(405).end(`Method ${method} Not Allowed`);
  }
}
