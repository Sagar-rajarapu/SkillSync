import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000';
const API_PATH = process.env.NEXT_PUBLIC_API_PATH || '/api';

const apiClient = axios.create({
  baseURL: `${API_URL}${API_PATH}`,
  headers: {
    'Content-Type': 'application/json'
  },
  withCredentials: false,
  timeout: 30000, // 30 second timeout
});

// Request interceptor for API calls
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for API calls
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    
    if (error.response) {
      // Handle specific HTTP errors
      switch (error.response.status) {
        case 401:
          if (!originalRequest._retry) {
            originalRequest._retry = true;
            
            // Clear invalid tokens
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            
            // Redirect to login with return URL
            const returnUrl = encodeURIComponent(window.location.pathname);
            window.location.href = `/login?returnUrl=${returnUrl}`;
          }
          break;
          
        case 403:
          // Forbidden - user doesn't have required permissions
          console.error('Access forbidden:', error.response.data);
          break;
          
        case 429:
          // Rate limited
          console.warn('Rate limited. Please try again later.');
          break;
      }
    } else if (error.request) {
      // Request was made but no response received (network error)
      console.error('Network error:', error.message);
    } else {
      // Something happened in setting up the request
      console.error('Request setup error:', error.message);
    }
    
    return Promise.reject(error);
  }
);

export default apiClient;
