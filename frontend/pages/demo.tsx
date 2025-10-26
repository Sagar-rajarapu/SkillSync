import { useState } from 'react';
import {
  Box,
  Container,
  Heading,
  Text,
  Button,
  VStack,
  HStack,
  Grid,
  GridItem,
  Card,
  CardBody,
  CardHeader,
  SimpleGrid,
  Stat,
  StatLabel,
  StatNumber,
  StatHelpText,
  useColorModeValue,
  Image,
  Flex,
  Badge,
  Avatar,
  Divider,
} from '@chakra-ui/react';
import { FiActivity, FiBriefcase, FiUsers, FiFileText } from 'react-icons/fi';
import { ReactNode } from 'react';

// Define interfaces for component props
interface DemoCardProps {
  icon: ReactNode;
  title: string;
  description: string;
  onClick: () => void;
}

interface FeatureProps {
  title: string;
  description: string;
}

interface ApplicationItemProps {
  title: string;
  company: string;
  status: string;
  date: string;
}

interface JobCardProps {
  title: string;
  applicants: number;
  matched: number;
  daysOpen: number;
}

interface CandidateMatchProps {
  name: string;
  role: string;
  match: number;
  skills: string[];
}

interface MetricCardProps {
  label: string;
  value: number | string;
  change: string;
  isIncrease: boolean;
}

interface PipelineStageProps {
  stage: string;
  count: number;
  color: string;
}

export default function DemoPage(): JSX.Element {
  const [activeDemo, setActiveDemo] = useState<string | null>(null);
  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.700');
  
  const startDemo = (demoType: string): void => {
    setActiveDemo(demoType);
    // In a real scenario, this would load specific demo data
  };
  
  return (
    <Box as="main" py={10}>
      <Container maxW="container.xl">
        <VStack spacing={10} align="stretch">
          {/* Demo Header */}
          <Box textAlign="center">
            <Heading size="2xl" mb={3}>SkillSync Demo</Heading>
            <Text fontSize="xl" color="gray.500">
              Experience the power of our AI-driven applicant tracking system
            </Text>
          </Box>
          
          {/* Demo Selection */}
          {!activeDemo ? (
            <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} spacing={8}>
              <DemoCard
                icon={<FiUsers size={24} />}
                title="Candidate Experience"
                description="See how candidates can create profiles, upload resumes, and track applications"
                onClick={() => startDemo('candidate')}
              />
              <DemoCard
                icon={<FiBriefcase size={24} />}
                title="Recruiter Tools"
                description="Explore our AI-powered candidate matching and workflow automation tools"
                onClick={() => startDemo('recruiter')}
              />
              <DemoCard
                icon={<FiActivity size={24} />}
                title="Analytics Dashboard"
                description="View recruitment metrics, pipeline analytics, and hiring performance"
                onClick={() => startDemo('analytics')}
              />
            </SimpleGrid>
          ) : (
            <Box>
              <Button mb={8} onClick={() => setActiveDemo(null)}>
                ← Back to Demo Selection
              </Button>
              
              {activeDemo === 'candidate' && <CandidateDemo />}
              {activeDemo === 'recruiter' && <RecruiterDemo />}
              {activeDemo === 'analytics' && <AnalyticsDemo />}
            </Box>
          )}
          
          {/* Feature Highlights */}
          {!activeDemo && (
            <Box mt={16}>
              <Heading size="lg" mb={6} textAlign="center">Key Features</Heading>
              <Grid templateColumns={{ base: 'repeat(1, 1fr)', md: 'repeat(2, 1fr)' }} gap={8}>
                <Feature 
                  title="AI-Powered Matching"
                  description="Our advanced algorithms match candidates to jobs based on skills and experience"
                />
                <Feature 
                  title="Seamless Integration"
                  description="Connect with your existing HR tools and workflows"
                />
                <Feature 
                  title="Automated Screening"
                  description="Save time with automated resume parsing and initial candidate screening"
                />
                <Feature 
                  title="Comprehensive Analytics"
                  description="Track your recruitment metrics and optimize your hiring process"
                />
              </Grid>
            </Box>
          )}
        </VStack>
      </Container>
    </Box>
  );
}

