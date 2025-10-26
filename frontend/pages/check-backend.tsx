import React, { useState, useEffect } from 'react';
import {
  Box,
  Button,
  Heading,
  Text,
  VStack,
  HStack,
  Badge,
  Code,
  Alert,
  AlertIcon,
  AlertTitle,
  AlertDescription,
  List,
  ListItem,
  ListIcon,
  Spinner,
  Divider
} from '@chakra-ui/react';
import { FiCheckCircle, FiXCircle, FiAlertTriangle } from 'react-icons/fi';
import axios from 'axios';

type EndpointStatus = {
  url: string;
  status: 'loading' | 'success' | 'error';
  statusCode?: number;
  message?: string;
  data?: any;
};

export default function CheckBackend() {
  const [endpointStatuses, setEndpointStatuses] = useState<EndpointStatus[]>([]);
  const [isChecking, setIsChecking] = useState(false);
  const [serverStatus, setServerStatus] = useState<'checking' | 'online' | 'offline'>('checking');

  const endpoints = [
    { url: 'http://localhost:8000/health', name: 'Health Check' },
    { url: 'http://localhost:8000/test', name: 'Test Endpoint' },
    { url: 'http://localhost:8000/api/v1/health', name: 'API Health' },
    { url: 'http://localhost:8000/api/v1/auth/login', method: 'OPTIONS', name: 'Auth Login (OPTIONS)' },
    { url: 'http://localhost:8000/api/v1/auth/register', method: 'OPTIONS', name: 'Auth Register (OPTIONS)' }
  ];

  useEffect(() => {
    checkServerStatus();
  }, []);

  const checkServerStatus = async () => {
    setServerStatus('checking');
    try {
      await axios.get('http://localhost:8000/health', { timeout: 2000 });
      setServerStatus('online');
    } catch (error) {
      setServerStatus('offline');
    }
  };

  const checkAllEndpoints = async () => {
    setIsChecking(true);
    
    // Initialize all endpoints as loading
    const initialStatuses: EndpointStatus[] = endpoints.map(endpoint => ({
      url: endpoint.url,
      status: 'loading'
    }));
    
    setEndpointStatuses(initialStatuses);
    
    // Check each endpoint
    for (let i = 0; i < endpoints.length; i++) {
      const endpoint = endpoints[i];
      try {
        const method = endpoint.method || 'get';
        const response = await axios({
          method,
          url: endpoint.url,
          timeout: 5000
        });
        
        setEndpointStatuses(prev => {
          const newStatuses = [...prev];
          newStatuses[i] = {
            url: endpoint.url,
            status: 'success',
            statusCode: response.status,
            data: response.data
          };
          return newStatuses;
        });
      } catch (error: any) {
        setEndpointStatuses(prev => {
          const newStatuses = [...prev];
          newStatuses[i] = {
            url: endpoint.url,
            status: 'error',
            statusCode: error.response?.status,
            message: error.message
          };
          return newStatuses;
        });
      }
    }
    
    setIsChecking(false);
  };

  return (
    <Box p={8} maxW="1000px" mx="auto">
      <Heading mb={8}>Backend Server Connectivity Check</Heading>
      
      <Alert 
        status={
          serverStatus === 'online' ? 'success' : 
          serverStatus === 'offline' ? 'error' : 'info'
        }
        mb={6}
      >
        <AlertIcon />
        <AlertTitle mr={2}>
          Backend Server is {
            serverStatus === 'online' ? 'Online' : 
            serverStatus === 'offline' ? 'Offline' : 'Being Checked...'
          }
        </AlertTitle>
        <AlertDescription>
          {serverStatus === 'online' 
            ? 'The server is accessible at http://localhost:8000' 
            : serverStatus === 'offline' 
              ? 'The server is not responding. Make sure it is running using start_backend.bat' 
              : 'Checking server status...'}
        </AlertDescription>
        {serverStatus === 'checking' && <Spinner ml={2} size="sm" />}
      </Alert>
      
      <HStack spacing={4} mb={8}>
        <Button 
          colorScheme="blue" 
          onClick={checkServerStatus} 
          isLoading={serverStatus === 'checking'}
        >
          Recheck Server Status
        </Button>
        
        <Button 
          colorScheme="teal" 
          onClick={checkAllEndpoints} 
          isLoading={isChecking}
          isDisabled={serverStatus === 'offline'}
        >
          Check All Endpoints
        </Button>
      </HStack>
      
      <Divider mb={6} />
      
      <Heading size="md" mb={4}>Endpoint Statuses:</Heading>
      
      <List spacing={3}>
        {endpoints.map((endpoint, index) => {
          const status = endpointStatuses[index];
          const isChecked = status && status.status !== 'loading';
          const isSuccess = status?.status === 'success';
          
          return (
            <ListItem 
              key={endpoint.url} 
              p={4} 
              borderWidth={1} 
              borderRadius="md"
              borderColor={
                !isChecked ? 'gray.200' :
                isSuccess ? 'green.200' : 'red.200'
              }
            >
              <HStack justify="space-between" mb={2}>
                <Text fontWeight="bold">{endpoint.name}</Text>
                <Badge 
                  colorScheme={
                    !isChecked ? 'gray' :
                    isSuccess ? 'green' : 'red'
                  }
                >
                  {!isChecked 
                    ? 'Not Checked' 
                    : isSuccess 
                      ? `Success (${status.statusCode})` 
                      : `Failed (${status.statusCode || 'N/A'})`
                  }
                </Badge>
              </HStack>
              
              <Text fontSize="sm" color="gray.600" mb={2}>
                {endpoint.url} [{endpoint.method || 'GET'}]
              </Text>
              
              {status?.status === 'loading' && <Spinner size="sm" />}
              
              {status?.message && (
                <Text color="red.500" fontSize="sm" mt={2}>
                  Error: {status.message}
                </Text>
              )}
              
              {isSuccess && status.data && (
                <Box mt={2}>
                  <Text fontSize="sm" fontWeight="medium" mb={1}>Response:</Text>
                  <Code p={2} borderRadius="md" fontSize="xs" overflowX="auto">
                    {JSON.stringify(status.data, null, 2)}
                  </Code>
                </Box>
              )}
            </ListItem>
          );
        })}
      </List>
      
      {serverStatus === 'offline' && (
        <Alert status="warning" mt={8}>
          <AlertIcon as={FiAlertTriangle} />
          <VStack align="start">
            <AlertTitle>Troubleshooting Steps</AlertTitle>
            <AlertDescription>
              <List spacing={2}>
                <ListItem>
                  <ListIcon as={FiCheckCircle} color="green.500" />
                  Make sure the backend server is running using <Code>start_backend.bat</Code>
                </ListItem>
                <ListItem>
                  <ListIcon as={FiCheckCircle} color="green.500" />
                  Check that the server is running on port 8000
                </ListItem>
                <ListItem>
                  <ListIcon as={FiCheckCircle} color="green.500" />
                  Verify there are no firewall or network issues blocking requests
                </ListItem>
                <ListItem>
                  <ListIcon as={FiCheckCircle} color="green.500" />
                  Check the backend server logs for any errors
                </ListItem>
              </List>
            </AlertDescription>
          </VStack>
        </Alert>
      )}
    </Box>
  );
} 