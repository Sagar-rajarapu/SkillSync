import React from 'react';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '../../context/AuthContext';
import {
  Box,
  Container,
  Flex,
  Grid,
  GridItem,
  Heading,
  Text,
  SimpleGrid,
  Stat,
  StatLabel,
  StatNumber,
  StatHelpText,
  StatArrow,
  Card,
  CardBody,
  Stack,
  StackDivider,
  Progress,
  Badge,
  useColorModeValue,
  Icon,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  Button,
  HStack,
} from '@chakra-ui/react';
import { 
  FiUsers, 
  FiBriefcase, 
  FiFileText, 
  FiBarChart2, 
  FiSettings,
  FiAlertCircle,
  FiCheckCircle,
  FiPlusCircle,
  FiEdit
} from 'react-icons/fi';
import AdminLayout from '../../src/layout/DashboardLayout';
import { UserRole } from '../../types/user';

// Mock data
const RECENT_ACTIVITIES = [
  { id: 1, type: 'job_created', user: 'Jane Smith', details: 'Posted a new job: Senior Developer', time: '2 hours ago' },
  { id: 2, type: 'user_registered', user: 'John Doe', details: 'New recruiter account created', time: '3 hours ago' },
  { id: 3, type: 'application_reviewed', user: 'Michael Brown', details: 'Reviewed 5 candidate applications', time: '5 hours ago' },
  { id: 4, type: 'user_registered', user: 'Sarah Wilson', details: 'New candidate account created', time: '1 day ago' },
];

const USERS_BY_ROLE = { admin: 3, recruiter: 12, candidate: 145 };

const PENDING_JOBS = [
  { id: 1, title: 'Senior Frontend Developer', company: 'Tech Solutions Inc.', location: 'Remote', created: '2 days ago', status: 'pending' },
  { id: 2, title: 'DevOps Engineer', company: 'Cloud Systems', location: 'New York', created: '1 day ago', status: 'pending' },
  { id: 3, title: 'Product Manager', company: 'Innovative Apps', location: 'San Francisco', created: '3 hours ago', status: 'pending' },
];

