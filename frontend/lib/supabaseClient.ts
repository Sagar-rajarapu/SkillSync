import { createClient, SupabaseClient } from '@supabase/supabase-js';
import config from '../env-local';

// Initialize Supabase client using config from env-local.js
const supabaseUrl = config.url;
const supabaseAnonKey = config.anonKey;

// Detect if Supabase is configured; if not, disable auto refresh to avoid noisy errors in dev
const SUPABASE_CONFIGURED = Boolean(supabaseUrl && supabaseAnonKey && supabaseUrl !== '' && !supabaseUrl.includes('your-project'));

// Create a mock Supabase client for dev without Supabase
const createMockClient = (): any => ({
  auth: {
    getSession: async () => ({ data: { session: null }, error: null }),
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
    signInWithPassword: async () => ({ data: null, error: new Error('Supabase not configured') }),
    signOut: async () => ({ error: null }),
    getUser: async () => ({ data: { user: null }, error: null }),
  },
  from: () => ({
    select: () => ({
      eq: () => ({
        single: async () => ({ data: null, error: new Error('Supabase not configured') }),
      }),
    }),
  }),
  storage: {
    from: () => ({
      upload: async () => ({ data: null, error: new Error('Supabase not configured') }),
    }),
  },
});

const supabaseOptions = {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
    detectSessionInUrl: false,
    storageKey: 'ats-auth-token',
    storage: {
      getItem: () => null,
      setItem: () => {},
      removeItem: () => {},
    },
  },
};

// Create and export the Supabase client
export const supabase: SupabaseClient = SUPABASE_CONFIGURED 
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
        storageKey: 'ats-auth-token',
      }
    })
  : createMockClient() as SupabaseClient;

/**
 * Get the current user session
 */
export async function getCurrentSession() {
  try {
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    return data.session;
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    console.error('Error getting session:', err.message);
    return null;
  }
}

/**
 * Get the current user
 */
