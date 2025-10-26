import React, { createContext, useState, useEffect, useCallback } from 'react';
import { supabase, getCurrentSession, getCurrentUser } from '../lib/supabaseClient';
import { useRouter } from 'next/router';
import { UserRole } from '../types/user';
import { useAuthPersist, setRememberMe } from '../hooks/useAuthPersist';

// Create the auth context
export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const router = useRouter();
  const { session } = useAuthPersist();

  // Session storage keys
  const SESSION_KEY = 'skillsync_user_session';
  const SESSION_TIMESTAMP_KEY = 'skillsync_session_timestamp';
  const SESSION_TTL = 30 * 60 * 1000; // 30 minutes

  // Initialize user session
  useEffect(() => {
    async function loadUser() {
      try {
        // First check if we have a stored role from previous sessions
        const storedRole = localStorage.getItem('skillsync_user_role');
        console.log('AuthContext: Stored role from localStorage:', storedRole);
        
        // Check if we have a cached session in sessionStorage
        const cachedSession = sessionStorage.getItem(SESSION_KEY);
        const sessionTimestamp = sessionStorage.getItem(SESSION_TIMESTAMP_KEY);
        
        // If we have a valid cached session that's not expired
        if (cachedSession && sessionTimestamp) {
          const now = new Date().getTime();
          const timestamp = parseInt(sessionTimestamp, 10);
          
          // If the session is still valid (less than 30 minutes old)
          if (now - timestamp < SESSION_TTL) {
            try {
              const parsedUser = JSON.parse(cachedSession);
              console.log('AuthContext: Using cached session data');
              setUser(parsedUser);
              setIsAuthenticated(true);
              setLoading(false);
              return;
            } catch (e) {
              console.error('Error parsing cached session:', e);
              // Continue with normal auth flow if parsing fails
            }
          } else {
            console.log('AuthContext: Cached session expired, refreshing');
            // Session expired, clear it
            sessionStorage.removeItem(SESSION_KEY);
            sessionStorage.removeItem(SESSION_TIMESTAMP_KEY);
          }
        }
        
        // If no valid cached session, check for Supabase session
        const session = await getCurrentSession();
        
        if (!session) {
          console.log('AuthContext: No session found');
          setUser(null);
          setIsAuthenticated(false);
          setLoading(false);
          return;
        }
        
        // Get user data from Supabase
        const userData = await getCurrentUser();
        console.log('AuthContext: User from getCurrentUser:', userData);
        
        if (userData) {
          // Store the user role in localStorage for persistence across sessions
          if (userData.role) {
            console.log('AuthContext: Setting role in localStorage:', userData.role);
            localStorage.setItem('skillsync_user_role', userData.role);
          }
          
          // Store the session in sessionStorage with timestamp
          sessionStorage.setItem(SESSION_KEY, JSON.stringify(userData));
          sessionStorage.setItem(SESSION_TIMESTAMP_KEY, new Date().getTime().toString());
          
          setUser(userData);
          setIsAuthenticated(true);
        } else {
          setUser(null);
          setIsAuthenticated(false);
        }
      } catch (err) {
        console.error('Error loading user:', err);
        setError(err.message);
        setUser(null);
        setIsAuthenticated(false);
      } finally {
        setLoading(false);
      }
    }

    loadUser();
    
    // Set up auth state change listener
    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
          // Only update if we don't already have the user data
          if (!user) {
            loadUser();
          }
        } else if (event === 'SIGNED_OUT') {
          // Clear session storage
          sessionStorage.removeItem(SESSION_KEY);
          sessionStorage.removeItem(SESSION_TIMESTAMP_KEY);
          setUser(null);
          setIsAuthenticated(false);
        }
      }
    );

    return () => {
      if (authListener && authListener.subscription) {
        authListener.subscription.unsubscribe();
      }
    };
  }, []);

  // Handle login
  const login = async (credentials) => {
    setLoading(true);
    setError(null);
    try {
      console.log('AuthContext: Attempting login for:', credentials);
      
      // Set remember me preference
      if (credentials.rememberMe !== undefined) {
        setRememberMe(credentials.rememberMe);
      }
      
      // Check if we're already in a redirect flow to prevent loops
      const redirectInProgress = sessionStorage.getItem('login_redirect_in_progress');
      if (redirectInProgress === 'true') {
        console.log('AuthContext: Redirect already in progress, skipping to prevent loop');
        sessionStorage.removeItem('login_redirect_in_progress');
        setLoading(false);
        return { success: true, redirectSkipped: true };
      }
      
      // Sign in with Supabase
      const { data, error } = await supabase.auth.signInWithPassword({
        email: credentials.username,
        password: credentials.password,
      });

      if (error) {
        throw error;
      }

      // Get user data
      const userData = await getCurrentUser();
      
      if (userData) {
        // Store the session in sessionStorage with timestamp
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(userData));
        sessionStorage.setItem(SESSION_TIMESTAMP_KEY, new Date().getTime().toString());
        
        // Store role in localStorage for persistence
        if (userData.role) {
          localStorage.setItem('skillsync_user_role', userData.role);
        }
        
        setUser(userData);
        setIsAuthenticated(true);
        
        return { success: true, user: userData };
      } else {
        throw new Error('Failed to get user data after login');
      }
    } catch (err) {
      console.error('Login error:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Handle registration
  const register = async (userData) => {
    setLoading(true);
    setError(null);
    try {
      // Register with Supabase
      const { data, error } = await supabase.auth.signUp({
        email: userData.email,
        password: userData.password,
        options: {
          data: {
            name: userData.name,
            role: userData.role,
          },
        },
      });

      if (error) {
        throw error;
      }

      // Create profile
      if (data?.user) {
        const { error: profileError } = await supabase.from('profiles').insert([
          {
            id: data.user.id,
            name: userData.name,
            role: userData.role,
            company_name: userData.company_name,
            is_active: true,
          },
        ]);

        if (profileError) {
          console.error('Error creating profile:', profileError);
          throw new Error('Failed to create user profile');
        }
        
        // Store the role in localStorage
        localStorage.setItem('skillsync_user_role', userData.role);
        
        // Get complete user data
        const newUserData = await getCurrentUser();
        
        if (newUserData) {
          // Store in session storage
          sessionStorage.setItem(SESSION_KEY, JSON.stringify(newUserData));
          sessionStorage.setItem(SESSION_TIMESTAMP_KEY, new Date().getTime().toString());
          
          setUser(newUserData);
          setIsAuthenticated(true);
        }
      }
    } catch (err) {
      console.error('Registration error:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Handle logout
  const logout = async () => {
    try {
      // Clear session storage first
      sessionStorage.removeItem(SESSION_KEY);
      sessionStorage.removeItem(SESSION_TIMESTAMP_KEY);
      
      // Then sign out from Supabase
      const { error } = await supabase.auth.signOut();
      
      if (error) {
        console.error('Error signing out:', error);
      }
      
      // Update state
      setUser(null);
      setIsAuthenticated(false);
      
      // Redirect to home page
      window.location.href = '/';
    } catch (err) {
      console.error('Logout error:', err);
      setError(err.message);
    }
  };

  // Check if user has a specific role
  const hasRole = (requiredRole) => {
    if (!user) return false;
    return user.role === requiredRole;
  };

  // Refresh user data
  const refreshUser = async () => {
    try {
      const userData = await getCurrentUser();
      
      if (userData) {
        // Update session storage
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(userData));
        sessionStorage.setItem(SESSION_TIMESTAMP_KEY, new Date().getTime().toString());
        
        setUser(userData);
        setIsAuthenticated(true);
      }
    } catch (err) {
      console.error('Error refreshing user:', err);
    }
  };

  // Set remember me preference
  const setRememberMe = (value) => {
    if (value) {
      localStorage.setItem('skillsync_remember_me', 'true');
    } else {
      localStorage.removeItem('skillsync_remember_me');
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        error,
        isAuthenticated,
        login,
        register,
        logout,
        hasRole,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook to use the auth context
export const useAuth = () => {
  const context = React.useContext(AuthContext);
  
  if (context === undefined) {
    console.warn('useAuth() was called outside of AuthProvider. Using default auth context.', 
      new Error().stack?.split('\n').slice(1).join('\n'));
    
    return {
      user: null,
      loading: false,
      error: null,
      isAuthenticated: false,
      login: async () => {
        console.error('Auth provider not initialized');
        return Promise.reject(new Error('Auth provider not initialized'));
      },
      register: async () => {
        console.error('Auth provider not initialized');
        return Promise.reject(new Error('Auth provider not initialized'));
      },
      logout: async () => {
        console.error('Auth provider not initialized');
        return Promise.reject(new Error('Auth provider not initialized'));
      },
      hasRole: () => false,
      refreshUser: async () => {
        console.error('Auth provider not initialized');
        return Promise.reject(new Error('Auth provider not initialized'));
      },
    };
  }
  
  return context;
}; 