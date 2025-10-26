import { NextApiRequest, NextApiResponse } from 'next';
import { supabase } from '../../../lib/supabaseClient';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { method } = req;

  switch (method) {
    case 'GET':
      try {
        const { data, error } = await supabase
          .from('applications')
          .select('*, candidates(id, name, email, phone, location, experience, education, skills, avatar_url)');

        if (error) throw error;
        res.status(200).json(data);
      } catch (error) {
        console.error('Error fetching applications:', error);
        res.status(500).json({ error: 'Error fetching applications' });
      }
      break;

    case 'POST':
      try {
        const { data, error } = await supabase
          .from('applications')
          .insert(req.body)
          .single();

        if (error) throw error;
        res.status(201).json(data);
      } catch (error) {
        console.error('Error creating application:', error);
        res.status(500).json({ error: 'Error creating application' });
      }
      break;

    default:
      res.setHeader('Allow', ['GET', 'POST']);
      res.status(405).end(`Method ${method} Not Allowed`);
  }
}
