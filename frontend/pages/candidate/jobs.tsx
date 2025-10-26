import React, { useState, useEffect } from 'react';
import {
  Box,
  Container,
  Heading,
  Text,
  SimpleGrid,
  Card,
  CardBody,
  Button,
  Flex,
  Icon,
  Badge,
  Stack,
  HStack,
  VStack,
  Divider,
  Input,
  InputGroup,
  InputLeftElement,
  Select,
  useColorModeValue,
  Tag,
  Checkbox,
  CheckboxGroup,
  Drawer,
  DrawerBody,
  DrawerFooter,
  DrawerHeader,
  DrawerOverlay,
  DrawerContent,
  DrawerCloseButton,
  useDisclosure,
  Avatar,
  AvatarGroup,
} from '@chakra-ui/react';
import { useAuth } from '../../hooks/useAuth';
import { 
  FiSearch, 
  FiFilter, 
  FiMapPin, 
  FiClock, 
  FiDollarSign,
  FiStar,
  FiBookmark,
  FiBriefcase,
  FiUsers,
  FiCalendar,
  FiArrowRight,
} from 'react-icons/fi';
import { UserRole } from '../../types/user';
import RoleGuard from '../../src/components/RoleGuard';
import NextLink from 'next/link';
import { useRouter } from 'next/router';

// Mock data for jobs
const mockJobs = [
  {
    id: 1,
    title: 'Senior Frontend Developer',
    company: 'TechCorp Inc.',
    location: 'San Francisco, CA (Remote)',
    salary: '$120,000 - $150,000',
    type: 'Full-time',
    posted: '2 days ago',
    logo: 'https://via.placeholder.com/150?text=TC',
    description: 'We are looking for an experienced Frontend Developer to join our team. You will be responsible for building user interfaces and implementing features using React, TypeScript, and other modern web technologies.',
    skills: ['React', 'TypeScript', 'Redux', 'CSS3', 'Node.js'],
    matchScore: 92,
    applicants: 24,
    saved: true,
  },
  {
    id: 2,
    title: 'Full Stack Developer',
    company: 'InnovateSoft',
    location: 'Remote',
    salary: '$100,000 - $130,000',
    type: 'Full-time',
    posted: '1 week ago',
    logo: 'https://via.placeholder.com/150?text=IS',
    description: 'Join our dynamic team as a Full Stack Developer. You will work on both frontend and backend aspects of our applications, using modern JavaScript frameworks and Node.js.',
    skills: ['JavaScript', 'React', 'Node.js', 'MongoDB', 'Express'],
    matchScore: 87,
    applicants: 36,
    saved: false,
  },
  {
    id: 3,
    title: 'UX Designer',
    company: 'DesignHub',
    location: 'Austin, TX (Hybrid)',
    salary: '$90,000 - $110,000',
    type: 'Full-time',
    posted: '3 days ago',
    logo: 'https://via.placeholder.com/150?text=DH',
    description: 'We are seeking a talented UX Designer to create amazing user experiences. You will work closely with product managers and developers to design intuitive and engaging interfaces.',
    skills: ['Figma', 'Adobe XD', 'User Research', 'Prototyping', 'UI Design'],
    matchScore: 78,
    applicants: 18,
    saved: false,
  },
  {
    id: 4,
    title: 'DevOps Engineer',
    company: 'CloudSystems',
    location: 'Chicago, IL (On-site)',
    salary: '$110,000 - $140,000',
    type: 'Full-time',
    posted: '5 days ago',
    logo: 'https://via.placeholder.com/150?text=CS',
    description: 'Join our infrastructure team as a DevOps Engineer. You will be responsible for maintaining and improving our cloud infrastructure, CI/CD pipelines, and deployment processes.',
    skills: ['Docker', 'Kubernetes', 'AWS', 'CI/CD', 'Terraform'],
    matchScore: 65,
    applicants: 12,
    saved: false,
  },
  {
    id: 5,
    title: 'Data Scientist',
    company: 'DataInsights',
    location: 'Boston, MA (Hybrid)',
    salary: '$130,000 - $160,000',
    type: 'Full-time',
    posted: '2 days ago',
    logo: 'https://via.placeholder.com/150?text=DI',
    description: 'We are looking for a Data Scientist to join our analytics team. You will analyze complex data sets, build predictive models, and extract actionable insights to drive business decisions.',
    skills: ['Python', 'TensorFlow', 'SQL', 'Data Visualization', 'Machine Learning'],
    matchScore: 82,
    applicants: 29,
    saved: true,
  },
  {
    id: 6,
    title: 'Product Manager',
    company: 'ProductLabs',
    location: 'Seattle, WA (On-site)',
    salary: '$120,000 - $150,000',
    type: 'Full-time',
    posted: '1 day ago',
    logo: 'https://via.placeholder.com/150?text=PL',
    description: 'Join our product team as a Product Manager. You will be responsible for defining product strategy, working with cross-functional teams, and ensuring successful product launches.',
    skills: ['Product Strategy', 'Agile', 'User Stories', 'Market Research', 'Roadmapping'],
    matchScore: 75,
    applicants: 42,
    saved: false,
  },
];

