import React, { useState } from 'react';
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
  Avatar,
  Progress,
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
  TagCloseButton,
  Tabs,
  TabList,
  TabPanels,
  Tab,
  TabPanel,
  Checkbox,
  FormControl,
  FormLabel,
  Textarea,
  Switch,
} from '@chakra-ui/react';
import { useAuth } from '../src/contexts/AuthContext';
import { 
  FiSearch, 
  FiFilter, 
  FiCheckCircle, 
  FiXCircle, 
  FiClock, 
  FiAlertCircle,
  FiStar,
  FiUser,
  FiPlusCircle,
  FiSettings,
  FiBriefcase,
  FiCode,
  FiMessageSquare,
  FiFileText,
} from 'react-icons/fi';
import { UserRole } from '../types/user';
import RoleGuard from '../src/components/RoleGuard';

// Mock data for candidates
const mockCandidates = [
  {
    id: 1,
    name: 'Sarah Johnson',
    position: 'Senior Frontend Developer',
    matchScore: 92,
    status: 'recommended',
    avatar: 'https://randomuser.me/api/portraits/women/44.jpg',
    skills: ['React', 'TypeScript', 'Redux', 'CSS3', 'Node.js'],
    experience: '7 years',
    education: 'BS Computer Science',
    location: 'San Francisco, CA',
    lastActivity: '2 days ago',
  },
  {
    id: 2,
    name: 'Michael Chen',
    position: 'Full Stack Developer',
    matchScore: 87,
    status: 'recommended',
    avatar: 'https://randomuser.me/api/portraits/men/32.jpg',
    skills: ['JavaScript', 'React', 'Node.js', 'MongoDB', 'Express'],
    experience: '5 years',
    education: 'MS Software Engineering',
    location: 'Seattle, WA',
    lastActivity: '1 day ago',
  },
  {
    id: 3,
    name: 'Emily Rodriguez',
    position: 'UX Designer',
    matchScore: 78,
    status: 'review',
    avatar: 'https://randomuser.me/api/portraits/women/67.jpg',
    skills: ['Figma', 'Adobe XD', 'User Research', 'Prototyping', 'UI Design'],
    experience: '4 years',
    education: 'BFA Design',
    location: 'Austin, TX',
    lastActivity: '3 days ago',
  },
  {
    id: 4,
    name: 'David Kim',
    position: 'DevOps Engineer',
    matchScore: 65,
    status: 'rejected',
    avatar: 'https://randomuser.me/api/portraits/men/75.jpg',
    skills: ['Docker', 'Kubernetes', 'AWS', 'CI/CD', 'Terraform'],
    experience: '3 years',
    education: 'BS Information Systems',
    location: 'Chicago, IL',
    lastActivity: '5 days ago',
  },
  {
    id: 5,
    name: 'Lisa Wang',
    position: 'Data Scientist',
    matchScore: 82,
    status: 'review',
    avatar: 'https://randomuser.me/api/portraits/women/50.jpg',
    skills: ['Python', 'TensorFlow', 'SQL', 'Data Visualization', 'Machine Learning'],
    experience: '6 years',
    education: 'PhD Computer Science',
    location: 'Boston, MA',
    lastActivity: '2 days ago',
  },
];

// Mock job positions
const mockJobs = [
  { id: 1, title: 'Senior Frontend Developer', department: 'Engineering', location: 'San Francisco, CA' },
  { id: 2, title: 'Full Stack Developer', department: 'Engineering', location: 'Remote' },
  { id: 3, title: 'UX Designer', department: 'Design', location: 'Austin, TX' },
  { id: 4, title: 'DevOps Engineer', department: 'Infrastructure', location: 'Chicago, IL' },
  { id: 5, title: 'Data Scientist', department: 'Data', location: 'Boston, MA' },
];