// Helper Components
function DemoCard({ icon, title, description, onClick }: DemoCardProps): JSX.Element {
  const cardBg = useColorModeValue('white', 'gray.800');
  
  return (
    <Card 
      bg={cardBg} 
      borderWidth="1px" 
      shadow="md" 
      borderRadius="lg"
      _hover={{ transform: 'translateY(-5px)', shadow: 'lg', transition: 'all 0.3s ease' }}
      cursor="pointer"
      onClick={onClick}
      height="100%"
    >
      <CardBody>
        <VStack spacing={4} align="start">
          <Flex
            w={12}
            h={12}
            align="center"
            justify="center"
            color="white"
            rounded="full"
            bg="blue.500"
          >
            {icon}
          </Flex>
          <Heading size="md">{title}</Heading>
          <Text color="gray.500">{description}</Text>
          <Button variant="ghost" colorScheme="blue" size="sm" mt={2}>
            Try Demo
          </Button>
        </VStack>
      </CardBody>
    </Card>
  );
}

function Feature({ title, description }: FeatureProps): JSX.Element {
  return (
    <HStack align="start" spacing={4}>
      <Box
        p={2}
        bg="blue.500"
        rounded="md"
        color="white"
      >
        <FiFileText size={20} />
      </Box>
      <Box>
        <Heading size="sm" mb={1}>{title}</Heading>
        <Text color="gray.500" fontSize="sm">{description}</Text>
      </Box>
    </HStack>
  );
}

function CandidateDemo(): JSX.Element {
  return (
    <VStack spacing={8} align="stretch">
      <Box textAlign="center">
        <Heading size="lg" mb={2}>Candidate Experience Demo</Heading>
        <Text>See how easy it is for candidates to manage their job search</Text>
      </Box>
      
      {/* Profile Section */}
      <Card>
        <CardHeader>
          <Heading size="md">Candidate Profile</Heading>
        </CardHeader>
        <CardBody>
          <Flex direction={{ base: 'column', md: 'row' }} gap={6}>
            <Box flex="1">
              <VStack align="center" spacing={4}>
                <Avatar size="2xl" name="John Doe" />
                <Heading size="md">John Doe</Heading>
                <Text>Senior Frontend Developer</Text>
                <HStack>
                  <Badge colorScheme="blue">React</Badge>
                  <Badge colorScheme="green">TypeScript</Badge>
                  <Badge colorScheme="purple">Node.js</Badge>
                </HStack>
              </VStack>
            </Box>
            
            <Box flex="2">
              <VStack align="start" spacing={4}>
                <Text>
                  Frontend developer with 5+ years of experience building responsive web applications with modern technologies.
                </Text>
                
                <Heading size="sm">Experience</Heading>
                <Box pl={4} borderLeftWidth="2px" borderColor="blue.500">
                  <Text fontWeight="bold">Senior Frontend Developer</Text>
                  <Text fontSize="sm" color="gray.500">Tech Innovations Inc. • 2021-Present</Text>
                </Box>
                
                <Heading size="sm">Education</Heading>
                <Box pl={4} borderLeftWidth="2px" borderColor="blue.500">
                  <Text fontWeight="bold">B.S. Computer Science</Text>
                  <Text fontSize="sm" color="gray.500">University of Technology • 2018</Text>
                </Box>
              </VStack>
            </Box>
          </Flex>
        </CardBody>
      </Card>
      
      {/* Job Applications */}
      <Card>
        <CardHeader>
          <Heading size="md">Recent Applications</Heading>
        </CardHeader>
        <CardBody>
          <VStack spacing={4} align="stretch">
            <ApplicationItem 
              title="Frontend Developer"
              company="InnoTech Solutions"
              status="Interview Scheduled"
              date="2023-06-15"
            />
            <Divider />
            <ApplicationItem 
              title="UI/UX Developer"
              company="WebDesign Pro"
              status="Application Review"
              date="2023-06-10"
            />
            <Divider />
            <ApplicationItem 
              title="React Developer"
              company="AppWorks Inc."
              status="Assessment Completed"
              date="2023-06-05"
            />
          </VStack>
        </CardBody>
      </Card>
    </VStack>
  );
}

