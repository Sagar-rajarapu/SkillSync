import axios from 'axios';
import { AuthResponse } from '../types/user';

// Get API URL from environment or config
const getApiUrl = (): string => {
  // Always use relative path for Next.js rewrites to proxy to backend
  // Next.js will rewrite /api/v1/* to http://localhost:8000/api/v1/*
  return '/api/v1';
};

const baseURL = getApiUrl();

console.log('Creating API client with baseURL:', baseURL);

export const api = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add debug interceptor to log all requests
api.interceptors.request.use(
  (config) => {
    console.log(`API Request: ${config.method?.toUpperCase()} ${config.baseURL}${config.url}`);
    
    // Check all possible token storage locations
    let token = null;
    
    // Try multiple localStorage keys in order of preference
    const tokenKeys = [
      'ats-auth-token',
      'skillsync_auth_token', 
      'at-supabase-auth',
      'token',
      'token'
    ];
    
    for (const key of tokenKeys) {
      const value = localStorage.getItem(key);
      if (value) {
        // If it's JSON, parse it
        try {
          const parsed = JSON.parse(value);
          if (parsed.access_token) {
            token = parsed.access_token;
            console.log(`Found token in ${key} (parsed JSON)`);
            break;
          }
        } catch {
          // Not JSON, use as-is
          token = value;
          console.log(`Found token in ${key}`);
          break;
        }
      }
    }
    
    // If no token found, check session storage
    if (!token) {
      const sessionStr = sessionStorage.getItem('auth-session');
      if (sessionStr) {
        try {
          const session = JSON.parse(sessionStr);
          if (session.access_token) {
            token = session.access_token;
            console.log('Found token in sessionStorage');
          }
        } catch (e) {
          console.error('Failed to parse session:', e);
        }
      }
    }
    
    // Add Authorization header if token found
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
      console.log('Added Authorization header');
    } else {
      console.warn('No auth token found in localStorage or sessionStorage');
      // For development, you might want to add a mock token here
      // config.headers.Authorization = 'Bearer mock-dev-token-for-testing';
    }
    
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for handling errors
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Handle 401 Unauthorized errors
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        // Attempt to refresh token
        const response = await api.post<AuthResponse>('/auth/refresh');
        const { access_token } = response.data;

        localStorage.setItem('token', access_token);
        originalRequest.headers.Authorization = `Bearer ${access_token}`;

        return api(originalRequest);
      } catch (refreshError) {
        // If refresh fails, redirect to login
        localStorage.removeItem('token');
        window.location.href = '/login';
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

// API endpoints
export const authApi = {
  login: (credentials: { username: string; password: string }) =>
    api.post<AuthResponse>('/auth/login', credentials),
  
  register: (data: any) =>
    api.post<AuthResponse>('/auth/register', data),
  
  logout: () =>
    api.post('/auth/logout'),
  
  getProfile: () =>
    api.get<AuthResponse>('/auth/me'),
  
  updateProfile: (data: any) =>
    api.put<AuthResponse>('/auth/me', data),
  
  forgotPassword: (email: string) =>
    api.post('/auth/forgot-password', { email }),
  
  resetPassword: (data: { token: string; new_password: string }) =>
    api.post('/auth/reset-password', data),
  
  verifyEmail: (token: string) =>
    api.post(`/auth/verify-email/${token}`),
};

export const jobsApi = {
  getJobs: (params?: any) =>
    api.get('/jobs', { params }),
  
  getJob: (id: string) =>
    api.get(`/jobs/${id}`),
  
  createJob: (data: any) =>
    api.post('/jobs', data),
  
  updateJob: (id: string, data: any) =>
    api.put(`/jobs/${id}`, data),
  
  deleteJob: (id: string) =>
    api.delete(`/jobs/${id}`),
  
  applyToJob: (jobId: string, data: any) =>
    api.post(`/jobs/${jobId}/apply`, data),
};

export const resumesApi = {
  uploadResume: (formData: FormData) =>
    api.post('/resumes/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }),
  
  getResumes: (params?: any) =>
    api.get('/resumes', { params }),
  
  getResume: (id: string) =>
    api.get(`/resumes/${id}`),
  
  updateResume: (id: string, data: any) =>
    api.put(`/resumes/${id}`, data),
  
  deleteResume: (id: string) =>
    api.delete(`/resumes/${id}`),
};

export const analyticsApi = {
  getDashboardStats: () =>
    api.get('/analytics/dashboard'),
  
  getJobStats: (jobId: string) =>
    api.get(`/analytics/jobs/${jobId}`),
  
  getCandidateStats: (candidateId: string) =>
    api.get(`/analytics/candidates/${candidateId}`),
};

export const adminApi = {
  getUsers: (params?: any) =>
    api.get('/admin/users', { params }),
  
  getUser: (id: string) =>
    api.get(`/admin/users/${id}`),
  
  updateUser: (id: string, data: any) =>
    api.put(`/admin/users/${id}`, data),
  
  deleteUser: (id: string) =>
    api.delete(`/admin/users/${id}`),
  
  activateUser: (id: string) =>
    api.put(`/admin/users/${id}/activate`),
  
  getSystemStats: () =>
    api.get('/admin/stats'),
}; 