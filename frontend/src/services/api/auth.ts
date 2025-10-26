import apiClient from './apiClient';
import { User, LoginCredentials, RegisterData, AuthResponse } from '../../types/auth';

// Add a request interceptor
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

// Add a response interceptor
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      // Handle token expiration
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const register = async (userData: RegisterData): Promise<AuthResponse> => {
  console.log('Starting registration process with:', {
    email: userData.email,
    name: userData.name,
    role: userData.role,
    password: '[REDACTED]'
  });

  try {
    const response = await apiClient.post('/auth/register', userData);
    console.log('Registration response:', {
      success: true,
      userId: response.data.user?.id,
      email: response.data.user?.email
    });
    
    if (response.data.access_token) {
      localStorage.setItem('token', response.data.access_token);
      apiClient.defaults.headers.common['Authorization'] = `Bearer ${response.data.access_token}`;
    }
    
    return response.data;
  } catch (error: any) {
    console.error('Registration error:', error.response?.data || error.message);
    throw new Error(
      error.response?.data?.detail || 
      (error.message === 'Network Error' ? 'Unable to connect to server. Please try again.' : error.message) || 
      'Registration failed'
    );
  }
};

export const login = async (credentials: LoginCredentials): Promise<AuthResponse> => {
  try {
    const formData = new URLSearchParams();
    formData.append('username', credentials.email);
    formData.append('password', credentials.password);
    
    const response = await apiClient.post('/auth/login', formData.toString(), {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      }
    });
    
    if (response.data.access_token) {
      // Store token with expiration if remember me is enabled
      if (credentials.rememberMe) {
        const expiresIn = 7 * 24 * 60 * 60 * 1000; // 7 days
        const expiresAt = new Date().getTime() + expiresIn;
        localStorage.setItem('token_expires_at', expiresAt.toString());
      }
      
      localStorage.setItem('token', response.data.access_token);
      apiClient.defaults.headers.common['Authorization'] = `Bearer ${response.data.access_token}`;
    }
    
    return response.data;
  } catch (error: any) {
    console.error('Login error:', error.response?.data || error.message);
    throw new Error(
      error.response?.data?.detail || 
      (error.message === 'Network Error' ? 'Unable to connect to server. Please try again.' : error.message) || 
      'Login failed'
    );
  }
};

export const logout = async (): Promise<void> => {
  try {
    await apiClient.post('/auth/logout');
  } catch (error) {
    console.error('Logout error:', error);
  } finally {
    localStorage.removeItem('token');
    localStorage.removeItem('token_expires_at');
    localStorage.removeItem('user');
    delete apiClient.defaults.headers.common['Authorization'];
  }
};

export const refreshToken = async (): Promise<AuthResponse> => {
  try {
    const response = await apiClient.post('/auth/refresh');
    if (response.data.access_token) {
      localStorage.setItem('token', response.data.access_token);
      apiClient.defaults.headers.common['Authorization'] = `Bearer ${response.data.access_token}`;
    }
    return response.data;
  } catch (error: any) {
    console.error('Token refresh error:', error.response?.data || error.message);
    throw new Error(
      error.response?.data?.detail || 
      (error.message === 'Network Error' ? 'Unable to connect to server. Please try again.' : error.message) || 
      'Token refresh failed'
    );
  }
};

export const getMe = async (): Promise<User> => {
  try {
    const response = await apiClient.get('/auth/me');
    return response.data;
  } catch (error: any) {
    console.error('Get user error:', error.response?.data || error.message);
    throw new Error(
      error.response?.data?.detail || 
      (error.message === 'Network Error' ? 'Unable to connect to server. Please try again.' : error.message) || 
      'Failed to get user data'
    );
  }
};

// Export everything as named exports
export const authService = {
  register,
  login,
  logout,
  refreshToken,
  getMe
};

// For backward compatibility
export default authService;
