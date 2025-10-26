import { NextApiRequest, NextApiResponse } from 'next';
import { supabase } from '../../../lib/supabaseClient';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { method } = req;

  switch (method) {
    case 'GET':
      try {
        const { data: { session } } = await supabase.auth.getSession();
        
        if (!session) {
          return res.status(401).json({ error: 'Not authenticated' });
        }

        // Fetch user settings
        const { data: settings, error } = await supabase
          .from('user_settings')
          .select('*')
          .eq('user_id', session.user.id)
          .single();

        if (error) throw error;

        res.status(200).json(settings || {});
      } catch (error) {
        console.error('Error fetching settings:', error);
        res.status(500).json({ error: 'Error fetching settings' });
      }
      break;

    case 'PUT':
      try {
        const { data: { session } } = await supabase.auth.getSession();
        
        if (!session) {
          return res.status(401).json({ error: 'Not authenticated' });
        }

        const settings = {
          ...req.body,
          user_id: session.user.id,
          updated_at: new Date().toISOString(),
        };

        // Update user settings using upsert
        const { data, error } = await supabase
          .from('user_settings')
          .upsert(settings)
          .select()
          .single();

        if (error) throw error;

        // If admin settings were included, update system settings
        if (session.user.role === 'admin' && req.body.admin) {
          const { error: systemError } = await supabase
            .from('system_settings')
            .upsert({
              ...req.body.admin,
              updated_by: session.user.id,
              updated_at: new Date().toISOString(),
            });

          if (systemError) throw systemError;
        }

        res.status(200).json(data);
      } catch (error) {
        console.error('Error updating settings:', error);
        res.status(500).json({ error: 'Error updating settings' });
      }
      break;

    default:
      res.setHeader('Allow', ['GET', 'PUT']);
      res.status(405).end(`Method ${method} Not Allowed`);
  }
}
