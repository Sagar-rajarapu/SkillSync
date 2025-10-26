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
  TagLabel,
  Checkbox,
  Avatar,
  Progress,
  Tabs,
  TabList,
  TabPanels,
  Tab,
  TabPanel,
  Drawer,
  DrawerBody,
  DrawerFooter,
  DrawerHeader,
  DrawerOverlay,
  DrawerContent,
  DrawerCloseButton,
  useDisclosure,
  List,
  ListItem,
  ListIcon,
} from '@chakra-ui/react';
import { useAuth } from '../../hooks/useAuth';
import { 
  FiSearch, 
  FiFilter, 
  FiMapPin, 
  FiStar, 
  FiBookmark,
  FiUser,
  FiBriefcase,
  FiFileText,
  FiMail,
  FiPhone,
  FiCalendar,
  FiCheckCircle,
  FiXCircle,
  FiMessageSquare,
  FiDownload,
  FiCode,
  FiArrowRight,
  FiPlusCircle,
} from 'react-icons/fi';
import { UserRole } from '../../types/user';
import RoleGuard from '../../src/components/RoleGuard';
import NextLink from 'next/link';
import { useRouter } from 'next/router';

// Mock data for candidates
const mockCandidates = [
  {
    id: 1,
    name: 'Sarah Johnson',
    title: 'Senior Frontend Developer',
    location: 'San Francisco, CA',
    experience: '7 years',
    education: 'BS Computer Science',
    skills: ['React', 'TypeScript', 'Redux', 'CSS3', 'Node.js'],
    matchScore: 92,
    lastActive: '2 days ago',
    email: 'sarah.johnson@example.com',
    phone: '(555) 123-4567',
    avatar: 'https://randomuser.me/api/portraits/women/44.jpg',
    saved: true,
    summary: 'Experienced frontend developer with a strong focus on React and TypeScript. Passionate about creating clean, efficient, and user-friendly interfaces.',
    openToWork: true,
  },
  {
    id: 2,
    name: 'Michael Chen',
    title: 'Full Stack Developer',
    location: 'Seattle, WA',
    experience: '5 years',
    education: 'MS Software Engineering',
    skills: ['JavaScript', 'React', 'Node.js', 'MongoDB', 'Express'],
    matchScore: 87,
    lastActive: '1 day ago',
    email: 'michael.chen@example.com',
    phone: '(555) 234-5678',
    avatar: 'https://randomuser.me/api/portraits/men/32.jpg',
    saved: false,
    summary: 'Full stack developer with expertise in MERN stack. Focused on building scalable web applications with modern JavaScript technologies.',
    openToWork: true,
  },
  {
    id: 3,
    name: 'Emily Rodriguez',
    title: 'UX Designer',
    location: 'Austin, TX',
    experience: '4 years',
    education: 'BFA Design',
    skills: ['Figma', 'Adobe XD', 'User Research', 'Prototyping', 'UI Design'],
    matchScore: 78,
    lastActive: '3 days ago',
    email: 'emily.rodriguez@example.com',
    phone: '(555) 345-6789',
    avatar: 'https://randomuser.me/api/portraits/women/67.jpg',
    saved: true,
    summary: 'Creative UX designer with a background in visual design and user research. Passionate about creating intuitive and engaging user experiences.',
    openToWork: false,
  },
  {
    id: 4,
    name: 'David Kim',
    title: 'DevOps Engineer',
    location: 'Chicago, IL',
    experience: '3 years',
    education: 'BS Information Systems',
    skills: ['Docker', 'Kubernetes', 'AWS', 'CI/CD', 'Terraform'],
    matchScore: 65,
    lastActive: '5 days ago',
    email: 'david.kim@example.com',
    phone: '(555) 456-7890',
    avatar: 'https://randomuser.me/api/portraits/men/75.jpg',
    saved: false,
    summary: 'DevOps engineer focused on cloud infrastructure and automation. Experienced in containerization and CI/CD pipelines.',
    openToWork: true,
  },
  {
    id: 5,
    name: 'Lisa Wang',
    title: 'Data Scientist',
    location: 'Boston, MA',
    experience: '6 years',
    education: 'PhD Computer Science',
    skills: ['Python', 'TensorFlow', 'SQL', 'Data Visualization', 'Machine Learning'],
    matchScore: 82,
    lastActive: '2 days ago',
    email: 'lisa.wang@example.com',
    phone: '(555) 567-8901',
    avatar: 'https://randomuser.me/api/portraits/women/50.jpg',
    saved: false,
    summary: 'Data scientist with a PhD in Computer Science. Specialized in machine learning algorithms and data analysis for business intelligence.',
    openToWork: true,
  },
  {
    id: 6,
    name: 'James Wilson',
    title: 'Backend Developer',
    location: 'Denver, CO',
    experience: '4 years',
    education: 'MS Computer Engineering',
    skills: ['Java', 'Spring Boot', 'Microservices', 'PostgreSQL', 'Docker'],
    matchScore: 76,
    lastActive: '1 week ago',
    email: 'james.wilson@example.com',
    phone: '(555) 678-9012',
    avatar: 'https://randomuser.me/api/portraits/men/22.jpg',
    saved: false,
    summary: 'Backend developer specializing in Java and Spring Boot. Experienced in designing and implementing microservices architecture.',
    openToWork: true,
  },
];

