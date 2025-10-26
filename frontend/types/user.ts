export enum UserRole {
  ADMIN = 'admin',
  RECRUITER = 'recruiter',
  CANDIDATE = 'candidate'
}

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  company_name?: string;
  company_id?: string;
  phone?: string;
  location?: string;
  bio?: string;
  avatar_url?: string;
  headline?: string;
  skills?: string[];
  experience_years?: number;
  preferred_job_type?: string[];
  preferred_locations?: string[];
  created_at: string;
  updated_at?: string;
  is_verified?: boolean;
  is_active?: boolean;
  last_login?: string;
}

export interface Company {
  id: string;
  name: string;
  slug: string;
  description?: string;
  industry: string;
  website?: string;
  logo_url?: string;
  size?: string;
  headquarters?: string;
  funding_stage?: string;
  year_founded?: number;
  linkedin_url?: string;
  twitter_url?: string;
  culture_and_values?: string;
  benefits?: Record<string, any>;
  tech_stack?: string[];
  created_at: string;
  updated_at?: string;
  created_by?: string;
  is_verified: boolean;
  is_active: boolean;
}

export interface Job {
  id: string;
  title: string;
  description: string;
  company_id: string;
  company_name?: string;
  location?: string;
  job_type?: string;
  salary_range?: string;
  requirements?: string;
  responsibilities?: string;
  posted_by: string;
  created_at: string;
  updated_at?: string;
  expires_at?: string;
  is_active: boolean;
}

export interface Application {
  id: string;
  job_id: string;
  job_title?: string;
  company_name?: string;
  candidate_id: string;
  candidate_name?: string;
  status: string;
  resume_url?: string;
  cover_letter_url?: string;
  ai_match_score?: number;
  notes?: string;
  created_at: string;
  updated_at?: string;
}

export interface Interview {
  id: string;
  application_id: string;
  interviewer_id: string;
  interviewer_name?: string;
  candidate_id?: string;
  candidate_name?: string;
  job_id?: string;
  job_title?: string;
  scheduled_at: string;
  duration?: number;
  location?: string;
  type?: string;
  notes?: string;
  status: string;
  created_at: string;
  updated_at?: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface LoginCredentials {
  username: string;
  password: string;
}

export interface RegisterData {
  email: string;
  password: string;
  name: string;
  role: UserRole;
  company_name?: string;
  phone?: string;
  location?: string;
  bio?: string;
}

export interface ProfileUpdateData {
  name?: string;
  phone?: string;
  location?: string;
  bio?: string;
  company_name?: string;
  current_password?: string;
  new_password?: string;
} 
export interface Job {
  id: string;
  title: string;
  description: string;
  company_id: string;
  company_name?: string;
  location?: string;
  job_type?: string;
  salary_range?: string;
  requirements?: string;
  responsibilities?: string;
  posted_by: string;
  created_at: string;
  updated_at?: string;
  expires_at?: string;
  is_active: boolean;
}

export interface Application {
  id: string;
  job_id: string;
  job_title?: string;
  company_name?: string;
  candidate_id: string;
  candidate_name?: string;
  status: string;
  resume_url?: string;
  cover_letter_url?: string;
  ai_match_score?: number;
  notes?: string;
  created_at: string;
  updated_at?: string;
}

export interface Interview {
  id: string;
  application_id: string;
  interviewer_id: string;
  interviewer_name?: string;
  candidate_id?: string;
  candidate_name?: string;
  job_id?: string;
  job_title?: string;
  scheduled_at: string;
  duration?: number;
  location?: string;
  type?: string;
  notes?: string;
  status: string;
  created_at: string;
  updated_at?: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface LoginCredentials {
  username: string;
  password: string;
}

export interface RegisterData {
  email: string;
  password: string;
  name: string;
  role: UserRole;
  company_name?: string;
  phone?: string;
  location?: string;
  bio?: string;
}

export interface ProfileUpdateData {
  name?: string;
  phone?: string;
  location?: string;
  bio?: string;
  company_name?: string;
  current_password?: string;
  new_password?: string;
} 