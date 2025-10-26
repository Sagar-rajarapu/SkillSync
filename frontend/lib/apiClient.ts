/**
 * API Client with Dev Auth Shim
 * Automatically adds X-Dev-* headers in development mode for local auth bypass
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000/api';
const IS_DEV = process.env.NODE_ENV === 'development';

export interface RequestConfig extends RequestInit {
  headers?: HeadersInit;
}

/**
 * Get current user from localStorage (for dev mode header injection)
 */
function getDevHeaders(): Record<string, string> {
  if (!IS_DEV) return {};

  // Check if we should use dev mode (no Supabase token or explicitly enabled)
  const useDevMode = !process.env.NEXT_PUBLIC_SUPABASE_URL || 
                     localStorage.getItem('skillsync_use_dev_auth') === 'true';
  
  if (!useDevMode) return {};

  // Get role from localStorage (set by auth flow)
  const role = localStorage.getItem('skillsync_user_role') || 'candidate';
  const email = localStorage.getItem('skillsync_dev_email') || 'dev@local.test';
  const userId = localStorage.getItem('skillsync_user_id') || '00000000-0000-0000-0000-000000000001';

  return {
    'X-Dev-Role': role,
    'X-Dev-Email': email,
    'X-Dev-UserId': userId,
  };
}

/**
 * Enhanced fetch with automatic auth header injection
 */
export async function apiFetch(endpoint: string, config: RequestConfig = {}): Promise<Response> {
  const url = endpoint.startsWith('http') ? endpoint : `${API_BASE_URL}${endpoint}`;
  
  // Merge headers
  const headers = new Headers(config.headers || {});
  
  // Add dev headers if in dev mode
  const devHeaders = getDevHeaders();
  Object.entries(devHeaders).forEach(([key, value]) => {
    headers.set(key, value);
  });

  // Add Authorization header if token exists (Supabase mode)
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('skillsync_access_token');
    if (token && !devHeaders['X-Dev-Role']) {
      // Only use Supabase token if not in dev mode
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  // Set content-type if not set and body is JSON
  if (config.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(url, {
    ...config,
    headers,
  });

  return response;
}

/**
 * Typed API request helper
 */
export async function apiRequest<T = any>(
  endpoint: string,
  config: RequestConfig = {}
): Promise<T> {
  const response = await apiFetch(endpoint, config);

  if (!response.ok) {
    const error = await response.json().catch(() => ({
      message: `HTTP ${response.status}: ${response.statusText}`,
    }));
    throw new Error(error.message || error.detail || 'Request failed');
  }

  return response.json();
}

/**
 * Convenience methods
 */
export const api = {
  get: <T = any>(endpoint: string, config?: RequestConfig) =>
    apiRequest<T>(endpoint, { ...config, method: 'GET' }),
  
  post: <T = any>(endpoint: string, data?: any, config?: RequestConfig) =>
    apiRequest<T>(endpoint, {
      ...config,
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    }),
  
  put: <T = any>(endpoint: string, data?: any, config?: RequestConfig) =>
    apiRequest<T>(endpoint, {
      ...config,
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
    }),
  
  patch: <T = any>(endpoint: string, data?: any, config?: RequestConfig) =>
    apiRequest<T>(endpoint, {
      ...config,
      method: 'PATCH',
      body: data ? JSON.stringify(data) : undefined,
    }),
  
  delete: <T = any>(endpoint: string, config?: RequestConfig) =>
    apiRequest<T>(endpoint, { ...config, method: 'DELETE' }),
  
  /**
   * Upload file with FormData
   */
  upload: async <T = any>(endpoint: string, formData: FormData, config?: RequestConfig): Promise<T> => {
    // Don't set Content-Type for FormData - browser will set it with boundary
    const headers = new Headers(config?.headers || {});
    headers.delete('Content-Type');
    
    return apiRequest<T>(endpoint, {
      ...config,
      method: 'POST',
      body: formData,
      headers,
    });
  },
};

/**
 * Enable/disable dev auth mode (useful for testing)
 */
export function setDevAuthMode(enabled: boolean): void {
  if (IS_DEV) {
    localStorage.setItem('skillsync_use_dev_auth', enabled ? 'true' : 'false');
  }
}

/**
 * Set dev user for local testing
 */
export function setDevUser(role: 'admin' | 'recruiter' | 'candidate', email?: string): void {
  if (IS_DEV) {
    localStorage.setItem('skillsync_user_role', role);
    localStorage.setItem('skillsync_dev_email', email || `${role}@dev.local`);
    localStorage.setItem('skillsync_use_dev_auth', 'true');
  }
}

export default api;


