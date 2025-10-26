import type { NextApiRequest, NextApiResponse } from 'next';
import apiClient from '../../../src/utils/apiClient';

export const config = {
  api: {
    bodyParser: true,
    externalResolver: true,
  },
};

interface RegisterResponse {
  id: string;
  email: string;
  name: string;
  role: string;
  access_token: string;
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { email, password, name, role } = req.body;
    
    // Make request using axios client
    const { data } = await apiClient.post<RegisterResponse>('/auth/register', {
      email,
      password,
      name,
      role,
      is_active: true  // Set user as active by default
    });

    // Return success response with token and user data
    return res.status(201).json({
      success: true,
      access_token: data.access_token,
      user: {
        id: data.id,
        email: data.email,
        name: data.name,
        role: data.role
      }
    });
  } catch (error: any) {
    console.error('Registration error:', error);
    return res.status(error.response?.status || 500).json({
      error: error.response?.data?.detail || error.message || 'Registration failed',
      code: error.code || 'UNKNOWN_ERROR'
    });
  }
}
