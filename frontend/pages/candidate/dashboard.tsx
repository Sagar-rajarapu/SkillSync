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
  Card,
  CardBody,
  Stack,
  StackDivider,
  Badge,
  useColorModeValue,
  Icon,
  Button,
  HStack,
  Progress,
  Tag,
  Circle,
  Divider,
  Link,
} from '@chakra-ui/react';
import { 
  FiBriefcase,
  FiCheckCircle,
  FiSearch,
  FiMessageSquare,
  FiFileText,
  FiStar,
  FiCalendar,
  FiBell,
  FiClock,
  FiArrowRight,
  FiTrendingUp,
  FiMapPin,
} from 'react-icons/fi';
import CandidateLayout from '../../components/layouts/CandidateLayout';
import { UserRole } from '../../types/user';

// Define status types
type ApplicationStatus = 'applied' | 'in_review' | 'interview_scheduled' | 'offer' | 'rejected';

// Mock data
const RECOMMENDED_JOBS = [
  { 
    id: 1, 
    position: 'Full Stack Developer', 
    company: 'Digital Solutions',
    posted: '3 days ago', 
    match: 94,
    logo: 'https://via.placeholder.com/50',
    location: 'Remote',
    salary: '$120K - $150K',
  },
  { 
    id: 2, 
    position: 'React Developer', 
    company: 'WebApp Inc.',
    posted: '1 day ago', 
    match: 88,
    logo: 'https://via.placeholder.com/50',
    location: 'Austin, TX',
    salary: '$100K - $130K',
  },
  { 
    id: 3, 
    position: 'Frontend Engineer', 
    company: 'TechGrowth',
    posted: '5 days ago', 
    match: 82,
    logo: 'https://via.placeholder.com/50',
    location: 'Remote',
    salary: '$110K - $140K',
  },
];

const UPCOMING_INTERVIEWS = [
  { 
    id: 1, 
    position: 'UX Designer', 
    company: 'Creative Design Studio',
    time: 'Tomorrow, 3:00 PM', 
    type: 'video',
    interviewer: 'Sarah Johnson, Design Lead',
  }
];

const SKILLS_ASSESSMENT = [
  { skill: 'React', level: 85 },
  { skill: 'TypeScript', level: 78 },
  { skill: 'Node.js', level: 70 },
  { skill: 'UI/UX Design', level: 65 },
  { skill: 'GraphQL', level: 60 },
];

const MY_APPLICATIONS = [
  { 
    id: 1, 
    position: 'Senior Frontend Developer', 
    company: 'Tech Innovators', 
    applied: '2 days ago',
    status: 'applied' as ApplicationStatus,
  },
  { 
    id: 2, 
    position: 'React Developer', 
    company: 'Digital Solutions', 
    applied: '1 week ago',
    status: 'in_review' as ApplicationStatus,
  },
  { 
    id: 3, 
    position: 'Full Stack Engineer', 
    company: 'WebApp Inc.', 
    applied: '2 weeks ago',
    status: 'interview_scheduled' as ApplicationStatus,
  },
];

