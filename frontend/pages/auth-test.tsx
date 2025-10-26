import React, { useState } from 'react';
import {
  Box, 
  Button, 
  VStack, 
  Heading, 
  Text, 
  FormControl, 
  FormLabel, 
  Input, 
  Select,
  Tabs,
  TabList,
  TabPanels,
  Tab,
  TabPanel,
  Alert,
  AlertIcon,
  Code,
  Divider,
  useToast
} from '@chakra-ui/react';
import { useAuth } from '../src/contexts/AuthContext';
import axios from 'axios';
import { UserRole } from '../types/user';

type TestUser = {
  email: string;
  password: string;
  name: string;
  role: UserRole | string;
}

// Test users for different roles
const sampleTestUsers: Record<string, TestUser> = {
  candidate: {
    email: "test.candidate@example.com",
    password: "TestPass123!",
    name: "Test Candidate",
    role: "candidate"
  },
  recruiter: {
    email: "test.recruiter@example.com",
    password: "TestPass123!",
    name: "Test Recruiter",
    role: "recruiter"
  },
  admin: {
    email: "test.admin@example.com",
    password: "TestPass123!",
    name: "Test Admin",
    role: "admin" 
  }
};

export default function AuthTest() {
  const [testResult, setTestResult] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [authConfig, setAuthConfig] = useState({
    baseUrl: 'http://localhost:8000/api/v1'
  });
  
  // Registration form state
  const [registrationData, setRegistrationData] = useState<TestUser>({
    email: "",
    password: "",
    name: "",
    role: "candidate"
  });
  
  // Login form state
  const [loginData, setLoginData] = useState({
    email: "",
    password: ""
  });
  
  const { register, login, user } = useAuth();
  const toast = useToast();

  // Test direct API access
  const testDirectApi = async (role: string = 'candidate') => {
    setIsLoading(true);
    try {
      const userData = sampleTestUsers[role];
      
      setTestResult({
        status: 'loading',
        message: `Testing direct API access for ${role} registration...`,
        data: null
      });
      
      const registerResponse = await axios.post(
        `${authConfig.baseUrl}/auth/register`, 
        userData,
        { headers: { 'Content-Type': 'application/json' } }
      );
      
      setTestResult({
        status: 'success',
        message: `Registration API call successful for ${role}`,
        data: registerResponse.data
      });
      
      toast({
        title: 'API Test Successful',
        description: `Direct API call to register ${role} was successful`,
        status: 'success',
        duration: 5000,
        isClosable: true
      });
      
    } catch (error: any) {
      console.error('API test error:', error);
      
      // Format the error data safely
      let errorData;
      try {
        errorData = error.response?.data ? 
          (typeof error.response.data === 'string' ? error.response.data : error.response.data) :
          { message: error.message };
      } catch (e) {
        errorData = { message: error.message };
      }
      
      setTestResult({
        status: 'error',
        message: `Error testing API: ${error.message}`,
        data: {
          status: error.response?.status,
          data: errorData
        }
      });
      
      toast({
        title: 'API Test Failed',
        description: error.message,
        status: 'error',
        duration: 5000,
        isClosable: true
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  // Test direct login API
  const testDirectLoginApi = async (role: string = 'candidate') => {
    setIsLoading(true);
    try {
      const userData = sampleTestUsers[role];
      
      setTestResult({
        status: 'loading',
        message: `Testing direct API access for ${role} login...`,
        data: null
      });
      
      const loginResponse = await axios.post(
        `${authConfig.baseUrl}/auth/login`, 
        {
          username: userData.email,  // Backend expects username, but we use email
          password: userData.password
        },
        { headers: { 'Content-Type': 'application/json' } }
      );
      
      setTestResult({
        status: 'success',
        message: `Login API call successful for ${role}`,
        data: loginResponse.data
      });
      
      toast({
        title: 'API Test Successful',
        description: `Direct API call to login ${role} was successful`,
        status: 'success',
        duration: 5000,
        isClosable: true
      });
      
    } catch (error: any) {
      console.error('API test error:', error);
      
      // Format the error data safely
      let errorData;
      try {
        errorData = error.response?.data ? 
          (typeof error.response.data === 'string' ? error.response.data : error.response.data) :
          { message: error.message };
      } catch (e) {
        errorData = { message: error.message };
      }
      
      setTestResult({
        status: 'error',
        message: `Error testing login API: ${error.message}`,
        data: {
          status: error.response?.status,
          data: errorData
        }
      });
      
      toast({
        title: 'API Test Failed',
        description: error.message,
        status: 'error',
        duration: 5000,
        isClosable: true
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  // Test hook-based registration
  const testHookRegistration = async (role: string = 'candidate') => {
    setIsLoading(true);
    try {
      const userData = sampleTestUsers[role];
      
      setTestResult({
        status: 'loading',
        message: `Testing hook-based registration for ${role}...`,
        data: null
      });
      
      // Generate unique email to avoid conflicts
      const uniqueEmail = `${role}.${Date.now()}@example.com`;
      const testUser = {
        ...userData,
        email: uniqueEmail
      };
      
      // Call the register function from hooks/useAuth
      await register({
        ...testUser,
        role: role as UserRole
      });
      
      setTestResult({
        status: 'success',
        message: `Registration via hook successful for ${role}`,
        data: {
          userRegistered: testUser,
          currentUser: user
        }
      });
      
      toast({
        title: 'Registration Successful',
        description: `Successfully registered ${role} account using hook`,
        status: 'success',
        duration: 5000,
        isClosable: true
      });
      
    } catch (error: any) {
      console.error('Hook registration error:', error);
      
      // Format the error data safely
      let errorData;
      try {
        errorData = error.response?.data ? 
          (typeof error.response.data === 'string' ? error.response.data : error.response.data) :
          { message: error.message };
      } catch (e) {
        errorData = { message: error.message };
      }
      
      setTestResult({
        status: 'error',
        message: `Error during hook registration: ${error.message}`,
        data: errorData
      });
      
      toast({
        title: 'Registration Failed',
        description: error.message,
        status: 'error',
        duration: 5000,
        isClosable: true
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  // Handle form registration
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      setTestResult({
        status: 'loading',
        message: 'Submitting registration form...',
        data: null
      });
      
      // Call the register function from the hook
      await register({
        ...registrationData,
        role: registrationData.role as UserRole
      });
      
      setTestResult({
        status: 'success',
        message: 'Registration form submission successful',
        data: {
          submittedData: {
            username: registrationData.email,
            password: registrationData.password
          },
          currentUser: user
        }
      });
      
      toast({
        title: 'Registration Successful',
        description: `User ${registrationData.email} registered successfully`,
        status: 'success',
        duration: 5000,
        isClosable: true
      });
      
    } catch (error: any) {
      console.error('Registration error:', error);
      
      // Format the error data safely
      let errorData;
      try {
        errorData = error.response?.data ? 
          (typeof error.response.data === 'string' ? error.response.data : error.response.data) :
          { message: error.message };
      } catch (e) {
        errorData = { message: error.message };
      }
      
      setTestResult({
        status: 'error',
        message: `Registration error: ${error.message}`,
        data: errorData
      });
      
      toast({
        title: 'Registration Failed',
        description: error.message,
        status: 'error',
        duration: 5000,
        isClosable: true
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  // Handle form login
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      setTestResult({
        status: 'loading',
        message: 'Submitting login form...',
        data: null
      });
      
      // Call the login function from the hook
      await login({
        username: loginData.email, // Backend API expects 'username', not 'email'
        password: loginData.password
      });
      
      setTestResult({
        status: 'success',
        message: 'Login form submission successful',
        data: {
          submittedData: {
            username: loginData.email, // Show the correct field name in results
            password: loginData.password
          },
          currentUser: user
        }
      });
      
      toast({
        title: 'Login Successful',
        description: `User ${loginData.email} logged in successfully`,
        status: 'success',
        duration: 5000,
        isClosable: true
      });
      
    } catch (error: any) {
      console.error('Login error:', error);
      
      // Format the error data safely
      let errorData;
      try {
        errorData = error.response?.data ? 
          (typeof error.response.data === 'string' ? error.response.data : error.response.data) :
          { message: error.message };
      } catch (e) {
        errorData = { message: error.message };
      }
      
      setTestResult({
        status: 'error',
        message: `Login error: ${error.message}`,
        data: errorData
      });
      
      toast({
        title: 'Login Failed',
        description: error.message,
        status: 'error',
        duration: 5000,
        isClosable: true
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  // Load test user data into form
  const loadTestUser = (role: string) => {
    const userData = sampleTestUsers[role];
    setRegistrationData({
      ...userData,
      email: `${role}.${Date.now()}@example.com` // Ensure unique email
    });
    
    setLoginData({
      email: userData.email,
      password: userData.password
    });
    
    toast({
      title: 'Test User Loaded',
      description: `Loaded test data for ${role} role`,
      status: 'info',
      duration: 3000,
      isClosable: true
    });
  };
  
  return (
    <Box p={8} maxW="800px" mx="auto">
      <Heading mb={4}>Authentication Testing Page</Heading>
      <Text mb={6}>Use this page to test registration and login functionality for different user roles</Text>
      
      <Tabs variant="enclosed" mb={6}>
        <TabList>
          <Tab>Registration</Tab>
          <Tab>Login</Tab>
          <Tab>API Tests</Tab>
        </TabList>
        
        <TabPanels>
          <TabPanel>
            <Heading size="md" mb={4}>Registration Form Test</Heading>
            
            <Box mb={4}>
              <Text fontSize="sm" mb={2}>Load test user data:</Text>
              <Button size="sm" onClick={() => loadTestUser('candidate')} mr={2}>
                Candidate
              </Button>
              <Button size="sm" onClick={() => loadTestUser('recruiter')} mr={2}>
                Recruiter
              </Button>
              <Button size="sm" onClick={() => loadTestUser('admin')}>
                Admin
              </Button>
            </Box>
            
            <form onSubmit={handleRegister}>
              <VStack align="stretch" spacing={4}>
                <FormControl isRequired>
                  <FormLabel>Email</FormLabel>
                  <Input 
                    type="email" 
                    value={registrationData.email}
                    onChange={(e) => setRegistrationData({...registrationData, email: e.target.value})}
                  />
                </FormControl>
                
                <FormControl isRequired>
                  <FormLabel>Password</FormLabel>
                  <Input 
                    type="password" 
                    value={registrationData.password}
                    onChange={(e) => setRegistrationData({...registrationData, password: e.target.value})}
                  />
                </FormControl>
                
                <FormControl isRequired>
                  <FormLabel>Name</FormLabel>
                  <Input 
                    value={registrationData.name}
                    onChange={(e) => setRegistrationData({...registrationData, name: e.target.value})}
                  />
                </FormControl>
                
                <FormControl isRequired>
                  <FormLabel>Role</FormLabel>
                  <Select 
                    value={registrationData.role}
                    onChange={(e) => setRegistrationData({...registrationData, role: e.target.value})}
                  >
                    <option value="candidate">Candidate</option>
                    <option value="recruiter">Recruiter</option>
                    <option value="admin">Admin</option>
                  </Select>
                </FormControl>
                
                <Button 
                  type="submit" 
                  colorScheme="blue" 
                  isLoading={isLoading}
                >
                  Register
                </Button>
              </VStack>
            </form>
          </TabPanel>
          
          <TabPanel>
            <Heading size="md" mb={4}>Login Form Test</Heading>
            
            <Box mb={4}>
              <Text fontSize="sm" mb={2}>Load test user data:</Text>
              <Button size="sm" onClick={() => loadTestUser('candidate')} mr={2}>
                Candidate
              </Button>
              <Button size="sm" onClick={() => loadTestUser('recruiter')} mr={2}>
                Recruiter
              </Button>
              <Button size="sm" onClick={() => loadTestUser('admin')}>
                Admin
              </Button>
            </Box>
            
            <form onSubmit={handleLogin}>
              <VStack align="stretch" spacing={4}>
                <FormControl isRequired>
                  <FormLabel>Email</FormLabel>
                  <Input 
                    type="email" 
                    value={loginData.email}
                    onChange={(e) => setLoginData({...loginData, email: e.target.value})}
                  />
                </FormControl>
                
                <FormControl isRequired>
                  <FormLabel>Password</FormLabel>
                  <Input 
                    type="password" 
                    value={loginData.password}
                    onChange={(e) => setLoginData({...loginData, password: e.target.value})}
                  />
                </FormControl>
                
                <Button 
                  type="submit" 
                  colorScheme="blue" 
                  isLoading={isLoading}
                >
                  Login
                </Button>
              </VStack>
            </form>
          </TabPanel>
          
          <TabPanel>
            <Heading size="md" mb={4}>Direct API Tests</Heading>
            <Text mb={4}>Test direct API calls to the backend authentication endpoints</Text>
            
            <FormControl mb={4}>
              <FormLabel>API Base URL</FormLabel>
              <Input 
                value={authConfig.baseUrl}
                onChange={(e) => setAuthConfig({...authConfig, baseUrl: e.target.value})}
                mb={2}
              />
              <Text fontSize="xs" color="gray.500">
                This should point to your backend API with the correct version path
              </Text>
            </FormControl>
            
            <VStack align="start" spacing={4} mb={6}>
              <Heading size="sm">Registration API Tests</Heading>
              <Button 
                onClick={() => testDirectApi('candidate')} 
                isLoading={isLoading}
                size="sm"
                mr={2}
              >
                Test Candidate Registration
              </Button>
              <Button 
                onClick={() => testDirectApi('recruiter')} 
                isLoading={isLoading}
                size="sm"
                mr={2}
              >
                Test Recruiter Registration
              </Button>
              <Button 
                onClick={() => testDirectApi('admin')} 
                isLoading={isLoading}
                size="sm"
              >
                Test Admin Registration
              </Button>
            </VStack>
            
            <Divider my={4} />
            
            <VStack align="start" spacing={4} mb={6}>
              <Heading size="sm">Login API Tests</Heading>
              <Button 
                onClick={() => testDirectLoginApi('candidate')} 
                isLoading={isLoading}
                size="sm"
                mr={2}
              >
                Test Candidate Login
              </Button>
              <Button 
                onClick={() => testDirectLoginApi('recruiter')} 
                isLoading={isLoading}
                size="sm"
                mr={2}
              >
                Test Recruiter Login
              </Button>
              <Button 
                onClick={() => testDirectLoginApi('admin')} 
                isLoading={isLoading}
                size="sm"
              >
                Test Admin Login
              </Button>
            </VStack>
            
            <Divider my={4} />
            
            <VStack align="start" spacing={4}>
              <Heading size="sm">Hook-based Registration Tests</Heading>
              <Button 
                onClick={() => testHookRegistration('candidate')} 
                isLoading={isLoading}
                size="sm"
                mr={2}
              >
                Test Candidate Hook
              </Button>
              <Button 
                onClick={() => testHookRegistration('recruiter')} 
                isLoading={isLoading}
                size="sm"
                mr={2}
              >
                Test Recruiter Hook
              </Button>
              <Button 
                onClick={() => testHookRegistration('admin')} 
                isLoading={isLoading}
                size="sm"
              >
                Test Admin Hook
              </Button>
            </VStack>
          </TabPanel>
        </TabPanels>
      </Tabs>
      
      {testResult && (
        <Box mt={6} p={4} borderWidth={1} borderRadius="md">
          <Heading size="sm" mb={2}>Test Result</Heading>
          
          <Alert 
            status={
              testResult.status === 'success' ? 'success' : 
              testResult.status === 'loading' ? 'info' : 'error'
            }
            mb={4}
          >
            <AlertIcon />
            {testResult.message}
          </Alert>
          
          {testResult.data && (
            <Box mt={2}>
              <Text fontSize="sm" fontWeight="medium" mb={1}>Response Data:</Text>
              <Code p={2} borderRadius="md" fontSize="xs" w="100%" overflowX="auto" display="block">
                {typeof testResult.data === 'string' 
                  ? testResult.data 
                  : JSON.stringify(testResult.data, (key, value) => {
                      // Handle case where value is an object with validation error format
                      if (value && typeof value === 'object' && ('loc' in value || 'msg' in value || 'type' in value)) {
                        return JSON.stringify(value);
                      }
                      return value;
                    }, 2)}
              </Code>
            </Box>
          )}
        </Box>
      )}
      
      {user && (
        <Box mt={6} p={4} borderWidth={1} borderRadius="md" bg="green.50">
          <Heading size="sm" mb={2}>Currently Logged In User</Heading>
          <Code p={2} borderRadius="md" fontSize="xs" w="100%" overflowX="auto" display="block">
            {JSON.stringify(user, null, 2)}
          </Code>
        </Box>
      )}
    </Box>
  );
} 