// Mock job positions for filtering
const mockJobs = [
  { id: 1, title: 'Senior Frontend Developer', department: 'Engineering', location: 'San Francisco, CA' },
  { id: 2, title: 'Full Stack Developer', department: 'Engineering', location: 'Remote' },
  { id: 3, title: 'UX Designer', department: 'Design', location: 'Austin, TX' },
  { id: 4, title: 'DevOps Engineer', department: 'Infrastructure', location: 'Chicago, IL' },
  { id: 5, title: 'Data Scientist', department: 'Data', location: 'Boston, MA' },
];

// Types for candidates and props
interface Candidate {
  id: number;
  name: string;
  title: string;
  location: string;
  experience: string;
  education: string;
  skills: string[];
  matchScore: number;
  lastActive: string;
  email: string;
  phone: string;
  avatar: string;
  saved: boolean;
  summary: string;
  openToWork: boolean;
}

interface CandidateCardProps {
  candidate: Candidate;
  onToggleSave: (id: number) => void;
  onViewProfile: (id: number) => void;
}

interface CandidateProfileDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  candidateId?: number | null;
}

// Candidate card component
const CandidateCard: React.FC<CandidateCardProps> = ({ candidate, onToggleSave, onViewProfile }) => {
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
            name={candidate.name} 
            src={candidate.avatar} 
            mr={4} 
          />
          <Box flex="1">
            <Flex justify="space-between" align="center">
              <Heading size="md" fontWeight="bold">{candidate.name}</Heading>
              <Button
                size="sm"
                variant="ghost"
                colorScheme={candidate.saved ? "yellow" : "gray"}
                onClick={() => onToggleSave(candidate.id)}
                aria-label={candidate.saved ? "Unsave candidate" : "Save candidate"}
              >
                <Icon as={FiBookmark} color={candidate.saved ? "yellow.500" : "gray.400"} />
              </Button>
            </Flex>
            <Text color="gray.500" fontSize="sm">{candidate.title}</Text>
          </Box>
        </Flex>

        <HStack spacing={4} mb={3} wrap="wrap">
          <Flex align="center">
            <Icon as={FiMapPin} mr={1} color="gray.500" />
            <Text fontSize="sm">{candidate.location}</Text>
          </Flex>
          <Flex align="center">
            <Icon as={FiBriefcase} mr={1} color="gray.500" />
            <Text fontSize="sm">{candidate.experience}</Text>
          </Flex>
          {candidate.openToWork && (
            <Badge colorScheme="green" variant="subtle">
              Open to Work
            </Badge>
          )}
        </HStack>

        <Text noOfLines={2} mb={4} fontSize="sm">
          {candidate.summary}
        </Text>

        <Flex flexWrap="wrap" gap={2} mb={4}>
          {candidate.skills.slice(0, 3).map(skill => (
            <Badge key={skill} colorScheme="blue" px={2} py={1}>
              {skill}
            </Badge>
          ))}
          {candidate.skills.length > 3 && (
            <Badge colorScheme="gray" px={2} py={1}>
              +{candidate.skills.length - 3} more
            </Badge>
          )}
        </Flex>

        <Divider my={3} />

        <Flex justify="space-between" align="center">
          <Flex align="center">
            <Icon as={FiCalendar} mr={1} color="gray.500" />
            <Text fontSize="xs">Active {candidate.lastActive}</Text>
          </Flex>
          <Button 
            size="sm" 
            colorScheme="blue" 
            rightIcon={<FiArrowRight />}
            onClick={() => onViewProfile(candidate.id)}
          >
            View Profile
          </Button>
        </Flex>
        
        {candidate.matchScore > 0 && (
          <Flex 
            position="absolute" 
            top={0} 
            right={0} 
            bg={candidate.matchScore > 85 ? "green.500" : candidate.matchScore > 70 ? "blue.500" : "orange.500"} 
            color="white" 
            px={2} 
            py={1} 
            borderBottomLeftRadius="md"
            fontSize="xs"
            fontWeight="bold"
            align="center"
          >
            <Icon as={FiStar} mr={1} />
            {candidate.matchScore}% Match
          </Flex>
        )}
      </CardBody>
    </Card>
  );
};

