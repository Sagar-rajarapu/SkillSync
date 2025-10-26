import React, { useState, useEffect } from 'react';
import {
  Box,
  Button,
  Container,
  Heading,
  Text,
  VStack,
  HStack,
  Alert,
  AlertIcon,
  Badge,
  Code,
  Divider,
  Input,
  FormControl,
  FormLabel,
  useToast
} from '@chakra-ui/react';
import axios from 'axios';

export default function ApiConnect() {
  const [baseUrl, setBaseUrl] = useState('http://localhost:8000');
  const [apiStatus, setApiStatus] = useState<Record<string, any>>({});
  const [isLoading, setIsLoading] = useState(false);
  const toast = useToast();

  useEffect(() => {
    checkHealth();
  }, []);

  const checkHealth = async () => {
    setIsLoading(true);
    setApiStatus({...apiStatus, health: { status: 'loading' }});
    
    try {
      const startTime = Date.now();
      const response = await axios.get(`${baseUrl}/health`, { timeout: 3000 });
      const endTime = Date.now();
      
      setApiStatus({
        ...apiStatus,
        health: {
          status: 'success',
          data: response.data,
          time: `${endTime - startTime}ms`
        }
      });
      
      toast({
        title: 'API Connected',
        description: `Successfully connected to the API in ${endTime - startTime}ms`,
        status: 'success',
        duration: 3000,
        isClosable: true,
      });
    } catch (error: any) {
      setApiStatus({
        ...apiStatus,
        health: {
          status: 'error',
          error: error.message
        }
      });
      
      toast({
        title: 'API Connection Failed',
        description: error.message,
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const checkEndpoint = async (endpoint: string, name: string) => {
    setApiStatus({...apiStatus, [name]: { status: 'loading' }});
    
    try {
      const startTime = Date.now();
      const response = await axios.get(`${baseUrl}${endpoint}`, { timeout: 3000 });
      const endTime = Date.now();
      
      setApiStatus({
        ...apiStatus,
        [name]: {
          status: 'success',
          data: response.data,
          time: `${endTime - startTime}ms`
        }
      });
    } catch (error: any) {
      setApiStatus({
        ...apiStatus,
        [name]: {
          status: 'error',
          error: error.message
        }
      });
    }
  };

  return (
    <Container maxW="container.lg" py={8}>
      <Heading mb={4}>API Connection Test</Heading>
      <Text mb={6}>Use this page to test connectivity to the backend API</Text>
      
      <FormControl mb={4}>
        <FormLabel>API Base URL</FormLabel>
        <HStack>
          <Input 
            value={baseUrl} 
            onChange={(e) => setBaseUrl(e.target.value)}
            placeholder="Enter API base URL"
          />
          <Button 
            colorScheme="blue" 
            onClick={checkHealth}
            isLoading={isLoading}
          >
            Test Connection
          </Button>
        </HStack>
      </FormControl>
      
      <VStack align="stretch" spacing={4} mt={6}>
        <Box p={4} borderWidth={1} borderRadius="md">
          <Heading size="md" mb={2}>Health Endpoint</Heading>
          <Button 
            size="sm" 
            onClick={() => checkHealth()}
            colorScheme="teal"
            mb={2}
          >
            Check /health
          </Button>
          
          {apiStatus.health && (
            <Box mt={2}>
              <Badge 
                colorScheme={
                  apiStatus.health.status === 'success' ? 'green' : 
                  apiStatus.health.status === 'loading' ? 'blue' : 'red'
                }
              >
                {apiStatus.health.status}
              </Badge>
              
              {apiStatus.health.time && (
                <Badge ml={2} colorScheme="purple">
                  {apiStatus.health.time}
                </Badge>
              )}
              
              {apiStatus.health.status === 'success' && (
                <Code p={2} mt={2} display="block" whiteSpace="pre" overflowX="auto">
                  {JSON.stringify(apiStatus.health.data, null, 2)}
                </Code>
              )}
              
              {apiStatus.health.status === 'error' && (
                <Alert status="error" mt={2}>
                  <AlertIcon />
                  {apiStatus.health.error}
                </Alert>
              )}
            </Box>
          )}
        </Box>
        
        <Divider />
        
        <Box p={4} borderWidth={1} borderRadius="md">
          <Heading size="md" mb={2}>API Endpoints</Heading>
          <HStack spacing={4} mb={4}>
            <Button 
              size="sm" 
              onClick={() => checkEndpoint('/test', 'test')}
              colorScheme="blue"
            >
              Test /test
            </Button>
            <Button 
              size="sm" 
              onClick={() => checkEndpoint('/api/v1/diagnostics', 'diagnostics')}
              colorScheme="blue"
            >
              Test /api/v1/diagnostics
            </Button>
            <Button 
              size="sm" 
              onClick={() => checkEndpoint('/docs', 'docs')}
              colorScheme="blue"
            >
              Check /docs
            </Button>
          </HStack>
          
          {Object.entries(apiStatus)
            .filter(([key]) => key !== 'health')
            .map(([key, value]: [string, any]) => (
              <Box key={key} mt={4} p={3} borderWidth={1} borderRadius="md">
                <Heading size="sm">{key}</Heading>
                <Badge 
                  colorScheme={
                    value.status === 'success' ? 'green' : 
                    value.status === 'loading' ? 'blue' : 'red'
                  }
                >
                  {value.status}
                </Badge>
                
                {value.time && (
                  <Badge ml={2} colorScheme="purple">
                    {value.time}
                  </Badge>
                )}
                
                {value.status === 'success' && (
                  <Code p={2} mt={2} display="block" whiteSpace="pre" overflowX="auto">
                    {typeof value.data === 'string' 
                      ? value.data 
                      : JSON.stringify(value.data, null, 2)}
                  </Code>
                )}
                
                {value.status === 'error' && (
                  <Alert status="error" mt={2}>
                    <AlertIcon />
                    {value.error}
                  </Alert>
                )}
              </Box>
            ))}
        </Box>
      </VStack>
    </Container>
  );
} 