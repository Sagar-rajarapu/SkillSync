import axios from 'axios';
import { SearchResponse, ErrorResponse } from './types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export const searchResumes = async (
  query: string,
  filters?: Record<string, any>,
  page: number = 1,
  perPage: number = 10
): Promise<SearchResponse> => {
  try {
    const response = await axios.get<SearchResponse>(
      `${API_BASE_URL}/api/search/resumes`,
      {
        params: {
          q: query,
          ...filters,
          page,
          per_page: perPage
        }
      }
    );

    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      const errorResponse = error.response.data as ErrorResponse;
      throw new Error(errorResponse.detail || 'Failed to search resumes');
    }
    throw new Error('Failed to search resumes');
  }
};

export const searchJobs = async (
  query: string,
  filters?: Record<string, any>,
  page: number = 1,
  perPage: number = 10
): Promise<SearchResponse> => {
  try {
    const response = await axios.get<SearchResponse>(
      `${API_BASE_URL}/api/search/jobs`,
      {
        params: {
          q: query,
          ...filters,
          page,
          per_page: perPage
        }
      }
    );

    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      const errorResponse = error.response.data as ErrorResponse;
      throw new Error(errorResponse.detail || 'Failed to search jobs');
    }
    throw new Error('Failed to search jobs');
  }
};

export const getRelatedSkills = async (skills: string[]): Promise<string[]> => {
  try {
    const response = await axios.post<string[]>(
      `${API_BASE_URL}/api/search/related-skills`,
      { skills }
    );

    return response.data;
  } catch (error) {
    console.error('Failed to get related skills:', error);
    return [];
  }
};