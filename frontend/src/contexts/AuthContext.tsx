import React, { createContext, useContext, useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { useSession, signOut } from 'next-auth/react';
import { User, LoginCredentials, RegisterData, AuthResponse } from '../types/auth';
import { login, register, getMe, refreshToken } from '../services/api/auth';
import { useToast } from '@chakra-ui/react';
import { useAuth as useNewAuth } from '../../hooks/useAuth';

interface AuthContextType {
  user: User | null;
  userDetails: any | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (userData: RegisterData) => Promise<void>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [userDetails, setUserDetails] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { data: session, status } = useSession();
  const router = useRouter();
  const toast = useToast();
  
  useEffect(() => {
    const initAuth = async () => {
      try {
        if (status === 'loading') return;

        if (status === 'authenticated' && session?.user) {
          try {
            // First try to get user data from the backend
            const userData = await getMe();
            setUser(userData);
          } catch (error) {
            // If backend call fails, use session data as fallback
            setUser({
              id: session.user.id as string,
              email: session.user.email as string,
              name: session.user.name as string,
              role: session.user.role as 'admin' | 'recruiter' | 'candidate',
              created_at: new Date().toISOString()
            });

            // Try to refresh the token in the background
            refreshSession().catch(console.error);
          }
        } else {
          setUser(null);
          localStorage.removeItem('token');
        }
      } catch (error) {
        console.error('Auth initialization error:', error);
        setUser(null);
        localStorage.removeItem('token');
      } finally {
        setIsLoading(false);
      }
    };

    initAuth();
  }, [session, status]);

  const handleLogin = async (credentials: LoginCredentials) => {
    try {
      setIsLoading(true);
      console.log('Starting login process for:', credentials.email);
      
      // Reset user state before login attempt
      setUser(null);
      
      const response = await login(credentials);
      
      if (response && response.access_token) {
        console.log('Login successful, saving token and user data');
        localStorage.setItem('token', response.access_token);
        
        if (response.user) {
          console.log('Setting user state with received user data');
        setUser(response.user);
          
          // Add a slight delay before navigation to ensure state is updated
          setTimeout(async () => {
            try {
              console.log('Redirecting to dashboard');
        await router.push('/dashboard');
            } catch (navigationError) {
              console.error('Navigation error:', navigationError);
              // If dashboard navigation fails, try the home page
              await router.push('/');
            }
          }, 500); // Increased delay to 500ms
        } else {
          console.error('No user data received in login response');
          throw new Error('No user data received');
        }
        
        return response;
      } else {
        console.error('Invalid login response or no access token received');
        throw new Error('No access token received');
      }
    } catch (error) {
      console.error('Login error in AuthContext:', error);
      const errorMessage = error instanceof Error ? error.message : 'Authentication failed';
      
      // Clean up any partial state
      localStorage.removeItem('token');
      setUser(null);
      
      toast({
        title: 'Login failed',
        description: errorMessage,
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
      throw error;
    } finally {
      // Set loading state to false no matter what happens
      setIsLoading(false);
    }
  };

  const handleRegister = async (userData: RegisterData) => {
    try {
      setIsLoading(true);
      console.log('Sending registration data to backend:', {
        email: userData.email,
        name: userData.name,
        role: userData.role,
        password: '[REDACTED]' // Don't log the actual password
      });
      
      const response = await register(userData);
      
      if (response.access_token) {
        localStorage.setItem('token', response.access_token);
        setUser(response.user);
        
        // Provide a toast message first
        toast({
          title: 'Registration successful',
          description: 'Welcome to ATS! Redirecting to dashboard...',
          status: 'success',
          duration: 3000,
          isClosable: true,
        });
        
        try {
          // Try to navigate to dashboard
        await router.push('/dashboard');
        } catch (navigationError) {
          console.error('Navigation error:', navigationError);
          // If dashboard navigation fails, go to home page
          await router.push('/');
        }
      } else {
        throw new Error('Registration successful but no access token received');
      }
    } catch (error: any) {
      console.error('Registration error details:', error);
      
      // Extract more specific error details
      let errorMessage = 'Registration failed';
      
      if (error instanceof Error) {
        errorMessage = error.message;
      }
      
      // Try to parse more detailed API error messages
      if (error.response?.data?.detail) {
        errorMessage = error.response.data.detail;
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      }
      
      // Log the specific error for debugging
      console.error('Error response:', error.response?.data);
      
      toast({
        title: 'Registration failed',
        description: errorMessage,
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut({ redirect: false });
      localStorage.removeItem('token');
      setUser(null);
      await router.push('/login');
    } catch (error) {
      console.error('Logout error:', error);
      toast({
        title: 'Logout failed',
        description: 'An error occurred during logout',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    }
  };

  const refreshSession = async () => {
    if (isLoading) return;

    try {
      setIsLoading(true);
      const userData = await getMe();
      setUser(userData);
    } catch (error) {
      try {
        const response = await refreshToken();
        if (response.access_token) {
          localStorage.setItem('token', response.access_token);
          const userData = await getMe();
          setUser(userData);
        } else {
          throw new Error('No access token received from refresh');
        }
      } catch (refreshError) {
        await handleLogout();
      }
    } finally {
      setIsLoading(false);
    }
  };

  const value = {
    user,
    isLoading: isLoading || status === 'loading',
    isAuthenticated: !!user,
    login: handleLogin,
    register: handleRegister,
    logout: handleLogout,
    refreshSession
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

// We're creating an adapter to provide backward compatibility
// with the components that still use the old AuthContext

// This is now just a wrapper around the new auth hook
export function useAuth() {
  // Use the new AuthContext from hooks/useAuth
  const {
    user,
    loading: isLoading,
    error,
    login,
    register,
    logout,
    updateProfile,
    isAuthenticated
  } = useNewAuth();

  // Return an object that matches the old AuthContext API
  return {
    user,
    isLoading,
    isAuthenticated,
    login,
    register,
    logout,
    refreshSession: async () => {
      // This function is a no-op in the new implementation, but we keep it for compatibility
      console.warn('refreshSession is deprecated and has no effect');
    }
  };
}
