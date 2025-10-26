import React from 'react';
import { useState } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '../../context/AuthContext';
import {
  Box,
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
  Avatar,
  AvatarGroup,
  Progress,
  Tag,
  TagLabel,
} from '@chakra-ui/react';
import { 
  FiBriefcase, 
  FiUsers, 
  FiPlusCircle, 
  FiCalendar,
  FiBarChart2,
  FiCheckCircle,
  FiEye,
  FiMessageSquare,
} from 'react-icons/fi';
import RecruiterLayout from '../../components/layouts/RecruiterLayout';
import { UserRole } from '../../types/user';

// Define status types
type JobStatus = 'active' | 'closed' | 'draft' | 'pending';
type ApplicationStatus = 'new' | 'reviewed' | 'interview' | 'offer' | 'rejected';

// Mock data
const RECENT_APPLICATIONS = [
  { 
    id: 1, 
    name: 'James Wilson', 
    position: 'Senior Frontend Developer', 
    applied: '2 days ago', 
    status: 'new' as ApplicationStatus,
    match: 85,
    avatar: 'https://randomuser.me/api/portraits/men/1.jpg',
  },
  { 
    id: 2, 
    name: 'Emma Davis', 
    position: 'UX Designer', 
    applied: '3 days ago', 
    status: 'reviewed' as ApplicationStatus,
    match: 92,
    avatar: 'https://randomuser.me/api/portraits/women/2.jpg',
  },
  { 
    id: 3, 
    name: 'Michael Johnson', 
    position: 'Backend Developer', 
    applied: '4 days ago', 
    status: 'interview' as ApplicationStatus,
    match: 78,
    avatar: 'https://randomuser.me/api/portraits/men/3.jpg',
  },
  { 
    id: 4, 
    name: 'Sarah Smith', 
    position: 'Product Manager', 
    applied: '1 week ago', 
    status: 'offer' as ApplicationStatus,
    match: 95,
    avatar: 'https://randomuser.me/api/portraits/women/4.jpg',
  },
];

const UPCOMING_INTERVIEWS = [
  { id: 1, name: 'Emma Davis', position: 'UX Designer', time: 'Today, 2:00 PM', avatar: 'https://randomuser.me/api/portraits/women/2.jpg' },
  { id: 2, name: 'Robert Garcia', position: 'Full Stack Developer', time: 'Tomorrow, 10:00 AM', avatar: 'https://randomuser.me/api/portraits/men/5.jpg' },
  { id: 3, name: 'Jennifer Lopez', position: 'DevOps Engineer', time: 'Jan 15, 3:30 PM', avatar: 'https://randomuser.me/api/portraits/women/6.jpg' },
];

const MY_JOBS = [
  { id: 1, title: 'Senior Frontend Developer', applications: 24, views: 156, status: 'active' as JobStatus, created: '2 weeks ago' },
  { id: 2, title: 'UX Designer', applications: 18, views: 98, status: 'active' as JobStatus, created: '1 week ago' },
  { id: 3, title: 'Backend Developer', applications: 12, views: 76, status: 'closed' as JobStatus, created: '3 weeks ago' },
  { id: 4, title: 'Product Manager', applications: 8, views: 45, status: 'draft' as JobStatus, created: '1 day ago' },
];

