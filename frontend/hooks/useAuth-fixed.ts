import { useState, useEffect, createContext, useContext } from 'react';
import { useRouter } from 'next/router';
import { User, AuthResponse, LoginCredentials, RegisterData, UserRole } from '../types/user';
import { supabase, getCurrentSession, getCurrentUser } from '../lib/supabaseClient';
import { Session, AuthChangeEvent } from '@supabase/supabase-js';
import { useToast } from '@chakra-ui/react';

// Import config to check if auth bypass is enabled
import config from '../env-local';

// Check if we are in a browser environment
const isBrowser = typeof window !== 'undefined';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  error: string | null;
  login: (credentials: LoginCredentials) => Promise<{ success: boolean; user: User } | void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (data: Partial<User>) => Promise<void>;
  isAuthenticated: boolean;
  hasRole: (role: UserRole) => boolean;
  refreshSession: () => Promise<void>;
}

// Create the auth context with default values
export const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: false,
  error: null,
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
  updateProfile: async () => {
    console.error('Auth provider not initialized');
    return Promise.reject(new Error('Auth provider not initialized'));
  },
  isAuthenticated: false,
  hasRole: () => false,
  refreshSession: async () => {
    console.error('Auth provider not initialized');
    return Promise.reject(new Error('Auth provider not initialized'));
  }
});

// Time before session expiry when we should attempt to refresh (5 minutes)
const REFRESH_THRESHOLD = 5 * 60 * 1000;

