import { useState, useEffect } from 'react';
import { Box, Button, Container, Heading, Text, VStack, Code, Divider, Alert, AlertIcon, AlertTitle, AlertDescription, useToast } from '@chakra-ui/react';
import { useAuth } from '../src/contexts/AuthContext';
import { supabase } from '../lib/supabase';

export default function ApiTest() {
  const { user, isAuthenticated } = useAuth();
  const [backendResponse, setBackendResponse] = useState<any>(null);
  const [supabaseResponse, setSupabaseResponse] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const toast = useToast();

  // Test connection to the backend API
  const testBackendConnection = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Simple test to the public endpoint
      const response = await fetch('http://localhost:8000/api/v1/public/hello');
      const data = await response.json();
      
      setBackendResponse(data);
      
      toast({
        title: 'Backend Connection Test',
        description: 'Successfully connected to backend API',
        status: 'success',
        duration: 3000,
        isClosable: true,
      });
    } catch (err) {
      console.error('Backend connection error:', err);
      setError('Failed to connect to backend API. Make sure the backend server is running.');
      
      toast({
        title: 'Connection Error',
        description: 'Failed to connect to backend API',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setLoading(false);
    }
  };

  // Test Supabase authentication
  const testSupabaseAuth = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Get current session
      const { data, error } = await supabase.auth.getSession();
      
      if (error) {
        throw new Error(error.message);
      }
      
      setSupabaseResponse({
        session: data.session ? {
          user: {
            id: data.session.user.id,
            email: data.session.user.email,
            role: data.session.user.app_metadata?.role || 'unknown'
          },
          expires_at: new Date(
            (data.session.expires_at || 0) * 1000
          ).toISOString(),
          token_preview: data.session.access_token.substring(0, 15) + '...'
        } : null
      });
      
      toast({
        title: 'Supabase Auth Test',
        description: data.session ? 'Active session found' : 'No active session',
        status: data.session ? 'success' : 'warning',
        duration: 3000,
        isClosable: true,
      });
    } catch (err: any) {
      console.error('Supabase auth error:', err);
      setError(err.message || 'Failed to check Supabase authentication');
      
      toast({
        title: 'Supabase Error',
        description: err.message || 'Failed to check Supabase authentication',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setLoading(false);
    }
  };

  // Test sending Supabase token to backend
  const testTokenVerification = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Get current session
      const { data, error } = await supabase.auth.getSession();
      
      if (error) {
        throw new Error(error.message);
      }
      
      if (!data.session) {
        throw new Error('No active session. Please log in first.');
      }
      
      // Send token to backend for verification
      const response = await fetch('http://localhost:8000/api/v1/public/verify-supabase-token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${data.session.access_token}`
        },
        body: JSON.stringify({
          token: data.session.access_token
        })
      });
      
      const verificationResult = await response.json();
      
      setBackendResponse(verificationResult);
      
      toast({
        title: 'Token Verification',
        description: verificationResult.authenticated 
          ? 'Token successfully sent to backend' 
          : 'Token verification failed',
        status: verificationResult.authenticated ? 'success' : 'error',
        duration: 3000,
        isClosable: true,
      });
    } catch (err: any) {
      console.error('Token verification error:', err);
      setError(err.message || 'Failed to verify token with backend');
      
      toast({
        title: 'Verification Error',
        description: err.message || 'Failed to verify token with backend',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container maxW="container.md" py={10}>
      <VStack spacing={6} align="stretch">
        <Heading as="h1" size="xl" textAlign="center">
          API Connection Test
        </Heading>
        
        <Box p={5} borderWidth={1} borderRadius="md" bg="gray.50">
          <Heading as="h2" size="md" mb={3}>
            Authentication Status
          </Heading>
          
          <Text>
            Status: <strong>{isAuthenticated ? 'Authenticated' : 'Not Authenticated'}</strong>
          </Text>
          
          {user && (
            <Box mt={3}>
              <Text>User ID: {user.id}</Text>
              <Text>Email: {user.email}</Text>
              <Text>Role: {user.role}</Text>
            </Box>
          )}
        </Box>
        
        <VStack spacing={4}>
          <Button 
            colorScheme="blue" 
            onClick={testBackendConnection} 
            isLoading={loading}
            width="full"
          >
            Test Backend Connection
          </Button>
          
          <Button 
            colorScheme="green" 
            onClick={testSupabaseAuth} 
            isLoading={loading}
            width="full"
          >
            Test Supabase Authentication
          </Button>
          
          <Button 
            colorScheme="purple" 
            onClick={testTokenVerification} 
            isLoading={loading}
            isDisabled={!isAuthenticated}
            width="full"
          >
            Test Token Verification with Backend
          </Button>
        </VStack>
        
        {error && (
          <Alert status="error" borderRadius="md">
            <AlertIcon />
            <AlertTitle>Error:</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        
        {backendResponse && (
          <>
            <Divider my={4} />
            <Box p={4} borderWidth={1} borderRadius="md" bg="blue.50">
              <Heading as="h3" size="sm" mb={2}>
                Backend Response:
              </Heading>
              <Code p={3} borderRadius="md" width="full" display="block" whiteSpace="pre-wrap">
                {JSON.stringify(backendResponse, null, 2)}
              </Code>
            </Box>
          </>
        )}
        
        {supabaseResponse && (
          <>
            <Divider my={4} />
            <Box p={4} borderWidth={1} borderRadius="md" bg="green.50">
              <Heading as="h3" size="sm" mb={2}>
                Supabase Response:
              </Heading>
              <Code p={3} borderRadius="md" width="full" display="block" whiteSpace="pre-wrap">
                {JSON.stringify(supabaseResponse, null, 2)}
              </Code>
            </Box>
          </>
        )}
      </VStack>
    </Container>
  );
} 