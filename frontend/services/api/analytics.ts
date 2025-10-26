import axios from 'axios';
import { AnalyticsResponse, ErrorResponse } from './types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export const getRecruitmentMetrics = async (
  startDate: Date,
  endDate: Date
): Promise<AnalyticsResponse> => {
  try {
    const response = await axios.get<AnalyticsResponse>(
      `${API_BASE_URL}/api/v1/analytics/metrics`,
      {
        params: {
          start_date: startDate.toISOString(),
          end_date: endDate.toISOString()
        }
      }
    );

    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      const errorResponse = error.response.data as ErrorResponse;
      throw new Error(errorResponse.detail || 'Failed to fetch analytics metrics');
    }
    throw new Error('Failed to fetch analytics metrics');
  }
};

export const getSkillDemandAnalysis = async (): Promise<{
  total_jobs: number;
  skill_demand: Record<string, { count: number; percentage: number }>;
  top_skills: Array<[string, { count: number; percentage: number }]>;
}> => {
  try {
    const response = await axios.get(
      `${API_BASE_URL}/api/v1/analytics/skills-demand`
    );

    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      const errorResponse = error.response.data as ErrorResponse;
      throw new Error(errorResponse.detail || 'Failed to fetch skill demand analysis');
    }
    throw new Error('Failed to fetch skill demand analysis');
  }
};