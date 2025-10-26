import React from 'react';
import {
  Box,
  Heading,
  Text,
  List,
  ListItem,
  ListIcon,
  OrderedList,
  UnorderedList,
  Code,
  Alert,
  AlertIcon,
  Divider,
  Button,
  Link,
  Accordion,
  AccordionItem,
  AccordionButton,
  AccordionPanel,
  AccordionIcon
} from '@chakra-ui/react';
import NextLink from 'next/link';
import { FiCheckCircle, FiAlertTriangle, FiInfo } from 'react-icons/fi';

export default function AuthTroubleshooting() {
  return (
    <Box p={8} maxW="800px" mx="auto">
      <Heading mb={4}>Authentication Troubleshooting Guide</Heading>
      <Text mb={6}>
        This guide will help you troubleshoot common issues with the authentication system
        in the ATS (Applicant Tracking System).
      </Text>
      
      <Alert status="info" mb={6}>
        <AlertIcon />
        <Box>
          <Text fontWeight="bold">Before troubleshooting</Text>
          <Text>
            Make sure the backend server is running at <Code>http://localhost:8000</Code> and the frontend 
            server is running at <Code>http://localhost:3000</Code>.
          </Text>
        </Box>
      </Alert>
      
      <Divider mb={6} />
      
      <Heading size="md" mb={4}>Common Issues and Solutions</Heading>
      
      <Accordion allowMultiple mb={8}>
        <AccordionItem>
          <AccordionButton>
            <Box flex="1" textAlign="left" fontWeight="bold">
              Unable to Connect to Server / 404 Not Found Errors
            </Box>
            <AccordionIcon />
          </AccordionButton>
          <AccordionPanel pb={4}>
            <Alert status="error" mb={4}>
              <AlertIcon />
              <Text>
                Errors like "Failed to load resource: the server responded with a status of 404 (Not Found)"
                for endpoints like <Code>/auth/register</Code> or <Code>/auth/me</Code>
              </Text>
            </Alert>
            
            <Text fontWeight="bold" mb={2}>Possible Causes:</Text>
            <UnorderedList mb={4} spacing={2}>
              <ListItem>Backend server is not running</ListItem>
              <ListItem>Backend server is running on a different port</ListItem>
              <ListItem>API URL is incorrectly configured in the frontend</ListItem>
              <ListItem>API routes are missing the correct prefix</ListItem>
            </UnorderedList>
            
            <Text fontWeight="bold" mb={2}>Solutions:</Text>
            <OrderedList spacing={2}>
              <ListItem>
                Start the backend server using <Code>start_backend.bat</Code> or:
                <Code display="block" p={2} my={2}>
                  cd app
                  uvicorn main:app --reload --host 0.0.0.0 --port 8000
                </Code>
              </ListItem>
              <ListItem>
                Verify that the backend API is accessible:
                <UnorderedList ml={6} mt={1}>
                  <ListItem>Visit <Link color="blue.500" href="http://localhost:8000/docs" isExternal>http://localhost:8000/docs</Link> to see Swagger UI</ListItem>
                  <ListItem>Visit <Link color="blue.500" href="http://localhost:8000/health" isExternal>http://localhost:8000/health</Link> for a health check endpoint</ListItem>
                </UnorderedList>
              </ListItem>
              <ListItem>
                Check the API URL configuration in <Code>frontend/hooks/useAuth.ts</Code> and <Code>frontend/services/api.ts</Code>
              </ListItem>
              <ListItem>
                Check that API endpoints include the correct version prefix (<Code>/api/v1</Code>)
              </ListItem>
              <ListItem>
                Use our diagnostic tools:
                <Box mt={2}>
                  <Button as={NextLink} href="/check-backend" size="sm" colorScheme="blue" mr={2}>
                    Backend Connectivity Check
                  </Button>
                  <Button as={NextLink} href="/api-test" size="sm" colorScheme="teal" mr={2}>
                    API Test Tool
                  </Button>
                  <Button as={NextLink} href="/auth-test" size="sm" colorScheme="purple">
                    Auth Test
                  </Button>
                </Box>
              </ListItem>
            </OrderedList>
          </AccordionPanel>
        </AccordionItem>
        
        <AccordionItem>
          <AccordionButton>
            <Box flex="1" textAlign="left" fontWeight="bold">
              Registration Fails with Error Responses
            </Box>
            <AccordionIcon />
          </AccordionButton>
          <AccordionPanel pb={4}>
            <Alert status="error" mb={4}>
              <AlertIcon />
              <Text>
                Registration attempts fail with error responses from the server
              </Text>
            </Alert>
            
            <Text fontWeight="bold" mb={2}>Possible Causes:</Text>
            <UnorderedList mb={4} spacing={2}>
              <ListItem>Email already exists in the database</ListItem>
              <ListItem>Password does not meet complexity requirements</ListItem>
              <ListItem>Required fields are missing in the request</ListItem>
              <ListItem>Database connectivity issues</ListItem>
              <ListItem>Role validation is failing</ListItem>
            </UnorderedList>
            
            <Text fontWeight="bold" mb={2}>Solutions:</Text>
            <OrderedList spacing={2}>
              <ListItem>
                Use a unique email for each registration attempt (our test tool adds timestamps automatically)
              </ListItem>
              <ListItem>
                Ensure password meets requirements:
                <UnorderedList ml={6} mt={1}>
                  <ListItem>At least 8 characters</ListItem>
                  <ListItem>At least one uppercase letter</ListItem>
                  <ListItem>At least one lowercase letter</ListItem>
                  <ListItem>At least one number</ListItem>
                  <ListItem>Our default test password <Code>TestPass123!</Code> meets all requirements</ListItem>
                </UnorderedList>
              </ListItem>
              <ListItem>
                Check database connection in the backend logs
              </ListItem>
              <ListItem>
                Make sure the role is one of: <Code>candidate</Code>, <Code>recruiter</Code>, or <Code>admin</Code>
              </ListItem>
            </OrderedList>
          </AccordionPanel>
        </AccordionItem>
        
        <AccordionItem>
          <AccordionButton>
            <Box flex="1" textAlign="left" fontWeight="bold">
              Login Fails After Successful Registration
            </Box>
            <AccordionIcon />
          </AccordionButton>
          <AccordionPanel pb={4}>
            <Alert status="error" mb={4}>
              <AlertIcon />
              <Text>
                User can register but cannot log in with the same credentials
              </Text>
            </Alert>
            
            <Text fontWeight="bold" mb={2}>Possible Causes:</Text>
            <UnorderedList mb={4} spacing={2}>
              <ListItem>Password hashing issues</ListItem>
              <ListItem>Login endpoint accepts different format than registration</ListItem>
              <ListItem>Authentication token storage issues</ListItem>
              <ListItem>User account is not active</ListItem>
              <ListItem><strong>Parameter mismatch:</strong> Backend expects "username" but frontend sends "email"</ListItem>
            </UnorderedList>
            
            <Text fontWeight="bold" mb={2}>Solutions:</Text>
            <OrderedList spacing={2}>
              <ListItem>
                Check the login endpoint parameters:
                <Code display="block" p={2} my={2}>
                  {JSON.stringify({
                    username: "user@example.com",  // Note: Backend expects "username", not "email"
                    password: "Password123!"
                  }, null, 2)}
                </Code>
              </ListItem>
              <ListItem>
                Ensure the backend is properly storing and verifying passwords
              </ListItem>
              <ListItem>
                Check if user accounts require email verification before login
              </ListItem>
              <ListItem>
                Try running our database test script to check database state:
                <Code display="block" p={2} my={2}>
                  python app/test_db.py
                </Code>
              </ListItem>
            </OrderedList>
          </AccordionPanel>
        </AccordionItem>
        
        <AccordionItem>
          <AccordionButton>
            <Box flex="1" textAlign="left" fontWeight="bold">
              CORS (Cross-Origin Resource Sharing) Issues
            </Box>
            <AccordionIcon />
          </AccordionButton>
          <AccordionPanel pb={4}>
            <Alert status="error" mb={4}>
              <AlertIcon />
              <Text>
                Requests fail with CORS errors in the browser console
              </Text>
            </Alert>
            
            <Text fontWeight="bold" mb={2}>Possible Causes:</Text>
            <UnorderedList mb={4} spacing={2}>
              <ListItem>Backend CORS settings don't allow frontend origin</ListItem>
              <ListItem>Preflight OPTIONS requests are failing</ListItem>
              <ListItem>Missing CORS headers in responses</ListItem>
            </UnorderedList>
            
            <Text fontWeight="bold" mb={2}>Solutions:</Text>
            <OrderedList spacing={2}>
              <ListItem>
                Check the CORS configuration in the backend <Code>main.py</Code>:
                <Code display="block" p={2} my={2}>
                  {`app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)`}
                </Code>
              </ListItem>
              <ListItem>
                Ensure the backend properly handles OPTIONS requests
              </ListItem>
              <ListItem>
                Try using our diagnostic tools to test specific endpoints
              </ListItem>
            </OrderedList>
          </AccordionPanel>
        </AccordionItem>
      </Accordion>
      
      <Divider mb={6} />
      
      <Heading size="md" mb={4}>Testing Specific User Roles</Heading>
      
      <Text mb={4}>
        Each user role (candidate, recruiter, admin) should be testable with the same procedure.
        Here's how to specifically test each role type:
      </Text>
      
      <Box mb={6}>
        <Heading size="sm" mb={2}>Candidate Testing</Heading>
        <List spacing={2}>
          <ListItem>
            <ListIcon as={FiCheckCircle} color="green.500" />
            Register using the role "candidate"
          </ListItem>
          <ListItem>
            <ListIcon as={FiCheckCircle} color="green.500" />
            After login, candidates should be redirected to the candidate dashboard
          </ListItem>
          <ListItem>
            <ListIcon as={FiCheckCircle} color="green.500" />
            Candidates should be able to view and submit job applications
          </ListItem>
        </List>
      </Box>
      
      <Box mb={6}>
        <Heading size="sm" mb={2}>Recruiter Testing</Heading>
        <List spacing={2}>
          <ListItem>
            <ListIcon as={FiCheckCircle} color="green.500" />
            Register using the role "recruiter"
          </ListItem>
          <ListItem>
            <ListIcon as={FiCheckCircle} color="green.500" />
            After login, recruiters should be redirected to the recruiter dashboard
          </ListItem>
          <ListItem>
            <ListIcon as={FiCheckCircle} color="green.500" />
            Recruiters should be able to post and manage job listings
          </ListItem>
        </List>
      </Box>
      
      <Box mb={6}>
        <Heading size="sm" mb={2}>Admin Testing</Heading>
        <List spacing={2}>
          <ListItem>
            <ListIcon as={FiCheckCircle} color="green.500" />
            Register using the role "admin"
          </ListItem>
          <ListItem>
            <ListIcon as={FiCheckCircle} color="green.500" />
            After login, admins should be redirected to the admin dashboard
          </ListItem>
          <ListItem>
            <ListIcon as={FiCheckCircle} color="green.500" />
            Admins should have access to system-wide settings and user management
          </ListItem>
        </List>
      </Box>
      
      <Divider mb={6} />
      
      <Box textAlign="center">
        <Button as={NextLink} href="/auth-test" colorScheme="blue" size="lg">
          Go to Authentication Test Page
        </Button>
      </Box>
    </Box>
  );
} 