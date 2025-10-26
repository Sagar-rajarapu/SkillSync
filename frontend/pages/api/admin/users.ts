import { NextApiRequest, NextApiResponse } from 'next';
import { supabase } from '../../../lib/supabase';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  // Only allow POST method
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  try {
    // Get auth token from request
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Unauthorized' });
    }
    
    const token = authHeader.split(' ')[1];
    
    // Verify the token and get user
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      return res.status(401).json({ message: 'Unauthorized' });
    }
    
    // Check if user is an admin
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();
      
    if (profileError || !profile || profile.role !== 'admin') {
      return res.status(403).json({ message: 'Forbidden: Only admins can create users' });
    }
    
    // Get request body
    const { email, password, name, role, company_name } = req.body;
    
    // Validate required fields
    if (!email || !password || !name || !role) {
      return res.status(400).json({ message: 'Missing required fields' });
    }
    
    // Create user in Supabase Auth
    const { data: authData, error: createError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        name,
        role,
        company_name: role === 'recruiter' ? company_name : null
      }
    });
    
    if (createError) {
      return res.status(400).json({ message: createError.message });
    }
    
    // Create profile record
    const { error: profileCreateError } = await supabase
      .from('profiles')
      .insert([{
        id: authData.user.id,
        email,
        first_name: name.split(' ')[0],
        last_name: name.split(' ').slice(1).join(' ') || '',
        name,
        role,
        company_name: role === 'recruiter' ? company_name : null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        is_active: true
      }]);
      
    if (profileCreateError) {
      return res.status(400).json({ message: profileCreateError.message });
    }
    
    // If creating a recruiter, create company record if needed
    if (role === 'recruiter' && company_name) {
      // Check if company exists
      const { data: existingCompany } = await supabase
        .from('companies')
        .select('id')
        .eq('name', company_name)
        .single();
        
      if (!existingCompany) {
        // Create company
        const { error: companyError } = await supabase
          .from('companies')
          .insert([{
            name: company_name,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          }]);
          
        if (companyError) {
          console.error('Error creating company:', companyError);
          // Don't fail the request if company creation fails
        }
      }
    }
    
    // Return success
    return res.status(201).json({
      message: 'User created successfully',
      user: {
        id: authData.user.id,
        email,
        name,
        role
      }
    });
    
  } catch (error) {
    console.error('Error in admin/users API:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
} 