function ApplicationItem({ title, company, status, date }: ApplicationItemProps): JSX.Element {
  let statusColor: string;
  
  switch(status) {
    case 'Interview Scheduled':
      statusColor = 'green';
      break;
    case 'Assessment Completed':
      statusColor = 'blue';
      break;
    default:
      statusColor = 'yellow';
  }
  
  return (
    <Flex justify="space-between" align="center" w="full">
      <Box>
        <Heading size="sm">{title}</Heading>
        <Text fontSize="sm" color="gray.500">{company}</Text>
      </Box>
      <Box>
        <Badge colorScheme={statusColor}>{status}</Badge>
        <Text fontSize="xs" color="gray.500" mt={1}>{date}</Text>
      </Box>
    </Flex>
  );
}

function RecruiterDemo(): JSX.Element {
  return (
    <VStack spacing={8} align="stretch">
      <Box textAlign="center">
        <Heading size="lg" mb={2}>Recruiter Experience Demo</Heading>
        <Text>Discover our powerful tools for streamlining your recruitment process</Text>
      </Box>
      
      {/* Job Listings */}
      <Card>
        <CardHeader>
          <Heading size="md">Active Job Listings</Heading>
        </CardHeader>
        <CardBody>
          <SimpleGrid columns={{ base: 1, md: 3 }} spacing={4}>
            <JobCard
              title="Senior Frontend Developer"
              applicants={12}
              matched={5}
              daysOpen={7}
            />
            <JobCard
              title="DevOps Engineer"
              applicants={8}
              matched={3}
              daysOpen={14}
            />
            <JobCard
              title="Product Manager"
              applicants={18}
              matched={7}
              daysOpen={10}
            />
          </SimpleGrid>
        </CardBody>
      </Card>
      
      {/* Candidate Matching */}
      <Card>
        <CardHeader>
          <Heading size="md">AI-Matched Candidates</Heading>
        </CardHeader>
        <CardBody>
          <VStack spacing={4} align="stretch">
            <CandidateMatch
              name="Sarah Johnson"
              role="Senior Frontend Developer"
              match={92}
              skills={['React', 'TypeScript', 'GraphQL']}
            />
            <Divider />
            <CandidateMatch
              name="Michael Chen"
              role="Senior Frontend Developer"
              match={88}
              skills={['React', 'JavaScript', 'Node.js']}
            />
            <Divider />
            <CandidateMatch
              name="Emily Rodriguez"
              role="Senior Frontend Developer"
              match={84}
              skills={['React', 'Vue.js', 'CSS']}
            />
          </VStack>
        </CardBody>
      </Card>
    </VStack>
  );
}

function JobCard({ title, applicants, matched, daysOpen }: JobCardProps): JSX.Element {
  return (
    <Card variant="outline" size="sm" height="100%">
      <CardBody>
        <VStack spacing={3} align="start">
          <Heading size="sm">{title}</Heading>
          <HStack spacing={4} width="full">
            <Stat size="sm">
              <StatLabel fontSize="xs">Applicants</StatLabel>
              <StatNumber>{applicants}</StatNumber>
            </Stat>
            <Stat size="sm">
              <StatLabel fontSize="xs">Matched</StatLabel>
              <StatNumber color="green.500">{matched}</StatNumber>
            </Stat>
          </HStack>
          <Text fontSize="xs" color="gray.500">Open for {daysOpen} days</Text>
        </VStack>
      </CardBody>
    </Card>
  );
}

