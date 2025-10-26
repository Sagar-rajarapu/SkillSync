import { useState, useEffect } from 'react';
import {
  Box,
  Flex,
  Grid,
  Heading,
  Text,
  SimpleGrid,
  Stat,
  StatLabel,
  StatNumber,
  StatHelpText,
  StatArrow,
  Icon,
  Button,
  useColorModeValue,
  Card,
  CardHeader,
  CardBody,
  Divider,
  Center,
  Spinner,
} from '@chakra-ui/react';
import { FiUsers, FiBriefcase, FiBarChart2, FiCheckCircle } from 'react-icons/fi/index.js';
import { Line } from 'react-chartjs-2';
import { Chart, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend } from 'chart.js';
import { useRouter } from 'next/router';
import { useAuth } from '../../hooks/useAuth';
import { UserRole } from '../../types/user';

// Register Chart.js components
Chart.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

interface TopPosition {
  title: string;
  count: number;
}

interface ChartDataset {
  label: string;
  data: number[];
  borderColor: string;
  backgroundColor: string;
}

interface DashboardData {
  totalJobs: number;
  totalCandidates: number;
  totalApplications: number;
  interviewRate: number;
  offerRate: number;
  recentApplications: any[];
  topPositions: TopPosition[];
  applicationTrend: {
    labels: string[];
    datasets: ChartDataset[];
  };
}

interface StatCardProps {
  title: string;
  stat: string | number;
  icon: React.ElementType;
  percentage?: number;
}

