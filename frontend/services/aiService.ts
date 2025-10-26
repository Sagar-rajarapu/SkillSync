import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

// Create axios instance for AI service with appropriate timeouts
const aiApi = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000, // 30 seconds for AI operations which can take longer
});

// Set up interceptors to handle authorization
aiApi.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('accessToken');
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// AI service functions
export const aiService = {
  /**
   * Parse a resume and extract structured information using AI
   * @param file Resume file (PDF, DOCX)
   */
  async parseResume(file: File) {
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await aiApi.post('/api/v1/resumes/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error) {
      console.error('Error parsing resume:', error);
      throw error;
    }
  },

  /**
   * Match a resume against a job description using AI
   * @param file Resume file
   * @param jobId Job ID to match against
   */
  async matchResumeToJob(file: File, jobId: string) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('job_id', jobId);

    try {
      // Upload the resume first to get the resume ID
      const uploadResponse = await this.parseResume(file);
      const resumeId = uploadResponse.resume_id;
      
      if (!resumeId) {
        throw new Error('Failed to upload resume');
      }
      
      // Use the correct endpoint to match the resume to the job
      const response = await aiApi.get(`/api/v1/candidate/jobs/${jobId}/match`, {
        params: { resume_id: resumeId }
      });
      return response.data;
    } catch (error) {
      console.error('Error matching resume to job:', error);
      throw error;
    }
  },

  /**
   * Analyze a resume against a job description without storing in database
   * @param file Resume file
   * @param jobDescription Job description text or object
   */
  async analyzeResume(file: File, jobDescription: any) {
    const formData = new FormData();
    formData.append('file', file);

    // Handle different job description formats
    if (typeof jobDescription === 'string') {
      formData.append('job_description', JSON.stringify({ description: jobDescription }));
    } else {
      formData.append('job_description', JSON.stringify(jobDescription));
    }

    try {
      const response = await aiApi.post('/api/v1/resumes/analyze', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error) {
      console.error('Error analyzing resume:', error);
      throw error;
    }
  },

  /**
   * Get ranked candidates for a specific job
   * @param jobId Job ID
   */
  async getRankedCandidates(jobId: string) {
    try {
      const response = await aiApi.get(`/api/v1/resumes/batch-rank/${jobId}`);
      return response.data;
    } catch (error) {
      console.error('Error getting ranked candidates:', error);
      throw error;
    }
  },

  /**
   * Get skill recommendations for a job posting
   * @param jobRequirements Job requirements text
   */
  async getSkillRecommendations(jobRequirements: string) {
    try {
      const response = await aiApi.post('/api/v1/skills/recommendations', {
        requirements: jobRequirements,
      });
      return response.data;
    } catch (error) {
      console.error('Error getting skill recommendations:', error);
      throw error;
    }
  },

  /**
   * Generate interview questions based on job requirements and candidate resume
   * @param jobId Job ID
   * @param resumeId Resume ID
   */
  async generateInterviewQuestions(jobId: string, resumeId: string) {
    try {
      const response = await aiApi.post('/api/v1/ai/interview-questions', {
        job_id: jobId,
        resume_id: resumeId,
      });
      return response.data;
    } catch (error) {
      console.error('Error generating interview questions:', error);
      throw error;
    }
  },
};

export default aiService;