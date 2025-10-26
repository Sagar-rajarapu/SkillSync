import { createClient } from '@supabase/supabase-js';

// First try to import from env-local.js (which is git-ignored)
let supabaseConfig;
try {
  // Dynamic import to avoid bundling at build time
  // This will be imported at runtime if the file exists
  const config = require('../env-local').default;
  supabaseConfig = {
    url: config.url,
    anonKey: config.anonKey
  };
  console.log('Using local Supabase configuration');
} catch (e) {
  // Fallback to environment variables
  supabaseConfig = {
    url: process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://example.supabase.co', 
    anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.example'
  };
  console.log('Using environment variables for Supabase configuration');
}

// Verify configuration
if (!supabaseConfig.url || !supabaseConfig.anonKey) {
  console.error('Missing Supabase configuration. Check your env-local.js file or environment variables.');
}

// Check if we are in a browser environment
const isBrowser = typeof window !== 'undefined';

// Create a persistent storage adapter that works across tabs and sessions
// with SSR-safe implementation
const persistentStorage = {
  getItem: (key: string): string | null => {
    if (!isBrowser) {
      return null; // Return null when running on server
    }
    
    try {
      // Try to get from localStorage first
      const value = localStorage.getItem(key);
      
      // If not in localStorage but in sessionStorage, copy to localStorage for persistence
      if (!value && sessionStorage.getItem(key)) {
        const sessionValue = sessionStorage.getItem(key);
        localStorage.setItem(key, sessionValue || '');
        return sessionValue;
      }
      
      return value;
    } catch (error) {
      console.error('Error reading from storage:', error);
      return null;
    }
  },
  
  setItem: (key: string, value: string): void => {
    if (!isBrowser) {
      return; // Do nothing when running on server
    }
    
    try {
      // Store in both storages for redundancy
      localStorage.setItem(key, value);
      sessionStorage.setItem(key, value);
    } catch (error) {
      console.error('Error writing to storage:', error);
    }
  },
  
  removeItem: (key: string): void => {
    if (!isBrowser) {
      return; // Do nothing when running on server
    }
    
    try {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
    } catch (error) {
      console.error('Error removing from storage:', error);
    }
  }
};

// Create Supabase client with enhanced session persistence
export const supabase = createClient(
  supabaseConfig.url, 
  supabaseConfig.anonKey,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: isBrowser, // Only detect in URL when in browser
      storageKey: 'ats-auth-token',
      storage: persistentStorage,
      flowType: 'pkce', // Use PKCE flow for better security
      debug: process.env.NODE_ENV !== 'production', // Helpful for development
    },
    global: {
      headers: {
        'Content-Type': 'application/json'
      },
    },
    // Retry configuration for better resilience
    realtime: {
      params: {
        eventsPerSecond: 10,
      },
    },
    db: {
      schema: 'public',
    },
  }
);

// Initialize auth state and set up listeners
export async function initializeAuth() {
  if (!isBrowser) {
    return; // Skip initialization on server
  }
  
  try {
    // Check for existing session
    const { data, error } = await supabase.auth.getSession();
    
    if (error) {
      console.error('Error getting session:', error.message);
      return;
    }
    
    if (data?.session) {
      const expiresAt = new Date();
      expiresAt.setSeconds(expiresAt.getSeconds() + data.session.expires_in);
      
      // Store session data with proper expiration
      const sessionData = {
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
        expires_at: expiresAt.getTime(),
        user: data.session.user
      };
      
      persistentStorage.setItem('ats-auth-session', JSON.stringify(sessionData));
      persistentStorage.setItem('ats-auth-token', data.session.access_token);
      persistentStorage.setItem('ats-session-expiry', expiresAt.toISOString());
    }
  } catch (error) {
    console.error('Error initializing auth:', error);
  }
}