// Job card component
const JobCard = ({ job, onToggleSave, onViewDetails }) => {
  const cardBg = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.700');

  return (
    <Card 
      bg={cardBg} 
      boxShadow="sm" 
      borderWidth="1px" 
      borderColor={borderColor}
      transition="all 0.3s"
      _hover={{ 
        transform: 'translateY(-4px)', 
        boxShadow: 'md',
        borderColor: useColorModeValue('blue.200', 'blue.500'),
      }}
    >
      <CardBody>
        <Flex mb={4}>
          <Avatar 
            size="md" 
            name={job.company} 
            src={job.logo} 
            bg="blue.500"
            mr={4} 
          />
          <Box flex="1">
            <Flex justify="space-between" align="center">
              <Heading size="md" fontWeight="bold">{job.title}</Heading>
              <Button
                size="sm"
                variant="ghost"
                colorScheme={job.saved ? "yellow" : "gray"}
                onClick={() => onToggleSave(job.id)}
                aria-label={job.saved ? "Unsave job" : "Save job"}
              >
                <Icon as={FiBookmark} color={job.saved ? "yellow.500" : "gray.400"} />
              </Button>
            </Flex>
            <Text color="gray.500" fontSize="sm">{job.company}</Text>
          </Box>
        </Flex>

        <HStack spacing={4} mb={3} wrap="wrap">
          <Flex align="center">
            <Icon as={FiMapPin} mr={1} color="gray.500" />
            <Text fontSize="sm">{job.location}</Text>
          </Flex>
          <Flex align="center">
            <Icon as={FiDollarSign} mr={1} color="gray.500" />
            <Text fontSize="sm">{job.salary}</Text>
          </Flex>
          <Flex align="center">
            <Icon as={FiBriefcase} mr={1} color="gray.500" />
            <Text fontSize="sm">{job.type}</Text>
          </Flex>
        </HStack>

        <Text noOfLines={2} mb={4} fontSize="sm">
          {job.description}
        </Text>

        <Flex flexWrap="wrap" gap={2} mb={4}>
          {job.skills.slice(0, 3).map(skill => (
            <Badge key={skill} colorScheme="blue" px={2} py={1}>
              {skill}
            </Badge>
          ))}
          {job.skills.length > 3 && (
            <Badge colorScheme="gray" px={2} py={1}>
              +{job.skills.length - 3} more
            </Badge>
          )}
        </Flex>

        <Divider my={3} />

        <Flex justify="space-between" align="center">
          <HStack>
            <Flex align="center">
              <Icon as={FiUsers} mr={1} color="gray.500" />
              <Text fontSize="xs">{job.applicants} applicants</Text>
            </Flex>
            <Flex align="center">
              <Icon as={FiClock} mr={1} color="gray.500" />
              <Text fontSize="xs">Posted {job.posted}</Text>
            </Flex>
          </HStack>
          <Button 
            size="sm" 
            colorScheme="blue" 
            rightIcon={<FiArrowRight />}
            onClick={() => onViewDetails(job.id)}
          >
            View Details
          </Button>
        </Flex>
        
        {job.matchScore > 0 && (
          <Flex 
            position="absolute" 
            top={0} 
            right={0} 
            bg={job.matchScore > 85 ? "green.500" : job.matchScore > 70 ? "blue.500" : "orange.500"} 
            color="white" 
            px={2} 
            py={1} 
            borderBottomLeftRadius="md"
            fontSize="xs"
            fontWeight="bold"
            align="center"
          >
            <Icon as={FiStar} mr={1} />
            {job.matchScore}% Match
          </Flex>
        )}
      </CardBody>
    </Card>
  );
};