const RecruiterDashboard = () => {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState<DashboardData>({
    totalJobs: 0,
    totalCandidates: 0,
    totalApplications: 0,
    interviewRate: 0,
    offerRate: 0,
    recentApplications: [],
    topPositions: [],
    applicationTrend: {
      labels: [],
      datasets: [],
    },
  });

  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.700');

  useEffect(() => {
    // Load dashboard data
    const fetchDashboardData = async () => {
      try {
        // Mock data - in a real app, replace with API call
        setDashboardData({
          totalJobs: 24,
          totalCandidates: 156,
          totalApplications: 342,
          interviewRate: 48,
          offerRate: 22,
          recentApplications: [],
          topPositions: [
            { title: 'Software Engineer', count: 78 },
            { title: 'Data Scientist', count: 45 },
            { title: 'Product Manager', count: 32 },
            { title: 'UX Designer', count: 28 },
          ],
          applicationTrend: {
            labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
            datasets: [
              {
                label: 'Applications',
                data: [42, 56, 82, 65, 72, 84],
                borderColor: 'rgb(53, 162, 235)',
                backgroundColor: 'rgba(53, 162, 235, 0.5)',
              },
              {
                label: 'Interviews',
                data: [18, 24, 35, 28, 32, 38],
                borderColor: 'rgb(75, 192, 192)',
                backgroundColor: 'rgba(75, 192, 192, 0.5)',
              },
            ],
          },
        });
        setLoading(false);
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const StatCard = ({ title, stat, icon, percentage }: StatCardProps) => (
    <Box 
      p={5} 
      shadow="md" 
      borderWidth="1px" 
      borderRadius="lg"
      bg={bgColor}
      borderColor={borderColor}
    >
      <Flex justifyContent="space-between">        <Box>
          <Stat>
            <StatLabel fontWeight="medium" isTruncated>
              {title}
            </StatLabel>
            <StatNumber fontSize="3xl" fontWeight="bold">
              {stat}
            </StatNumber>
            {percentage && (
              <StatHelpText>
                <StatArrow type={percentage > 0 ? 'increase' : 'decrease'} />
                {Math.abs(percentage)}%
              </StatHelpText>
            )}
          </Stat>
        </Box>
        <Box
          my="auto"
          alignContent="center"
          color="gray.400"
        >
          <Icon as={icon} w={12} h={12} />
        </Box>
      </Flex>
    </Box>
  );    return (
    <Box p={8}>
      <Heading as="h1" size="xl" mb={6}>
        Recruiter Dashboard
      </Heading>

      <SimpleGrid columns={{ base: 1, md: 2, lg: 4 }} spacing={8} mb={8}>
        <StatCard 
          title="Total Jobs" 
          stat={dashboardData.totalJobs} 
          icon={FiBriefcase} 
          percentage={8} 
        />
        <StatCard 
          title="Total Candidates" 
          stat={dashboardData.totalCandidates} 
          icon={FiUsers} 
          percentage={12} 
        />
        <StatCard 
          title="Total Applications" 
          stat={dashboardData.totalApplications} 
          icon={FiBarChart2} 
          percentage={3} 
        />
        <StatCard 
          title="Interview Rate" 
          stat={`${dashboardData.interviewRate}%`} 
          icon={FiCheckCircle} 
          percentage={5} 
        />
      </SimpleGrid>

      <Grid templateColumns={{ base: '1fr', lg: '2fr 1fr' }} gap={8}>
        <Card>
          <CardHeader>
            <Heading size="md">Application Trends</Heading>
          </CardHeader>
          <CardBody>
            <Line 
              data={dashboardData.applicationTrend} 
              options={{
                responsive: true,
                plugins: {
                  legend: {
                    position: 'top',
                  },
                  title: {
                    display: true,
                    text: 'Applications & Interviews Over Time'
                  }
                },
                scales: {
                  y: {
                    beginAtZero: true,
                    title: {
                      display: true,
                      text: 'Count'
                    }
                  },
                  x: {
                    title: {
                      display: true,
                      text: 'Month'
                    }
                  }
                }
              }} 
            />
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <Heading size="md">Top Positions</Heading>
          </CardHeader>
          <CardBody>
            {dashboardData.topPositions.map((position, index) => (
              <Box key={index} mb={3}>
                <Flex justify="space-between" align="center">
                  <Text fontWeight="medium">{position.title}</Text>
                  <Text color="blue.500" fontWeight="semibold">
                    {position.count} applications
                  </Text>
                </Flex>
                <Divider mt={2} />
              </Box>
            ))}
            <Button 
              mt={4} 
              colorScheme="blue" 
              variant="outline" 
              size="sm"
              width="full"
              leftIcon={<Icon as={FiBriefcase} />}
              onClick={() => router.push('/jobs')}
            >
              View All Jobs
            </Button>
          </CardBody>
        </Card>
      </Grid>

      <Flex mt={8} justifyContent="space-between">
        <Button 
          colorScheme="blue" 
          leftIcon={<Icon as={FiBriefcase} />}
          onClick={() => router.push('/jobs/create')}
        >
          Post New Job
        </Button>
        <Button 
          colorScheme="teal"
          leftIcon={<Icon as={FiUsers} />}
          onClick={() => router.push('/candidates')}
        >
          View Candidates
        </Button>
      </Flex>
    </Box>
  );
};

const CandidateDashboard = () => {
  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.700');
  
  // Mock data for candidate dashboard
  const [candidateData, setCandidateData] = useState({
    appliedJobs: 12,
    interviews: 3,
    savedJobs: 8,
    profileViews: 24,
    recentJobs: [
      { title: 'Frontend Developer', company: 'TechCorp', status: 'Applied', date: '2025-05-15' },
      { title: 'UI Designer', company: 'DesignHub', status: 'Interview', date: '2025-05-10' },
      { title: 'Web Developer', company: 'WebSolutions', status: 'Applied', date: '2025-05-08' },
    ]
  });

  interface StatCardProps {
    title: string;
    stat: string | number;
    icon: React.ElementType;
    color?: string;
  }

  const StatCard = ({ title, stat, icon, color = "blue.500" }: StatCardProps) => (
    <Box 
      p={5} 
      shadow="md" 
      borderWidth="1px" 
      borderRadius="lg"
      bg={bgColor}
      borderColor={borderColor}
    >
      <Flex justifyContent="space-between">
        <Box>
          <Stat>
            <StatLabel fontWeight="medium" isTruncated>
              {title}
            </StatLabel>
            <StatNumber fontSize="3xl" fontWeight="bold" color={color}>
              {stat}
            </StatNumber>
          </Stat>
        </Box>
        <Box
          my="auto"
          alignContent="center"
          color={color}
        >
          <Icon as={icon} w={12} h={12} />
        </Box>
      </Flex>
    </Box>
  );

  return (
    <Box p={8}>
      <Heading as="h1" size="xl" mb={6}>
        Job Seeker Dashboard
      </Heading>

      <SimpleGrid columns={{ base: 1, md: 2, lg: 4 }} spacing={8} mb={8}>
        <StatCard 
          title="Applied Jobs" 
          stat={candidateData.appliedJobs} 
          icon={FiBriefcase}
          color="blue.500"
        />
        <StatCard 
          title="Interviews" 
          stat={candidateData.interviews} 
          icon={FiCheckCircle}
          color="green.500" 
        />
        <StatCard 
          title="Saved Jobs" 
          stat={candidateData.savedJobs} 
          icon={FiBarChart2}
          color="purple.500"
        />
        <StatCard 
          title="Profile Views" 
          stat={candidateData.profileViews} 
          icon={FiUsers}
          color="orange.500" 
        />
      </SimpleGrid>

      <Card>
        <CardHeader>
          <Heading size="md">Recent Applications</Heading>
        </CardHeader>
        <CardBody>
          {candidateData.recentJobs.map((job, index) => (
            <Box key={index} mb={3}>
              <Flex justify="space-between" align="center">
                <Box>
                  <Text fontWeight="bold">{job.title}</Text>
                  <Text fontSize="sm" color="gray.500">{job.company}</Text>
                </Box>
                <Flex align="center">
                  <Text 
                    color={job.status === 'Interview' ? 'green.500' : 'blue.500'} 
                    fontWeight="medium"
                    mr={2}
                  >
                    {job.status}
                  </Text>
                  <Text fontSize="sm" color="gray.500">
                    {job.date}
                  </Text>
                </Flex>
              </Flex>
              <Divider mt={2} />
            </Box>
          ))}
        </CardBody>
      </Card>
    </Box>
  );
};

const AdminDashboard = () => {
  return (
    <Box p={8}>
      <Heading as="h1" size="xl" mb={6}>
        Admin Dashboard
      </Heading>
      
      <Text>Admin dashboard content would go here.</Text>
    </Box>
  );
};

// Main Dashboard Page with role-based routing
const DashboardRedirect = () => {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [redirectAttempts, setRedirectAttempts] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    console.log('DashboardRedirect: Current state:', { user, loading, redirectAttempts });
    
    // Check if we're in a redirect loop
    if (redirectAttempts > 3) {
      console.error('DashboardRedirect: Too many redirect attempts, stopping');
      setError('Too many redirect attempts. Please try logging out and back in.');
      // Clear any potential loop flags
      sessionStorage.removeItem('login_redirect_in_progress');
      return;
    }
    
    // Check if we just came from a login redirect
    const loginRedirectInProgress = sessionStorage.getItem('login_redirect_in_progress');
    if (loginRedirectInProgress) {
      console.log('DashboardRedirect: Login redirect already in progress, skipping');
      // Clear the flag after we've detected it
      sessionStorage.removeItem('login_redirect_in_progress');
      return;
    }
    
    if (!loading) {
      if (!user) {
        // Not authenticated, redirect to login
        console.log('DashboardRedirect: No user, redirecting to login');
        window.location.href = '/login';
        return;
      }

      // Increment redirect attempt counter
      setRedirectAttempts(prev => prev + 1);
      
      // Log the user role for debugging
      console.log('DashboardRedirect: User role:', user.role);
      
      // Use direct navigation to prevent router-based loops
      let targetPath = '/';
      
      switch (user.role) {
        case 'admin':
          console.log('DashboardRedirect: Redirecting to admin dashboard');
          targetPath = '/admin/dashboard';
          break;
        case 'recruiter':
          console.log('DashboardRedirect: Redirecting to recruiter dashboard');
          targetPath = '/recruiter/dashboard';
          break;
        case 'candidate':
          console.log('DashboardRedirect: Redirecting to candidate dashboard');
          targetPath = '/candidate/dashboard';
          break;
        default:
          // If role is not recognized, show a general dashboard or home page
          console.warn('DashboardRedirect: Unknown role, redirecting to home');
          targetPath = '/';
      }
      
      // Set a flag to prevent redirect loops
      sessionStorage.setItem('dashboard_redirect_in_progress', 'true');
      
      // Check if we're already on the target page
      if (window.location.pathname === targetPath) {
        console.log('DashboardRedirect: Already on target page, no redirect needed');
        return;
      }
      
      console.log('DashboardRedirect: Directly navigating to:', targetPath);
      window.location.href = targetPath;
    }
  }, [user, loading, redirectAttempts]);

  // If there's an error, display it
  if (error) {
    return (
      <Center h="100vh">
        <Box textAlign="center">
          <Text color="red.500" fontSize="lg" mb={4}>{error}</Text>
          <Button 
            colorScheme="blue" 
            onClick={() => {
              // Clear any loop flags and redirect to login
              sessionStorage.removeItem('login_redirect_in_progress');
              sessionStorage.removeItem('dashboard_redirect_in_progress');
              window.location.href = '/login';
            }}
          >
            Return to Login
          </Button>
        </Box>
      </Center>
    );
  }

  // Loading state
  return (
    <Center h="100vh">
      <Box textAlign="center">
        <Spinner size="xl" mb={4} color="blue.500" />
        <Text fontSize="lg">Redirecting to your dashboard...</Text>
      </Box>
    </Center>
  );
};

export default DashboardRedirect; 