// Set up auth state change listener (only in browser)
if (isBrowser) {
  supabase.auth.onAuthStateChange((event, session) => {
    if (session && (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED')) {
      // Calculate proper expiration time
      const expiresIn = session.expires_in || 3600;
      const expiresAt = new Date();
      expiresAt.setSeconds(expiresAt.getSeconds() + expiresIn);
      
      // Store session data with proper expiration
      persistentStorage.setItem('ats-session-expiry', expiresAt.toISOString());
      
      // Also store the session in localStorage for additional persistence
      persistentStorage.setItem('ats-supabase-auth', JSON.stringify({
        access_token: session.access_token,
        refresh_token: session.refresh_token,
        expires_at: expiresAt.getTime()
      }));
    } else if (event === 'SIGNED_OUT') {
      persistentStorage.removeItem('ats-session-expiry');
      persistentStorage.removeItem('ats-supabase-auth');
      persistentStorage.removeItem('ats-auth-session');
      persistentStorage.removeItem('ats-auth-token');
    }
  });
}

// Time when a token should be refreshed (5 minutes before expiry)
const REFRESH_THRESHOLD_MS = 5 * 60 * 1000;

/**
 * Enhanced session management with robust token refresh and recovery strategies
 * Handles various edge cases like expired tokens, network issues, and cross-tab synchronization
 */
export const getSession = async () => {
  if (!isBrowser) {
    return null; // Return null on server side
  }
  
  try {
    // Step 1: Check if we have a session expiry timestamp stored
    const expiryStr = persistentStorage.getItem('ats-session-expiry');
    
    if (expiryStr) {
      const expiry = new Date(expiryStr);
      const now = new Date();
      const timeUntilExpiry = expiry.getTime() - now.getTime();
      
      // Step 2: If the session is about to expire or has expired, try to refresh it
      if (timeUntilExpiry < REFRESH_THRESHOLD_MS) {
        console.log(`Session expires in ${Math.floor(timeUntilExpiry/1000)}s, refreshing...`);
    
        // Step 2a: Try to refresh the session using Supabase's built-in refresh
        const { data, error } = await supabase.auth.refreshSession();
        
        if (error) {
          console.warn(`Session refresh failed: ${error.message}`);
          
          // If unauthorized or token expired, clear local data
          if (error.status === 401 || error.message?.includes('expired')) {
            console.log('Clearing invalid session data');
            persistentStorage.removeItem('ats-session-expiry');
            persistentStorage.removeItem('ats-supabase-auth');
            persistentStorage.removeItem('ats-auth-session');
            persistentStorage.removeItem('ats-auth-token');
            
            // Broadcast session expiry to other tabs (if BroadcastChannel is supported)
            try {
              if (typeof BroadcastChannel !== 'undefined') {
                const bc = new BroadcastChannel('auth-state');
                bc.postMessage({ type: 'SESSION_EXPIRED' });
                bc.close();
              }
            } catch (e) {
              // BroadcastChannel not supported in this browser
            }
            
            return null;
          }
        }
        
        // Step 2b: If refresh was successful, update session data and return
        if (data?.session) {
          // Update expiration time based on the actual token expiry
          const newExpiryTime = new Date();
          newExpiryTime.setSeconds(newExpiryTime.getSeconds() + (data.session.expires_in || 3600));
          persistentStorage.setItem('ats-session-expiry', newExpiryTime.toISOString());
          
          // Store refreshed token data
          persistentStorage.setItem('ats-supabase-auth', JSON.stringify({
            access_token: data.session.access_token,
            refresh_token: data.session.refresh_token,
            expires_at: newExpiryTime.getTime()
          }));
          
          return data.session;
        }
      }
      // If session is still valid, continue to step 3
    }
    
    // Step 3: Try to get the current session from Supabase
    const { data, error } = await supabase.auth.getSession();
    
    if (error) {
      console.error(`Error getting session: ${error.message}`);
      return null;
    }
    
    // Step 4: If we have a session, make sure our stored data is updated
    if (data?.session) {
      // Ensure we have the expiry time saved
      const expiryTime = new Date();
      expiryTime.setSeconds(expiryTime.getSeconds() + (data.session.expires_in || 3600));
      persistentStorage.setItem('ats-session-expiry', expiryTime.toISOString());
      
      return data.session;
    }
  
    // Step 5: If no session but we have stored auth data, try to recover
    const storedAuth = persistentStorage.getItem('ats-supabase-auth');
    if (storedAuth) {
      try {
        const authData = JSON.parse(storedAuth);
        
        // Check if stored data hasn't expired yet
        if (authData.expires_at > Date.now()) {
          console.log('Attempting to recover session from stored auth data');
          
          // Try to set the session manually with the stored tokens
          const { data: recoveredData, error: recoveryError } = await supabase.auth.setSession({
            access_token: authData.access_token,
            refresh_token: authData.refresh_token
          });
          
          if (recoveryError) {
            console.error(`Failed to recover session: ${recoveryError.message}`);
            // Clean up invalid stored data
            persistentStorage.removeItem('ats-supabase-auth');
            return null;
          }
          
          if (recoveredData?.session) {
            console.log('Session recovered successfully');
            return recoveredData.session;
          }
        } 
        else {
          // Clean up expired data
          console.log('Stored auth data is expired');
          persistentStorage.removeItem('ats-supabase-auth');
        }
      } 
      catch (err) {
        console.error('Failed to parse or use stored auth data:', err);
        persistentStorage.removeItem('ats-supabase-auth');
      }
    }
  
    return null;
  } 
  catch (err) {
    console.error('Session retrieval error:', err);
    return null;
  }
};

// Helper function to get current user
export const getCurrentUser = async () => {
  if (!isBrowser) {
    return null; // Return null on server side
  }
  
  try {
    // First check if session is valid
    const session = await getSession();
    if (!session) return null;
    
    const { data, error } = await supabase.auth.getUser();
    if (error) {
      console.error('Error getting user:', error.message);
      return null;
    }
    return data.user;
  } catch (err) {
    console.error('User retrieval error:', err);
    return null;
  }
}; 

// Initialize auth immediately when this module is imported in browser environment
if (isBrowser) {
  initializeAuth().catch(err => console.error('Auth initialization failed:', err));
} 