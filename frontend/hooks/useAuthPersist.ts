import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabaseClient';
import { Session } from '@supabase/supabase-js';

/**
 * Custom hook to handle authentication state persistence across tabs
 * and browser sessions. This ensures that when a user logs in or out
 * in one tab, the state is synchronized across all open tabs.
 */
export function useAuthPersist() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    // Get initial session
    const initSession = async () => {
      setLoading(true);
      
      // Check for existing session
      const { data: { session: currentSession } } = await supabase.auth.getSession();
      setSession(currentSession);
      
      // Set up auth state listener
      const { data: { subscription } } = supabase.auth.onAuthStateChange(
        (_event, newSession) => {
          setSession(newSession);
          
          // Store session in localStorage for persistence
          if (newSession) {
            localStorage.setItem('skillsync_session', JSON.stringify(newSession));
            localStorage.setItem('skillsync_auth_token', newSession.access_token);
          } else {
            localStorage.removeItem('skillsync_session');
            localStorage.removeItem('skillsync_auth_token');
          }
          
          // Sync auth state across tabs
          localStorage.setItem('auth_sync_timestamp', Date.now().toString());
          console.log('AuthPersist: Setting auth sync timestamp');
        }
      );
      
      // Check for stored session if no active session
      if (!currentSession) {
        const storedSession = localStorage.getItem('skillsync_session');
        if (storedSession) {
          try {
            const parsedSession = JSON.parse(storedSession);
            // Validate the stored session
            if (parsedSession && parsedSession.access_token) {
              // Set the session from storage
              setSession(parsedSession as Session);
              
              // Refresh the session
              const { data } = await supabase.auth.refreshSession({
                refresh_token: parsedSession.refresh_token,
              });
              
              if (data.session) {
                setSession(data.session);
              }
            }
          } catch (error) {
            console.error('Error parsing stored session:', error);
            localStorage.removeItem('skillsync_session');
          }
        }
      }
      
      setLoading(false);
      
      // Clean up subscription on unmount
      return () => {
        subscription.unsubscribe();
      };
    };

    initSession();
    
    // Listen for auth sync events from other tabs
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'auth_sync_timestamp') {
        // Another tab has updated the auth state, refresh our state
        supabase.auth.getSession().then(({ data: { session: newSession } }) => {
          setSession(newSession);
        });
      }
    };
    
    window.addEventListener('storage', handleStorageChange);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  return { session, loading };
}

// Helper function to check if user is authenticated
export function isAuthenticated(): boolean {
  // Check for session in localStorage
  const storedSession = localStorage.getItem('skillsync_session');
  const authToken = localStorage.getItem('skillsync_auth_token');
  
  return Boolean(storedSession && authToken);
}

// Helper function to get stored user role
export function getStoredUserRole(): string {
  return localStorage.getItem('skillsync_user_role') || 'candidate';
}

// Helper to set remember me option
export function setRememberMe(value: boolean): void {
  localStorage.setItem('skillsync_remember_me', value ? 'true' : 'false');
}

// Helper to check if remember me is enabled
export function isRememberMeEnabled(): boolean {
  return localStorage.getItem('skillsync_remember_me') === 'true';
} 