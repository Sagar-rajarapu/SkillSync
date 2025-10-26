import { useState, useEffect } from 'react';
import {
  Box,
  Container,
  Heading,
  Stack,
  Card,
  CardBody,
  Badge,
  Text,
  Button,
  Flex,
  VStack,
  HStack,
  Tag,
  Divider,
  useColorModeValue,
  Alert,
  AlertIcon,
  Spinner,
  Center,
  Icon,
} from '@chakra-ui/react';
import { useRouter } from 'next/router';
import { FiCalendar, FiBriefcase, FiMapPin, FiClock } from 'react-icons/fi';
import { useAuth } from '../../hooks/useAuth';
import { UserRole } from '../../types/user';
import dynamic from 'next/dynamic';

interface Application {
  id: string;
  job: {
    id: string;
    title: string;
    company: string;
    location: string;
  };
  status: string;
  appliedDate: string;
  lastUpdated: string;
  matchScore: number;
}

// Mock data for development
const mockApplications: Application[] = [
  {
    id: '1',
    job: {
      id: '101',
      title: 'Frontend Developer',
      company: 'TechCorp',
      location: 'San Francisco, CA'
    },
    status: 'reviewing',
    appliedDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    lastUpdated: new Date().toISOString(),
    matchScore: 85
  },
  {
    id: '2',
    job: {
      id: '102',
      title: 'Full Stack Engineer',
      company: 'InnoSoft',
      location: 'Remote'
    },
    status: 'shortlisted',
    appliedDate: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(),
    lastUpdated: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    matchScore: 92
  }
];

const MyApplicationsPage = () => {
  const router = useRouter();
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [mounted, setMounted] = useState(false);
  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.700');

  // Handle client-side mounting to prevent hydration mismatch
  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    // Only fetch if component is mounted and authentication check is complete
    if (!mounted || authLoading) return;

    // If not authenticated, redirect to login
    if (!isAuthenticated) {
      router.push('/login?redirect=/candidate/applications');
      return;
    }

    fetchApplications();
  }, [isAuthenticated, authLoading, mounted]);

  const fetchApplications = async () => {
    try {
      // Try to fetch from API
      try {
        const response = await fetch('/api/candidates/applications');
        if (response.ok) {
          const data = await response.json();
          setApplications(data);
          return;
        }
      } catch (error) {
        console.error('API error:', error);
      }
      
      // Use mock data if API fails
      console.log('Using mock application data');
      setApplications(mockApplications);
    } catch (error) {
      console.error('Error fetching applications:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'pending': return 'yellow';
      case 'reviewing': return 'blue';
      case 'shortlisted': return 'green';
      case 'rejected': return 'red';
      case 'hired': return 'purple';
      default: return 'gray';
    }
  };

  // Don't render anything during SSR to prevent hydration mismatch
  if (!mounted) {
    return null;
  }

  if (loading || authLoading) {
    return (
      <Center h="50vh">
        <Spinner size="xl" />
      </Center>
    );
  }

  if (!isAuthenticated) {
    return (
      <Center h="50vh">
        <Alert status="warning" borderRadius="md">
          <AlertIcon />
          <Box>
            <Text mb={2}>Please log in to view your applications</Text>
            <Button 
              size="sm" 
              colorScheme="blue"
              onClick={() => router.push('/login?redirect=/candidate/applications')}
            >
              Go to Login
            </Button>
          </Box>
        </Alert>
      </Center>
    );
  }

  return (
    <Box p={8}>
      <Container maxW="container.xl">
        <Stack spacing={8}>
          <Flex justify="space-between" align="center">
            <Heading size="lg">My Applications</Heading>
            <Button
              colorScheme="blue"
              onClick={() => router.push('/jobs')}
            >
              Browse Jobs
            </Button>
          </Flex>

          {applications.length === 0 ? (
            <Alert status="info" borderRadius="lg">
              <AlertIcon />
              You haven't applied to any jobs yet. Start your job search today!
            </Alert>
          ) : (
            <Stack spacing={4}>
              {applications.map((application) => (
                <Card
                  key={application.id}
                  bg={bgColor}
                  borderWidth="1px"
                  borderColor={borderColor}
                  boxShadow="sm"
                >
                  <CardBody>
                    <Stack spacing={4}>
                      <Flex justify="space-between" align="start">
                        <Box>
                          <Heading size="md" mb={2}>
                            {application.job.title}
                          </Heading>
                          <Text color="gray.500" fontSize="sm">
                            {application.job.company}
                          </Text>
                        </Box>
                        <Badge
                          colorScheme={getStatusColor(application.status)}
                          px={3}
                          py={1}
                          borderRadius="full"
                        >
                          {application.status}
                        </Badge>
                      </Flex>

                      <HStack spacing={6}>
                        <Flex align="center" color="gray.500">
                          <Icon as={FiMapPin} mr={2} />
                          <Text fontSize="sm">{application.job.location}</Text>
                        </Flex>
                        <Flex align="center" color="gray.500">
                          <Icon as={FiCalendar} mr={2} />
                          <Text fontSize="sm">
                            Applied {new Date(application.appliedDate).toLocaleDateString()}
                          </Text>
                        </Flex>
                        <Flex align="center" color="gray.500">
                          <Icon as={FiClock} mr={2} />
                          <Text fontSize="sm">
                            Updated {new Date(application.lastUpdated).toLocaleDateString()}
                          </Text>
                        </Flex>
                      </HStack>

                      {application.matchScore && (
                        <Tag
                          size="md"
                          colorScheme={
                            application.matchScore >= 80 ? 'green' :
                            application.matchScore >= 60 ? 'yellow' :
                            'red'
                          }
                          borderRadius="full"
                        >
                          {application.matchScore}% Match
                        </Tag>
                      )}

                      <Divider />

                      <HStack spacing={4}>
                        <Button
                          size="sm"
                          onClick={() => router.push(`/jobs/${application.job.id}`)}
                        >
                          View Job
                        </Button>
                        <Button
                          size="sm"
                          colorScheme="blue"
                          onClick={() => router.push(`/applications/${application.id}`)}
                        >
                          View Application
                        </Button>
                      </HStack>
                    </Stack>
                  </CardBody>
                </Card>
              ))}
            </Stack>
          )}
        </Stack>
      </Container>
    </Box>
  );
};

// Export as client-side only component
export default dynamic(() => Promise.resolve(MyApplicationsPage), { ssr: false });
