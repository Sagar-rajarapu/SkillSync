// This file centralizes all auth-related functions and exports them from a single place
// to avoid circular dependencies and import confusion

// Re-export from the correct implementation
import { supabase, getCurrentSession, getCurrentUser } from './supabaseClient';

// Export the core Supabase client and functions
export { supabase, getCurrentSession, getCurrentUser };

// Re-export the useAuth hook from the correct location
export { useAuth } from '../hooks/useAuth';

// Export a utility function to get the dashboard path based on user role
export function getDashboardPathForRole(role) {
  switch (role) {
    case 'admin':
      return '/admin/dashboard';
    case 'recruiter':
      return '/recruiter/dashboard';
    case 'candidate':
      return '/candidate/dashboard';
    default:
      return '/dashboard';
  }
}

// Utility function to handle auth redirects
export function redirectToDashboard(router, role) {
  const path = getDashboardPathForRole(role);
  
  // Use direct navigation to avoid router issues
  window.location.href = path;
}

// Utility function to check if user has a specific role
export function hasRole(user, requiredRole) {
  if (!user) return false;
  return user.role === requiredRole;
}

/**
 * Ensure authentication is properly configured
 * This function should be called during app initialization
 */
export function ensureAuthConsistency() {
  // Check if we're in a browser environment
  if (typeof window === 'undefined') return;
  
  try {
    // Check for existing session
    const session = JSON.parse(localStorage.getItem('skillsync_session') || 'null');
    const authToken = localStorage.getItem('skillsync_auth_token');
    
    // If we have a token but no session, try to restore the session
    if (authToken && !session) {
      console.log('Auth token found but no session, attempting to restore session');
      supabase.auth.getSession().then(({ data }) => {
        if (data?.session) {
          localStorage.setItem('skillsync_session', JSON.stringify(data.session));
          
          // Ensure user role is stored
          if (data.session.user?.user_metadata?.role) {
            localStorage.setItem('skillsync_user_role', data.session.user.user_metadata.role);
          }
        }
      });
    }
    
    // Set up cross-tab auth state sync
    window.addEventListener('storage', (event) => {
      if (event.key === 'ats-auth-sync') {
        console.log('Auth sync event detected, refreshing auth state');
        supabase.auth.getSession();
      }
    });
  } catch (error) {
    console.error('Error ensuring auth consistency:', error);
  }
}

/**
 * Sign in with email and password
 */
export async function signIn({ username, password }) {
  try {
    // Fix: Using username parameter as email
    const { data, error } = await supabase.auth.signInWithPassword({
      email: username,
      password,
    });

    if (error) throw error;

    // Store user role in localStorage for persistence and faster access
    if (data?.user?.user_metadata?.role) {
      localStorage.setItem('skillsync_user_role', data.user.user_metadata.role);
    }

    // Update last login timestamp
    try {
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ last_login: new Date().toISOString() })
        .eq('id', data.user.id);

      if (updateError) {
        console.error('Error updating last login:', updateError);
      }
    } catch (updateError) {
      console.error('Error updating last login:', updateError);
      // Continue even if update fails
    }

    // Set up cross-tab authentication sync
    window.localStorage.setItem('ats-auth-sync', Date.now().toString());
    
    // Get the user data to return
    let user = null;
    try {
      user = await getCurrentUser();
      
      // Store user info in sessionStorage for faster access
      if (user) {
        sessionStorage.setItem('skillsync_user_session', JSON.stringify(user));
        sessionStorage.setItem('skillsync_session_timestamp', new Date().getTime().toString());
        
        // Ensure role is stored in localStorage
        if (user.role) {
          localStorage.setItem('skillsync_user_role', user.role);
        }
      }
    } catch (userError) {
      console.error('Error getting user data:', userError);
      // Create a basic user object from the session data
      user = {
        id: data.user.id,
        email: data.user.email,
        name: data.user.user_metadata?.name || data.user.email?.split('@')[0] || '',
        role: data.user.user_metadata?.role || 'candidate',
        created_at: data.user.created_at,
        is_verified: Boolean(data.user.email_confirmed_at),
        is_active: true
      };
      
      // Store fallback user in session storage
      sessionStorage.setItem('skillsync_user_session', JSON.stringify(user));
      sessionStorage.setItem('skillsync_session_timestamp', new Date().getTime().toString());
      
      // Ensure role is stored in localStorage
      if (user.role) {
        localStorage.setItem('skillsync_user_role', user.role);
      }
    }
    
    return { success: true, data, user, redirectSkipped: false };
  } catch (error) {
    console.error('Error signing in:', error.message);
    return { success: false, error: error.message };
  }
}

