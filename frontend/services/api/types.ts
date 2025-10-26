export interface ResumeUploadResponse {
  status: string;
  extracted_text: string;
  file_type: string;
  analysis?: ResumeAnalysis;
  match_score?: number;
}

export interface ResumeAnalysis {
  similarity_score: number;
  skills_match: {
    matched: string[];
    missing: string[];
    score: number;
  };
  experience_score: number;
  overall_score: number;
  recommendations: Record<string, string>;
}

export interface ChatResponse {
  message: string;
  type: 'question' | 'next_step' | 'information';
  next_steps?: string[];
}

export interface AnalyticsResponse {
  total_applications: number;
  status_breakdown: Record<string, number>;
  time_to_hire: {
    average: number;
    median: number;
    min: number;
    max: number;
  };
  source_effectiveness: Record<string, {
    total: number;
    hired: number;
    conversion_rate: number;
  }>;
  trends: {
    daily: Array<{ date: string; count: number }>;
    weekly: Array<{ date: string; count: number }>;
    forecast: Array<{ date: string; count: number }>;
  };
}

export interface SearchResponse {
  results: Array<{
    id: string;
    title?: string;
    description?: string;
    candidate_id?: string;
    text?: string;
    skills: string[];
    experience?: Record<string, any>;
    education?: Record<string, any>;
    metadata: Record<string, any>;
    created_at: string;
    score: number;
  }>;
  total: number;
  page: number;
  per_page: number;
}

export interface ErrorResponse {
  detail: string;
  code?: string;
}
