import React, { useState, useEffect } from 'react';
import {
  Box,
  Button,
  Container,
  FormControl,
  FormLabel,
  Heading,
  Input,
  Text,
  VStack,
  HStack,
  Checkbox,
  Divider,
  useToast,
  InputGroup,
  InputRightElement,
  IconButton,
  FormErrorMessage,
  useBoolean,
  Link,
  Center,
  SimpleGrid,
} from '@chakra-ui/react';
import { FiEye, FiEyeOff, FiUser, FiLock } from 'react-icons/fi';
import NextLink from 'next/link';
import { useRouter } from 'next/router';
import { useAuth, getDashboardPathForRole } from '../lib/auth';
import config from '../env-local';

// Define a type that includes the redirectSkipped property
interface LoginResult {
  success: boolean;
  user?: any;
  redirectSkipped?: boolean;
}

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useBoolean(false);
  const [error, setError] = useState<string | null>(null);
  const [rememberMe, setRememberMe] = useState(false);
  const { login, isAuthenticated } = useAuth();
  const router = useRouter();
  const toast = useToast();

  // Handle redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      const returnUrl = router.query.returnUrl as string;
      
      // Get the user role and redirect to appropriate dashboard
      const userRole = localStorage.getItem('skillsync_user_role') || 'candidate';
      const targetPath = returnUrl || getDashboardPathForRole(userRole);
      console.log('Login page: Already authenticated, redirecting to:', targetPath);
      window.location.href = targetPath;
    }
  }, [isAuthenticated, router]);

  const validateForm = (): boolean => {
    if (!email.trim()) {
      setError('Email is required');
      return false;
    }
    if (!/\S+@\S+\.\S+/.test(email)) {
      setError('Invalid email format');
      return false;
    }
    if (!password) {
      setError('Password is required');
      return false;
    }
    return true;
  };

  // Check for existing session on component mount
  useEffect(() => {
    const checkRememberMe = async () => {
      try {
        // Check if "remember me" was previously selected
        const remembered = localStorage.getItem('rememberMe') === 'true';
        setRememberMe(remembered);
        
        // Attempt to auto-fill email from localStorage if remembered
        if (remembered) {
          const savedEmail = localStorage.getItem('lastLoginEmail');
          if (savedEmail) {
            setEmail(savedEmail);
          }
        }
      } catch (error) {
        console.error('Error checking remembered login:', error);
      }
    };
    
    checkRememberMe();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }
    
    if (isSubmitting) {
      return;
    }
    
    setError(null);
    setIsSubmitting.on();

    try {
      console.log('Login page: Starting login process');
      const credentials = { 
        username: email,
        password,
        rememberMe 
      };
      
      // Store email if remember me is checked
      if (rememberMe) {
        localStorage.setItem('lastLoginEmail', email);
        localStorage.setItem('rememberMe', 'true');
      } else {
        localStorage.removeItem('lastLoginEmail');
        localStorage.removeItem('rememberMe');
      }
      
      // Show immediate loading feedback
      toast({
        title: 'Signing in...',
        description: 'This might take a few seconds, please wait...',
        status: 'loading',
        duration: 3000,
        isClosable: true,
      });
      
      console.log('Login page: Calling login function');
      
      // Call login function
      const result = await login(credentials) as LoginResult;
      
      console.log('Login page: Login result:', result);
      
      // If we get here, the login was successful
      toast({
        title: 'Login successful',
        description: `Welcome back, ${result?.user?.name || email}`,
        status: 'success',
        duration: 2000,
        isClosable: true,
      });
      
      // Store remember me preference
      if (rememberMe) {
        localStorage.setItem('rememberMe', 'true');
      } else {
        localStorage.removeItem('rememberMe');
      }
      
      // Get the user role and redirect to appropriate dashboard
      const userRole = result?.user?.role || localStorage.getItem('skillsync_user_role') || 'candidate';
      const targetPath = getDashboardPathForRole(userRole);
      console.log('Login page: Redirecting to:', targetPath);
      
      // Navigate directly to dashboard
      window.location.href = targetPath;
      
    } catch (error: any) {
      console.error('Login error:', error);
      setPassword(''); // Clear password on error
      
      let errorMessage = 'Authentication failed';
      
      if (error.response?.data?.detail) {
        errorMessage = error.response.data.detail;
      } else if (error.message === 'Network Error') {
        errorMessage = 'Unable to connect to server. Please check your internet connection.';
      } else if (error.message === 'Email not confirmed') {
        errorMessage = 'Please verify your email address before logging in.';
      } else if (error.message === 'Invalid login credentials') {
        errorMessage = 'Invalid email or password. Please try again.';
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      setError(errorMessage);
      toast({
        title: 'Login failed',
        description: errorMessage,
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setIsSubmitting.off();
    }
  };
  
  const handleDemoLogin = async (role: 'admin' | 'recruiter' | 'candidate') => {
    setIsSubmitting.on();
    setError(null);
    
    try {
      const demoUser = config.demoUsers[role];
      if (!demoUser) {
        throw new Error('Demo credentials not available');
      }
      
      toast({
        title: 'Signing in as demo user',
        description: `Logging in as ${role}...`,
        status: 'loading',
        duration: 2000,
        isClosable: true,
      });
      
      // Make sure demoUser has the correct structure for LoginCredentials
      const loginCredentials = {
        username: demoUser.email,
        password: demoUser.password
      };
      
      // Store the role in localStorage before login to ensure it's available
      localStorage.setItem('skillsync_user_role', role);
      
      const result = await login(loginCredentials) as LoginResult;
      
      toast({
        title: 'Demo login successful',
        description: `Welcome to the ${role} dashboard!`,
        status: 'success',
        duration: 2000,
        isClosable: true,
      });
      
      // Navigate based on role using direct navigation
      const targetPath = getDashboardPathForRole(role);
      console.log('Demo login: Navigating to:', targetPath);
      window.location.href = targetPath;
    } catch (error: any) {
      console.error('Demo login error:', error);
      
      let errorMessage = 'Demo login failed';
      if (error.message) {
        errorMessage = error.message;
      }
      
      setError(errorMessage);
      toast({
        title: 'Demo login failed',
        description: errorMessage,
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setIsSubmitting.off();
    }
  };

  return (
    <Container maxW="container.sm" py={10}>
      <Box
        p={8}
        borderWidth={1}
        borderRadius="lg"
        boxShadow="lg"
        bg="white"
      >
        <VStack spacing={6} align="stretch">
          <Heading textAlign="center">Sign In</Heading>
          
          <form onSubmit={handleSubmit}>
            <VStack spacing={4}>
              <FormControl isRequired isInvalid={!!error}>
                <FormLabel>Email</FormLabel>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setError(null);
                  }}
                  placeholder="Enter your email"
                  autoComplete="email"
                  isDisabled={isSubmitting}
                />
              </FormControl>

              <FormControl isRequired isInvalid={!!error}>
                <FormLabel>Password</FormLabel>
                <InputGroup>
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setError(null);
                    }}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    isDisabled={isSubmitting}
                  />
                  <InputRightElement>
                    <IconButton
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      icon={showPassword ? <FiEyeOff /> : <FiEye />}
                      onClick={() => setShowPassword(!showPassword)}
                      variant="ghost"
                      size="sm"
                      isDisabled={isSubmitting}
                    />
                  </InputRightElement>
                </InputGroup>
                {error && <FormErrorMessage>{error}</FormErrorMessage>}
              </FormControl>

              <FormControl>
                <Checkbox
                  isChecked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  isDisabled={isSubmitting}
                >
                  Remember me
                </Checkbox>
              </FormControl>

              <Button
                type="submit"
                colorScheme="blue"
                width="full"
                isLoading={isSubmitting}
                loadingText="Signing in..."
              >
                Sign In
              </Button>
            </VStack>
          </form>

          <Divider my={4} />
          
          <Text textAlign="center" fontWeight="medium" mb={2}>
            Quick Demo Access
          </Text>
          
          <VStack spacing={2}>
            <Button 
              variant="outline" 
              colorScheme="green" 
              width="full"
              onClick={() => handleDemoLogin('admin')}
              isDisabled={isSubmitting}
            >
              Login as Admin
            </Button>
            
            <Button 
              variant="outline" 
              colorScheme="purple" 
              width="full"
              onClick={() => handleDemoLogin('recruiter')}
              isDisabled={isSubmitting}
            >
              Login as Recruiter
            </Button>
            
            <Button 
              variant="outline" 
              colorScheme="blue" 
              width="full"
              onClick={() => handleDemoLogin('candidate')}
              isDisabled={isSubmitting}
            >
              Login as Job Seeker
            </Button>
          </VStack>

          <Divider />

          <Text textAlign="center">
            Don't have an account?{' '}
            <Link as={NextLink} href="/register" color="blue.500">
              Sign up
            </Link>
          </Text>

          <Link
            as={NextLink}
            href="/forgot-password"
            color="blue.500"
            textAlign="center"
          >
            Forgot your password?
          </Link>
        </VStack>
      </Box>
    </Container>
  );
}