/**
 * Sign in with OAuth provider
 */
export async function signInWithProvider(provider) {
  try {
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider, // 'google', 'linkedin', 'github'
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (error) throw error;
    return { success: true, data };
  } catch (error) {
    console.error(`Error signing in with ${provider}:`, error.message);
    return { success: false, error: error.message };
  }
}

/**
 * Sign up with email and password
 */
export async function signUp({ email, password, role = 'candidate', name, companyId = null, companyName = null }) {
  try {
    console.log('Signing up with:', { email, role, name });
    
    // Sign up user
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          name,
          role,
          company_id: companyId,
          company_name: companyName
        },
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (authError) throw authError;
    
    console.log('User created successfully:', authData);

    // Update user metadata to include role in both user_metadata and app_metadata for better persistence
    try {
      const { error: updateError } = await supabase.auth.updateUser({
        data: { 
          role,
          company_id: companyId,
          company_name: companyName
        }
      });

      if (updateError) {
        console.error('Error updating user metadata:', updateError);
      }
    } catch (updateError) {
      console.error('Error updating user metadata:', updateError);
      // Continue with registration even if metadata update fails
    }

    // Create profile object
    const profileData = {
      id: authData.user.id,
      email,
      name,
      role,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      is_active: true
    };

    // Add company ID if recruiter
    if (role === 'recruiter' && companyId) {
      profileData.company_id = companyId;
    }

    // Create user profile in profiles table
    try {
      console.log('Creating profile:', profileData);
      const { error: profileError } = await supabase
        .from('profiles')
        .insert([profileData]);

      if (profileError) {
        console.error('Error creating profile:', profileError);
        // Don't throw error here, continue with registration
      }
    } catch (profileError) {
      console.error('Error creating profile:', profileError);
      // Continue with registration even if profile creation fails
    }

    // Set role in localStorage for persistence
    localStorage.setItem('skillsync_user_role', role);
    if (companyId) {
      localStorage.setItem('skillsync_company_id', companyId);
    }
    
    // Get the user data
    const user = {
      id: authData.user.id,
      email: authData.user.email,
      name,
      role,
      created_at: authData.user.created_at,
      is_verified: false,
      is_active: true
    };

    return { 
      success: true, 
      data: authData,
      user,
      access_token: authData.session?.access_token
    };
  } catch (error) {
    console.error('Error signing up:', error.message);
    return { success: false, error: error.message };
  }
}

/**
 * Sign out the current user
 */
export async function signOut() {
  try {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    
    // Clear role and company from localStorage
    localStorage.removeItem('skillsync_user_role');
    localStorage.removeItem('skillsync_company_id');
    
    return { success: true };
  } catch (error) {
    console.error('Error signing out:', error.message);
    return { success: false, error: error.message };
  }
}

/**
 * Refresh the current user's session
 */
export async function refreshSession() {
  try {
    const { data, error } = await supabase.auth.refreshSession();
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error refreshing session:', error.message);
    return null;
  }
}

/**
 * Check if the user is authenticated and has one of the required roles
 */
export function isAuthorized(user, requiredRoles) {
  if (!user) return false;
  return requiredRoles.includes(user.role);
}

/**
 * Update user profile
 */
export async function updateUserProfile(userId, profileData) {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .update({
        ...profileData,
        updated_at: new Date().toISOString()
      })
      .eq('id', userId)
      .select()
      .single();
      
    if (error) throw error;
    return { success: true, data };
  } catch (error) {
    console.error('Error updating profile:', error.message);
    return { success: false, error: error.message };
  }
}

/**
 * Get verified companies for recruiter registration
 */
export async function getVerifiedCompanies() {
  try {
    // Check if companies table exists first
    const { data: tableExists, error: tableError } = await supabase
      .from('companies')
      .select('id')
      .limit(1);
      
    if (tableError) {
      console.log('Companies table may not exist:', tableError);
      // Return empty array if table doesn't exist
      return { success: true, data: [] };
    }
    
    // Modified query to remove is_active filter which doesn't exist
    const { data, error } = await supabase
      .from('companies')
      .select('id, name, logo_url, industry')
      .order('name', { ascending: true });

    if (error) throw error;
    return { success: true, data: data || [] };
  } catch (error) {
    console.error('Error fetching companies:', error.message);
    return { success: false, error: error.message, data: [] };
  }
} 