// Candidate profile drawer component
const CandidateProfileDrawer: React.FC<CandidateProfileDrawerProps> = ({ isOpen, onClose, candidateId }) => {
  const candidate = mockCandidates.find(c => c.id === candidateId);
  const borderColor = useColorModeValue('gray.200', 'gray.700');
  const router = useRouter();
  
  if (!candidate) return null;
  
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
          Candidate Profile
        </DrawerHeader>

        <DrawerBody>
          <VStack spacing={6} align="stretch">
            <Flex align="center">
              <Avatar 
                size="xl" 
                name={candidate.name} 
                src={candidate.avatar} 
                mr={4} 
              />
              <Box>
                <Heading size="md">{candidate.name}</Heading>
                <Text color="gray.500">{candidate.title}</Text>
                {candidate.openToWork && (
                  <Badge colorScheme="green" mt={1}>Open to Work</Badge>
                )}
              </Box>
            </Flex>
            
            <HStack spacing={4} wrap="wrap">
              <Flex align="center">
                <Icon as={FiMapPin} mr={1} color="gray.500" />
                <Text fontSize="sm">{candidate.location}</Text>
              </Flex>
              <Flex align="center">
                <Icon as={FiBriefcase} mr={1} color="gray.500" />
                <Text fontSize="sm">{candidate.experience}</Text>
              </Flex>
              <Flex align="center">
                <Icon as={FiCalendar} mr={1} color="gray.500" />
                <Text fontSize="sm">Active {candidate.lastActive}</Text>
              </Flex>
            </HStack>
            
            {candidate.matchScore > 0 && (
              <Flex 
                bg={useColorModeValue('blue.50', 'blue.900')} 
                p={4} 
                borderRadius="md"
                align="center"
              >
                <Icon as={FiStar} color="yellow.500" boxSize={6} mr={3} />
                <Box>
                  <Text fontWeight="bold">
                    {candidate.matchScore}% Match for Current Job
                  </Text>
                  <Text fontSize="sm">
                    This candidate's skills and experience align well with your open position.
                  </Text>
                </Box>
              </Flex>
            )}
            
            <Tabs colorScheme="blue" isLazy>
              <TabList>
                <Tab>Overview</Tab>
                <Tab>Experience</Tab>
                <Tab>Skills</Tab>
                <Tab>Contact</Tab>
              </TabList>

              <TabPanels>
                {/* Overview Tab */}
                <TabPanel px={0}>
                  <Box>
                    <Heading size="md" mb={2}>Summary</Heading>
                    <Text mb={4}>{candidate.summary}</Text>
                  </Box>
                  
                  <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4} mb={4}>
                    <Box>
                      <Heading size="sm" mb={2}>Education</Heading>
                      <Text>{candidate.education}</Text>
                    </Box>
                    <Box>
                      <Heading size="sm" mb={2}>Experience</Heading>
                      <Text>{candidate.experience}</Text>
                    </Box>
                  </SimpleGrid>
                  
                  <Box>
                    <Heading size="sm" mb={2}>Top Skills</Heading>
                    <Flex flexWrap="wrap" gap={2}>
                      {candidate.skills.map(skill => (
                        <Badge key={skill} colorScheme="blue" px={2} py={1}>
                          {skill}
                        </Badge>
                      ))}
                    </Flex>
                  </Box>
                </TabPanel>

                {/* Experience Tab */}
                <TabPanel px={0}>
                  <List spacing={4}>
                    <ListItem>
                      <Flex>
                        <Box mr={4} mt={1}>
                          <Icon as={FiBriefcase} color="blue.500" />
                        </Box>
                        <Box>
                          <Text fontWeight="bold">Senior Developer</Text>
                          <Text fontSize="sm" color="gray.500">Tech Company • 2020 - Present</Text>
                          <Text mt={1}>
                            Led development of key features for the company's main product.
                            Collaborated with cross-functional teams to implement new technologies.
                            Mentored junior developers and conducted code reviews.
                          </Text>
                        </Box>
                      </Flex>
                    </ListItem>
                    <ListItem>
                      <Flex>
                        <Box mr={4} mt={1}>
                          <Icon as={FiBriefcase} color="blue.500" />
                        </Box>
                        <Box>
                          <Text fontWeight="bold">Developer</Text>
                          <Text fontSize="sm" color="gray.500">Previous Company • 2017 - 2020</Text>
                          <Text mt={1}>
                            Developed and maintained web applications using modern frameworks.
                            Implemented CI/CD pipelines to improve deployment efficiency.
                            Worked closely with designers to create responsive UI components.
                          </Text>
                        </Box>
                      </Flex>
                    </ListItem>
                    <ListItem>
                      <Flex>
                        <Box mr={4} mt={1}>
                          <Icon as={FiFileText} color="blue.500" />
                        </Box>
                        <Box>
                          <Text fontWeight="bold">{candidate.education}</Text>
                          <Text fontSize="sm" color="gray.500">University Name • 2017</Text>
                          <Text mt={1}>
                            Graduated with honors. Focused on software engineering and data structures.
                          </Text>
                        </Box>
                      </Flex>
                    </ListItem>
                  </List>
                </TabPanel>

                {/* Skills Tab */}
                <TabPanel px={0}>
                  <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
                    {candidate.skills.map(skill => (
                      <Flex key={skill} justify="space-between" align="center" mb={2}>
                        <Text>{skill}</Text>
                        <Progress 
                          value={Math.floor(Math.random() * 40) + 60} 
                          size="sm" 
                          colorScheme="blue" 
                          width="120px"
                          borderRadius="full"
                        />
                      </Flex>
                    ))}
                  </SimpleGrid>
                </TabPanel>

                {/* Contact Tab */}
                <TabPanel px={0}>
                  <List spacing={4}>
                    <ListItem>
                      <Flex align="center">
                        <Icon as={FiMail} color="blue.500" mr={3} />
                        <Text>{candidate.email}</Text>
                      </Flex>
                    </ListItem>
                    <ListItem>
                      <Flex align="center">
                        <Icon as={FiPhone} color="blue.500" mr={3} />
                        <Text>{candidate.phone}</Text>
                      </Flex>
                    </ListItem>
                    <ListItem>
                      <Flex align="center">
                        <Icon as={FiMapPin} color="blue.500" mr={3} />
                        <Text>{candidate.location}</Text>
                      </Flex>
                    </ListItem>
                  </List>
                </TabPanel>
              </TabPanels>
            </Tabs>
          </VStack>
        </DrawerBody>

        <DrawerFooter borderTopWidth="1px">
          <Button variant="outline" mr={3} onClick={onClose}>
            Close
          </Button>
          <Button 
            colorScheme="blue"
            leftIcon={<FiMessageSquare />}
            mr={3}
          >
            Contact
          </Button>
          <Button 
            colorScheme="green"
            leftIcon={<FiPlusCircle />}
          >
            Add to Pipeline
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
};

