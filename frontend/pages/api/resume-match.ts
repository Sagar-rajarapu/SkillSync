import { NextApiRequest, NextApiResponse } from 'next';
import axios from 'axios';

// Mock response for development
const mockMatchResponse = {
  match_score: 0.78,
  skills_analysis: {
    matched: ['JavaScript', 'React', 'TypeScript'],
    missing: ['GraphQL', 'AWS Lambda']
  },
  experience_match: 'good',
  education_match: 'medium',
  recommendations: [
    'Consider adding GraphQL to your skillset',
    'Highlight your React Native experience more prominently'
  ]
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  // Only allow GET requests
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Get the resume ID and job ID from the request
  const { resumeId, jobId } = req.query;

  if (!resumeId || !jobId) {
    return res.status(400).json({ error: 'Missing required parameters: resumeId and jobId' });
  }

  console.log(`Processing resume match for resume: ${resumeId} and job: ${jobId}`);

  // For development or when using mock data, return mock response
  const isDevEnvironment = process.env.NODE_ENV === 'development';
  const shouldUseMockData = process.env.USE_MOCK_DATA === 'true';
  
  if (isDevEnvironment || shouldUseMockData) {
    console.log('Using mock data for resume match');
    return res.status(200).json(mockMatchResponse);
  }

  try {
    // Get auth token if available
    const authHeader = req.headers.authorization;
    
    // In production, make a request to the backend API
    const backendUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
    const endpoint = `${backendUrl}/api/v1/resumes/${resumeId}/match/${jobId}`;
    
    const response = await axios.get(endpoint, {
      headers: {
        ...(authHeader ? { Authorization: authHeader } : {})
      },
      timeout: 30000 // 30 seconds timeout
    });
    
    return res.status(200).json(response.data);
  } catch (error: any) {
    console.error('Error matching resume to job:', error);
    
    // Fallback to mock data in development if the backend fails
    if (isDevEnvironment || shouldUseMockData) {
      console.log('Falling back to mock data due to backend error');
      return res.status(200).json(mockMatchResponse);
    }
    
    return res.status(500).json({
      error: 'Failed to match resume to job',
      message: error.message || 'Unknown error',
      details: error.response?.data || 'No details available'
    });
  }
} 