export function useAuthProvider(): AuthContextType {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const toast = useToast();

  // Set up automatic session refresh timer
  useEffect(() => {
    if (!user || !isBrowser) return;
    
    // Check for session refresh every minute if user is logged in
    const refreshInterval = setInterval(async () => {
      try {
        await refreshSession();
      } catch (err) {
        console.error('Error refreshing session:', err);
      }
    }, 60 * 1000);
    
    return () => clearInterval(refreshInterval);
  }, [user]);

  useEffect(() => {
    // Skip setup on server-side
    if (!isBrowser) {
      setLoading(false);
      return;
    }

    // Check if auth bypass is enabled
    if (config.bypassAuth) {
      console.log('Auth bypass enabled, skipping authentication');
      // Create a mock user
      setUser({
        id: '123e4567-e89b-12d3-a456-426614174000',
        email: 'demo@example.com',
        name: 'Demo User',
        role: UserRole.ADMIN,
        created_at: new Date().toISOString(),
        is_verified: true,
        is_active: true
      });
      setLoading(false);
      return;
    }

    // Set up Supabase auth listener
    let subscription: { unsubscribe: () => void } | null = null;
    
    try {
      const { data: authData } = supabase.auth.onAuthStateChange(
        async (event: AuthChangeEvent, session: Session | null) => {
          setLoading(true);

          if (session?.user) {
            try {
              // Get the user profile from the profiles table
              const { data: profile, error: profileError } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', session.user.id)
                .single();

              if (profileError && profileError.code !== 'PGRST116') {
                console.error('Error fetching user profile:', profileError);
                setUser(null);
                setError('Failed to fetch user profile');
              } else if (profile) {
                // Map Supabase user + profile to our User format
                setUser({
                  id: session.user.id,
                  email: session.user.email || '',
                  name: profile.name || session.user.email?.split('@')[0] || '',
                  role: profile.role || UserRole.CANDIDATE,
                  company_name: profile.company_name,
                  phone: profile.phone,
                  location: profile.location,
                  bio: profile.bio,
                  created_at: profile.created_at || session.user.created_at || new Date().toISOString(),
                  is_verified: session.user.email_confirmed_at ? true : false,
                  is_active: profile.is_active !== false
                });
                setError(null);
              } else {
                // If no profile found but user exists, create a basic profile based on auth data
                const defaultUser: User = {
                  id: session.user.id,
                  email: session.user.email || '',
                  name: session.user.user_metadata?.name || session.user.email?.split('@')[0] || '',
                  role: (session.user.app_metadata?.role || UserRole.CANDIDATE) as UserRole,
                  created_at: session.user.created_at || new Date().toISOString(),
                  is_verified: session.user.email_confirmed_at ? true : false,
                  is_active: true
                };
                setUser(defaultUser);
                setError(null);
              }
            } catch (err) {
              console.error('Error processing auth state change:', err);
              setUser(null);
              setError('Failed to process authentication');
            }
          } else {
            setUser(null);
          }
          
          setLoading(false);
        }
      );

      // Store subscription for cleanup
      subscription = authData.subscription;

      // Initial auth check
      checkAuth();

      // Cleanup subscription on unmount
      return () => {
        if (subscription) {
          subscription.unsubscribe();
        }
      };
    } catch (err) {
      console.error('Error setting up auth listener:', err);
      setLoading(false);
    }
  }, []);

  const checkAuth = async () => {
    // Skip on server side
    if (!isBrowser) {
      setLoading(false);
      return;
    }
    
    try {
      setLoading(true);
      
      // Get current session using enhanced getSession helper
      const session = await getCurrentSession();

      if (!session) {
        setUser(null);
        setLoading(false);
        return;
      }

      // Get the user profile from the profiles table
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .single();

      if (profileError && profileError.code !== 'PGRST116') {
        console.error('Error fetching profile:', profileError);
        setUser(null);
      } else if (profile) {
        // Ensure role is a valid UserRole
        let userRole = profile.role;
        if (!Object.values(UserRole).includes(userRole)) {
          console.warn(`Invalid role found: ${userRole}, defaulting to CANDIDATE`);
          userRole = UserRole.CANDIDATE;
        }
        
        // Map Supabase user + profile to our User format
        setUser({
          id: session.user.id,
          email: session.user.email || '',
          name: profile.name || session.user.email?.split('@')[0] || '',
          role: userRole,
          company_name: profile.company_name,
          phone: profile.phone,
          location: profile.location,
          bio: profile.bio,
          created_at: profile.created_at || session.user.created_at || new Date().toISOString(),
          is_verified: session.user.email_confirmed_at ? true : false,
          is_active: profile.is_active !== false
        });
      } else if (session.user) {
        // Get role from user metadata or app metadata
        let userRole = UserRole.CANDIDATE;
        
        if (session.user.app_metadata?.role && Object.values(UserRole).includes(session.user.app_metadata.role)) {
          userRole = session.user.app_metadata.role as UserRole;
        } else if (session.user.user_metadata?.role && Object.values(UserRole).includes(session.user.user_metadata.role)) {
          userRole = session.user.user_metadata.role as UserRole;
        }
        
        // Create basic user object from session if no profile exists
        setUser({
          id: session.user.id,
          email: session.user.email || '',
          name: session.user.user_metadata?.name || session.user.email?.split('@')[0] || '',
          role: userRole,
          created_at: session.user.created_at || new Date().toISOString(),
          is_verified: session.user.email_confirmed_at ? true : false,
          is_active: true
        });
        
        // Create a profile for this user to ensure proper role handling in the future
        try {
          const { error: createProfileError } = await supabase
            .from('profiles')
            .insert({
              id: session.user.id,
              email: session.user.email,
              name: session.user.user_metadata?.name || session.user.email?.split('@')[0] || '',
              role: userRole
            });
            
          if (createProfileError) {
            console.error('Error creating profile during auth check:', createProfileError);
          }
        } catch (profileError) {
          console.error('Failed to create profile:', profileError);
        }
      }
      
      setLoading(false);
    } catch (err) {
      console.error('Auth check error:', err);
      setUser(null);
      setLoading(false);
    }
  };

  const refreshSession = async () => {
    // Skip on server side
    if (!isBrowser) return;
    
    try {
      const { data, error } = await supabase.auth.refreshSession();
      
      if (error) {
        console.error('Session refresh failed:', error.message);
        
        // If unauthorized, sign out
        if (error.status === 401) {
          await logout();
          return;
        }
      }
      
      if (data?.session) {
        // Update the user state if needed
        if (user?.id !== data.session.user.id) {
          await checkAuth();
        }
      }
    } catch (err) {
      console.error('Error during session refresh:', err);
    }
  };

  const login = async (credentials: LoginCredentials) => {
    // Skip on server side
    if (!isBrowser) return;
    
    try {
      setError(null);
      setLoading(true);
      
      // Sign in with Supabase
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: credentials.username,
        password: credentials.password,
      });

      if (signInError) {
        throw new Error(signInError.message);
      }

      if (!data || !data.session) {
        throw new Error('Invalid response from server');
      }

      // Store "remember me" preference
      if ('rememberMe' in credentials && credentials.rememberMe) {
        localStorage.setItem('ats-remember-me', 'true');
      } else {
        localStorage.removeItem('ats-remember-me');
      }

      // Get user profile
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', data.user.id)
        .single();

      if (profileError && profileError.code !== 'PGRST116') {
        console.error('Error fetching profile after login:', profileError);
      }

      // Create user object
      const userData: User = {
        id: data.user.id,
        email: data.user.email || '',
        name: profile?.name || data.user.email?.split('@')[0] || '',
        role: profile?.role || UserRole.CANDIDATE,
        company_name: profile?.company_name,
        phone: profile?.phone,
        location: profile?.location,
        bio: profile?.bio,
        created_at: profile?.created_at || data.user.created_at || new Date().toISOString(),
        is_verified: data.user.email_confirmed_at ? true : false,
        is_active: profile?.is_active !== false
      };

      setUser(userData);
      setLoading(false);

      return { success: true, user: userData };
    } catch (err: any) {
      let errorMessage = 'Login failed';
      
      if (err.message) {
        errorMessage = err.message;
      }
      
      setError(errorMessage);
      setLoading(false);
      
      toast({
        title: 'Login Error',
        description: errorMessage,
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
      
      throw new Error(errorMessage);
    }
  };

  const register = async (data: RegisterData) => {
    if (!isBrowser) return;
    
    try {
      setLoading(true);
      setError(null);
      
      // Add a delay to prevent rate limiting errors during testing/development
      if (process.env.NODE_ENV === 'development') {
        // Simulate a delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
      
      // Validate email format
      if (!data.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
        setError('Please enter a valid email address');
        setLoading(false);
        return;
      }
      
      // Validate password
      if (!data.password || data.password.length < 6) {
        setError('Password must be at least 6 characters');
        setLoading(false);
        return;
      }
      
      // Register with Supabase
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: data.email,
        password: data.password,
        options: {
          data: {
            name: data.name,
            role: data.role || UserRole.CANDIDATE,
            company_name: data.company_name,
            phone: data.phone,
            location: data.location,
            bio: data.bio
          },
          emailRedirectTo: `${window.location.origin}/auth/callback`
        }
      });

      if (authError) {
        console.error('Registration error:', authError);
        setError(authError.message);
        setLoading(false);
        return;
      }

      if (!authData.user) {
        throw new Error('User registration failed');
      }

      // First try to sign in to create the profile
      let signInSuccess = false;
      if (authData.session) {
        signInSuccess = true;
        
        // Insert profile data
        const { error: profileError } = await supabase
          .from('profiles')
          .insert({
            id: authData.user.id,
            name: data.name,
            role: data.role,
            email: data.email,
            company_name: data.company_name,
            phone: data.phone,
            location: data.location,
            bio: data.bio
          });

        if (profileError) {
          console.error('Error creating profile during registration:', profileError);
        }
      }

      setLoading(false);

      // Show appropriate success message
      toast({
        title: signInSuccess ? 'Registration Successful' : 'Registration Pending',
        description: signInSuccess 
          ? 'Your account has been created and you are now logged in.'
          : 'Please check your email to confirm your registration.',
        status: 'success',
        duration: 5000,
        isClosable: true,
      });

    } catch (err: any) {
      let errorMessage = 'Registration failed';
      
      if (err.message) {
        errorMessage = err.message;
      }
      
      setError(errorMessage);
      setLoading(false);
      
      toast({
        title: 'Registration Error',
        description: errorMessage,
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
      
      throw new Error(errorMessage);
    }
  };

  const logout = async () => {
    // Skip on server side
    if (!isBrowser) return;
    
    try {
      setLoading(true);
      
      const { error } = await supabase.auth.signOut();
      
      if (error) {
        console.error('Error signing out:', error.message);
        throw new Error(error.message);
      }
      
      setUser(null);
      router.push('/login');
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      setLoading(false);
    }
  };

  const updateProfile = async (data: Partial<User>) => {
    // Skip on server side
    if (!isBrowser) return;
    
    try {
      if (!user) {
        throw new Error('Not authenticated');
      }

      setLoading(true);

      // Update Supabase user metadata if name is provided
      if (data.name) {
        const { error: userUpdateError } = await supabase.auth.updateUser({
          data: {
            name: data.name
          }
        });

        if (userUpdateError) {
          throw new Error(userUpdateError.message);
        }
      }

      // Update profile in database
      const { error: profileUpdateError } = await supabase
        .from('profiles')
        .update({
          name: data.name || user.name,
          company_name: data.company_name || user.company_name,
          phone: data.phone || user.phone,
          location: data.location || user.location,
          bio: data.bio || user.bio
        })
        .eq('id', user.id);

      if (profileUpdateError) {
        throw new Error(profileUpdateError.message);
      }

      // Update local user state
      setUser({
        ...user,
        name: data.name || user.name,
        company_name: data.company_name || user.company_name, 
        phone: data.phone || user.phone,
        location: data.location || user.location,
        bio: data.bio || user.bio
      });

      setLoading(false);
      
      toast({
        title: 'Profile Updated',
        description: 'Your profile has been successfully updated.',
        status: 'success',
        duration: 3000,
        isClosable: true,
      });
    } catch (err: any) {
      let errorMessage = 'Failed to update profile';
      
      if (err.message) {
        errorMessage = err.message;
      }
      
      setError(errorMessage);
      setLoading(false);
      
      toast({
        title: 'Update Error',
        description: errorMessage,
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
      
      throw new Error(errorMessage);
    }
  };

  const hasRole = (role: UserRole): boolean => {
    // No user means no roles
    if (!user) return false;

    // Simple role check for now - could be expanded to handle role hierarchies
    return user.role === role;
  };

  // Calculate isAuthenticated based on user state
  const isAuthenticated = Boolean(user);

  return {
    user,
    loading,
    error,
    login,
    register,
    logout,
    updateProfile,
    isAuthenticated,
    hasRole,
    refreshSession
  };
}

// Hook to use auth context in components
export function useAuth() {
  try {
    const context = useContext(AuthContext);
    return context;
  } catch (e) {
    console.error('Error accessing auth context:', e);
    
    // Return a default implementation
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
      updateProfile: async () => {
        console.error('Auth provider not initialized');
        return Promise.reject(new Error('Auth provider not initialized'));
      },
      hasRole: () => false,
      refreshSession: async () => {
        console.error('Auth provider not initialized');
        return Promise.reject(new Error('Auth provider not initialized'));
      }
    };
  }
} 