const RecruiterDashboard = () => {
  const { user } = useAuth();
  const router = useRouter();
  const cardBg = useColorModeValue('white', 'gray.800');
  const statCardBg = useColorModeValue('blue.50', 'blue.900');
  
  // In a real app, these would come from API calls
  const [stats, setStats] = useState({
    activeJobs: 2,
    totalApplications: 62,
    candidatesInProcess: 15,
    scheduledInterviews: 3,
    applicationsToday: { count: 8, change: 25 }, // Today, percent change
  });

  const getStatusColor = (status: JobStatus | ApplicationStatus): string => {
    switch(status) {
      case 'new': return 'blue';
      case 'reviewed': return 'purple';
      case 'interview': return 'orange';
      case 'offer': return 'green';
      case 'rejected': return 'red';
      case 'active': return 'green';
      case 'closed': return 'gray';
      case 'draft': return 'yellow';
      case 'pending': return 'orange';
      default: return 'gray';
    }
  };

  return (
    <RecruiterLayout>
      <Flex justifyContent="space-between" alignItems="center" mb={8}>
        <Heading size="lg">Recruiter Dashboard</Heading>
        <Button 
          leftIcon={<FiPlusCircle />} 
          colorScheme="blue" 
          onClick={() => router.push('/jobs/create')}
        >
          Post New Job
        </Button>
      </Flex>

      {/* Stats Overview */}
      <SimpleGrid columns={{ base: 1, md: 2, lg: 4 }} spacing={6} mb={8}>
        <Stat bg={statCardBg} p={4} borderRadius="lg" boxShadow="sm">
          <StatLabel fontWeight="medium">Active Jobs</StatLabel>
          <StatNumber>{stats.activeJobs}</StatNumber>
          <StatHelpText>
            Out of {MY_JOBS.length} total jobs
          </StatHelpText>
          <Icon as={FiBriefcase} position="absolute" top={4} right={4} boxSize={6} opacity={0.3} />
        </Stat>
        
        <Stat bg={statCardBg} p={4} borderRadius="lg" boxShadow="sm">
          <StatLabel fontWeight="medium">Applications</StatLabel>
          <StatNumber>{stats.totalApplications}</StatNumber>
          <StatHelpText>
            <StatArrow type={stats.applicationsToday.change > 0 ? 'increase' : 'decrease'} />
            {stats.applicationsToday.count} new today
          </StatHelpText>
          <Icon as={FiUsers} position="absolute" top={4} right={4} boxSize={6} opacity={0.3} />
        </Stat>
        
        <Stat bg={statCardBg} p={4} borderRadius="lg" boxShadow="sm">
          <StatLabel fontWeight="medium">In Process</StatLabel>
          <StatNumber>{stats.candidatesInProcess}</StatNumber>
          <StatHelpText>
            Candidates in hiring process
          </StatHelpText>
          <Icon as={FiBarChart2} position="absolute" top={4} right={4} boxSize={6} opacity={0.3} />
        </Stat>
        
        <Stat bg={statCardBg} p={4} borderRadius="lg" boxShadow="sm">
          <StatLabel fontWeight="medium">Scheduled Interviews</StatLabel>
          <StatNumber>{stats.scheduledInterviews}</StatNumber>
          <StatHelpText>
            Next: Today at 2:00 PM
          </StatHelpText>
          <Icon as={FiCalendar} position="absolute" top={4} right={4} boxSize={6} opacity={0.3} />
        </Stat>
      </SimpleGrid>

      <Grid templateColumns={{ base: "1fr", lg: "2fr 1fr" }} gap={6}>
        <GridItem>
          <Card bg={cardBg} boxShadow="sm" mb={6}>
            <CardBody>
              <Heading size="md" mb={4}>My Job Listings</Heading>
              <Table variant="simple" size="sm">
                <Thead>
                  <Tr>
                    <Th>Position</Th>
                    <Th isNumeric>Applications</Th>
                    <Th isNumeric>Views</Th>
                    <Th>Status</Th>
                    <Th>Action</Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {MY_JOBS.map(job => (
                    <Tr key={job.id}>
                      <Td fontWeight="medium">{job.title}</Td>
                      <Td isNumeric>{job.applications}</Td>
                      <Td isNumeric>{job.views}</Td>
                      <Td>
                        <Badge colorScheme={getStatusColor(job.status)}>
                          {job.status}
                        </Badge>
                      </Td>
                      <Td>
                        <HStack spacing={2}>
                          <Button 
                            size="xs" 
                            leftIcon={<FiEye />} 
                            variant="outline"
                            onClick={() => router.push(`/jobs/${job.id}`)}
                          >
                            View
                          </Button>
                          <Button 
                            size="xs" 
                            leftIcon={<FiUsers />} 
                            variant="outline"
                            onClick={() => router.push(`/jobs/${job.id}/applications`)}
                          >
                            Applicants
                          </Button>
                        </HStack>
                      </Td>
                    </Tr>
                  ))}
                </Tbody>
              </Table>
              <Button 
                size="sm" 
                mt={4} 
                variant="outline" 
                width="full"
                onClick={() => router.push('/recruiter/jobs')}
              >
                Manage All Jobs
              </Button>
            </CardBody>
          </Card>

          <Card bg={cardBg} boxShadow="sm">
            <CardBody>
              <Heading size="md" mb={4}>Recent Applications</Heading>
              <Table variant="simple" size="sm">
                <Thead>
                  <Tr>
                    <Th>Candidate</Th>
                    <Th>Position</Th>
                    <Th>Match</Th>
                    <Th>Status</Th>
                    <Th>Action</Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {RECENT_APPLICATIONS.map(candidate => (
                    <Tr key={candidate.id}>
                      <Td>
                        <Flex align="center">
                          <Avatar size="sm" name={candidate.name} src={candidate.avatar} mr={2} />
                          <Text fontWeight="medium">{candidate.name}</Text>
                        </Flex>
                      </Td>
                      <Td>{candidate.position}</Td>
                      <Td>
                        <Flex align="center">
                          <Text mr={2}>{candidate.match}%</Text>
                          <Progress 
                            value={candidate.match} 
                            size="sm" 
                            width="60px" 
                            colorScheme={candidate.match > 80 ? "green" : candidate.match > 60 ? "yellow" : "red"}
                            borderRadius="full"
                          />
                        </Flex>
                      </Td>
                      <Td>
                        <Badge colorScheme={getStatusColor(candidate.status)}>
                          {candidate.status}
                        </Badge>
                      </Td>
                      <Td>
                        <Button 
                          size="xs" 
                          leftIcon={<FiEye />} 
                          variant="outline"
                          onClick={() => router.push(`/recruiter/applications/${candidate.id}`)}
                        >
                          View
                        </Button>
                      </Td>
                    </Tr>
                  ))}
                </Tbody>
              </Table>
              <Button 
                size="sm" 
                mt={4} 
                variant="outline" 
                width="full"
                onClick={() => router.push('/recruiter/applications')}
              >
                View All Applications
              </Button>
            </CardBody>
          </Card>
        </GridItem>

        <GridItem>
          <Card bg={cardBg} boxShadow="sm" mb={6}>
            <CardBody>
              <Heading size="md" mb={4}>Upcoming Interviews</Heading>
              <Stack divider={<StackDivider />} spacing={4}>
                {UPCOMING_INTERVIEWS.map(interview => (
                  <Flex key={interview.id} align="center">
                    <Avatar size="sm" name={interview.name} src={interview.avatar} mr={3} />
                    <Box flex="1">
                      <Text fontWeight="medium" fontSize="sm">{interview.name}</Text>
                      <Text fontSize="xs" color="gray.500">{interview.position}</Text>
                    </Box>
                    <Box textAlign="right">
                      <Text fontSize="sm" fontWeight="medium">{interview.time}</Text>
                      <Badge size="sm" colorScheme="blue" mt={1}>Video Call</Badge>
                    </Box>
                  </Flex>
                ))}
              </Stack>
              <Button size="sm" mt={4} variant="outline" width="full" leftIcon={<FiCalendar />}>
                View Calendar
              </Button>
            </CardBody>
          </Card>

          <Card bg={cardBg} boxShadow="sm">
            <CardBody>
              <Heading size="md" mb={4}>Quick Actions</Heading>
              <Stack spacing={3}>
                <Button 
                  leftIcon={<FiPlusCircle />} 
                  colorScheme="blue" 
                  size="sm"
                  onClick={() => router.push('/jobs/create')}
                >
                  Post New Job
                </Button>
                <Button 
                  leftIcon={<FiUsers />} 
                  variant="outline" 
                  size="sm"
                  onClick={() => router.push('/recruiter/candidates')}
                >
                  Browse Candidates
                </Button>
                <Button 
                  leftIcon={<FiMessageSquare />} 
                  variant="outline" 
                  size="sm"
                  onClick={() => router.push('/recruiter/interviews/schedule')}
                >
                  Schedule Interview
                </Button>
                <Button 
                  leftIcon={<FiCheckCircle />} 
                  variant="outline" 
                  size="sm"
                  onClick={() => router.push('/recruiter/applications')}
                >
                  Review Applications
                </Button>
              </Stack>
            </CardBody>
          </Card>
        </GridItem>
      </Grid>
    </RecruiterLayout>
  );
};

export default RecruiterDashboard; 