import axios from 'axios';

const axiosInstance = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  }
});

export const register = async (userData: any) => {
  console.log('Sending registration request:', userData.email);
  
  // Create a modified axios instance with better timeout and retry settings
  const registrationClient = axios.create({
    baseURL: axiosInstance.defaults.baseURL,
    timeout: 15000, // 15 seconds timeout for registration (reduced from 60s)
    headers: {
      'Content-Type': 'application/json',
    },
    // Allow browser to abort request if it's taking too long
    signal: AbortSignal.timeout(20000), // 20 second abort signal
  });
  
  let attempts = 0;
  const maxAttempts = 2;
  
  while (attempts < maxAttempts) {
    attempts++;
    try {
      console.log(`Registration attempt ${attempts}/${maxAttempts} for: ${userData.email}`);
      
      // Use direct fetch API which might be more reliable than axios for some clients
      const apiUrl = `${registrationClient.defaults.baseURL}/api/v1/auth/register`;
      
      console.log(`Sending request to: ${apiUrl}`);
      console.log(`Full request data being sent:`, JSON.stringify({
        ...userData,
        password: userData.password ? '[REDACTED]' : undefined
      }));
      
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(userData),
        // Set a shorter timeout for the fetch request
        signal: AbortSignal.timeout(15000)
      });
      
      // Check if the response is ok
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ detail: 'Unknown error' }));
        throw new Error(errorData.detail || `Registration failed with status: ${response.status}`);
      }
      
      // Parse the JSON response
      const data = await response.json();
      console.log('Registration successful:', data);
      return data;
      
    } catch (error: any) {
      if (attempts >= maxAttempts) {
        console.error(`Registration failed after ${attempts} attempts:`, error.message || error);
        
        if (error.name === 'AbortError' || error.name === 'TimeoutError' || error.message?.includes('timeout')) {
          throw new Error('Connection timed out. The server is taking too long to respond. Please try again later.');
        }
        
        const errorMessage = error.response?.data?.detail || 
                           error.response?.data?.message || 
                           error.message ||
                           'Registration failed';
        throw new Error(errorMessage);
      }
      
      console.warn(`Attempt ${attempts} failed:`, error.message || error);
      // Wait a bit before retrying
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }
  
  // This shouldn't be reached, but TypeScript needs a return
  throw new Error('Registration failed: Maximum retries exceeded');
};

export const login = async (email: string, password: string) => {
  let attempts = 0;
  const maxAttempts = 2;
  
  while (attempts < maxAttempts) {
    attempts++;
    try {
      console.log(`Login attempt ${attempts}/${maxAttempts} for: ${email}`);
      
      // Use direct fetch API instead of axios
      const apiUrl = `${axiosInstance.defaults.baseURL}/api/v1/auth/login`;
      
      // Create form data
      const formData = new URLSearchParams();
      formData.append('username', email);
      formData.append('password', password);
      
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: formData,
        // Set a shorter timeout
        signal: AbortSignal.timeout(10000)
      });
      
      // Check if the response is ok
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ detail: 'Invalid credentials' }));
        throw new Error(errorData.detail || `Login failed with status: ${response.status}`);
      }
      
      // Parse the JSON response
      const data = await response.json();
      console.log('Login successful');
      return data;
      
    } catch (error: any) {
      if (attempts >= maxAttempts) {
        console.error(`Login failed after ${attempts} attempts:`, error.message || error);
        
        if (error.name === 'AbortError' || error.name === 'TimeoutError' || error.message?.includes('timeout')) {
          throw new Error('Connection timed out. The server is taking too long to respond. Please try again later.');
        }
        
        throw new Error(error.response?.data?.detail || error.message || 'Login failed');
      }
      
      console.warn(`Attempt ${attempts} failed:`, error.message || error);
      // Wait a bit before retrying
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }
  
  // This shouldn't be reached, but TypeScript needs a return
  throw new Error('Login failed: Maximum retries exceeded');
};