const RecruiterCandidatesPage = () => {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [skillsFilter, setSkillsFilter] = useState<string[]>([]);
  const [jobFilter, setJobFilter] = useState('');
  const [savedFilter, setSavedFilter] = useState(false);
  const [openToWorkFilter, setOpenToWorkFilter] = useState(false);
  const [filteredCandidates, setFilteredCandidates] = useState(mockCandidates);
  const [savedCandidates, setSavedCandidates] = useState(
    mockCandidates.filter(candidate => candidate.saved).map(candidate => candidate.id)
  );
  const { isOpen, onOpen, onClose } = useDisclosure();
  const [selectedCandidateId, setSelectedCandidateId] = useState(null);
  const borderColor = useColorModeValue('gray.200', 'gray.700');
  const filterBg = useColorModeValue('white', 'gray.800');

  // Filter candidates based on search query and filters
  useEffect(() => {
    let result = [...mockCandidates];
    
    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(candidate => 
        candidate.name.toLowerCase().includes(query) || 
        candidate.title.toLowerCase().includes(query) ||
        candidate.summary.toLowerCase().includes(query) ||
        candidate.skills.some(skill => skill.toLowerCase().includes(query))
      );
    }
    
    // Location filter
    if (locationFilter) {
      result = result.filter(candidate => 
        candidate.location.toLowerCase().includes(locationFilter.toLowerCase())
      );
    }
    
    // Skills filter
    if (skillsFilter.length > 0) {
      result = result.filter(candidate => 
        skillsFilter.some(skill => 
          candidate.skills.some(candidateSkill => 
            candidateSkill.toLowerCase().includes(skill.toLowerCase())
          )
        )
      );
    }
    
    // Job filter
    if (jobFilter) {
      const job = mockJobs.find(j => j.id === parseInt(jobFilter));
      if (job) {
        // Simple matching based on job title keywords
        const keywords = job.title.toLowerCase().split(' ');
        result = result.filter(candidate => 
          keywords.some(keyword => 
            candidate.title.toLowerCase().includes(keyword) ||
            candidate.skills.some(skill => skill.toLowerCase().includes(keyword))
          )
        );
      }
    }
    
    // Saved candidates filter
    if (savedFilter) {
      result = result.filter(candidate => savedCandidates.includes(candidate.id));
    }
    
    // Open to work filter
    if (openToWorkFilter) {
      result = result.filter(candidate => candidate.openToWork);
    }
    
    setFilteredCandidates(result);
  }, [searchQuery, locationFilter, skillsFilter, jobFilter, savedFilter, openToWorkFilter, savedCandidates]);

  // Toggle saved status for a candidate
  const handleToggleSave = (candidateId: number) => {
    if (savedCandidates.includes(candidateId)) {
      setSavedCandidates(savedCandidates.filter(id => id !== candidateId));
    } else {
      setSavedCandidates([...savedCandidates, candidateId]);
    }
  };

  // View candidate profile
  const handleViewProfile = (candidateId: number) => {
    setSelectedCandidateId(candidateId as any);
    onOpen();
  };

  // Add a skill filter
  const addSkillFilter = (skill: string) => {
    if (!skillsFilter.includes(skill)) {
      setSkillsFilter([...skillsFilter, skill]);
    }
  };

  // Remove a skill filter
  const removeSkillFilter = (skill: string) => {
    setSkillsFilter(skillsFilter.filter(s => s !== skill));
  };

  return (
    <RoleGuard allowedRoles={[UserRole.RECRUITER, UserRole.ADMIN]}>
      <Container maxW="container.xl" py={8}>
        <Flex justifyContent="space-between" alignItems="center" mb={8}>
          <Box>
            <Heading size="lg">Candidate Search</Heading>
            <Text color="gray.500">Find the perfect candidates for your open positions</Text>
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
              placeholder="Search candidates, skills, or titles..." 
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
            placeholder="Match with Job" 
            flex="1"
            value={jobFilter}
            onChange={(e) => setJobFilter(e.target.value)}
          >
            {mockJobs.map(job => (
              <option key={job.id} value={job.id}>
                {job.title}
              </option>
            ))}
          </Select>
        </Flex>

        {/* Additional filters */}
        <Flex mb={4} wrap="wrap" gap={4}>
          <Box>
            <Text fontSize="sm" fontWeight="medium" mb={2}>Filter by skills:</Text>
            <Flex flexWrap="wrap" gap={2}>
              {skillsFilter.map(skill => (
                <Tag key={skill} size="md" borderRadius="full" variant="solid" colorScheme="blue">
                  <TagLabel>{skill}</TagLabel>
                  <Button 
                    size="xs" 
                    ml={1} 
                    onClick={() => removeSkillFilter(skill)}
                    variant="unstyled"
                    lineHeight={1}
                  >
                    ×
                  </Button>
                </Tag>
              ))}
              <Button 
                size="xs" 
                leftIcon={<FiPlusCircle />} 
                variant="outline"
                onClick={() => {
                  const newSkill = prompt('Enter a skill to filter by:');
                  if (newSkill) addSkillFilter(newSkill);
                }}
              >
                Add Skill
              </Button>
            </Flex>
          </Box>
          
          <Checkbox 
            isChecked={savedFilter} 
            onChange={(e) => setSavedFilter(e.target.checked)}
            colorScheme="yellow"
          >
            Saved Candidates
          </Checkbox>
          
          <Checkbox 
            isChecked={openToWorkFilter} 
            onChange={(e) => setOpenToWorkFilter(e.target.checked)}
            colorScheme="green"
          >
            Open to Work
          </Checkbox>
        </Flex>

        {/* Results count */}
        <Flex justify="space-between" align="center" mb={4}>
          <Text>{filteredCandidates.length} candidates found</Text>
          <Select width="200px" defaultValue="match">
            <option value="match">Sort by: Match Score</option>
            <option value="recent">Sort by: Most Recent</option>
            <option value="experience">Sort by: Experience</option>
          </Select>
        </Flex>

        {/* Candidate listings */}
        {filteredCandidates.length > 0 ? (
          <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} spacing={6}>
            {filteredCandidates.map(candidate => (
              <CandidateCard 
                key={candidate.id} 
                candidate={{
                  ...candidate,
                  saved: savedCandidates.includes(candidate.id)
                }} 
                onToggleSave={handleToggleSave}
                onViewProfile={handleViewProfile}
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
            <Icon as={FiUser} boxSize={12} color="gray.400" mb={4} />
            <Heading size="md" mb={2}>No candidates found</Heading>
            <Text textAlign="center" mb={4}>
              Try adjusting your search criteria or filters to see more results.
            </Text>
            <Button 
              colorScheme="blue" 
              onClick={() => {
                setSearchQuery('');
                setLocationFilter('');
                setSkillsFilter([]);
                setJobFilter('');
                setSavedFilter(false);
                setOpenToWorkFilter(false);
              }}
            >
              Clear Filters
            </Button>
          </Flex>
        )}

        {/* Candidate profile drawer */}
        <CandidateProfileDrawer 
          isOpen={isOpen} 
          onClose={onClose} 
          candidateId={selectedCandidateId} 
        />
      </Container>
    </RoleGuard>
  );
};

export default RecruiterCandidatesPage; 