export async function getCurrentUser() {
  try {
    // Get current session
    const session = await getCurrentSession();
    if (!session) return null;
    
    // Create a fallback user object from session data
    const fallbackUser = {
      id: session.user.id,
      email: session.user.email || '',
      name: session.user.user_metadata?.name || session.user.email?.split('@')[0] || '',
      role: (session.user.user_metadata?.role || session.user.app_metadata?.role || 'candidate') as string,
      created_at: session.user.created_at || new Date().toISOString(),
      is_verified: Boolean(session.user.email_confirmed_at),
      is_active: true
    };
    
    // Check if we have a cached user to avoid profile table queries
    const cachedUser = sessionStorage.getItem('skillsync_user_session');
    if (cachedUser) {
      try {
        const parsedUser = JSON.parse(cachedUser);
        const timestamp = sessionStorage.getItem('skillsync_session_timestamp');
        const now = new Date().getTime();
        
        // Use cached user if it's less than 30 minutes old
        if (timestamp && (now - parseInt(timestamp)) < 30 * 60 * 1000) {
          console.log('Using cached user data from session storage');
          
          // Store the role in localStorage for persistence
          if (parsedUser.role) {
            localStorage.setItem('skillsync_user_role', parsedUser.role);
          }
          
          return parsedUser;
        }
      } catch (e) {
        console.error('Error parsing cached user:', e);
      }
    }
    
    try {
      // Get user profile from the profiles table
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .single();
      
      // Handle infinite recursion error in RLS policy
      if (profileError) {
        console.error('Error fetching user profile:', profileError);
        
        // Special handling for infinite recursion error
        if (profileError.code === '42P17' || 
            (profileError.message && profileError.message.includes('infinite recursion'))) {
          console.log('Detected infinite recursion in RLS policy, using fallback user data');
          
          // Use stored role from localStorage if available
          const storedRole = localStorage.getItem('skillsync_user_role');
          if (storedRole) {
            const userWithStoredRole = {
              ...fallbackUser,
              role: storedRole
            };
            
            // Cache this user in session storage
            sessionStorage.setItem('skillsync_user_session', JSON.stringify(userWithStoredRole));
            sessionStorage.setItem('skillsync_session_timestamp', new Date().getTime().toString());
            
            return userWithStoredRole;
          }
          
          // Cache fallback user in session storage
          sessionStorage.setItem('skillsync_user_session', JSON.stringify(fallbackUser));
          sessionStorage.setItem('skillsync_session_timestamp', new Date().getTime().toString());
          
          return fallbackUser;
        }
        
        // If there's an error other than "not found", use fallback
        if (profileError.code !== 'PGRST116') {
          // Return fallback user on database errors
          return fallbackUser;
        }
      }
      
      // If profile doesn't exist, create one based on auth data
      if (!profile || profileError) {
        console.log('Profile not found, creating new profile');
        
        // Get user metadata
        const userMetadata = session.user.user_metadata || {};
        const appMetadata = session.user.app_metadata || {};
        
        // Determine role from metadata or default to candidate
        let role = 'candidate';
        if (appMetadata.role) {
          role = appMetadata.role;
        } else if (userMetadata.role) {
          role = userMetadata.role;
        } else {
          // Check localStorage as last resort
          const storedRole = localStorage.getItem('skillsync_user_role');
          if (storedRole) {
            role = storedRole;
          }
        }
        
        // Get name from metadata or email
        const name = userMetadata.name || session.user.email?.split('@')[0] || '';
        const firstName = name.split(' ')[0];
        const lastName = name.split(' ').slice(1).join(' ') || '';
        
        // Create profile
        try {
          const { data: newProfile, error: createError } = await supabase
            .from('profiles')
            .insert([
              {
                id: session.user.id,
                email: session.user.email,
                first_name: firstName,
                last_name: lastName,
                name: name,
                role: role,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
                is_active: true
              }
            ])
            .select()
            .single();
            
          if (createError) {
            console.error('Error creating profile:', createError);
            // Return fallback user on database errors
            return {
              ...fallbackUser,
              role: role
            };
          } else {
            console.log('Profile created successfully');
            
            // Create candidate record if needed
            try {
              if (role === 'candidate' || role === 'recruiter') {
                const { error: candidateError } = await supabase
                  .from('candidates')
                  .insert([{
                    id: session.user.id,
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString()
                  }]);
          
                if (candidateError && candidateError.code !== '23505') { // Ignore duplicate key errors
                  console.error('Error creating candidate profile:', candidateError);
                }
              }
            } catch (candidateError) {
              console.error('Error creating candidate record:', candidateError);
            }
            
            // Return the newly created user
            return {
              id: session.user.id,
              email: session.user.email || '',
              name: name,
              role: role,
              created_at: newProfile?.created_at || new Date().toISOString(),
              is_verified: Boolean(session.user.email_confirmed_at),
              is_active: true
            };
          }
        } catch (createError) {
          console.error('Error creating profile:', createError);
          // Return fallback user on database errors
          return {
            ...fallbackUser,
            role: role
          };
        }
      }
      
      // If profile exists, return combined auth user and profile data
      const userData = {
        id: session.user.id,
        email: session.user.email || '',
        name: profile.name || session.user.user_metadata?.name || session.user.email?.split('@')[0] || '',
        role: profile.role || session.user.user_metadata?.role || 'candidate',
        company_id: profile.company_id || session.user.user_metadata?.company_id,
        company_name: profile.company_name || session.user.user_metadata?.company_name,
        created_at: profile.created_at || session.user.created_at || new Date().toISOString(),
        is_verified: Boolean(session.user.email_confirmed_at),
        is_active: profile.is_active !== false,
        ...profile
      };
      
      // If user is a recruiter, fetch company data separately
      if (userData.role === 'recruiter' && userData.company_id) {
        try {
          const { data: companyData, error: companyError } = await supabase
            .from('companies')
            .select('*')
            .eq('id', userData.company_id)
            .single();
            
          if (!companyError && companyData) {
            userData.company = companyData;
          }
        } catch (companyError) {
          console.error('Error fetching company data:', companyError);
        }
      }
      
      return userData;
    } catch (dbError) {
      console.error('Database error in getCurrentUser:', dbError);
      // Return fallback user on any database errors
      return fallbackUser;
    }
  } catch (error) {
    if (error instanceof Error) {
      console.error('Error getting user:', error.message);
    } else {
      console.error('Error getting user:', error);
    }
    return null;
  }
}

// Check if we are in a browser environment
const isBrowser = typeof window !== 'undefined';

// Hook to initialize auth state
export const useSupabaseAuth = () => {
  if (!isBrowser) return;
  
  // Check for existing session
  supabase.auth.getSession().then(({ data: { session } }) => {
    if (session) {
      // Store the session
      localStorage.setItem('ats-auth-session', JSON.stringify(session));
      
      // Also store the access token separately for easy access
      localStorage.setItem('ats-auth-token', session.access_token);
    }
  });

  // Set up auth state change listener
  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange((_event, session) => {
    if (session) {
      localStorage.setItem('ats-auth-session', JSON.stringify(session));
      localStorage.setItem('ats-auth-token', session.access_token);
    } else {
      localStorage.removeItem('ats-auth-session');
      localStorage.removeItem('ats-auth-token');
    }
  });

  // Cleanup subscription
  return () => {
    subscription.unsubscribe();
  };
};

// Initialize the auth listener
export const initializeAuth = () => {
  if (isBrowser) {
    useSupabaseAuth();
  }
};