const AdminDashboard = () => {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const cardBg = useColorModeValue('white', 'gray.800');
  const statCardBg = useColorModeValue('blue.50', 'blue.900');

  // In a real app, these would come from API calls
  const [stats, setStats] = useState({
    totalUsers: 160,
    totalJobs: 48,
    totalApplications: 256,
    activeInterviews: 15,
    newUsers: { count: 24, change: 12 }, // Last 7 days, percent change
    newJobs: { count: 8, change: -5 },   // Last 7 days, percent change
  });

  return (
    <AdminLayout role={UserRole.ADMIN}>
      <Flex justifyContent="space-between" alignItems="center" mb={8}>
        <Heading size="lg">Admin Dashboard</Heading>
        <HStack spacing={4}>
          <Button 
            leftIcon={<FiPlusCircle />} 
            colorScheme="blue"
            onClick={() => router.push('/admin/create-user')}
          >
            Create User
          </Button>
          <Button leftIcon={<FiSettings />} variant="outline">Settings</Button>
        </HStack>
      </Flex>

      {/* Stats Overview */}
      <SimpleGrid columns={{ base: 1, md: 2, lg: 4 }} spacing={6} mb={8}>
        <Stat bg={statCardBg} p={4} borderRadius="lg" boxShadow="sm">
          <StatLabel fontWeight="medium">Total Users</StatLabel>
          <StatNumber>{stats.totalUsers}</StatNumber>
          <StatHelpText>
            <StatArrow type={stats.newUsers.change > 0 ? 'increase' : 'decrease'} />
            {Math.abs(stats.newUsers.change)}% from last month
          </StatHelpText>
          <Icon as={FiUsers} position="absolute" top={4} right={4} boxSize={6} opacity={0.3} />
        </Stat>
        
        <Stat bg={statCardBg} p={4} borderRadius="lg" boxShadow="sm">
          <StatLabel fontWeight="medium">Active Jobs</StatLabel>
          <StatNumber>{stats.totalJobs}</StatNumber>
          <StatHelpText>
            <StatArrow type={stats.newJobs.change > 0 ? 'increase' : 'decrease'} />
            {Math.abs(stats.newJobs.change)}% from last month
          </StatHelpText>
          <Icon as={FiBriefcase} position="absolute" top={4} right={4} boxSize={6} opacity={0.3} />
        </Stat>
        
        <Stat bg={statCardBg} p={4} borderRadius="lg" boxShadow="sm">
          <StatLabel fontWeight="medium">Applications</StatLabel>
          <StatNumber>{stats.totalApplications}</StatNumber>
          <StatHelpText>
            <StatArrow type="increase" />
            8% from last month
          </StatHelpText>
          <Icon as={FiFileText} position="absolute" top={4} right={4} boxSize={6} opacity={0.3} />
        </Stat>
        
        <Stat bg={statCardBg} p={4} borderRadius="lg" boxShadow="sm">
          <StatLabel fontWeight="medium">Active Interviews</StatLabel>
          <StatNumber>{stats.activeInterviews}</StatNumber>
          <StatHelpText>
            <StatArrow type="increase" />
            12% from last month
          </StatHelpText>
          <Icon as={FiBarChart2} position="absolute" top={4} right={4} boxSize={6} opacity={0.3} />
        </Stat>
      </SimpleGrid>

      {/* User Distribution */}
      <Grid templateColumns={{ base: "1fr", lg: "2fr 1fr" }} gap={6}>
        <GridItem>
          <Card bg={cardBg} boxShadow="sm">
            <CardBody>
              <Heading size="md" mb={4}>Jobs Pending Approval</Heading>
              <Table variant="simple" size="sm">
                <Thead>
                  <Tr>
                    <Th>Job Title</Th>
                    <Th>Company</Th>
                    <Th>Posted</Th>
                    <Th>Action</Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {PENDING_JOBS.map(job => (
                    <Tr key={job.id}>
                      <Td fontWeight="medium">{job.title}</Td>
                      <Td>{job.company}</Td>
                      <Td>{job.created}</Td>
                      <Td>
                        <HStack spacing={2}>
                          <Button size="xs" colorScheme="green" leftIcon={<FiCheckCircle />}>Approve</Button>
                          <Button size="xs" colorScheme="red" leftIcon={<FiAlertCircle />}>Reject</Button>
                        </HStack>
                      </Td>
                    </Tr>
                  ))}
                </Tbody>
              </Table>
              <Button size="sm" mt={4} variant="outline" width="full">View All Pending Jobs</Button>
            </CardBody>
          </Card>
        </GridItem>

        <GridItem>
          <Card bg={cardBg} boxShadow="sm">
            <CardBody>
              <Heading size="md" mb={4}>User Distribution</Heading>
              <Stack divider={<StackDivider />} spacing={4}>
                <Box>
                  <Flex justify="space-between" mb={1}>
                    <Text fontSize="sm">Admins</Text>
                    <Text fontSize="sm" fontWeight="bold">{USERS_BY_ROLE.admin}</Text>
                  </Flex>
                  <Progress value={(USERS_BY_ROLE.admin / stats.totalUsers) * 100} colorScheme="blue" size="sm" borderRadius="full" />
                </Box>
                <Box>
                  <Flex justify="space-between" mb={1}>
                    <Text fontSize="sm">Recruiters</Text>
                    <Text fontSize="sm" fontWeight="bold">{USERS_BY_ROLE.recruiter}</Text>
                  </Flex>
                  <Progress value={(USERS_BY_ROLE.recruiter / stats.totalUsers) * 100} colorScheme="green" size="sm" borderRadius="full" />
                </Box>
                <Box>
                  <Flex justify="space-between" mb={1}>
                    <Text fontSize="sm">Candidates</Text>
                    <Text fontSize="sm" fontWeight="bold">{USERS_BY_ROLE.candidate}</Text>
                  </Flex>
                  <Progress value={(USERS_BY_ROLE.candidate / stats.totalUsers) * 100} colorScheme="purple" size="sm" borderRadius="full" />
                </Box>
              </Stack>
            </CardBody>
          </Card>

          {/* Activity Feed */}
          <Card bg={cardBg} boxShadow="sm" mt={6}>
            <CardBody>
              <Heading size="md" mb={4}>Recent Activity</Heading>
              <Stack divider={<StackDivider />} spacing={4}>
                {RECENT_ACTIVITIES.map(activity => (
                  <Box key={activity.id}>
                    <Flex justify="space-between" mb={1}>
                      <Text fontWeight="medium">{activity.user}</Text>
                      <Text fontSize="xs" color="gray.500">{activity.time}</Text>
                    </Flex>
                    <Text fontSize="sm">{activity.details}</Text>
                    <Badge mt={1} colorScheme={activity.type === 'job_created' ? 'green' : activity.type === 'user_registered' ? 'blue' : 'purple'}>
                      {activity.type.replace('_', ' ')}
                    </Badge>
                  </Box>
                ))}
              </Stack>
              <Button size="sm" mt={4} variant="outline" width="full">View All Activity</Button>
            </CardBody>
          </Card>
          
          {/* Admin Guide */}
          <Card bg={cardBg} boxShadow="sm" mt={6}>
            <CardBody>
              <Heading size="md" mb={4}>Admin Quick Guide</Heading>
              <Stack spacing={4}>
                <Box>
                  <Flex align="center" mb={2}>
                    <Icon as={FiUsers} mr={2} color="blue.500" />
                    <Text fontWeight="medium">User Management</Text>
                  </Flex>
                  <Text fontSize="sm">Create and manage users by clicking "Create User" button. You can create admins, recruiters, and candidates.</Text>
                  <Button size="xs" mt={2} colorScheme="blue" variant="outline" onClick={() => router.push('/admin/create-user')}>
                    Create User
                  </Button>
                </Box>
                
                <Box>
                  <Flex align="center" mb={2}>
                    <Icon as={FiBriefcase} mr={2} color="green.500" />
                    <Text fontWeight="medium">Job Approvals</Text>
                  </Flex>
                  <Text fontSize="sm">Review and approve job postings from recruiters before they go live on the platform.</Text>
                </Box>
                
                <Box>
                  <Flex align="center" mb={2}>
                    <Icon as={FiBarChart2} mr={2} color="purple.500" />
                    <Text fontWeight="medium">System Analytics</Text>
                  </Flex>
                  <Text fontSize="sm">Monitor system usage, user growth, and application metrics from the dashboard.</Text>
                </Box>
              </Stack>
            </CardBody>
          </Card>
        </GridItem>
      </Grid>
    </AdminLayout>
  );
};

export default AdminDashboard; 