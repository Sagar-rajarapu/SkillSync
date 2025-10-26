import axios, { AxiosError } from 'axios';
import axiosRetry from 'axios-retry';
import { ResumeUploadResponse, ErrorResponse } from './types';

// Create axios instance with custom config
const axiosInstance = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000',
  timeout: 300000, // 5 minutes
  maxContentLength: Infinity,
  maxBodyLength: Infinity,
  headers: {
    'Connection': 'keep-alive',
    'Keep-Alive': 'timeout=60'
  },
  validateStatus: function (status) {
    return status >= 200 && status < 300;
  }
});

// Configure retry behavior
axiosRetry(axiosInstance, {
  retries: 3,
  retryDelay: (retryCount) => retryCount * 1000,
  retryCondition: (error) => {
    return axiosRetry.isNetworkOrIdempotentRequestError(error) ||
           error.code === 'ECONNABORTED';
  }
});

const CHUNK_SIZE = 1024 * 1024; // 1MB chunks

export const uploadChunkedFile = async (
  file: File,
  onProgress: (progress: number) => void
) => {
  const chunks = Math.ceil(file.size / CHUNK_SIZE);
  let uploadedChunks = 0;

  for (let i = 0; i < chunks; i++) {
    const chunk = file.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
    const formData = new FormData();
    formData.append('chunk', new Blob([chunk]));
    formData.append('chunk_index', i.toString());
    formData.append('total_chunks', chunks.toString());
    formData.append('filename', file.name);

    try {
      await axiosInstance.post('/api/v1/resumes/upload-chunk', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          'Keep-Alive': 'timeout=300'
        },
        onUploadProgress: (progressEvent) => {
          const chunkProgress = progressEvent.loaded / (progressEvent.total ?? progressEvent.loaded);
          const totalProgress = ((i + chunkProgress) / chunks) * 100;
          onProgress(Math.min(totalProgress, 99));
        }
      });
      uploadedChunks++;
    } catch (error) {
      console.error(`Chunk ${i} upload failed:`, error);
      throw error;
    }
  }

  if (uploadedChunks === chunks) {
    return axiosInstance.post('/api/v1/resumes/complete-upload', {
      total_chunks: chunks,
      filename: file.name
    });
  }

  throw new Error('Upload incomplete');
};

export const uploadResume = async (file: File) => {
  const formData = new FormData();
  formData.append('file', file);

  try {
    return await axiosInstance.post('/api/v1/resumes/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        const percentCompleted = Math.round(
          (progressEvent.loaded * 100) / (progressEvent.total ?? progressEvent.loaded)
        );
        return percentCompleted;
      },
      // Add timeout specifically for upload
      timeout: 300000, // 5 minutes
    });
  } catch (error) {
    if (axios.isAxiosError(error)) {
      if (error.code === 'ECONNRESET') {
        throw new Error('Upload failed due to connection timeout. Please try again.');
      }
    }
    throw error;
  }
};

export const analyzeResume = async (
  resumeId: string,
  jobId: string
): Promise<ResumeUploadResponse> => {
  try {
    // Use the correct endpoint that matches the backend implementation
    const response = await axiosInstance.get<ResumeUploadResponse>(
      `/api/v1/candidate/jobs/${jobId}/match`,
      {
        params: { resume_id: resumeId }
      }
    );

    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      const errorResponse = error.response.data as ErrorResponse;
      throw new Error(errorResponse.detail || 'Failed to analyze resume');
    }
    throw new Error('Failed to analyze resume');
  }
};

export const getSkillSuggestions = async (partial: string): Promise<string[]> => {
  try {
    const response = await axiosInstance.get<string[]>(
      '/api/v1/skills/suggest',
      {
        params: { q: partial }
      }
    );

    return response.data;
  } catch (error) {
    console.error('Failed to get skill suggestions:', error);
    return [];
  }
};

export const upload = async (file: File) => {
  const formData = new FormData();
  formData.append('file', file);

  return axiosInstance.post('/upload_resume/', formData);
};