const CandidateDashboard = () => {
  // Temporarily disable auth requirement for dashboard access
  const { user } = useAuth();
  const router = useRouter();
  const cardBg = useColorModeValue('white', 'gray.800');
  const statCardBg = useColorModeValue('blue.50', 'blue.900');
  
  // In a real app, these would come from API calls
  const [stats, setStats] = useState({
    activeApplications: 2,
    totalApplications: 8,
    savedJobs: 5,
    profileViews: { count: 12, change: 20 }, // Last 7 days, percent change
  });
  
  // Create mock user if not authenticated
  const displayUser = user || {
    name: 'Test User',
    email: 'test@example.com',
    role: 'candidate'
  };

  const getStatusColor = (status: ApplicationStatus): string => {
    switch(status) {
      case 'applied': return 'blue';
      case 'in_review': return 'purple';
      case 'interview_scheduled': return 'orange';
      case 'offer': return 'green';
      case 'rejected': return 'red';
      default: return 'gray';
    }
  };

  const getStatusText = (status: ApplicationStatus): string => {
    return status.replace(/_/g, ' ');
  };

  return (
    <CandidateLayout>
      <Flex justifyContent="space-between" alignItems="center" mb={8}>
        <Heading size="lg">Candidate Dashboard</Heading>
        <HStack>
          <Button 
            leftIcon={<FiSearch />} 
            colorScheme="blue" 
            onClick={() => router.push('/jobs/search')}
          >
            Find Jobs
          </Button>
        </HStack>
      </Flex>

      {/* Stats Overview */}
      <SimpleGrid columns={{ base: 1, md: 2, lg: 4 }} spacing={6} mb={8}>
        <Stat bg={statCardBg} p={4} borderRadius="lg" boxShadow="sm">
          <StatLabel fontWeight="medium">Active Applications</StatLabel>
          <StatNumber>{stats.activeApplications}</StatNumber>
          <StatHelpText>
            Out of {stats.totalApplications} total applications
          </StatHelpText>
          <Icon as={FiBriefcase} position="absolute" top={4} right={4} boxSize={6} opacity={0.3} />
        </Stat>
        
        <Stat bg={statCardBg} p={4} borderRadius="lg" boxShadow="sm">
          <StatLabel fontWeight="medium">Saved Jobs</StatLabel>
          <StatNumber>{stats.savedJobs}</StatNumber>
          <StatHelpText>
            Jobs you're interested in
          </StatHelpText>
          <Icon as={FiStar} position="absolute" top={4} right={4} boxSize={6} opacity={0.3} />
        </Stat>
        
        <Stat bg={statCardBg} p={4} borderRadius="lg" boxShadow="sm">
          <StatLabel fontWeight="medium">Profile Views</StatLabel>
          <StatNumber>{stats.profileViews.count}</StatNumber>
          <StatHelpText>
            <Icon as={FiTrendingUp} mr={1} />
            {stats.profileViews.change}% from last week
          </StatHelpText>
          <Icon as={FiFileText} position="absolute" top={4} right={4} boxSize={6} opacity={0.3} />
        </Stat>
        
        <Stat bg={statCardBg} p={4} borderRadius="lg" boxShadow="sm">
          <StatLabel fontWeight="medium">Profile Completion</StatLabel>
          <StatNumber>85%</StatNumber>
          <Box mt={2}>
            <Progress value={85} size="xs" colorScheme="green" borderRadius="full" />
          </Box>
          <Button size="xs" colorScheme="blue" variant="link" mt={2}>
            Complete Profile
          </Button>
        </Stat>
      </SimpleGrid>

      <Grid templateColumns={{ base: "1fr", lg: "2fr 1fr" }} gap={6}>
        <GridItem>
          {/* My Applications */}
          <Card bg={cardBg} boxShadow="sm" mb={6}>
            <CardBody>
              <Flex justify="space-between" align="center" mb={4}>
                <Heading size="md">My Applications</Heading>
                <Button size="sm" variant="ghost" rightIcon={<FiArrowRight />}>
                  View All
                </Button>
              </Flex>
              
              {MY_APPLICATIONS.length > 0 ? (
                <Stack divider={<StackDivider />} spacing={4}>
                  {MY_APPLICATIONS.map(application => (
                    <Box key={application.id}>
                      <Flex justify="space-between" align="center">
                        <Box>
                          <Text fontWeight="medium">{application.position}</Text>
                          <Text fontSize="sm" color="gray.500">{application.company}</Text>
                          <HStack mt={1}>
                            <Badge colorScheme={getStatusColor(application.status)}>
                              {getStatusText(application.status)}
                            </Badge>
                            <Text fontSize="xs" color="gray.500">Applied {application.applied}</Text>
                          </HStack>
                        </Box>
                        <Button size="sm" variant="outline">View</Button>
                      </Flex>
                    </Box>
                  ))}
                </Stack>
              ) : (
                <Box textAlign="center" py={6}>
                  <Text color="gray.500">No applications yet</Text>
                  <Button mt={4} colorScheme="blue" leftIcon={<FiSearch />}>
                    Browse Jobs
                  </Button>
                </Box>
              )}
            </CardBody>
          </Card>

          {/* Recommended Jobs */}
          <Card bg={cardBg} boxShadow="sm">
            <CardBody>
              <Flex justify="space-between" align="center" mb={4}>
                <Heading size="md">Recommended Jobs</Heading>
                <Button size="sm" variant="ghost" rightIcon={<FiArrowRight />}>
                  View All
                </Button>
              </Flex>
              
              <Stack divider={<StackDivider />} spacing={4}>
                {RECOMMENDED_JOBS.map(job => (
                  <Box key={job.id}>
                    <Flex justify="space-between">
                      <Box>
                        <Text fontWeight="medium">{job.position}</Text>
                        <Text fontSize="sm" color="gray.500">{job.company}</Text>
                        <HStack mt={1} spacing={2}>
                          <Badge colorScheme="green">
                            {job.match}% Match
                          </Badge>
                          <HStack spacing={1}>
                            <Icon as={FiMapPin} color="gray.500" boxSize={3} />
                            <Text fontSize="xs" color="gray.500">{job.location}</Text>
                          </HStack>
                        </HStack>
                      </Box>
                      <Box>
                        <Text fontSize="sm" fontWeight="medium" color="green.500">
                          {job.salary}
                        </Text>
                        <Text fontSize="xs" color="gray.500" textAlign="right">
                          Posted {job.posted}
                        </Text>
                        <Button size="sm" mt={2} colorScheme="blue" variant="outline">
                          Apply
                        </Button>
                      </Box>
                    </Flex>
                  </Box>
                ))}
              </Stack>
            </CardBody>
          </Card>
        </GridItem>

        <GridItem>
          {/* Upcoming Interviews */}
          <Card bg={cardBg} boxShadow="sm" mb={6}>
            <CardBody>
              <Heading size="md" mb={4}>Upcoming Interviews</Heading>
              
              {UPCOMING_INTERVIEWS.length > 0 ? (
                <Stack divider={<StackDivider />} spacing={4}>
                  {UPCOMING_INTERVIEWS.map(interview => (
                    <Box key={interview.id}>
                      <Text fontWeight="medium">{interview.position}</Text>
                      <Text fontSize="sm" color="gray.500">{interview.company}</Text>
                      <Flex justify="space-between" mt={2} align="center">
                        <HStack>
                          <Icon as={FiCalendar} color="blue.500" />
                          <Text fontSize="sm">{interview.time}</Text>
                        </HStack>
                        <Badge colorScheme="blue">{interview.type}</Badge>
                      </Flex>
                      <Text fontSize="xs" mt={1} color="gray.500">
                        With: {interview.interviewer}
                      </Text>
                      <Button size="sm" colorScheme="blue" mt={2} width="full">
                        Prepare
                      </Button>
                    </Box>
                  ))}
                </Stack>
              ) : (
                <Box textAlign="center" py={6}>
                  <Text color="gray.500">No upcoming interviews</Text>
                </Box>
              )}
            </CardBody>
          </Card>

          {/* Skills Assessment */}
          <Card bg={cardBg} boxShadow="sm">
            <CardBody>
              <Heading size="md" mb={4}>Skills Assessment</Heading>
              <Stack spacing={4}>
                {SKILLS_ASSESSMENT.map((skill, index) => (
                  <Box key={index}>
                    <Flex justify="space-between" mb={1}>
                      <Text fontSize="sm">{skill.skill}</Text>
                      <Text fontSize="sm" fontWeight="bold">{skill.level}%</Text>
                    </Flex>
                    <Progress 
                      value={skill.level} 
                      size="sm" 
                      borderRadius="full"
                      colorScheme={skill.level > 80 ? "green" : skill.level > 60 ? "blue" : "orange"}
                    />
                  </Box>
                ))}
                <Button size="sm" colorScheme="blue" variant="outline" mt={2}>
                  Take Skill Assessment
                </Button>
              </Stack>
            </CardBody>
          </Card>
        </GridItem>
      </Grid>
    </CandidateLayout>
  );
};

export default CandidateDashboard; 