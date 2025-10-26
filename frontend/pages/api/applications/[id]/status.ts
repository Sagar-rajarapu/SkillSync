import { NextApiRequest, NextApiResponse } from 'next';
import { supabase } from '../../../../lib/supabaseClient';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { method } = req;
  const { id } = req.query;

  if (method !== 'PUT') {
    res.setHeader('Allow', ['PUT']);
    return res.status(405).end(`Method ${method} Not Allowed`);
  }

  try {
    const { status, feedback } = req.body;

    // Update application status
    const { data, error } = await supabase
      .from('applications')
      .update({
        status,
        feedback,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .single();

    if (error) throw error;

    // Send notification (can be implemented later)
    // await sendStatusUpdateNotification(data);

    res.status(200).json(data);
  } catch (error) {
    console.error('Error updating application status:', error);
    res.status(500).json({ error: 'Error updating application status' });
  }
}