// Status badge component
const StatusBadge = ({ status }) => {
  const getColor = () => {
    switch (status) {
      case 'recommended': return 'green';
      case 'review': return 'orange';
      case 'rejected': return 'red';
      default: return 'gray';
    }
  };

  const getLabel = () => {
    switch (status) {
      case 'recommended': return 'Recommended';
      case 'review': return 'Needs Review';
      case 'rejected': return 'Not a Match';
      default: return 'Pending';
    }
  };

  return (
    <Badge colorScheme={getColor()} fontSize="xs" px={2} py={1} borderRadius="full">
      {getLabel()}
    </Badge>
  );
};

const ScreeningPage = () => {
  const { user } = useAuth();
  const [selectedJob, setSelectedJob] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [filterTags, setFilterTags] = useState(['React', 'JavaScript']);
  const cardBg = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.700');

  // Filter candidates based on search and tags
  const filteredCandidates = mockCandidates.filter(candidate => {
    // Filter by search query
    if (searchQuery && !candidate.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !candidate.position.toLowerCase().includes(searchQuery.toLowerCase())) {
      return false;
    }
    
    // Filter by tags (at least one tag must match)
    if (filterTags.length > 0) {
      const hasMatchingSkill = candidate.skills.some(skill => 
        filterTags.includes(skill)
      );
      if (!hasMatchingSkill) return false;
    }
    
    return true;
  });

  // Add a filter tag
  const addFilterTag = (tag) => {
    if (!filterTags.includes(tag)) {
      setFilterTags([...filterTags, tag]);
    }
  };

  // Remove a filter tag
  const removeFilterTag = (tag) => {
    setFilterTags(filterTags.filter(t => t !== tag));
  };

  // Get the selected job details
  const selectedJobDetails = mockJobs.find(job => job.id === selectedJob);

  return (
    <RoleGuard allowedRoles={[UserRole.RECRUITER, UserRole.ADMIN]}>
      <Container maxW="container.xl" py={8}>
        <Flex justifyContent="space-between" alignItems="center" mb={8}>
          <Box>
            <Heading size="lg">AI-Powered Candidate Screening</Heading>
            <Text color="gray.500">Let our AI help you find the perfect candidates</Text>
          </Box>
          <HStack>
            <Select 
              width="250px" 
              value={selectedJob}
              onChange={(e) => setSelectedJob(Number(e.target.value))}
            >
              {mockJobs.map(job => (
                <option key={job.id} value={job.id}>
                  {job.title} - {job.location}
                </option>
              ))}
            </Select>
            <Button leftIcon={<FiSettings />} variant="outline">
              Settings
            </Button>
          </HStack>
        </Flex>

        {/* Main content */}
        <SimpleGrid columns={{ base: 1, lg: 3 }} spacing={6}>
          {/* Left column - Filters and candidate list */}
          <Box gridColumn="span 1">
            <VStack spacing={4} align="stretch">
              {/* Search and filters */}
              <Card bg={cardBg} boxShadow="sm" borderWidth="1px" borderColor={borderColor}>
                <CardBody>
                  <VStack spacing={4} align="stretch">
                    <InputGroup>
                      <InputLeftElement pointerEvents="none">
                        <Icon as={FiSearch} color="gray.400" />
                      </InputLeftElement>
                      <Input 
                        placeholder="Search candidates..." 
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                      />
                    </InputGroup>
                    
                    <Box>
                      <Text fontSize="sm" fontWeight="medium" mb={2}>Filter by skills:</Text>
                      <Flex flexWrap="wrap" gap={2}>
                        {filterTags.map(tag => (
                          <Tag key={tag} size="md" borderRadius="full" variant="solid" colorScheme="blue">
                            <TagLabel>{tag}</TagLabel>
                            <TagCloseButton onClick={() => removeFilterTag(tag)} />
                          </Tag>
                        ))}
                        <Button 
                          size="xs" 
                          leftIcon={<FiPlusCircle />} 
                          variant="ghost"
                          onClick={() => {
                            const newSkill = prompt('Enter a skill to filter by:');
                            if (newSkill) addFilterTag(newSkill);
                          }}
                        >
                          Add
                        </Button>
                      </Flex>
                    </Box>
                  </VStack>
                </CardBody>
              </Card>

              {/* Candidate list */}
              <Box 
                overflowY="auto" 
                maxHeight="calc(100vh - 300px)"
                borderWidth="1px"
                borderColor={borderColor}
                borderRadius="md"
              >
                <VStack spacing={0} align="stretch">
                  {filteredCandidates.map(candidate => (
                    <Box 
                      key={candidate.id}
                      p={4}
                      bg={selectedCandidate?.id === candidate.id ? 'blue.50' : cardBg}
                      _dark={{
                        bg: selectedCandidate?.id === candidate.id ? 'blue.900' : cardBg
                      }}
                      borderBottomWidth="1px"
                      borderColor={borderColor}
                      onClick={() => setSelectedCandidate(candidate)}
                      cursor="pointer"
                      _hover={{ bg: useColorModeValue('gray.50', 'gray.700') }}
                      transition="background 0.2s"
                    >
                      <Flex>
                        <Avatar size="md" name={candidate.name} src={candidate.avatar} mr={3} />
                        <Box flex="1">
                          <Flex justify="space-between" align="center">
                            <Heading size="sm">{candidate.name}</Heading>
                            <StatusBadge status={candidate.status} />
                          </Flex>
                          <Text fontSize="sm" color="gray.500" mt={1}>{candidate.position}</Text>
                          <HStack mt={2} spacing={2}>
                            <Badge colorScheme="purple">{candidate.experience}</Badge>
                            <Text fontSize="xs" color="gray.500">{candidate.location}</Text>
                          </HStack>
                          <Flex align="center" mt={2}>
                            <Text fontSize="xs" fontWeight="bold" mr={2}>Match:</Text>
                            <Progress 
                              value={candidate.matchScore} 
                              size="xs" 
                              colorScheme={candidate.matchScore > 80 ? "green" : candidate.matchScore > 60 ? "yellow" : "red"} 
                              flex="1"
                              borderRadius="full"
                            />
                            <Text fontSize="xs" fontWeight="bold" ml={2}>{candidate.matchScore}%</Text>
                          </Flex>
                        </Box>
                      </Flex>
                    </Box>
                  ))}
                  
                  {filteredCandidates.length === 0 && (
                    <Flex 
                      direction="column" 
                      align="center" 
                      justify="center" 
                      p={8}
                      bg={cardBg}
                    >
                      <Icon as={FiAlertCircle} boxSize={10} color="gray.400" mb={4} />
                      <Text>No candidates match your filters</Text>
                      <Button 
                        mt={4} 
                        size="sm" 
                        onClick={() => {
                          setSearchQuery('');
                          setFilterTags([]);
                        }}
                      >
                        Clear Filters
                      </Button>
                    </Flex>
                  )}
                </VStack>
              </Box>
            </VStack>
          </Box>

          {/* Right column - Candidate details */}
          <Box gridColumn="span 2">
            {selectedCandidate ? (
              <Card bg={cardBg} boxShadow="sm" borderWidth="1px" borderColor={borderColor} h="100%">
                <CardBody>
                  <Tabs colorScheme="blue" isLazy>
                    <TabList>
                      <Tab>Profile</Tab>
                      <Tab>AI Analysis</Tab>
                      <Tab>Resume</Tab>
                      <Tab>Notes</Tab>
                    </TabList>

                    <TabPanels>
                      {/* Profile Tab */}
                      <TabPanel>
                        <Flex mb={6}>
                          <Avatar 
                            size="xl" 
                            name={selectedCandidate.name} 
                            src={selectedCandidate.avatar} 
                            mr={6}
                          />
                          <Box flex="1">
                            <Flex justify="space-between" align="center">
                              <Heading size="lg">{selectedCandidate.name}</Heading>
                              <HStack>
                                <StatusBadge status={selectedCandidate.status} />
                                <Button size="sm" leftIcon={<FiMessageSquare />}>Message</Button>
                              </HStack>
                            </Flex>
                            <Text fontSize="md" color="gray.600" mt={1}>{selectedCandidate.position}</Text>
                            <HStack mt={3} spacing={4}>
                              <Flex align="center">
                                <Icon as={FiBriefcase} mr={1} color="gray.500" />
                                <Text fontSize="sm">{selectedCandidate.experience}</Text>
                              </Flex>
                              <Flex align="center">
                                <Icon as={FiCode} mr={1} color="gray.500" />
                                <Text fontSize="sm">{selectedCandidate.skills.length} skills</Text>
                              </Flex>
                              <Flex align="center">
                                <Icon as={FiUser} mr={1} color="gray.500" />
                                <Text fontSize="sm">{selectedCandidate.location}</Text>
                              </Flex>
                            </HStack>
                          </Box>
                        </Flex>

                        <Divider my={4} />

                        <SimpleGrid columns={{ base: 1, md: 2 }} spacing={6}>
                          {/* Skills */}
                          <Box>
                            <Heading size="md" mb={3}>Skills</Heading>
                            <Flex flexWrap="wrap" gap={2}>
                              {selectedCandidate.skills.map(skill => (
                                <Badge 
                                  key={skill} 
                                  colorScheme={filterTags.includes(skill) ? 'blue' : 'gray'} 
                                  px={2} 
                                  py={1}
                                >
                                  {skill}
                                </Badge>
                              ))}
                            </Flex>
                          </Box>

                          {/* Education */}
                          <Box>
                            <Heading size="md" mb={3}>Education</Heading>
                            <Text>{selectedCandidate.education}</Text>
                          </Box>
                        </SimpleGrid>

                        <Divider my={4} />

                        {/* Match Score */}
                        <Box mb={6}>
                          <Flex justify="space-between" align="center" mb={2}>
                            <Heading size="md">Match Score</Heading>
                            <Text fontWeight="bold" fontSize="lg">{selectedCandidate.matchScore}%</Text>
                          </Flex>
                          <Progress 
                            value={selectedCandidate.matchScore} 
                            size="md" 
                            colorScheme={selectedCandidate.matchScore > 80 ? "green" : selectedCandidate.matchScore > 60 ? "yellow" : "red"} 
                            borderRadius="full"
                          />
                        </Box>

                        {/* Action buttons */}
                        <HStack spacing={4} mt={6}>
                          <Button 
                            colorScheme="green" 
                            leftIcon={<FiCheckCircle />}
                            isDisabled={selectedCandidate.status === 'recommended'}
                            flex="1"
                          >
                            Recommend
                          </Button>
                          <Button 
                            colorScheme="orange" 
                            leftIcon={<FiClock />}
                            isDisabled={selectedCandidate.status === 'review'}
                            flex="1"
                          >
                            Mark for Review
                          </Button>
                          <Button 
                            colorScheme="red" 
                            leftIcon={<FiXCircle />}
                            isDisabled={selectedCandidate.status === 'rejected'}
                            flex="1"
                          >
                            Reject
                          </Button>
                        </HStack>
                      </TabPanel>

                      {/* AI Analysis Tab */}
                      <TabPanel>
                        <Box mb={6}>
                          <Heading size="md" mb={4}>AI-Generated Insights</Heading>
                          <Card variant="outline" p={4} mb={4} bg="blue.50" _dark={{ bg: 'blue.900' }}>
                            <Text fontStyle="italic">
                              {selectedCandidate.name} has {selectedCandidate.matchScore}% match with the {selectedJobDetails?.title} position.
                              Their {selectedCandidate.experience} of experience in {selectedCandidate.skills.slice(0, 3).join(', ')} 
                              makes them a {selectedCandidate.matchScore > 80 ? 'strong' : selectedCandidate.matchScore > 60 ? 'potential' : 'weak'} candidate.
                            </Text>
                          </Card>
                        </Box>

                        <SimpleGrid columns={{ base: 1, md: 2 }} spacing={6}>
                          {/* Skills Match */}
                          <Box>
                            <Heading size="sm" mb={3}>Skills Match</Heading>
                            <VStack spacing={2} align="stretch">
                              {selectedCandidate.skills.map(skill => (
                                <Flex key={skill} justify="space-between" align="center">
                                  <Text fontSize="sm">{skill}</Text>
                                  <Progress 
                                    value={Math.floor(Math.random() * 40) + 60} 
                                    size="xs" 
                                    colorScheme="blue" 
                                    width="120px"
                                    borderRadius="full"
                                  />
                                </Flex>
                              ))}
                            </VStack>
                          </Box>

                          {/* Experience Analysis */}
                          <Box>
                            <Heading size="sm" mb={3}>Experience Analysis</Heading>
                            <VStack spacing={2} align="stretch">
                              <Flex justify="space-between">
                                <Text fontSize="sm">Relevant Experience</Text>
                                <Badge colorScheme="green">Strong</Badge>
                              </Flex>
                              <Flex justify="space-between">
                                <Text fontSize="sm">Leadership</Text>
                                <Badge colorScheme="yellow">Moderate</Badge>
                              </Flex>
                              <Flex justify="space-between">
                                <Text fontSize="sm">Technical Skills</Text>
                                <Badge colorScheme="green">Strong</Badge>
                              </Flex>
                              <Flex justify="space-between">
                                <Text fontSize="sm">Cultural Fit</Text>
                                <Badge colorScheme="blue">Good</Badge>
                              </Flex>
                            </VStack>
                          </Box>
                        </SimpleGrid>

                        <Divider my={6} />

                        {/* Suggested Questions */}
                        <Box>
                          <Heading size="md" mb={4}>Suggested Interview Questions</Heading>
                          <VStack spacing={3} align="stretch">
                            <Card variant="outline" p={3}>
                              <Text>Can you describe your experience with {selectedCandidate.skills[0]} in your previous roles?</Text>
                            </Card>
                            <Card variant="outline" p={3}>
                              <Text>How have you implemented {selectedCandidate.skills[1]} in complex projects?</Text>
                            </Card>
                            <Card variant="outline" p={3}>
                              <Text>What challenges did you face when working with {selectedCandidate.skills[2]} and how did you overcome them?</Text>
                            </Card>
                          </VStack>
                        </Box>
                      </TabPanel>

                      {/* Resume Tab */}
                      <TabPanel>
                        <Flex justify="space-between" align="center" mb={4}>
                          <Heading size="md">Resume</Heading>
                          <Button leftIcon={<FiFileText />} size="sm">Download PDF</Button>
                        </Flex>
                        
                        <Box 
                          border="1px" 
                          borderColor={borderColor} 
                          borderRadius="md" 
                          p={6}
                          bg={useColorModeValue('gray.50', 'gray.700')}
                          height="500px"
                          overflowY="auto"
                        >
                          {/* Mock resume content */}
                          <Heading size="md" mb={2}>{selectedCandidate.name}</Heading>
                          <Text fontSize="sm" mb={4}>{selectedCandidate.location} | {selectedCandidate.email}</Text>
                          
                          <Heading size="sm" mb={2} mt={4}>Summary</Heading>
                          <Text mb={4}>
                            {selectedCandidate.experience} of experience as a {selectedCandidate.position} with expertise in 
                            {selectedCandidate.skills.join(', ')}. Passionate about creating efficient, scalable solutions.
                          </Text>
                          
                          <Heading size="sm" mb={2} mt={4}>Experience</Heading>
                          <Box mb={3}>
                            <Text fontWeight="bold">Senior Developer - Tech Company</Text>
                            <Text fontSize="sm" color="gray.500">2020 - Present</Text>
                            <Text mt={1}>
                              • Led development of key features for the company's main product<br />
                              • Collaborated with cross-functional teams to implement new technologies<br />
                              • Mentored junior developers and conducted code reviews
                            </Text>
                          </Box>
                          
                          <Box mb={3}>
                            <Text fontWeight="bold">Developer - Previous Company</Text>
                            <Text fontSize="sm" color="gray.500">2017 - 2020</Text>
                            <Text mt={1}>
                              • Developed and maintained web applications using modern frameworks<br />
                              • Implemented CI/CD pipelines to improve deployment efficiency<br />
                              • Worked closely with designers to create responsive UI components
                            </Text>
                          </Box>
                          
                          <Heading size="sm" mb={2} mt={4}>Education</Heading>
                          <Text fontWeight="bold">{selectedCandidate.education}</Text>
                          <Text fontSize="sm" color="gray.500">University Name, 2017</Text>
                          
                          <Heading size="sm" mb={2} mt={4}>Skills</Heading>
                          <Flex flexWrap="wrap" gap={2}>
                            {selectedCandidate.skills.map(skill => (
                              <Badge key={skill} colorScheme="blue" px={2} py={1}>
                                {skill}
                              </Badge>
                            ))}
                          </Flex>
                        </Box>
                      </TabPanel>

                      {/* Notes Tab */}
                      <TabPanel>
                        <Flex justify="space-between" align="center" mb={4}>
                          <Heading size="md">Interview Notes</Heading>
                          <Button leftIcon={<FiPlusCircle />} size="sm" colorScheme="blue">
                            Add Note
                          </Button>
                        </Flex>
                        
                        <FormControl mb={6}>
                          <FormLabel>Add a new note</FormLabel>
                          <Textarea placeholder="Enter your notes about this candidate..." />
                          <Flex justify="space-between" align="center" mt={2}>
                            <FormControl display="flex" alignItems="center" width="auto">
                              <FormLabel htmlFor="private-note" mb="0" fontSize="sm">
                                Private note
                              </FormLabel>
                              <Switch id="private-note" />
                            </FormControl>
                            <Button size="sm" colorScheme="blue">Save Note</Button>
                          </Flex>
                        </FormControl>
                        
                        <Divider my={4} />
                        
                        <VStack spacing={4} align="stretch">
                          <Card variant="outline">
                            <CardBody>
                              <Flex justify="space-between" mb={2}>
                                <Text fontWeight="bold">Initial Screening Call</Text>
                                <Text fontSize="sm" color="gray.500">2 days ago</Text>
                              </Flex>
                              <Text mb={3}>
                                Candidate showed strong technical knowledge and communication skills.
                                Has experience with our tech stack and seems enthusiastic about the role.
                              </Text>
                              <Flex justify="space-between" align="center">
                                <Text fontSize="sm" color="gray.500">Added by John Smith</Text>
                                <Badge colorScheme="green">Positive</Badge>
                              </Flex>
                            </CardBody>
                          </Card>
                          
                          <Card variant="outline">
                            <CardBody>
                              <Flex justify="space-between" mb={2}>
                                <Text fontWeight="bold">Resume Review</Text>
                                <Text fontSize="sm" color="gray.500">5 days ago</Text>
                              </Flex>
                              <Text mb={3}>
                                Strong background in required technologies. Experience at similar companies
                                is a plus. Education matches our requirements.
                              </Text>
                              <Flex justify="space-between" align="center">
                                <Text fontSize="sm" color="gray.500">Added by Jane Doe</Text>
                                <Badge colorScheme="green">Positive</Badge>
                              </Flex>
                            </CardBody>
                          </Card>
                        </VStack>
                      </TabPanel>
                    </TabPanels>
                  </Tabs>
                </CardBody>
              </Card>
            ) : (
              <Flex 
                direction="column" 
                align="center" 
                justify="center" 
                h="100%" 
                bg={cardBg}
                borderWidth="1px"
                borderColor={borderColor}
                borderRadius="md"
                p={8}
              >
                <Icon as={FiUser} boxSize={16} color="gray.400" mb={4} />
                <Heading size="md" mb={2}>No Candidate Selected</Heading>
                <Text textAlign="center" maxW="md">
                  Select a candidate from the list to view their details and AI analysis
                </Text>
              </Flex>
            )}
          </Box>
        </SimpleGrid>
      </Container>
    </RoleGuard>
  );
};

export default ScreeningPage; 