// Job details drawer component
const JobDetailsDrawer = ({ isOpen, onClose, jobId }) => {
  const job = mockJobs.find(j => j.id === jobId);
  const borderColor = useColorModeValue('gray.200', 'gray.700');
  const router = useRouter();
  
  if (!job) return null;
  
  return (
    <Drawer
      isOpen={isOpen}
      placement="right"
      onClose={onClose}
      size="md"
    >
      <DrawerOverlay />
      <DrawerContent>
        <DrawerCloseButton />
        <DrawerHeader borderBottomWidth="1px">
          {job.title}
        </DrawerHeader>

        <DrawerBody>
          <VStack spacing={6} align="stretch">
            <Flex align="center">
              <Avatar 
                size="lg" 
                name={job.company} 
                src={job.logo} 
                bg="blue.500"
                mr={4} 
              />
              <Box>
                <Heading size="md">{job.company}</Heading>
                <Text color="gray.500">{job.location}</Text>
              </Box>
            </Flex>
            
            <HStack spacing={4} wrap="wrap">
              <Flex align="center">
                <Icon as={FiDollarSign} mr={1} color="gray.500" />
                <Text fontSize="sm">{job.salary}</Text>
              </Flex>
              <Flex align="center">
                <Icon as={FiBriefcase} mr={1} color="gray.500" />
                <Text fontSize="sm">{job.type}</Text>
              </Flex>
              <Flex align="center">
                <Icon as={FiCalendar} mr={1} color="gray.500" />
                <Text fontSize="sm">Posted {job.posted}</Text>
              </Flex>
            </HStack>
            
            {job.matchScore > 0 && (
              <Flex 
                bg={useColorModeValue('blue.50', 'blue.900')} 
                p={4} 
                borderRadius="md"
                align="center"
              >
                <Icon as={FiStar} color="yellow.500" boxSize={6} mr={3} />
                <Box>
                  <Text fontWeight="bold">
                    {job.matchScore}% Match with Your Profile
                  </Text>
                  <Text fontSize="sm">
                    Your skills and experience align well with this position.
                  </Text>
                </Box>
              </Flex>
            )}
            
            <Box>
              <Heading size="md" mb={2}>Job Description</Heading>
              <Text whiteSpace="pre-line">{job.description}</Text>
            </Box>
            
            <Box>
              <Heading size="md" mb={2}>Required Skills</Heading>
              <Flex flexWrap="wrap" gap={2}>
                {job.skills.map(skill => (
                  <Badge key={skill} colorScheme="blue" px={2} py={1}>
                    {skill}
                  </Badge>
                ))}
              </Flex>
            </Box>
            
            <Box>
              <Heading size="md" mb={2}>About {job.company}</Heading>
              <Text>
                {job.company} is a leading company in its industry, focused on innovation and growth.
                With a strong team culture and commitment to excellence, it offers great opportunities
                for career development and professional growth.
              </Text>
            </Box>
            
            <Box>
              <Heading size="md" mb={2}>Application Activity</Heading>
              <HStack spacing={4}>
                <Flex align="center">
                  <Icon as={FiUsers} mr={1} color="gray.500" />
                  <Text fontSize="sm">{job.applicants} applicants</Text>
                </Flex>
                <AvatarGroup size="sm" max={3}>
                  <Avatar name="Ryan Florence" src="https://bit.ly/ryan-florence" />
                  <Avatar name="Segun Adebayo" src="https://bit.ly/sage-adebayo" />
                  <Avatar name="Kent Dodds" src="https://bit.ly/kent-c-dodds" />
                  <Avatar name="Prosper Otemuyiwa" src="https://bit.ly/prosper-baba" />
                  <Avatar name="Christian Nwamba" src="https://bit.ly/code-beast" />
                </AvatarGroup>
              </HStack>
            </Box>
          </VStack>
        </DrawerBody>

        <DrawerFooter borderTopWidth="1px">
          <Button variant="outline" mr={3} onClick={onClose}>
            Close
          </Button>
          <Button 
            colorScheme="blue"
            onClick={() => {
              onClose();
              router.push(`/jobs/${job.id}/applications`);
            }}
          >
            Apply Now
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
};

const CandidateJobsPage = () => {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [jobTypeFilter, setJobTypeFilter] = useState([]);
  const [savedFilter, setSavedFilter] = useState(false);
  const [filteredJobs, setFilteredJobs] = useState(mockJobs);
  const [savedJobs, setSavedJobs] = useState(mockJobs.filter(job => job.saved).map(job => job.id));
  const { isOpen, onOpen, onClose } = useDisclosure();
  const [selectedJobId, setSelectedJobId] = useState(null);
  const borderColor = useColorModeValue('gray.200', 'gray.700');
  const filterBg = useColorModeValue('white', 'gray.800');

  // Filter jobs based on search query and filters
  useEffect(() => {
    let result = [...mockJobs];
    
    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(job => 
        job.title.toLowerCase().includes(query) || 
        job.company.toLowerCase().includes(query) ||
        job.description.toLowerCase().includes(query) ||
        job.skills.some(skill => skill.toLowerCase().includes(query))
      );
    }
    
    // Location filter
    if (locationFilter) {
      result = result.filter(job => 
        job.location.toLowerCase().includes(locationFilter.toLowerCase())
      );
    }
    
    // Job type filter
    if (jobTypeFilter.length > 0) {
      result = result.filter(job => 
        jobTypeFilter.some(type => job.type.toLowerCase().includes(type.toLowerCase()))
      );
    }
    
    // Saved jobs filter
    if (savedFilter) {
      result = result.filter(job => savedJobs.includes(job.id));
    }
    
    setFilteredJobs(result);
  }, [searchQuery, locationFilter, jobTypeFilter, savedFilter, savedJobs]);

  // Toggle saved status for a job
  const handleToggleSave = (jobId) => {
    if (savedJobs.includes(jobId)) {
      setSavedJobs(savedJobs.filter(id => id !== jobId));
    } else {
      setSavedJobs([...savedJobs, jobId]);
    }
  };

  // View job details
  const handleViewDetails = (jobId) => {
    setSelectedJobId(jobId);
    onOpen();
  };

  return (
    <RoleGuard allowedRoles={[UserRole.CANDIDATE]}>
      <Container maxW="container.xl" py={8}>
        <Flex justifyContent="space-between" alignItems="center" mb={8}>
          <Box>
            <Heading size="lg">Browse Jobs</Heading>
            <Text color="gray.500">Find your next opportunity</Text>
          </Box>
        </Flex>

        {/* Search and filters */}
        <Flex 
          direction={{ base: "column", md: "row" }} 
          gap={4} 
          mb={8}
          p={4}
          bg={filterBg}
          borderWidth="1px"
          borderColor={borderColor}
          borderRadius="md"
        >
          <InputGroup flex="2">
            <InputLeftElement pointerEvents="none">
              <Icon as={FiSearch} color="gray.400" />
            </InputLeftElement>
            <Input 
              placeholder="Search jobs, skills, or companies..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </InputGroup>
          
          <InputGroup flex="1">
            <InputLeftElement pointerEvents="none">
              <Icon as={FiMapPin} color="gray.400" />
            </InputLeftElement>
            <Input 
              placeholder="Location..." 
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
            />
          </InputGroup>
          
          <Select 
            placeholder="Job Type" 
            flex="1"
            value={jobTypeFilter}
            onChange={(e) => {
              const value = e.target.value;
              if (value) {
                setJobTypeFilter(prev => 
                  prev.includes(value) 
                    ? prev.filter(item => item !== value) 
                    : [...prev, value]
                );
              }
            }}
          >
            <option value="Full-time">Full-time</option>
            <option value="Part-time">Part-time</option>
            <option value="Contract">Contract</option>
            <option value="Internship">Internship</option>
          </Select>
          
          <Checkbox 
            isChecked={savedFilter} 
            onChange={(e) => setSavedFilter(e.target.checked)}
            colorScheme="yellow"
          >
            Saved Jobs
          </Checkbox>
        </Flex>

        {/* Results count */}
        <Flex justify="space-between" align="center" mb={4}>
          <Text>{filteredJobs.length} jobs found</Text>
          <Select width="200px" defaultValue="relevance">
            <option value="relevance">Sort by: Relevance</option>
            <option value="date">Sort by: Date</option>
            <option value="match">Sort by: Match Score</option>
          </Select>
        </Flex>

        {/* Job listings */}
        {filteredJobs.length > 0 ? (
          <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} spacing={6}>
            {filteredJobs.map(job => (
              <JobCard 
                key={job.id} 
                job={{
                  ...job,
                  saved: savedJobs.includes(job.id)
                }} 
                onToggleSave={handleToggleSave}
                onViewDetails={handleViewDetails}
              />
            ))}
          </SimpleGrid>
        ) : (
          <Flex 
            direction="column" 
            align="center" 
            justify="center" 
            p={10}
            bg={filterBg}
            borderWidth="1px"
            borderColor={borderColor}
            borderRadius="md"
          >
            <Icon as={FiBriefcase} boxSize={12} color="gray.400" mb={4} />
            <Heading size="md" mb={2}>No jobs found</Heading>
            <Text textAlign="center" mb={4}>
              Try adjusting your search criteria or filters to see more results.
            </Text>
            <Button 
              colorScheme="blue" 
              onClick={() => {
                setSearchQuery('');
                setLocationFilter('');
                setJobTypeFilter([]);
                setSavedFilter(false);
              }}
            >
              Clear Filters
            </Button>
          </Flex>
        )}

        {/* Job details drawer */}
        <JobDetailsDrawer 
          isOpen={isOpen} 
          onClose={onClose} 
          jobId={selectedJobId} 
        />
      </Container>
    </RoleGuard>
  );
};

export default CandidateJobsPage; 