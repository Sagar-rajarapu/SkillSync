import { AxiosInstance } from 'axios';

export const setupInterceptors = (apiClient: AxiosInstance) => {
  apiClient.interceptors.request.use(
    (config) => {
      // Add timestamp to prevent caching
      config.params = {
        ...config.params,
        _t: Date.now()
      };
      return config;
    },
    (error) => Promise.reject(error)
  );

  apiClient.interceptors.response.use(
    (response) => response,
    async (error) => {
      const originalRequest = error.config;

      // Handle timeout specifically
      if (error.code === 'ECONNABORTED' && !originalRequest._retry) {
        originalRequest._retry = true;
        originalRequest.timeout = 300000; // 5 minutes
        return apiClient(originalRequest);
      }

      return Promise.reject(error);
    }
  );
};