function CandidateMatch({ name, role, match, skills }: CandidateMatchProps): JSX.Element {
  let matchColor = 'green.500';
  if (match < 85) matchColor = 'yellow.500';
  
  return (
    <Flex justify="space-between" align="center">
      <HStack spacing={4}>
        <Avatar name={name} size="md" />
        <Box>
          <Heading size="sm">{name}</Heading>
          <Text fontSize="sm" color="gray.500">{role}</Text>
          <HStack mt={1}>
            {skills.map((skill: string) => (
              <Badge key={skill} colorScheme="blue" fontSize="xs">{skill}</Badge>
            ))}
          </HStack>
        </Box>
      </HStack>
      <VStack>
        <Text fontWeight="bold" color={matchColor}>{match}% Match</Text>
        <Button size="sm" colorScheme="blue">View</Button>
      </VStack>
    </Flex>
  );
}

function AnalyticsDemo(): JSX.Element {
  return (
    <VStack spacing={8} align="stretch">
      <Box textAlign="center">
        <Heading size="lg" mb={2}>Analytics Dashboard Demo</Heading>
        <Text>Visualize your hiring metrics and identify opportunities for improvement</Text>
      </Box>
      
      {/* Key Metrics */}
      <SimpleGrid columns={{ base: 1, md: 4 }} spacing={4}>
        <MetricCard
          label="Open Positions"
          value={12}
          change="+2"
          isIncrease={true}
        />
        <MetricCard
          label="Applications"
          value={128}
          change="+37"
          isIncrease={true}
        />
        <MetricCard
          label="Interviews"
          value={24}
          change="+5"
          isIncrease={true}
        />
        <MetricCard
          label="Time to Hire"
          value="18d"
          change="-3d"
          isIncrease={false}
        />
      </SimpleGrid>
      
      {/* Charts */}
      <Card>
        <CardHeader>
          <Heading size="md">Application Sources</Heading>
        </CardHeader>
        <CardBody>
          {/* Placeholder for an actual chart - in a real app we would use Recharts or similar */}
          <Box h="200px" bg="gray.100" borderRadius="md" p={4}>
            <Text textAlign="center" py={8}>Chart Visualization (Placeholder)</Text>
          </Box>
        </CardBody>
      </Card>
      
      <Card>
        <CardHeader>
          <Heading size="md">Recruitment Pipeline</Heading>
        </CardHeader>
        <CardBody>
          {/* Placeholder for pipeline visualization */}
          <SimpleGrid columns={{ base: 1, md: 5 }} spacing={4}>
            <PipelineStage stage="Applications" count={128} color="blue" />
            <PipelineStage stage="Screening" count={64} color="teal" />
            <PipelineStage stage="Interview" count={32} color="cyan" />
            <PipelineStage stage="Assessment" count={16} color="purple" />
            <PipelineStage stage="Offer" count={8} color="green" />
          </SimpleGrid>
        </CardBody>
      </Card>
    </VStack>
  );
}

function MetricCard({ label, value, change, isIncrease }: MetricCardProps): JSX.Element {
  const changeColor = isIncrease ? 'green.500' : 'red.500';
  const changeSymbol = isIncrease ? '↑' : '↓';
  
  return (
    <Card>
      <CardBody>
        <Stat>
          <StatLabel>{label}</StatLabel>
          <StatNumber>{value}</StatNumber>
          <StatHelpText>
            <Text as="span" color={changeColor}>
              {changeSymbol} {change}
            </Text>
            {' from last month'}
          </StatHelpText>
        </Stat>
      </CardBody>
    </Card>
  );
}

function PipelineStage({ stage, count, color }: PipelineStageProps): JSX.Element {
  return (
    <VStack p={4} borderRadius="md" bg={`${color}.50`} borderTopWidth="4px" borderColor={`${color}.500`}>
      <Text fontWeight="bold" color={`${color}.600`}>{stage}</Text>
      <Heading size="md">{count}</Heading>
      <Text fontSize="xs" color="gray.500">candidates</Text>
    </VStack>
  );
} 