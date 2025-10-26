import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { supabase } from '../../lib/supabase';
import { Box, Heading, Text, Spinner, Center } from '@chakra-ui/react';
import { UserRole } from '../../types/user';

export default function AuthCallback() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Ensure this only runs on the client side
    if (typeof window === 'undefined') return;

    const handleCallback = async () => {
      try {
        // Check if URL contains hash fragment for auth
        const hashParams = window.location.hash;
        
        if (hashParams && hashParams.includes('access_token')) {
          // Setup auth with hash params
          await supabase.auth.getSession();
        }
        
        // Get the session data
        const { data, error: sessionError } = await supabase.auth.getSession();
        
        if (sessionError) {
          console.error('Error handling auth callback:', sessionError);
          setError('Authentication failed. Please try again.');
          router.push('/login?error=callback_error');
          return;
        }
        
        if (data?.session) {
          // Store session data
          const userData = {
            id: data.session.user.id,
            email: data.session.user.email,
            role: 'candidate', // Default role
            name: data.session.user.user_metadata?.name || data.session.user.email?.split('@')[0],
            access_token: data.session.access_token,
            refresh_token: data.session.refresh_token
          };
          
          // Store in sessionStorage for immediate use
          sessionStorage.setItem('skillsync_user_session', JSON.stringify(userData));
          sessionStorage.setItem('skillsync_session_timestamp', new Date().getTime().toString());
          
          // Also store role in localStorage for persistence
          localStorage.setItem('skillsync_user_role', userData.role);
          localStorage.setItem('last_login', new Date().toISOString());
          localStorage.setItem('ats-auth-token', JSON.stringify({
            access_token: data.session.access_token,
            refresh_token: data.session.refresh_token
          }));
          
          // Redirect based on user role
          switch (userData.role) {
            case 'admin':
              router.push('/admin/dashboard');
              break;
            case 'recruiter':
              router.push('/recruiter/dashboard');
              break;
            case 'candidate':
              router.push('/candidate/dashboard');
              break;
            default:
              router.push('/candidate/dashboard');
          }
        } else {
          // No session available, redirect to login
          setError('No active session found. Please log in again.');
          setTimeout(() => router.push('/login?error=no_session'), 2000);
        }
      } catch (unexpectedError) {
        console.error('Unexpected error in auth callback:', unexpectedError);
        setError('An unexpected error occurred during authentication.');
        setTimeout(() => router.push('/login?error=unexpected_error'), 2000);
      }
    };

    // Handle the callback when the page loads
    handleCallback();
  }, [router]);

  return (
    <Box textAlign="center" py={10} px={6}>
      <Center h="50vh" flexDirection="column">
        {error ? (
          <>
            <Heading as="h2" size="xl" mt={6} mb={2} color="red.500">
              Authentication Issue
            </Heading>
            <Text color="gray.600" mb={4}>
              {error}
            </Text>
            <Text fontSize="sm">Redirecting you...</Text>
          </>
        ) : (
          <>
            <Spinner size="xl" mb={4} color="blue.500" />
            <Heading as="h2" size="xl" mt={6} mb={2}>
              Completing Authentication
            </Heading>
            <Text color="gray.500">
              Please wait while we verify your account...
            </Text>
          </>
        )}
      </Center>
    </Box>
  );
} 